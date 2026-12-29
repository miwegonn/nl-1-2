/* ถามรหัสครั้งเดียวต่อเครื่อง แล้วถอดรหัส data.bin ในเบราว์เซอร์ */
(async()=>{
const K='nl12:key',N=1000000,b64=u=>btoa(String.fromCharCode(...u)),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const app=document.getElementById('app'),nav=document.querySelector('.top nav');nav.style.visibility='hidden';
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const file=fetch('data.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Uint8Array(b));file.catch(()=>{});
const imp=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
async function open_(raw){
  const d=await file,p=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(16,28)},await imp(raw),d.slice(28));
  const t=await new Response(new Blob([p]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  app.innerHTML='<p class="load">กำลังโหลดข้อสอบ…</p>';
  const s=document.createElement('script');s.textContent=t;document.body.appendChild(s);
  const a=document.createElement('script');a.src='app.js';a.onload=()=>import('./sync.js').catch(()=>{});document.body.appendChild(a);nav.style.visibility='';
}
const saved=get(K);
if(saved){try{await open_(un(saved));return}catch(e){}}
app.innerHTML='<form class="gate"><h1>NL1</h1><label for="pin">รหัสผ่าน</label><input id="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="20"><button class="b y" type="submit">เข้าเว็บ</button><p class="msg" role="status">ใส่ครั้งเดียวต่อเครื่อง</p></form>';
const f=app.querySelector('form'),i=f.querySelector('input'),m=f.querySelector('.msg'),b=f.querySelector('button');i.focus();
f.onsubmit=async e=>{
  e.preventDefault();if(!i.value.trim())return;b.disabled=true;m.className='msg';m.textContent='กำลังเปิด…';
  let d;try{d=await file}catch(x){m.className='msg err';m.textContent='โหลดข้อมูลไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง';b.disabled=false;return}
  try{
    const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(i.value.trim()),'PBKDF2',false,['deriveBits']);
    const raw=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:d.slice(0,16),iterations:N},k,256));
    await open_(raw);put(K,b64(raw));
  }catch(x){m.className='msg err';m.textContent='รหัสไม่ถูกต้อง';b.disabled=false;i.value='';i.focus()}
};
})();
