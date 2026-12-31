// Mỗi icon ngày lễ một ảnh 144px, không dùng dải ảnh chung
const { chromium } = require('playwright'), fs = require('fs');
(async () => { fs.mkdirSync('out/ic', { recursive: true }); const I = Object.values(JSON.parse(fs.readFileSync('web/icons.json')).icons), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 144, height: 144 } });
for (let i = 0; i < I.length; i++) { await p.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="144" height="144" style="display:block">${I[i]}</svg>`); await p.screenshot({ path: `out/ic/${i}.png`, omitBackground: true }); } await b.close(); })();
