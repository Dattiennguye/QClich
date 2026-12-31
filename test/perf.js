const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch(),c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:4,hasTouch:true,isMobile:true,timezoneId:'Asia/Ho_Chi_Minh'});
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file:///home/claude/vigo-lich-b/app/assets/index.html');await p.waitForFunction(()=>!document.querySelector('#it'));console.log('mở app xong sau',await p.evaluate(()=>Math.round(performance.now())),'ms kể từ lúc tải trang');await p.waitForTimeout(600);
await p.screenshot({path:'/tmp/z1.png',clip:{x:215,y:10,width:178,height:80}});
await p.screenshot({path:'/tmp/z2.png',clip:{x:0,y:310,width:178,height:100}});
const cd=await c.newCDPSession(p);await cd.send('Emulation.setCPUThrottlingRate',{rate:4});
await p.evaluate(()=>{window.J=[];const o=requestAnimationFrame;window.requestAnimationFrame=f=>o(t=>{const a=performance.now();f(t);J.push(performance.now()-a)})});
const run=async(n,f)=>{await p.evaluate(()=>J.length=0);await cd.send('Performance.enable');const m0=Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));await f();await p.waitForTimeout(900);const m1=Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
const j=(await p.evaluate(()=>J)).sort((a,b)=>a-b);console.log(n.padEnd(14),'khung',j.length,'JS p50',j[j.length>>1]?.toFixed(2),'p95',j[Math.floor(j.length*.95)]?.toFixed(2),'max',j.at(-1)?.toFixed(1),'ms | layout lần',m1.LayoutCount-m0.LayoutCount,'layout ms',((m1.LayoutDuration-m0.LayoutDuration)*1e3).toFixed(1),'style ms',((m1.RecalcStyleDuration-m0.RecalcStyleDuration)*1e3).toFixed(1))};
const T=(t,x,y)=>cd.send('Input.dispatchTouchEvent',{type:t,touchPoints:t=='touchEnd'?[]:[{x,y}]});
const swipe=async(x0,x1,y0,y1,hold)=>{await T('touchStart',x0,y0);if(hold)await p.waitForTimeout(260);for(let i=1;i<=10;i++){await T('touchMove',x0+(x1-x0)*i/10,y0+(y1-y0)*i/10);await p.waitForTimeout(12)}await T('touchEnd')};
const mt=()=>p.evaluate(()=>document.querySelector('#mt').textContent+' | '+document.querySelector('#hx h2').textContent);
await run('chọn ngày',()=>p.touchscreen.tap(330,390));console.log(await mt());
await run('vuốt tháng',()=>swipe(320,90,440,442));console.log(await mt());
await run('vuốt nhanh x3',async()=>{for(let i=0;i<3;i++)await swipe(320,90,440,442)});console.log(await mt());
await run('vuốt ngược',()=>swipe(90,320,440,440));console.log(await mt());
const mdb=await p.locator('#md').boundingBox();
await run('sang lịch âm',async()=>{await p.touchscreen.tap(mdb.x+100,mdb.y+20);await p.waitForTimeout(900)});console.log(await mt(),await p.evaluate(()=>document.documentElement.dataset.t));
await run('về lịch dương',async()=>{await p.touchscreen.tap(mdb.x+40,mdb.y+20);await p.waitForTimeout(900)});console.log(await mt(),await p.evaluate(()=>document.documentElement.dataset.t));
await run('bấm đổi liên tục',async()=>{for(let i=0;i<5;i++){await p.touchscreen.tap(mdb.x+75,mdb.y+20);await p.waitForTimeout(140)}await p.waitForTimeout(1500)});console.log(await mt(),await p.evaluate(()=>[document.documentElement.dataset.t,document.documentElement.dataset.vt,document.querySelector('#md').getAttribute('aria-checked')].join()));
await p.touchscreen.tap(mdb.x+40,mdb.y+20);await p.waitForTimeout(1800);
await run('đổi mùa khi vuốt',()=>swipe(90,320,440,440));await p.waitForTimeout(900);console.log(await mt(),await p.evaluate(()=>document.documentElement.dataset.t));
// chạm đúng lúc đang chuyển màu
await p.evaluate(()=>vigoDay(Core.jdn(10,4,2027)));await p.waitForTimeout(1500);await swipe(320,90,440,442);for(let i=0;i<60&&!(await p.evaluate(()=>document.querySelectorAll('.bk')[1].getAnimations().length));i++)await p.waitForTimeout(15);console.log('đang chuyển màu:',await p.evaluate(()=>document.querySelectorAll('.bk')[1].getAnimations().length>0));await swipe(320,90,440,442);await p.waitForTimeout(1300);console.log('vuốt tiếp ->',await mt());
await p.evaluate(()=>vigoDay(Core.jdn(10,7,2027)));await p.waitForTimeout(1500);await swipe(320,90,440,442);for(let i=0;i<60&&!(await p.evaluate(()=>document.querySelectorAll('.bk')[1].getAnimations().length));i++)await p.waitForTimeout(15);await p.touchscreen.tap(196+82-40,790);await p.waitForTimeout(1200);console.log('bấm menu lúc chuyển màu -> trang',await p.evaluate(()=>[...document.querySelectorAll('.pg')].findIndex(x=>x.classList.contains('on'))));await p.evaluate(()=>vigoDay(Core.jdn(6,3,2027)));await p.waitForTimeout(1500);
const g=await p.locator('#gl').boundingBox();await run('kéo thấu kính',()=>swipe(g.x+30,g.x+30+(g.x<180?160:-160),g.y+38,g.y>480?380:560,1));console.log(await mt());
await p.touchscreen.tap(60,50);await p.waitForTimeout(900);await p.screenshot({path:'/tmp/z3.png',scale:'css'});
await swipe(196,196,500,700);await p.waitForTimeout(800);console.log('sheet',await p.evaluate(()=>getComputedStyle(document.querySelector('#sh')).visibility));
await p.evaluate(()=>vigoDay(Core.jdn(6,2,2027)));await p.waitForTimeout(900);console.log(await mt());
for(const w of [360,430]){await p.setViewportSize({width:w,height:780});await p.waitForTimeout(500);console.log(w,'tràn ngang',await p.evaluate(()=>[...document.querySelectorAll('.pg')].map(e=>e.scrollWidth-e.clientWidth)));await p.screenshot({path:`/tmp/w${w}.png`,scale:'css'})}
await b.close()})()
