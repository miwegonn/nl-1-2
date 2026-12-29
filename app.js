/* NL 1+2: ข้อมูลอยู่ใน data/*.js, ความคืบหน้าเก็บในเครื่อง และซิงก์ด้วย db ของ artifact ถ้ามี */
{
const $=(s,r=document)=>r.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/==(.+?)==/g,'<mark>$1</mark>');
const CATS=window.CATS||[],SUM=window.SUMMARY||{},Q=window.QS||[];
if(window.IMG)for(const q of Q)if(q.img)q.img=window.IMG[q.img.slice(4)]||q.img;
const QM=Object.fromEntries(Q.map(q=>[q.id,q])),CM=Object.fromEntries(CATS.map(c=>[c.id,c]));
const TASK={dx:'วินิจฉัย',lab:'ส่งตรวจ',tx:'รักษา',mech:'กลไก',prog:'พยากรณ์/ปัจจัยเสี่ยง',gen:'หลักการทั่วไป'};
const L='ABCDEFGH';
/* ---------- เก็บความคืบหน้า ---------- */
const KEY='nl12:v1';let S={a:{},b:{},run:null};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const local=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let sinks=[];const save=()=>{local();for(const f of sinks)f()};
// รวมความคืบหน้าจากเครื่องอื่น: ข้อเดียวกันใช้คำตอบล่าสุด, b[id]=เวลาที่บันทึก (ติดลบ = เอาออกแล้ว)
const merge=v=>{let n=0;for(const k in v.a||{})if(Array.isArray(v.a[k])&&(!S.a[k]||v.a[k][3]>S.a[k][3])){S.a[k]=[...v.a[k]];n++}
  for(const k in v.b||{})if(Math.abs(v.b[k])>Math.abs(S.b[k]||0)){S.b[k]=v.b[k];n++}
  // ชุดที่ทำค้าง: ใช้ของเครื่องที่แตะล่าสุด แต่ไม่สลับชุดระหว่างกำลังทำอยู่
  if(v.r&&v.r.ids&&(v.r.u||0)>((S.run||{}).u||0)&&location.hash!=='#go'){S.run=v.r;n++}if(n)local();return n};
