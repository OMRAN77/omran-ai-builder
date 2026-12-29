// api/_lib/song-cut.js — قصّ مقطع من تسجيل الأغنية بالبايتات (بلا ffmpeg: دوالّ Vercel لا تحمله) لإعادة تفريغه وحده.
// v-song-relisten: التفريغ يفوّت نافذة كاملة (٣٠ث) إن بدأت بعزف، فيُعاد سماع الفجوة بقطع تبدأ من مواضع أخرى.
// MP3 يُقصّ على حدود الإطارات (تُقرأ رؤوسها واحدًا واحدًا: يصحّ للثابت والمتغيّر)، وWAV على حدود العيّنات. غيرهما = null.
'use strict';

const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
/** رأس إطار MPEG الطبقة الثالثة عند i، أو null */
function frame(b, i) {
  if (i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return null;
  const ver = (b[i + 1] >> 3) & 3, layer = (b[i + 1] >> 1) & 3, bi = b[i + 2] >> 4, si = (b[i + 2] >> 2) & 3, pad = (b[i + 2] >> 1) & 1;
  if (ver === 1 || layer !== 1 || bi === 0 || bi === 15 || si === 3) return null;
  const sr = SR[ver][si], br = (ver === 3 ? BR1 : BR2)[bi] * 1000, spf = ver === 3 ? 1152 : 576;
  return { len: Math.floor((spf / 8) * br / sr) + pad, sr, spf };
}
function mp3(b) {
  let i = 0;
  if (b.length > 10 && b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + ((b[6] & 0x7f) << 21 | (b[7] & 0x7f) << 14 | (b[8] & 0x7f) << 7 | (b[9] & 0x7f)) + (b[5] & 0x10 ? 10 : 0);
  /* أوّل إطار يتبعه إطار صحيح: لا يُؤخذ بايتان عابران */
  const end = Math.min(b.length - 4, i + 65536);
  for (; i < end; i++) { const f = frame(b, i); if (f && frame(b, i + f.len)) break; }
  const first = frame(b, i);
  if (!first) return null;
  const at = [];
  for (let f = first; f && f.sr === first.sr && f.spf === first.spf; f = frame(b, i)) { at.push(i); i += f.len; if (i > b.length) { at.pop(); i -= f.len; break; } }
  if (at.length < 50) return null;
  const sec = first.spf / first.sr, stop = i;
  return {
    dur: at.length * sec,
    cut(from, to) {
      if (!(from >= 0) || !(to > from) || !(from < at.length * sec)) return null; // خارج ما قُرئ من الملفّ: لا قطعة بزمن مغلوط
      const a = Math.max(0, Math.min(at.length - 1, Math.floor(from / sec))), z = Math.max(a + 1, Math.min(at.length, Math.ceil(to / sec)));
      return { buf: b.subarray(at[a], z < at.length ? at[z] : stop), mime: 'audio/mpeg', name: 'piece.mp3', from: a * sec };
    },
  };
}
function wav(b) {
  if (b.length < 44 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WAVE') return null;
  let fmt = null, data = null;
  for (let i = 12; i + 8 <= b.length;) {
    const id = b.toString('latin1', i, i + 4), n = b.readUInt32LE(i + 4);
    if (id === 'fmt ' && n >= 16 && i + 8 + n <= b.length) fmt = b.subarray(i + 8, i + 8 + n); // الجزء كلّه: الصيغة الممتدّة (٢٤ بت، عائم، قنوات) تحمل تتمّة
    if (id === 'data') { const rest = b.length - i - 8; data = [i + 8, n && n <= rest ? n : rest]; break; } // صفر أو أكبر من الملفّ (WAV مبثوث) = إلى آخره
    i += 8 + n + (n & 1);
  }
  if (!fmt || !data) return null;
  const rate = fmt.readUInt32LE(8), block = fmt.readUInt16LE(12);
  if (!rate || !block || data[1] < rate) return null;
  return {
    dur: data[1] / rate,
    cut(from, to) {
      if (!(from >= 0) || !(to > from)) return null;
      const a = Math.max(0, Math.min(data[1], Math.floor(from * rate / block) * block)), z = Math.max(a, Math.min(data[1], Math.ceil(to * rate / block) * block));
      if (z - a < block) return null;
      const fl = fmt.length + (fmt.length & 1), head = Buffer.alloc(28 + fl);
      head.write('RIFF', 0, 'latin1'); head.writeUInt32LE(20 + fl + z - a, 4); head.write('WAVEfmt ', 8, 'latin1'); head.writeUInt32LE(fmt.length, 16); fmt.copy(head, 20); head.write('data', 20 + fl, 'latin1'); head.writeUInt32LE(z - a, 24 + fl);
      return { buf: Buffer.concat([head, b.subarray(data[0] + a, data[0] + z)]), mime: 'audio/wav', name: 'piece.wav', from: a / rate };
    },
  };
}
/** { dur, cut(from, to) → { buf, mime, name, from } } أو null لصيغة لا نعرف قصّها */
function cutter(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 2000) return null;
  try { return wav(buf) || mp3(buf); } catch (e) { return null; /* guard-ok — صيغة غير مفهومة = لا قصّ، والتوقيت يكمل بالتفريغ الأوّل */ }
}
module.exports = { cutter };
