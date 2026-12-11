/* مسبار مؤقّت ٦ (لا يُدمج): مصفوفة ترويسات لروابط ردّت ٤٠٣ أمس — هل الرفض بسبب Origin/Referer أم قفل برمز؟ */
import { writeFileSync } from 'node:fs';
const SITE = 'https://omran-ai-builder.vercel.app';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const AD = (n) => `https://admn-live-cdn-lb.starzplayarabia.com/out/v1/admn_tv_enc/${n}/${n}_hls_nd/index.m3u8`;
const DMI = (n, f) => `https://dmi-live-a.akamaized.net/Content/Channel/${n}/HLS/${f || 'index'}.m3u8`;
const URLS = {
  ad_sports_1: AD('abudhabi_sports_1'), ad_sports_2: AD('abudhabi_sports_2'), yas: AD('yas_1'),
  ad_tv: AD('abudhabi_tv'), emarat: AD('emarat_tv'), baynounah: AD('baynounah'), majid: AD('majid'),
  dmi_zaman: DMI('dubaizaman'), dmi_sama: DMI('samadubai', 'master'),
  dmi_sports1: DMI('dubaisports1'), dmi_sports2: DMI('dubaisports2'), dmi_racing1: DMI('dubairacing1'), dmi_dubaitv: DMI('dubaitv'),
  dmi_b_zaman: 'https://dmi-live-b.akamaized.net/Content/Channel/dubaizaman/HLS/index.m3u8',
  shj_sports2: 'https://svs.itworkscdn.net/smc4sports2live/sports2.smil/playlist.m3u8',
  shj_sports2_kw: 'https://live.kwikmotion.com/smc4sports2live/sports2.smil/playlist.m3u8',
  ksa_sports1: 'https://live.kwikmotion.com/ksasports1live/ksasports1.smil/playlist.m3u8',
  ksa_sports2: 'https://live.kwikmotion.com/ksasports2live/ksasports2.smil/playlist.m3u8',
  alkass1: 'https://liveeu-gcp.alkassdigital.net/alkass1-p/main.m3u8',
  alkass2: 'https://liveeu-gcp.alkassdigital.net/alkass2-p/main.m3u8',
  ctl_shj_sports1: 'https://svs.itworkscdn.net/smc4sportslive/smc4tv.smil/playlist.m3u8',
  ctl_mbc1: 'https://shd-gcp-live.edgenextcdn.net/live/bitmovin-mbc-1-na/90e09c0c28db26435799b4a14892a167/index.m3u8',
};
const VARIANTS = {
  none: {},
  ua: { 'User-Agent': UA },
  ua_origin: { 'User-Agent': UA, Origin: SITE },
  ua_referer: { 'User-Agent': UA, Referer: SITE + '/' },
  ua_origin_referer: { 'User-Agent': UA, Origin: SITE, Referer: SITE + '/' },
};
const KEEP = ['server', 'content-type', 'access-control-allow-origin', 'x-cache', 'via', 'x-amz-cf-pop', 'x-amzn-errortype', 'www-authenticate', 'x-reference-error', 'akamai-grn'];
async function one(u, h) {
  try {
    const r = await fetch(u, { headers: h, redirect: 'follow', signal: AbortSignal.timeout(12000) });
    const t = (await r.text()).slice(0, 220).replace(/\s+/g, ' ');
    const hd = {}; for (const k of KEEP) { const v = r.headers.get(k); if (v) hd[k] = v.slice(0, 120); }
    return { s: r.status, final: r.url !== u ? r.url.slice(0, 160) : undefined, hd, body: t };
  } catch (e) { return { err: String((e && e.cause && e.cause.code) || (e && e.name) || e) }; }
}
const out = { probe: 'hdr-matrix-6', at: new Date().toISOString(), res: {} };
for (const [k, u] of Object.entries(URLS)) {
  out.res[k] = { u };
  for (const [vn, h] of Object.entries(VARIANTS)) out.res[k][vn] = await one(u, h);
  const r = out.res[k];
  console.log(k, Object.keys(VARIANTS).map((v) => v + '=' + (r[v].s || r[v].err)).join(' '));
}
writeFileSync('tv-status.json', JSON.stringify(out, null, 1));