const atHome=()=>/^#?(home)?$/.test(location.hash);
window.NL={merge,data:()=>({a:S.a,b:S.b,r:S.run}),onSave:f=>sinks.push(f),clear(){S={a:{},b:{},run:null};local()},refresh(){if(atHome())route()},count:()=>Object.keys(S.a).length,paint:null};
// a[id]=[ถูก,ผิด,ล่าสุดถูกไหม,เวลา,ตัวเลือกล่าสุด]
const mark=(q,i)=>{const r=S.a[q.id]||[0,0,0,0,0],ok=i===q.a;S.a[q.id]=[r[0]+(ok?1:0),r[1]+(ok?0:1),ok?1:0,Date.now(),i];save();return ok};
const st=id=>S.a[id];
const stat=qs=>{let d=0,ok=0;for(const q of qs){const r=st(q.id);if(r){d++;ok+=r[2]}}return{n:qs.length,d,ok,no:d-ok}};
const stars=()=>Q.filter(q=>S.b[q.id]>0);
const byCat=c=>Q.filter(q=>q.c===c);
const due=()=>Q.filter(q=>{const r=st(q.id);return r&&!r[2]});
(async()=>{try{const c=window.claude;if(!c||!c.use)return;const[db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;
  const id=await user.id();if(!id)return;const d=db.doc('data/users/'+id+'/main');const s=await d.get();
  if(s.exists)merge(s.data());else if(s.metadata&&s.metadata.fromCache)return;
  let tm=0;const put=()=>d.set({...NL.data(),t:Date.now()}).catch(()=>{});sinks.push(()=>{clearTimeout(tm);tm=setTimeout(put,2500)});put();NL.refresh()}catch(e){}})();
/* ---------- หน้าแรก ---------- */
const TOS=CATS.reduce((a,c)=>a+c.tos,0);
const SH={gen:'กฎหมาย สถิติ',er:'ฉุกเฉิน',id:'ติดเชื้อ',heme:'เลือด มะเร็ง',endo:'ต่อมไร้ท่อ',psy:'จิตเวช',neuro:'ประสาท',eye:'ตา',ent:'หู คอ จมูก',cvs:'หัวใจ',resp:'หายใจ',gi:'ทางเดินอาหาร',skin:'ผิวหนัง',msk:'กระดูกและข้อ',gu:'ไต นรีเวช',ob:'สูติ',ped:'เด็ก พัฒนาการ'};
function home(){
  const a=stat(Q),rows=CATS.map(c=>{const s=stat(byCat(c.id));return`<a href="#exam-${c.id}" aria-label="${esc(c.name)} ตอบถูก ${s.ok} จาก ${s.n} ข้อ"><span>${SH[c.id]||esc(c.name)}</span><small>${s.ok}/${s.n}</small><i><b style="width:${s.n?s.ok/s.n*100:0}%"></b></i></a>`}).join('');
  const now=new Date(),d0=new Date(2027,0,4),w=Math.floor((new Date(now.getFullYear(),now.getMonth(),now.getDate())-d0)/6048e5);
  const left=Math.ceil((new Date(2027,4,1)-now)/864e5),last=S.run&&S.run.ids&&S.run.i<S.run.ids.length;
  const nd=due().length;
  app.innerHTML=`<section class="hero"><div class="w"><div><h1>NL1</h1><p>${left>0?`เหลือ ${left} วันถึงรอบ 1 พ.ค. 2570 · `:''}ข้อสอบเก่า ${Q.length.toLocaleString()} ข้อพร้อมเฉลย และสรุปทุกระบบตามตารางข้อสอบของ ศรว.</p>
  <div class="act">${last?`<a class="b y" href="#go">ทำต่อข้อ ${S.run.i+1}/${S.run.ids.length}</a>`:`<button class="b y" data-start="new20">เริ่ม 20 ข้อวันนี้</button>`}<a class="b g" href="#read">อ่านสรุป</a>${nd?`<a class="b g" href="#redo">ทำซ้ำข้อที่ผิด ${nd} ข้อ</a>`:''}</div><div id="acct"></div></div>
  <div class="sheet"><h2>ตอบถูกแล้วกี่ข้อ <span>${a.ok.toLocaleString()} จาก ${a.n.toLocaleString()} ข้อ</span></h2><div class="pgs">${rows}</div></div></div></section>
  <div class="w pad"><h2>แผนอ่าน 17 สัปดาห์</h2><div class="wk">${(window.WEEKS||[]).map((x,i)=>`<a href="${x.c?'#read-'+x.c:'#mock'}" class="${i===Math.max(0,w)?'now':''}"><small>สัปดาห์ ${i+1} · ${x.d}</small><b>${esc(x.t)}</b></a>`).join('')}</div>
  <h2 class="sec">ทุกระบบ</h2><div class="sys">${CATS.map(c=>{const s=stat(byCat(c.id));return`<div><span><b>${esc(c.name)}</b><small>สนามจริง ${c.tos} ข้อ · คลัง ${s.n} ข้อ${s.d?` · ถูก ${s.ok}/${s.d}`:''}</small></span><span class="r"><a class="b" href="#read-${c.id}">สรุป</a><a class="b p" href="#exam-${c.id}">ทำข้อสอบ</a></span></div>`}).join('')}</div>
  <p class="sec" style="color:var(--ink2);font-size:14.5px;max-width:46em">${esc(window.ABOUT||'')}</p></div>`;
  if(NL.paint)NL.paint();
  const n=$('.wk .now');if(n)n.parentNode.scrollLeft=n.offsetLeft-n.parentNode.offsetLeft-16;
}
/* ---------- สรุป ---------- */
let hy=false;
const chips=(c,base)=>`<div class="cats">${CATS.map(x=>`<a class="chip ${x.id===c?'on':''}" href="#${base}-${x.id}">${esc(x.name)}</a>`).join('')}</div>`;
function read(c,open){
  c=CM[c]?c:CATS[0].id;const T=SUM[c]||[];
  const cnt={};for(const q of byCat(c))cnt[q.t]=(cnt[q.t]||0)+1;
  document.body.classList.toggle('hy',hy);
  app.innerHTML=`<div class="w pad"><h1>${esc(CM[c].name)}</h1>${chips(c,'read')}
  <div class="tools"><input type="search" id="sq" placeholder="ค้นหาในสรุปทุกระบบ" aria-label="ค้นหาในสรุป"><button class="b" id="hy" aria-pressed="${hy}">${hy?'แสดงทั้งหมด':'เฉพาะจุดออกสอบ'}</button><a class="b p" href="#exam-${c}">ทำข้อสอบระบบนี้</a></div>
  <p class="lg"><span>🔥 ออกบ่อย</span><span>🧠 วิธีจำ</span><span><mark>จุดที่ใช้ตอบ</mark></span></p><div id="tl">${T.length?T.map(t=>topic(c,t,cnt[t.id],t.id===open)).join(''):'<p>ยังไม่มีสรุปของระบบนี้</p>'}</div></div>`;
  $('#hy').onclick=()=>{hy=!hy;const o=[...document.querySelectorAll('.tp[open]')].map(x=>x.dataset.t);read(c);o.forEach(t=>{const e=$(`.tp[data-t="${t}"]`);if(e)e.open=true})};
  $('#sq').oninput=e=>{const v=e.target.value.trim().toLowerCase();if(v.length<2){$('#tl').innerHTML=T.map(t=>topic(c,t,cnt[t.id])).join('');return}
    const r=[];for(const x of CATS)for(const t of SUM[x.id]||[])if((t.title+' '+t.html.replace(/<[^>]+>/g,' ')).toLowerCase().includes(v))r.push(topic(x.id,t,0,false,x.name));
    $('#tl').innerHTML=r.length?r.slice(0,40).join(''):`<p>ไม่พบ “${esc(e.target.value)}” ในสรุป</p>`};
  const on=$('.chip.on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-16;
  if(open){const e=$(`.tp[data-t="${open}"]`);if(e)e.scrollIntoView()}
}
const topic=(c,t,n,o,cn)=>`<details class="tp" data-t="${t.id}" ${o?'open':''}><summary>${esc(t.title)}${n?`<small>ข้อสอบเก่า ${n} ข้อ</small>`:cn?`<small>${esc(cn)}</small>`:''}</summary><div class="md">${t.html}${n?`<p class="k"><button class="b" data-start="t:${c}:${t.id}">ทำข้อสอบเรื่องนี้ ${n} ข้อ</button></p>`:''}</div></details>`;
/* ---------- เลือกข้อสอบ ---------- */
function exam(c){
  if(!CM[c]){
    const ss={};for(const q of Q)for(const r of q.r||[])ss[r]=(ss[r]||0)+1;
    const mo=['Jan','Apr','July','Sep','Oct'],k=Object.keys(ss).sort((a,b)=>{const[x,y]=a.split(' '),[u,v]=b.split(' ');return v-y||mo.indexOf(u)-mo.indexOf(x)});
    const hot=Q.filter(q=>(q.r||[]).length>1).length;
    app.innerHTML=`<div class="w pad"><h1>ข้อสอบเก่า</h1><div class="act"><button class="b y" data-start="hot">ข้อที่ออกซ้ำ ${hot} ข้อ</button><button class="b" data-start="new20">สุ่ม 20 ข้อที่ยังไม่เคยทำ</button><button class="b" data-start="er">ภาวะฉุกเฉิน</button><button class="b" data-start="tx">เน้นการรักษา</button>${stars().length?`<button class="b" data-start="bm">ข้อที่บันทึกไว้ ${stars().length} ข้อ</button>`:''}</div>
    <h2 class="sec">ค้นหาข้อสอบ</h2><div class="tools"><input type="search" id="qq" placeholder="เช่น pheochromocytoma, DKA" aria-label="ค้นหาข้อสอบ"></div><div id="qr"></div>
    <h2 class="sec">เลือกตามระบบ</h2><div class="opt" style="margin-top:14px">${CATS.map(x=>`<a class="chip" href="#exam-${x.id}">${esc(x.name)} (${byCat(x.id).length})</a>`).join('')}</div>
    <h2 class="sec">เลือกตามรอบสอบ</h2><div class="opt" style="margin-top:14px">${k.map(r=>`<button class="chip" data-start="r:${r}">${r} (${ss[r]})</button>`).join('')}</div></div>`;
    $('#qq').oninput=e=>{const v=e.target.value.trim().toLowerCase();const r=v.length<2?[]:Q.filter(q=>(q.s+' '+q.o.join(' ')).toLowerCase().includes(v));
      $('#qr').innerHTML=v.length<2?'':r.length?`<p>พบ ${r.length} ข้อ <button class="b" data-ids="${r.map(q=>q.id).join(' ')}">ทำทั้งหมด</button></p>`:'<p>ไม่พบข้อที่ตรงกับคำค้น</p>'};
    return}
  const qs=byCat(c),s=stat(qs),T=SUM[c]||[],cnt={};for(const q of qs)cnt[q.t]=(cnt[q.t]||0)+1;
  app.innerHTML=`<div class="w pad"><h1>ข้อสอบ ${esc(CM[c].name)}</h1>${chips(c,'exam')}<div class="card2">ทำแล้ว ${s.d} จาก ${s.n} ข้อ ตอบถูก ${s.ok} ข้อ</div>
  <div class="act"><button class="b y" data-start="cn:${c}">${s.d&&s.d<s.n?'ทำข้อที่ยังไม่เคยทำ':'เริ่มทำทั้งหมด'}</button><button class="b" data-start="c:${c}">ทำใหม่ตั้งแต่ต้น</button>${s.no?`<button class="b" data-start="cw:${c}">เฉพาะข้อที่ผิด ${s.no} ข้อ</button>`:''}<a class="b" href="#read-${c}">อ่านสรุปก่อน</a></div>
  <h2 class="sec">เลือกตามหัวข้อ</h2><div class="sys" style="display:block">${T.filter(t=>cnt[t.id]).map(t=>{const x=stat(qs.filter(q=>q.t===t.id));return`<div><span><b>${esc(t.title)}</b><small>${x.n} ข้อ${x.d?` · ถูก ${x.ok}/${x.d}`:''}</small></span><button class="b" data-start="t:${c}:${t.id}">ทำ</button></div>`}).join('')}</div></div>`;
  const on=$('.chip.on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-16;
}
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function pick(k){const[p,x,y]=k.split(':');
  if(k==='new20'){const n=shuf(Q.filter(q=>!st(q.id)));return[(n.length?n:shuf(Q)).slice(0,20),'20 ข้อวันนี้']}
  if(k==='hot')return[shuf(Q.filter(q=>(q.r||[]).length>1)).sort((a,b)=>b.r.length-a.r.length),'ข้อที่ออกซ้ำ'];
  if(k==='er')return[shuf(Q.filter(q=>q.er)),'ภาวะฉุกเฉิน'];if(k==='tx')return[shuf(Q.filter(q=>q.k==='tx')),'การรักษา'];
  if(k==='bm')return[Q.filter(q=>S.b[q.id]>0),'ข้อที่บันทึกไว้'];if(k==='wrong')return[shuf(due()),'ทำซ้ำข้อที่ผิด'];
  if(p==='r')return[Q.filter(q=>(q.r||[]).includes(x)),'รอบ '+x];
  if(p==='c')return[byCat(x),CM[x].name];if(p==='cn'){const n=byCat(x).filter(q=>!st(q.id));return[n.length?n:byCat(x),CM[x].name]}
  if(p==='cw')return[byCat(x).filter(q=>st(q.id)&&!st(q.id)[2]),CM[x].name+' ข้อที่ผิด'];
  if(p==='t')return[Q.filter(q=>q.c===x&&q.t===y),((SUM[x]||[]).find(t=>t.id===y)||{}).title||''];return[[],'']}
function start(ids,title,mock){if(!ids.length)return;S.run={ids,title,i:0,p:{},mock:mock?1:0,t0:Date.now(),u:Date.now()};save();if(location.hash==='#go')quiz();else location.hash='go'}
/* ---------- ทำข้อสอบ ---------- */
const tp=q=>{const t=(SUM[q.c]||[]).find(t=>t.id===q.t);return t?`<details class="tp in"><summary>สรุปเรื่อง ${esc(t.title)}</summary><div class="md">${t.html}</div></details>`:''};
function quiz(){
  const R=S.run;if(!R||!R.ids){location.hash='exam';return}R.ids=R.ids.filter(i=>QM[i]);
  if(R.i>=R.ids.length)return result();
  const q=QM[R.ids[R.i]],p=R.p[q.id],shown=!R.mock&&p!==undefined||R.done;
  app.innerHTML=`<div class="q"><div class="qh"><span>${esc(R.title)}</span><span style="margin-left:auto">${R.i+1}/${R.ids.length}</span>${R.mock&&!R.done?`<span id="clk"></span>`:''}<span class="pg"><i style="width:${(R.i+1)/R.ids.length*100}%"></i></span>
  ${R.mock&&!R.done?'':`<span class="tag">${esc(CM[q.c].name)}</span><span class="tag">${TASK[q.k]||''}</span>${(q.r||[]).length?`<span class="tag ${q.r.length>1?'hot':''}">${q.r.length>1?`ออก ${q.r.length} รอบ: `:''}${q.r.join(', ')}</span>`:''}`}</div>
  <div class="stem">${esc(q.s)}</div>${q.img?`<img class="qi" src="${q.img}" alt="ภาพประกอบโจทย์" data-z>`:''}
  <div class="op">${q.o.map((o,i)=>`<button data-o="${i}" ${shown?'disabled':''} class="${shown?(i===q.a?'ok':i===p?'no':''):(i===p?'sel':'')}"><i>${L[i]}</i><span>${esc(o)}</span></button>`).join('')}</div>
  ${shown?`<div class="ex" aria-live="polite"><h3>${p===undefined?'ไม่ได้ตอบ เฉลย '+L[q.a]:p===q.a?'ถูกต้อง':'เฉลย '+L[q.a]}. ${esc(q.o[q.a])}</h3><p>${inl(q.e||'')}</p>${q.n?`<p class="note">${inl(q.n)}</p>`:''}<p class="src">${q.v?'ตรงกับที่ครูวงในคลิป':'เฉลยโดย Claude ยังไม่ได้เทียบกับครู'}</p>${tp(q)}</div>`:''}
  </div><div class="foot"><div><button class="b s" data-a="prev" aria-label="ข้อก่อนหน้า" ${R.i?'':'disabled'}>←</button><button class="b s" data-a="bm" aria-pressed="${!!S.b[q.id]>0}" aria-label="บันทึกข้อนี้" style="${S.b[q.id]>0?'background:var(--yel);color:#14172b':''}">★</button><button class="b ${shown||p!==undefined?'p':''}" data-a="next">${R.i+1<R.ids.length?(shown||p!==undefined?'ข้อถัดไป':'ข้ามข้อนี้'):R.mock&&!R.done?'ส่งคำตอบ':'ดูผล'}</button></div></div>`;
  clock();
}
let ck=0;function clock(){clearInterval(ck);const e=$('#clk');if(!e)return;const f=()=>{const s=(Date.now()-S.run.t0)/1000|0,x=$('#clk');if(!x)return clearInterval(ck);x.textContent=`${s/3600|0}:${String((s/60|0)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};f();ck=setInterval(f,1000)}
function answer(i){const R=S.run,q=QM[R.ids[R.i]];if(R.done||(!R.mock&&R.p[q.id]!==undefined))return;R.p[q.id]=i;R.u=Date.now();if(!R.mock)mark(q,i);else save();const y=scrollY;quiz();scrollTo(0,y);if(!R.mock){const e=$('.ex');if(e&&e.getBoundingClientRect().top>innerHeight-140)e.scrollIntoView({block:'center',behavior:'smooth'})}}
function move(d){const R=S.run;if(d>0&&R.i+1>=R.ids.length&&R.mock&&!R.done){for(const id of R.ids)if(R.p[id]!==undefined)mark(QM[id],R.p[id]);R.done=1;R.t1=Date.now()}R.i=Math.max(0,R.i+d);R.u=Date.now();save();quiz();scrollTo(0,0)}
function result(){const R=S.run,qs=R.ids.map(i=>QM[i]),ok=qs.filter(q=>R.p[q.id]===q.a).length,g={};
  for(const q of qs){const x=g[q.c]=g[q.c]||[0,0];x[1]++;if(R.p[q.id]===q.a)x[0]++}
  const wr=qs.filter(q=>R.p[q.id]!==undefined&&R.p[q.id]!==q.a);
  app.innerHTML=`<div class="q"><h1>${esc(R.title)}</h1><p class="big">${Math.round(ok/qs.length*100)}%</p><p>ถูก ${ok} จาก ${qs.length} ข้อ${R.mock&&R.t1?` ใช้เวลา ${Math.round((R.t1-R.t0)/6e4)} นาที`:''}</p>
  <div class="act">${wr.length?`<button class="b y" data-ids="${wr.map(q=>q.id).join(' ')}">ทำข้อที่ผิดอีกครั้ง ${wr.length} ข้อ</button>`:''}<a class="b" href="#exam">เลือกชุดใหม่</a></div>
  <h2 class="sec">แตะเลขข้อเพื่อดูเฉลย</h2><div class="grid">${qs.map((q,i)=>`<button data-j="${i}" class="${R.p[q.id]===undefined?'':R.p[q.id]===q.a?'ok':'no'}">${i+1}</button>`).join('')}</div>
  ${Object.keys(g).length>1?`<h2 class="sec">แยกตามระบบ</h2><div class="sys" style="display:block">${CATS.filter(c=>g[c.id]).map(c=>`<div><b>${esc(c.name)}</b><span>${g[c.id][0]}/${g[c.id][1]}</span><span class="bar"><i style="width:${g[c.id][0]/g[c.id][1]*100}%"></i></span></div>`).join('')}</div>`:''}</div>`}
/* ---------- mock / ทำซ้ำ ---------- */
function mockIds(n){const out=[],u=new Set();for(const c of [...CATS].sort((a,b)=>a.tos-b.tos)){const k=Math.max(1,Math.round(c.tos/TOS*n)),p=(c.id==='er'?Q.filter(q=>q.er):byCat(c.id)).filter(q=>!u.has(q.id)),x=shuf(p.filter(q=>!st(q.id))).concat(shuf(p.filter(q=>st(q.id)))).slice(0,k);x.forEach(q=>u.add(q.id));out.push(...x)}return shuf(out).slice(0,n).map(q=>q.id)}
function mock(){app.innerHTML=`<div class="w pad"><h1>Mock ตามสัดส่วนข้อสอบจริง</h1><p style="max-width:40em">สุ่มข้อจากทุกระบบตามตารางข้อสอบของ ศรว. ระหว่างทำจะไม่เฉลย และดูผลแยกระบบตอนส่ง ศรว. ยังไม่ประกาศเวลาสอบ จึงจับเวลาแบบนับขึ้น</p><div class="act"><button class="b" data-mock="50">50 ข้อ</button><button class="b" data-mock="100">100 ข้อ</button><button class="b y" data-mock="250">250 ข้อ เท่าสนามจริง</button></div>
  <table style="max-width:560px;margin-top:28px"><thead><tr><th>ระบบ</th><th>ข้อในสนามจริง</th></tr></thead><tbody>${CATS.map(c=>`<tr><td>${esc(c.name)}</td><td>${c.tos}</td></tr>`).join('')}</tbody></table></div>`}
function redo(){const w=due(),g={};for(const q of w)g[q.c]=(g[q.c]||0)+1;
  app.innerHTML=`<div class="w pad"><h1>ข้อที่ต้องทำซ้ำ</h1>${w.length?`<p>มี ${w.length} ข้อที่ตอบผิดครั้งล่าสุด ข้อที่ตอบถูกแล้วจะหายไปจากรายการนี้</p><div class="act"><button class="b y" data-start="wrong">ทำทั้งหมด</button></div><div class="sys" style="display:block">${CATS.filter(c=>g[c.id]).map(c=>`<div><b>${esc(c.name)}</b><button class="b" data-start="cw:${c.id}">ทำ ${g[c.id]} ข้อ</button></div>`).join('')}</div>`:'<p>ยังไม่มีข้อที่ผิด เริ่มทำข้อสอบแล้วข้อที่พลาดจะมารวมอยู่ที่นี่</p><div class="act"><a class="b p" href="#exam">ไปทำข้อสอบ</a></div>'}</div>`}
/* ---------- เหตุการณ์ ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-start],[data-ids],[data-o],[data-a],[data-j],[data-mock],[data-z]');if(e.target.closest('#lb')){$('#lb').hidden=true;return}if(!b)return;const d=b.dataset;
  if(d.start){const[q,t]=pick(d.start);start(q.map(x=>x.id),t)}else if(d.ids)start(d.ids.split(' '),'ชุดที่เลือก');else if(d.o)answer(+d.o);
  else if(d.mock)start(mockIds(+d.mock),`Mock ${d.mock} ข้อ`,1);else if(d.j){S.run.i=+d.j;S.run.done=1;quiz();scrollTo(0,0)}
  else if('z'in d){$('#lb').innerHTML=`<img src="${b.getAttribute('src')}" alt="">`;$('#lb').hidden=false}
  else if(d.a==='bm'){const id=S.run.ids[S.run.i];S.b[id]=S.b[id]>0?-Date.now():Date.now();save();const y=scrollY;quiz();scrollTo(0,y)}else if(d.a)move(d.a==='next'?1:-1)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#lb').hidden=true;if(!location.hash.startsWith('#go')||/INPUT|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k==='arrowright')move(1);else if(k==='arrowleft')move(-1);else{const i='abcde'.indexOf(k)>=0?'abcde'.indexOf(k):+k-1,b=$(`[data-o="${i}"]`);if(b)b.click()}});
function route(){const[p,c,t]=(location.hash.slice(1)||'home').split('-');clearInterval(ck);if(p!=='read')document.body.classList.remove('hy');
  ({home,read:()=>read(c,t),exam:()=>exam(c),mock,redo,go:quiz}[p]||home)();
  document.querySelectorAll('.top nav a').forEach(a=>{const o=a.dataset.n===p||(p==='go'&&a.dataset.n==='exam');a.classList.toggle('on',o);o?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});if(!t)scrollTo(0,0)}
addEventListener('hashchange',route);route();
}
