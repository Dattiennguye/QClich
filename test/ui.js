const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch(),c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,hasTouch:true,isMobile:true,timezoneId:'Asia/Ho_Chi_Minh'});
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message,e.stack.split('\n')[1]));p.on('console',m=>m.type()=='error'&&console.log('C',m.text()));
await p.goto('file:///home/claude/vigo-lich-b/app/assets/index.html');const s=n=>p.screenshot({path:`/tmp/s${n}.png`});
await p.waitForTimeout(700);await s(0);await p.waitForTimeout(2200);await s(1);
await p.touchscreen.tap(330,500);await p.waitForTimeout(110);await s(2);await p.waitForTimeout(900);
const md=await p.locator('#md').boundingBox();await p.touchscreen.tap(md.x+100,md.y+20);await p.waitForTimeout(1300);await s(3);
const nv=await p.locator('#nv').boundingBox(),go=async i=>{await p.touchscreen.tap(nv.x+42+(nv.width-84)/3*i,nv.y+28);await p.waitForTimeout(1200)};
await go(1);await p.locator('#ea').tap();await p.waitForTimeout(900);await p.locator('#et').fill('Giỗ ông nội');await s(4);
await p.locator('[data-v=y]').tap();await p.locator('#es').tap();await p.waitForTimeout(1000);await s(5);
await go(2);await s(6);await go(3);await s(7);const sw=await p.locator('#sw').boundingBox();await p.touchscreen.tap(sw.x+180,sw.y+30);await p.waitForTimeout(1400);await s(8);await go(0);await s(9);
await b.close()})()
