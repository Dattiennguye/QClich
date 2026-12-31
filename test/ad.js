// Màn mở giữ logo chờ quảng cáo rồi chạy tiếp
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:393,height:800}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.L=[];window.VigoLich=new Proxy({},{get:(t,k)=>(...a)=>{L.push(k);return k==='load'?'':k==='adHold'||k==='canNotify'?true:0}})});await p.goto('file:///home/claude/vigo-lich-b/app/assets/index.html');
await p.waitForTimeout(2600);console.log('giữ logo',await p.evaluate(()=>L.filter(x=>x==='adGo').length===1&&!!document.querySelector('#it h2')));await p.screenshot({path:'/tmp/ad1.png'});await p.evaluate(()=>vigoAdDone());await p.waitForTimeout(900);
console.log('chạy tiếp',await p.evaluate(()=>!document.querySelector('#it')&&getComputedStyle(document.querySelector('#nav')).opacity==='1'));await p.screenshot({path:'/tmp/ad2.png'});await b.close()})()
