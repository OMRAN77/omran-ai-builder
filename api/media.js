// Router: consolidates TTS/STT/translate/image-gen/upload endpoints.
// Installs a time-to-first-byte timeout on every outbound fetch (see _lib/_fetch-timeout.js).
require('./_lib/_fetch-timeout.js');
require('./_lib/_env-keys.js'); // v-key-shape: مفتاح OpenRouter الموضوع خطأً في ANTHROPIC_API_KEY يُنقل إلى مكانه
// Nothing thrown in this router escapes unrecorded (see _lib/_errors.js).
const { withErrorCapture } = require('./_lib/_errors.js');
const { installCors } = require('./_lib/cors.js');

function load(action) {
  switch (action) {
    case 'tts': return require('./_lib/tts.js');
    case 'stt': return require('./_lib/stt.js');
    case 'translate': return require('./_lib/translate.js');
    case 'maha-image': return require('./_lib/maha-image.js');
    case 'upscale': return require('./_lib/upscale.js'); // v-img-upscale — زرّ «دقّة أعلى» (٥ نقاط)
    case 'blob-client-upload': return require('./_lib/blob-client-upload.js');
    case 'img': return require('./_lib/img-share.js'); // v627 — رابط الصورة العامّ
    case 'pdf': return require('./_lib/pdf-share.js'); // v-pdf-link — تنزيل PDF داخل الأغلفة
    case 'file': return require('./_lib/file-share.js'); // ملفات عامّة (فيديو وغيره)
    case 'social-publish': return require('./_lib/social-publish.js'); // v-director-publish — «انشر في حساباتي» من مخرج التطبيق (المالك وحده)
    case 'video-erase': return require('./_lib/video-erase.js'); // v-director-erase — «امسح اسم أو كتابة» بالذكاء في المخرج (المالك وحده)
    case 'song': return require('./_lib/song.js'); // v-song — «لحّن كلماتي» وصفحة الإهداء ‎/song‎
    default: return null;
  }
}

module.exports = withErrorCapture('media', async (req, res) => {
  installCors(req, res);
  const action = (req.query && req.query.action) || '';
  const handler = load(action);
  if (!handler) {
    res.status(404).json({ error: 'unknown media route: ' + action });
    return;
  }
  require('./_lib/edit-mail.js').watch(req, res, action); // v-edit-mail-now: تعديل ناجح من أيّ أداة يصل المالك بإيميله
  return handler(req, res);
});
