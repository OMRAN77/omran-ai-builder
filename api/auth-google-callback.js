// مسبار مؤقّت ٧ (فرع مسبار فقط — لا يُدمج): هل ٤٠٣ قفل برمز أم حجب جغرافيّ؟ قائمة روابط ثابتة، بلا مدخلات ولا أسرار.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const AD = (n) => `https://admn-live-cdn-lb.starzplayarabia.com/out/v1/admn_tv_enc/${n}/${n}_hls_nd/index.m3u8`;
const DMI = (n, f) => `https://dmi-live-a.akamaized.net/Content/Channel/${n}/HLS/${f || 'index'}.m3u8`;
const URLS = {
  ad_sports_1: AD('abudhabi_sports_1'), ad_sports_2: AD('abudhabi_sports_2'), yas: AD('yas_1'),
  ad_tv: AD('abudhabi_tv'), emarat: AD('emarat_tv'), baynounah: AD('baynounah'), majid: AD('majid'),
  dmi_zaman: DMI('dubaizaman'), dmi_sama: DMI('samadubai', 'master'), dmi_sports1: DMI('dubaisports1'),
  shj_sports2: 'https://svs.itworkscdn.net/smc4sports2live/sports2.smil/playlist.m3u8',
  ksa_sports1: 'https://live.kwikmotion.com/ksasports1live/ksasports1.smil/playlist.m3u8',
  ksa_sports2: 'https://live.kwikmotion.com/ksasports2live/ksasports2.smil/playlist.m3u8',
  alkass1: 'https://liveeu-gcp.alkassdigital.net/alkass1-p/main.m3u8',
  alkass2: 'https://liveeu-gcp.alkassdigital.net/alkass2-p/main.m3u8',
  ctl_shj_sports1: 'https://svs.itworkscdn.net/smc4sportslive/smc4tv.smil/playlist.m3u8',
  ctl_mbc1: 'https://shd-gcp-live.edgenextcdn.net/live/bitmovin-mbc-1/15cf99af5de54063fdabfefe66adc075/index.m3u8',
};
async function one(u) {
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(9000) });
    const t = (await r.text()).slice(0, 200).replace(/\s+/g, ' ');
    return { s: r.status, ct: r.headers.get('content-type'), acao: r.headers.get('access-control-allow-origin'), body: t };
  } catch (e) { return { err: String((e && e.cause && e.cause.code) || (e && e.name) || e) }; }
}
module.exports = async (req, res) => {
  const out = { probe: 'geo-7', region: process.env.VERCEL_REGION || null, at: new Date().toISOString(), res: {} };
  await Promise.all(Object.entries(URLS).map(async ([k, u]) => { out.res[k] = await one(u); }));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).end(JSON.stringify(out));
};
