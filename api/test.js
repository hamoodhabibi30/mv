import CryptoJS from 'crypto-js';

const GATEWAY_SECRET_B64 = "76iRl07s0xSN9jqmEWAt79EBJZulIQIsV64FZr2O";

const HOSTS = [
  "apig.inmoviebox.com",
  "api6.aoneroom.com",
  "api4.aoneroom.com"
];

const BOOTSTRAP_PATH = "/wefeed-mobile-bff/tab/ranking-list?tabId=0&categoryType=4516404531735022304&page=1&perPage=1";

function makeSignature(method, url, body, ts) {
  const u = new URL(url);
  let resource = u.pathname;
  const q = Array.from(u.searchParams.entries()).sort((a,b)=>a[0].localeCompare(b[0]));
  if (q.length) resource += '?' + q.map(([k,v])=>`${k}=${v}`).join('&');
  const b = body || '';
  const bodyMd5 = b ? CryptoJS.MD5(b.substring(0, 102400)).toString(CryptoJS.enc.Hex) : '';
  const cl = b ? String(b.length) : '';
  const canonical = [method.toUpperCase(),'application/json','application/json;charset=UTF-8',cl,String(ts),bodyMd5,resource].join('\n');
  const key = CryptoJS.enc.Base64.parse(GATEWAY_SECRET_B64);
  const hmac = CryptoJS.HmacMD5(canonical, key);
  return `${ts}|2|${CryptoJS.enc.Base64.stringify(hmac)}`;
}

function makeClientBuild(ts) {
  const rand = Math.floor(Math.random() * 1000);
  const stamp = `${Math.floor(ts/1000)}${String(ts%1000).padStart(3,'0')}000${rand}`;
  const tag = CryptoJS.MD5(`03d4b741632d136bc23e2de4c6adcdb7712f1980b619c183221801730bbd0410oneroom${stamp}`).toString();
  return `${stamp}.${tag}`;
}

function buildHeaders(method, fullUrl, host) {
  const ts = Date.now();
  const build = makeClientBuild(ts);

  const clientInfo = JSON.stringify({
    package_name: 'com.community.mbox.ar',
    version_name: '4.0.02', version_code: 50020126,
    os: 'android', os_version: '13', install_ch: 'ps',
    device_id: 'f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9',
    install_store: 'ps', gaid: '00000000-0000-0000-0000-000000000000',
    brand: 'samsung', model: 'SM-S918B',
    system_language: 'ar', net: 'NETWORK_WIFI',
    region: 'SA', timezone: 'Asia/Riyadh', sp_code: '42001',
    'X-Play-Mode': '2',
    'X-Client-Build': build
  });

  return {
    'User-Agent': 'com.community.mbox.ar/50020126 (Linux; U; Android 13; ar_SA; SM-S918B; Build/TP1A.220624.014; Cronet/119.0.6045.193)',
    'X-M-Version': '4.0.02',
    Accept: 'application/json',
    'Content-Type': 'application/json;charset=UTF-8',
    'X-Client-Token': `${ts},${CryptoJS.MD5(String(ts).split('').reverse().join('')).toString()}`,
    'X-Client-Info': clientInfo,
    'X-Client-Build': build,
    'X-Client-Status': '0',
    'X-Play-Mode': '2',
    'X-Country': 'SA', 
    'x-tr-region': 'SA', 
    'x-tr-devtype': 'android',
    'X-Sign-Version': '2.0',
    'X-Forwarded-For': '188.224.12.34',
    'appid': '4U01pxRu278GqCZKY9',
    'region': 'SA', 
    'lang': 'ar', 
    'os': 'android',
    'Referer': `https://${host}/`,
    'Origin': `https://${host}`,
    'Connection': 'keep-alive',
    'x-tr-signature': makeSignature(method, fullUrl, null, ts)
  };
}

export default async function handler(req, res) {
  const results = [];
  
  for (const host of HOSTS) {
    const url = `https://${host}${BOOTSTRAP_PATH}`;
    try {
      const response = await fetch(url, { headers: buildHeaders('GET', url, host) });
      const xUser = response.headers.get('x-user');
      let token = null;
      if (xUser) {
        try { token = JSON.parse(xUser).token; } catch (_) { token = xUser; }
      }
      
      results.push({
        host,
        status: response.status,
        tokenAcquired: !!token,
        token: token ? token.substring(0, 15) + '...' : null
      });
    } catch (e) {
      results.push({ host, status: 'ERR', error: e.message });
    }
  }

  res.status(200).json({
    message: "Vercel IP Test Results",
    results
  });
}
