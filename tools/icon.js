// Vẽ icon ứng dụng một lần, dùng cho mọi nơi: lớp nền và lớp hình của launcher, logo trong ứng dụng. node tools/icon.js
const { chromium } = require('playwright'), path = require('path'), R = f => path.resolve(__dirname, '..', f);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 432, height: 432 } }); await p.goto('file://' + R('tools/icon.html'));
  const vis = (B, F) => p.evaluate(([B, F]) => { document.getElementById('B').style.display = B ? '' : 'none'; document.getElementById('F').style.display = F ? '' : 'none'; }, [B, F]);
  await vis(1, 0); await p.screenshot({ path: R('app/res/mipmap-xxxhdpi/ic_bg.png') }); await vis(0, 1); await p.screenshot({ path: R('app/res/mipmap-xxxhdpi/ic_fg.png'), omitBackground: true });
  await vis(1, 1); await p.addStyleTag({ content: 'svg{clip-path:inset(72px round 76px)}' }); await p.screenshot({ path: R('web/logo.png'), omitBackground: true, clip: { x: 72, y: 72, width: 288, height: 288 } }); await b.close();
})();
