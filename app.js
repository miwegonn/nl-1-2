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
/* Pro-Trick: กล่องสรุปของอาจารย์ในคลิป เรียบเรียงใหม่ */
const TR=window.TRICK||{},trk=(c,t)=>(TR[c]||{})[t]||[];
const trow=s=>inl(s).replace(/^([^:=<;,]{1,44}?)(:| =)(?= )/,'<b>$1</b>$2');
const tbox=b=>`<div class="tk"><h5><span>Pro-Trick</span>${esc(b[0])}</h5><ul>${b[1].map(x=>`<li class="k">${trow(x)}</li>`).join('')}</ul></div>`;
const tset=(c,t)=>trk(c,t).map(tbox).join('');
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
// a[id]=[ถูก,ผิด,ล่าสุดถูกไหม,เวลา,ตัวเลือกล่าสุด(-1=ข้าม),รอบทบทวน(0,1; 2=แม่น),วันครบกำหนด,ทบทวนแล้ววันนี้,สถานะก่อนข้าม]
// ผิดหรือข้าม = ยังไม่แม่น: กลับมาวันถัดไป ถูกแล้วรออีก 7 วัน ถูกอีกครั้งถือว่าแม่น; ทำก่อนกำหนดไม่นับรอบ
const rv=r=>!r?null:r.length<6?(r[2]?null:[0,dayOf(r[3])+1]):r[5]===2?null:[r[5],r[6]];
const mark=(q,i)=>{const D=today(),r=S.a[q.id]||[0,0,0,0,0],same=r[3]>0&&dayOf(r[3])===D,ok=i===q.a;let v=rv(S.a[q.id]);
  if(r[4]===-1&&same){const x=r[8]||0,s=Math.round(x/1e4)-1;v=x?[s,x-(s+1)*1e4]:null}
  const p=v,was=!!v&&v[1]<=D;if(!ok)v=[0,D+1];else if(was)v=v[0]?null:[1,D+7];
  S.a[q.id]=[r[0]+(ok?1:0),r[1]+(!ok&&i>=0?1:0),ok?1:0,Date.now(),i,v?v[0]:2,v?v[1]:0,was||(same&&r[7])?1:0,i<0&&p?(p[0]+1)*1e4+p[1]:0];save();return ok};
const st=id=>S.a[id];
const stat=qs=>{let d=0,ok=0;for(const q of qs){const r=st(q.id);if(r){d++;ok+=r[2]}}return{n:qs.length,d,ok,no:d-ok}};
const stars=()=>Q.filter(q=>S.b[q.id]>0);
const byCat=c=>Q.filter(q=>q.c===c);
const due=()=>Q.filter(q=>rv(st(q.id)));
// ทบทวนวันละไม่เกิน RMAX ข้อ ที่ค้างนานสุดก่อน
const RMAX=15,ready=()=>due().filter(q=>rv(st(q.id))[1]<=today()).sort((a,b)=>rv(st(a.id))[1]-rv(st(b.id))[1]);
const rdone=()=>{const D=today();return Q.filter(q=>{const r=st(q.id);return r&&r[7]&&dayOf(r[3])===D}).length};
const review=()=>ready().slice(0,Math.max(0,RMAX-rdone()));
(async()=>{try{const c=window.claude;if(!c||!c.use)return;const[db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;
  const id=await user.id();if(!id)return;const d=db.doc('data/users/'+id+'/main');const s=await d.get();
  if(s.exists)merge(s.data());else if(s.metadata&&s.metadata.fromCache)return;
  let tm=0;const put=()=>d.set({...NL.data(),t:Date.now()}).catch(()=>{});sinks.push(()=>{clearTimeout(tm);tm=setTimeout(put,2500)});put();NL.refresh()}catch(e){}})();
/* ---------- แผนรายวัน: PLAN[วัน]=[[ระบบ,หัวข้อ,นาทีอ่าน(0=อ่านไปแล้ววันก่อน),[ข้อสอบ]]] ---------- */
const PLAN=window.PLAN||[],P0=[2026,11,30],WD=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'],MO=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const dayAt=i=>new Date(P0[0],P0[1],P0[2]+i),dm=i=>{const d=dayAt(i);return d.getDate()+' '+MO[d.getMonth()]},dl=i=>WD[dayAt(i).getDay()]+' '+dm(i);
const dayOf=t=>{const n=new Date(t);return Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(...P0))/864e5)},today=()=>dayOf(Date.now());
const RK=(c,t)=>'r:'+c+'-'+t,isRead=(c,t)=>S.b[RK(c,t)]>0,TT=(c,t)=>((SUM[c]||[]).find(x=>x.id===t)||{}).title||t;
const left=x=>x[3].filter(i=>QM[i]&&!st(i)),needRead=x=>x[2]>0&&!isRead(x[0],x[1]),undone=x=>needRead(x)||left(x).length>0;
const load=xs=>{let r=0,q=0,m=0;for(const x of xs){if(needRead(x)){r++;m+=x[2]}const n=left(x).length;q+=n;m+=n*2}return{r,q,m}};
const ltxt=l=>[l.v?`ทบทวน ${l.v} ข้อ`:'',l.r?`อ่าน ${l.r} เรื่อง`:'',l.q?`ข้อสอบ ${l.q} ข้อ`:'',l.m?`ราว ${l.m} นาที`:''].filter(Boolean).join(' · ');
// งานถึงวันนี้ของหัวข้อหนึ่ง (รวมที่ทบมา)
const topicTodo=(c,t)=>{const o=[];PLAN.slice(0,Math.max(0,today())+1).forEach(d=>d.forEach(x=>{if(x[0]===c&&x[1]===t)o.push(...left(x))}));return o};
const planRow=(x,i,j)=>{const n=left(x).length,d=!undone(x),rd=isRead(x[0],x[1]);return`<li class="${d?'dn':''}"><div><b>${esc(TT(x[0],x[1]))}${x[2]?'':' (ต่อ)'}</b><small>${esc(SH[x[0]]||'')}</small></div><span class="r"><a class="b ${rd?'did':''}" href="#read-${x[0]}-${x[1]}">${rd?'อ่านแล้ว':x[2]?`อ่าน ${x[2]} นาที`:'สรุป'}</a><button class="b ${n?'':'did'}" data-start="pd:${i}:${j}">${n?`ทำ ${n} ข้อ`:`ครบ ${x[3].length} ข้อ`}</button></span></li>`};
const rowsOf=(i,only)=>PLAN[i].map((x,j)=>only&&!undone(x)?'':planRow(x,i,j)).join('');
const BL=()=>(window.WEEKS||[]).slice(11).map((w,k)=>({...w,i:PLAN.length+k*7,go:k===0?['#redo','ไปหน้าทำซ้ำ']:k===1?['tx','ทำข้อการรักษา']:k===2?['er','ทำข้อฉุกเฉิน']:['#mock','ไปหน้า Mock']}));
const blockAt=t=>BL().filter(b=>b.i<=t).pop();
const goBtn=(g,y)=>g[0][0]==='#'?`<a class="b ${y}" href="${g[0]}">${g[1]}</a>`:`<button class="b ${y}" data-start="${g[0]}">${g[1]}</button>`;
const backlog=t=>{const o=[];for(let i=0;i<Math.min(t,PLAN.length);i++)PLAN[i].forEach((x,j)=>{if(undone(x))o.push([x,i,j])});return o};
// เรื่องถัดไปที่ต้องทำ เรียงจากงานค้างเก่าสุด
const nextUp=()=>{const t=Math.max(0,today());for(let i=0;i<=Math.min(t,PLAN.length-1);i++)for(let j=0;j<PLAN[i].length;j++)if(undone(PLAN[i][j]))return[PLAN[i][j],i,j];return null};
const nextBtn=y=>{const v=review().length;if(v)return`<button class="b ${y}" data-start="rv">ทบทวน ${v} ข้อ</button>`;const n=nextUp();if(!n)return'';const[x,i,j]=n;return needRead(x)?`<a class="b ${y}" href="#read-${x[0]}-${x[1]}">อ่านเรื่องถัดไป</a>`:`<button class="b ${y}" data-start="pd:${i}:${j}">ทำข้อสอบเรื่องถัดไป</button>`};
function todayCard(){
  const t=today(),last=PLAN.length-1;if(!PLAN.length||t>last+42)return'';
  const bk=backlog(t),bl=bk.length?`<h3>ทบมาจากวันก่อน <span>${ltxt(load(bk.map(b=>b[0])))}</span></h3><ul class="pl">${bk.slice(0,6).map(b=>planRow(...b)).join('')}</ul>${bk.length>6?`<details class="more"><summary>อีก ${bk.length-6} เรื่องที่ค้าง</summary><ul class="pl">${bk.slice(6).map(b=>planRow(...b)).join('')}</ul></details>`:''}`:'';
  const rn=review().length,rd=rdone(),rb=rn||rd?`<div class="rv"><div><b>ทบทวนข้อที่ยังไม่แม่น</b><small>${rn?`${rd?`ทำแล้ว ${rd} ข้อ เหลือ`:'ที่เคยผิดหรือข้าม'} ${rn} ข้อ · ราว ${Math.ceil(rn*1.2)} นาที`:`วันนี้ทบทวนครบแล้ว ${rd} ข้อ`}</small></div>${rn?`<button class="b" data-start="rv">ทบทวน ${rn} ข้อ</button>`:'<span class="b did">ครบแล้ว</span>'}</div>`:'';
  const all='<p class="more"><a href="#plan">ดูตารางทุกวัน</a></p>';
  if(t>last){const b=blockAt(t);return`<div class="sheet day"><h2>${dl(t)} <span>${esc(b.t)}</span></h2><div class="act">${goBtn(b.go,'')}</div>${rb}${bl}${all}</div>`}
  const i=Math.max(0,t),l=load(PLAN[i]),ok=!l.q&&!l.r,tot=load([...bk.map(b=>b[0]),...PLAN[i]]);tot.v=rn;tot.m+=Math.ceil(rn*1.2);
  let h=`<div class="sheet day"><h2>${t<0?'เริ่มแผน':'วันนี้'} ${dl(i)} <span>${bl||rn?ltxt(tot):ok?'ครบแล้ว':ltxt(l)}</span></h2>${rb}${bl}${bl||rb?`<h3>${bl?'ของวันนี้':'เรื่องใหม่'} <span>${ok?'ครบแล้ว':ltxt(l)}</span></h3>`:''}<ul class="pl">${rowsOf(i)}</ul>`;
  if(ok&&!bk.length&&!rn){let k=i+1;while(k<=last&&!PLAN[k].some(undone))k++;if(k<=last)h+=`<details class="more"><summary>ทำล่วงหน้า ${dl(k)}</summary><ul class="pl">${rowsOf(k)}</ul></details>`}
  return h+all+'</div>'}
function plan(){
  const t=today(),wk=[];PLAN.forEach((d,i)=>{const m=dayAt(i).getDay()===1;if(!i||m)wk.push([]);wk[wk.length-1].push(i)});
  const op=new Set([...document.querySelectorAll('.wkd[open]')].map(e=>e.dataset.w)),first=!op.size;
  app.innerHTML=`<div class="w pad"><h1>ตารางรายวัน</h1><p style="max-width:42em;color:var(--ink2)">อ่านสรุปแล้วทำข้อสอบเรื่องเดียวกันในวันนั้น วันละราว 50 นาที คิดจากข้อละ 2 นาที งานที่ทำไม่ครบจะไปขึ้นที่หน้าแรกของวันถัดไปจนกว่าจะเสร็จ ส่วนข้อที่ผิดหรือข้ามจะกลับมาให้ทบทวนในวันถัดไป และอีกครั้งใน 7 วัน วันละไม่เกิน ${RMAX} ข้อ</p>
  ${wk.map((w,k)=>{const xs=w.flatMap(i=>PLAN[i]),l=load(xs),cur=w.includes(Math.max(0,t)),dn=w.filter(i=>!PLAN[i].some(undone)).length;return`<details class="tp wkd" data-w="${k}" ${(first?cur:op.has(''+k))?'open':''}><summary>${dm(w[0])} – ${dm(w[w.length-1])}<small>${dn===w.length?'ครบแล้ว':`เสร็จ ${dn}/${w.length} วัน`} · ${[...new Set(xs.map(x=>SH[x[0]]))].join(', ')}</small></summary>${w.map(i=>{const y=load(PLAN[i]),late=i<t&&(y.r||y.q);return`<section class="dy ${i===t?'now':''}"><h3>${dl(i)}${i===t?' วันนี้':''} <span class="${late?'late':''}">${y.r||y.q?(late?'ค้าง ':'')+ltxt(y):'ครบแล้ว'}</span></h3><ul class="pl">${rowsOf(i)}</ul></section>`}).join('')}</details>`}).join('')}
  <h2 class="sec">ช่วงทบทวน</h2><div class="sys" style="display:block">${BL().map(b=>`<div><span><b>${esc(b.t)}</b><small>${dm(b.i)} – ${dm(Math.min(b.i+6,PLAN.length+39))}</small></span>${goBtn(b.go,'')}</div>`).join('')}</div></div>`;
  if(first){const e=$('.dy.now');if(e)e.scrollIntoView()}
}
// ภาพรวม: แต่ละระบบอยู่ช่วงวันไหน แล้วต่อด้วยช่วงทบทวน
const segs=()=>{const m={},o=[];PLAN.forEach((d,i)=>d.forEach(x=>{if(!m[x[0]])o.push(m[x[0]]={c:x[0],a:i});m[x[0]].z=i}));
  return[...o.map(s=>({h:'#read-'+s.c,s:`${dm(s.a)} – ${dm(s.z)}`,t:SH[s.c],a:s.a,z:s.z})),...BL().map(b=>({h:'#plan',s:`${dm(b.i)} – ${dm(Math.min(b.i+6,PLAN.length+39))}`,t:b.t,a:b.i,z:b.i+6}))]};
/* ---------- หน้าแรก ---------- */
const TOS=CATS.reduce((a,c)=>a+c.tos,0);
const SH={gen:'กฎหมาย สถิติ',er:'ฉุกเฉิน',id:'ติดเชื้อ',heme:'เลือด มะเร็ง',endo:'ต่อมไร้ท่อ',psy:'จิตเวช',neuro:'ประสาท',eye:'ตา',ent:'หู คอ จมูก',cvs:'หัวใจ',resp:'หายใจ',gi:'ทางเดินอาหาร',skin:'ผิวหนัง',msk:'กระดูกและข้อ',gu:'ไต นรีเวช',ob:'สูติ',ped:'เด็ก พัฒนาการ'};
function home(){
  const a=stat(Q),rows=CATS.map(c=>{const s=stat(byCat(c.id));return`<a href="#exam-${c.id}" aria-label="${esc(c.name)} ตอบถูก ${s.ok} จาก ${s.n} ข้อ"><span>${SH[c.id]||esc(c.name)}</span><small>${s.ok}/${s.n}</small><i><b style="width:${s.n?s.ok/s.n*100:0}%"></b></i></a>`}).join('');
  const now=new Date(),t0=Math.max(0,today());
  const togo=Math.ceil((new Date(2027,4,1)-now)/864e5),last=S.run&&S.run.ids&&S.run.i<S.run.ids.length;
  const nd=due().length;
  app.innerHTML=`<section class="hero"><div class="w"><div><h1>NL1</h1><p>${togo>0?`เหลือ ${togo} วันถึงรอบ 1 พ.ค. 2570 · `:''}ข้อสอบเก่า ${Q.length.toLocaleString()} ข้อพร้อมเฉลย และสรุปทุกระบบตามตารางข้อสอบของ ศรว.</p>
  <div class="act">${last?`<a class="b y" href="#go">ทำต่อข้อ ${S.run.i+1}/${S.run.ids.length}</a>`:nextBtn('y')||'<button class="b y" data-start="new20">สุ่ม 20 ข้อ</button>'}<a class="b g" href="#plan">ตารางรายวัน</a>${nd?`<a class="b g" href="#redo">ข้อที่ยังไม่แม่น ${nd} ข้อ</a>`:''}</div><div id="acct"></div></div>
  ${todayCard()}</div></section>
  <div class="w pad"><h2>ภาพรวมถึงวันสอบ</h2><div class="wk">${segs().map(x=>`<a href="${x.h}" class="${t0>=x.a&&t0<=x.z?'now':''}"><small>${x.s}</small><b>${esc(x.t)}</b></a>`).join('')}</div>
  <div class="sheet sec"><h2>ตอบถูกแล้วกี่ข้อ <span>${a.ok.toLocaleString()} จาก ${a.n.toLocaleString()} ข้อ</span></h2><div class="pgs">${rows}</div></div>
  <h2 class="sec">ทุกระบบ</h2><div class="sys">${CATS.map(c=>{const s=stat(byCat(c.id));return`<div><span><b>${esc(c.name)}</b><small>สนามจริง ${c.tos} ข้อ · คลัง ${s.n} ข้อ${s.d?` · ถูก ${s.ok}/${s.d}`:''}</small></span><span class="r"><a class="b" href="#read-${c.id}">สรุป</a><a class="b p" href="#exam-${c.id}">ทำข้อสอบ</a></span></div>`}).join('')}</div>
  <p class="sec" style="color:var(--ink2);font-size:14.5px;max-width:46em">${esc(window.ABOUT||'')}</p></div>`;
  if(NL.paint)NL.paint();
  const n=$('.wk .now');if(n)n.parentNode.scrollLeft=n.offsetLeft-n.parentNode.offsetLeft-16;
}
/* ---------- สรุป ---------- */
let hy=false,tko=false;
const chips=(c,base)=>`<div class="cats">${CATS.map(x=>`<a class="chip ${x.id===c?'on':''}" href="#${base}-${x.id}">${esc(x.name)}</a>`).join('')}</div>`;
function read(c,open){
  c=CM[c]?c:CATS[0].id;const T=SUM[c]||[];
  const cnt={};for(const q of byCat(c))cnt[q.t]=(cnt[q.t]||0)+1;
  document.body.classList.toggle('hy',hy);
  app.innerHTML=`<div class="w pad"><h1>${esc(CM[c].name)}</h1>${chips(c,'read')}
  <div class="tools"><input type="search" id="sq" placeholder="ค้นหาในสรุปทุกระบบ" aria-label="ค้นหาในสรุป"><button class="b" id="hy" aria-pressed="${hy}">${hy?'แสดงทั้งหมด':'เฉพาะจุดออกสอบ'}</button>${TR[c]?`<button class="b" id="tko" aria-pressed="${tko}">${tko?'กลับไปสรุปเต็ม':'เฉพาะ Pro-Trick'}</button>`:''}<a class="b p" href="#exam-${c}">ทำข้อสอบระบบนี้</a></div>
  <p class="lg"><span>🔥 ออกบ่อย</span><span>🧠 วิธีจำ</span><span><mark>จุดที่ใช้ตอบ</mark></span></p><div id="tl">${tko&&TR[c]?T.filter(t=>trk(c,t.id).length).map(t=>`<section class="tks"><h2>${esc(t.title)}</h2>${tset(c,t.id)}</section>`).join(''):T.length?T.map(t=>topic(c,t,cnt[t.id],t.id===open)).join(''):'<p>ยังไม่มีสรุปของระบบนี้</p>'}</div></div>`;
  $('#hy').onclick=()=>{hy=!hy;const o=[...document.querySelectorAll('.tp[open]')].map(x=>x.dataset.t);read(c);o.forEach(t=>{const e=$(`.tp[data-t="${t}"]`);if(e)e.open=true})};
  const tb=$('#tko');if(tb)tb.onclick=()=>{tko=!tko;read(c);$('#tko').focus()};
  $('#sq').oninput=e=>{const v=e.target.value.trim().toLowerCase();if(v.length<2){if(tko){read(c);$('#sq').focus();return}$('#tl').innerHTML=T.map(t=>topic(c,t,cnt[t.id])).join('');return}
    const r=[];for(const x of CATS)for(const t of SUM[x.id]||[])if((t.title+' '+t.html.replace(/<[^>]+>/g,' ')+' '+JSON.stringify(trk(x.id,t.id))).toLowerCase().includes(v))r.push(topic(x.id,t,0,false,x.name));
    $('#tl').innerHTML=r.length?r.slice(0,40).join(''):`<p>ไม่พบ “${esc(e.target.value)}” ในสรุป</p>`};
  const on=$('.chip.on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-16;
  if(open){const e=$(`.tp[data-t="${open}"]`);if(e)e.scrollIntoView()}
}
const doneBtns=(c,t,n)=>{const k=topicTodo(c,t).length,rd=isRead(c,t);return`<p class="k act" data-rd="${c}:${t}">${rd?`<button class="b ${k?'y':''}" data-start="pt:${c}:${t}">ทำข้อสอบเรื่องนี้ ${k||n} ข้อ</button><button class="b did" data-read="${c}:${t}" aria-pressed="true">อ่านแล้ว</button>`:`<button class="b y" data-read="${c}:${t}" data-go="1">อ่านจบแล้ว ทำข้อสอบ ${k||n} ข้อ</button><button class="b" data-read="${c}:${t}" aria-pressed="false">อ่านแล้ว ยังไม่ทำข้อสอบ</button>`}</p>`};
const topic=(c,t,n,o,cn)=>`<details class="tp" data-t="${t.id}" ${o?'open':''}><summary>${esc(t.title)}${n?`<small>ข้อสอบเก่า ${n} ข้อ</small>`:cn?`<small>${esc(cn)}</small>`:''}</summary><div class="md">${t.html}${tset(c,t.id)}${n?`${doneBtns(c,t.id,n)}`:''}</div></details>`;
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
  const qs=byCat(c),s=stat(qs),wk=due().filter(q=>q.c===c).length,T=SUM[c]||[],cnt={};for(const q of qs)cnt[q.t]=(cnt[q.t]||0)+1;
  app.innerHTML=`<div class="w pad"><h1>ข้อสอบ ${esc(CM[c].name)}</h1>${chips(c,'exam')}<div class="card2">ทำแล้ว ${s.d} จาก ${s.n} ข้อ ตอบถูก ${s.ok} ข้อ</div>
  <div class="act"><button class="b y" data-start="cn:${c}">${s.d&&s.d<s.n?'ทำข้อที่ยังไม่เคยทำ':'เริ่มทำทั้งหมด'}</button><button class="b" data-start="c:${c}">ทำใหม่ตั้งแต่ต้น</button>${wk?`<button class="b" data-start="cw:${c}">ข้อที่ยังไม่แม่น ${wk} ข้อ</button>`:''}<a class="b" href="#read-${c}">อ่านสรุปก่อน</a></div>
  <h2 class="sec">เลือกตามหัวข้อ</h2><div class="sys" style="display:block">${T.filter(t=>cnt[t.id]).map(t=>{const x=stat(qs.filter(q=>q.t===t.id));return`<div><span><b>${esc(t.title)}</b><small>${x.n} ข้อ${x.d?` · ถูก ${x.ok}/${x.d}`:''}</small></span><button class="b" data-start="t:${c}:${t.id}">ทำ</button></div>`}).join('')}</div></div>`;
  const on=$('.chip.on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-16;
}
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function pick(k){const[p,x,y]=k.split(':');
  if(k==='new20'){const n=shuf(Q.filter(q=>!st(q.id)));return[(n.length?n:shuf(Q)).slice(0,20),'20 ข้อวันนี้']}
  if(k==='hot')return[shuf(Q.filter(q=>(q.r||[]).length>1)).sort((a,b)=>b.r.length-a.r.length),'ข้อที่ออกซ้ำ'];
  if(k==='er')return[shuf(Q.filter(q=>q.er)),'ภาวะฉุกเฉิน'];if(k==='tx')return[shuf(Q.filter(q=>q.k==='tx')),'การรักษา'];
  if(k==='bm')return[Q.filter(q=>S.b[q.id]>0),'ข้อที่บันทึกไว้'];if(k==='wrong')return[shuf(due()),'ข้อที่ยังไม่แม่น'];if(k==='rv')return[shuf(review()),'ทบทวน',1];if(k==='rdy')return[shuf(ready()),'ทบทวน',1];
  if(p==='r')return[Q.filter(q=>(q.r||[]).includes(x)),'รอบ '+x];
  if(p==='c')return[byCat(x),CM[x].name];if(p==='cn'){const n=byCat(x).filter(q=>!st(q.id));return[n.length?n:byCat(x),CM[x].name]}
  if(p==='cw')return[due().filter(q=>q.c===x),CM[x].name+' ข้อที่ยังไม่แม่น'];
  if(p==='pd'){const v=PLAN[+x][+y],n=left(v);return[(n.length?n:v[3]).map(i=>QM[i]).filter(Boolean),TT(v[0],v[1]),1]}
  if(p==='pt'){const n=topicTodo(x,y);return[n.length?n.map(i=>QM[i]):Q.filter(q=>q.c===x&&q.t===y),TT(x,y),1]}
  if(p==='t')return[Q.filter(q=>q.c===x&&q.t===y),((SUM[x]||[]).find(t=>t.id===y)||{}).title||''];return[[],'']}
function start(ids,title,mock,pl){if(!ids.length)return;S.run={ids,title,i:0,p:{},pl:pl?1:0,mock:mock?1:0,t0:Date.now(),u:Date.now()};save();if(location.hash==='#go')quiz();else location.hash='go'}
/* ---------- ทำข้อสอบ ---------- */
const tp=q=>{const t=(SUM[q.c]||[]).find(t=>t.id===q.t),k=trk(q.c,q.t);return t?`${k.length?`<details class="tp in"><summary>Pro-Trick เรื่องนี้ ${k.length} กล่อง</summary><div class="md">${tset(q.c,q.t)}</div></details>`:''}<details class="tp in"><summary>สรุปเรื่อง ${esc(t.title)}</summary><div class="md">${t.html}</div></details>`:''};
function quiz(){
  const R=S.run;if(!R||!R.ids){location.hash='exam';return}R.ids=R.ids.filter(i=>QM[i]);
  if(R.i>=R.ids.length)return result();
  const q=QM[R.ids[R.i]],p=R.p[q.id],shown=!R.mock&&p!==undefined||R.done;
  app.innerHTML=`<div class="q"><div class="qh"><span>${esc(R.title)}</span><span style="margin-left:auto">${R.i+1}/${R.ids.length}</span>${R.mock&&!R.done?`<span id="clk"></span>`:''}<span class="pg"><i style="width:${(R.i+1)/R.ids.length*100}%"></i></span>
  ${R.mock&&!R.done?'':`<span class="tag">${esc(CM[q.c].name)}</span><span class="tag">${TASK[q.k]||''}</span>${(q.r||[]).length?`<span class="tag ${q.r.length>1?'hot':''}">${q.r.length>1?`ออก ${q.r.length} รอบ: `:''}${q.r.join(', ')}</span>`:''}`}</div>
  <div class="stem">${esc(q.s)}</div>${q.img?`<img class="qi" src="${q.img}" alt="ภาพประกอบโจทย์" data-z>`:''}
  <div class="op">${q.o.map((o,i)=>`<button data-o="${i}" ${shown?'disabled':''} class="${shown?(i===q.a?'ok':i===p?'no':''):(i===p?'sel':'')}"><i>${L[i]}</i><span>${esc(o)}</span></button>`).join('')}</div>
  ${shown?`<div class="ex" aria-live="polite"><h3>${p===undefined?'ข้าม เฉลย '+L[q.a]:p===q.a?'ถูกต้อง':'เฉลย '+L[q.a]}. ${esc(q.o[q.a])}</h3><p>${inl(q.e||'')}</p>${q.n?`<p class="note">${inl(q.n)}</p>`:''}<p class="src">${q.v?'ตรงกับที่ครูวงในคลิป':'เฉลยโดย Claude ยังไม่ได้เทียบกับครู'}</p>${tp(q)}</div>`:''}
  </div><div class="foot"><div><button class="b s" data-a="prev" aria-label="ข้อก่อนหน้า" ${R.i?'':'disabled'}>←</button><button class="b s" data-a="bm" aria-pressed="${!!S.b[q.id]>0}" aria-label="บันทึกข้อนี้" style="${S.b[q.id]>0?'background:var(--yel);color:#000':''}">★</button><button class="b ${shown||p!==undefined?'p':''}" data-a="next">${R.i+1<R.ids.length?(shown||p!==undefined?'ข้อถัดไป':'ข้าม'):R.mock&&!R.done?'ส่งคำตอบ':shown?'ดูผล':'ข้าม'}</button></div></div>`;
  clock();
}
let ck=0;function clock(){clearInterval(ck);const e=$('#clk');if(!e)return;const f=()=>{const s=(Date.now()-S.run.t0)/1000|0,x=$('#clk');if(!x)return clearInterval(ck);x.textContent=`${s/3600|0}:${String((s/60|0)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};f();ck=setInterval(f,1000)}
function answer(i){const R=S.run,q=QM[R.ids[R.i]];if(R.done||(!R.mock&&R.p[q.id]!==undefined))return;R.p[q.id]=i;R.u=Date.now();if(!R.mock)mark(q,i);else save();const y=scrollY;quiz();scrollTo(0,y);if(!R.mock){const e=$('.ex');if(e&&e.getBoundingClientRect().top>innerHeight-140)e.scrollIntoView({block:'center',behavior:'smooth'})}}
function move(d){const R=S.run,cq=R.ids[R.i];if(d>0&&cq&&!R.mock&&!R.done&&R.p[cq]===undefined)mark(QM[cq],-1);if(d>0&&R.i+1>=R.ids.length&&R.mock&&!R.done){for(const id of R.ids)mark(QM[id],R.p[id]===undefined?-1:R.p[id]);R.done=1;R.t1=Date.now()}R.i=Math.max(0,R.i+d);R.u=Date.now();save();quiz();scrollTo(0,0)}
function result(){const R=S.run,qs=R.ids.map(i=>QM[i]),ok=qs.filter(q=>R.p[q.id]===q.a).length,g={};
  for(const q of qs){const x=g[q.c]=g[q.c]||[0,0];x[1]++;if(R.p[q.id]===q.a)x[0]++}
  const wr=qs.filter(q=>R.p[q.id]!==undefined&&R.p[q.id]!==q.a),sk=qs.filter(q=>R.p[q.id]===undefined);
  app.innerHTML=`<div class="q"><h1>${esc(R.title)}</h1><p class="big">${Math.round(ok/qs.length*100)}%</p><p>ถูก ${ok} จาก ${qs.length} ข้อ${sk.length?` ข้าม ${sk.length} ข้อ`:''}${R.mock&&R.t1?` ใช้เวลา ${Math.round((R.t1-R.t0)/6e4)} นาที`:''}</p>${wr.length+sk.length?`<p style="color:var(--ink2)">ข้อที่ผิดหรือข้ามจะกลับมาให้ทบทวนพรุ่งนี้</p>`:''}
  <div class="act">${sk.length?`<button class="b" data-ids="${sk.map(q=>q.id).join(' ')}">กลับไปทำข้อที่ข้าม ${sk.length} ข้อ</button>`:''}${wr.length?`<button class="b y" data-ids="${wr.map(q=>q.id).join(' ')}">ทำข้อที่ผิดอีกครั้ง ${wr.length} ข้อ</button>`:''}${R.pl?`${nextBtn(wr.length?'':'y')||'<span class="tag">งานวันนี้ครบแล้ว</span>'}<a class="b" href="#home">กลับแผนวันนี้</a>`:'<a class="b" href="#exam">เลือกชุดใหม่</a>'}</div>
  <h2 class="sec">แตะเลขข้อเพื่อดูเฉลย</h2><div class="grid">${qs.map((q,i)=>`<button data-j="${i}" class="${R.p[q.id]===undefined?'sk':R.p[q.id]===q.a?'ok':'no'}">${i+1}</button>`).join('')}</div>
  ${Object.keys(g).length>1?`<h2 class="sec">แยกตามระบบ</h2><div class="sys" style="display:block">${CATS.filter(c=>g[c.id]).map(c=>`<div><b>${esc(c.name)}</b><span>${g[c.id][0]}/${g[c.id][1]}</span><span class="bar"><i style="width:${g[c.id][0]/g[c.id][1]*100}%"></i></span></div>`).join('')}</div>`:''}</div>`}
/* ---------- mock / ทำซ้ำ ---------- */
function mockIds(n){const out=[],u=new Set();for(const c of [...CATS].sort((a,b)=>a.tos-b.tos)){const k=Math.max(1,Math.round(c.tos/TOS*n)),p=(c.id==='er'?Q.filter(q=>q.er):byCat(c.id)).filter(q=>!u.has(q.id)),x=shuf(p.filter(q=>!st(q.id))).concat(shuf(p.filter(q=>st(q.id)))).slice(0,k);x.forEach(q=>u.add(q.id));out.push(...x)}return shuf(out).slice(0,n).map(q=>q.id)}
function mock(){app.innerHTML=`<div class="w pad"><h1>Mock ตามสัดส่วนข้อสอบจริง</h1><p style="max-width:40em">สุ่มข้อจากทุกระบบตามตารางข้อสอบของ ศรว. ระหว่างทำจะไม่เฉลย และดูผลแยกระบบตอนส่ง ศรว. ยังไม่ประกาศเวลาสอบ จึงจับเวลาแบบนับขึ้น</p><div class="act"><button class="b" data-mock="50">50 ข้อ</button><button class="b" data-mock="100">100 ข้อ</button><button class="b y" data-mock="250">250 ข้อ เท่าสนามจริง</button></div>
  <table style="max-width:560px;margin-top:28px"><thead><tr><th>ระบบ</th><th>ข้อในสนามจริง</th></tr></thead><tbody>${CATS.map(c=>`<tr><td>${esc(c.name)}</td><td>${c.tos}</td></tr>`).join('')}</tbody></table></div>`}
function redo(){const w=due(),n=ready().length,g={};for(const q of w)g[q.c]=(g[q.c]||0)+1;
  app.innerHTML=`<div class="w pad"><h1>ข้อที่ยังไม่แม่น</h1>${w.length?`<p style="max-width:42em">มี ${w.length} ข้อที่เคยผิดหรือข้าม${n?` ถึงกำหนดทบทวนแล้ว ${n} ข้อ`:' ยังไม่มีข้อที่ถึงกำหนดวันนี้'} ข้อจะหายไปเมื่อตอบถูกครบ 2 รอบ คือวันถัดไปและอีก 7 วัน ถ้าผิดหรือข้ามอีกจะเริ่มนับใหม่</p><div class="act">${n?`<button class="b y" data-start="rdy">ทำที่ถึงกำหนด ${n} ข้อ</button>`:''}<button class="b" data-start="wrong">ทำทั้งหมด ${w.length} ข้อ</button></div><div class="sys" style="display:block">${CATS.filter(c=>g[c.id]).map(c=>`<div><b>${esc(c.name)}</b><button class="b" data-start="cw:${c.id}">ทำ ${g[c.id]} ข้อ</button></div>`).join('')}</div>`:'<p>ยังไม่มีข้อที่ผิดหรือข้าม ข้อที่พลาดจะมารวมอยู่ที่นี่</p><div class="act"><a class="b p" href="#exam">ไปทำข้อสอบ</a></div>'}</div>`}
/* ---------- เหตุการณ์ ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-start],[data-read],[data-ids],[data-o],[data-a],[data-j],[data-mock],[data-z]');if(e.target.closest('#lb')){$('#lb').hidden=true;return}if(!b)return;const d=b.dataset;
  if(d.start){const[q,t,pl]=pick(d.start);start(q.map(x=>x.id),t,0,pl)}else if(d.read){const[c,t]=d.read.split(':'),k=RK(c,t);S.b[k]=S.b[k]>0&&!d.go?-Date.now():Date.now();save();if(d.go){const[q,n]=pick('pt:'+d.read);start(q.map(x=>x.id),n,0,1)}else{const e=b.closest('[data-rd]');e.outerHTML=doneBtns(c,t,Q.filter(q=>q.c===c&&q.t===t).length);const f=$(`[data-rd="${d.read}"] button`);if(f)f.focus({preventScroll:true})}}else if(d.ids)start(d.ids.split(' '),'ชุดที่เลือก');else if(d.o)answer(+d.o);
  else if(d.mock)start(mockIds(+d.mock),`Mock ${d.mock} ข้อ`,1);else if(d.j){S.run.i=+d.j;S.run.done=1;quiz();scrollTo(0,0)}
  else if('z'in d){$('#lb').innerHTML=`<img src="${b.getAttribute('src')}" alt="">`;$('#lb').hidden=false}
  else if(d.a==='bm'){const id=S.run.ids[S.run.i];S.b[id]=S.b[id]>0?-Date.now():Date.now();save();const y=scrollY;quiz();scrollTo(0,y)}else if(d.a)move(d.a==='next'?1:-1)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#lb').hidden=true;if(!location.hash.startsWith('#go')||/INPUT|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k==='arrowright')move(1);else if(k==='arrowleft')move(-1);else{const i='abcde'.indexOf(k)>=0?'abcde'.indexOf(k):+k-1,b=$(`[data-o="${i}"]`);if(b)b.click()}});
function route(){const[p,c,t]=(location.hash.slice(1)||'home').split('-');clearInterval(ck);if(p!=='read')document.body.classList.remove('hy');
  ({home,plan,read:()=>read(c,t),exam:()=>exam(c),mock,redo,go:quiz}[p]||home)();
  document.querySelectorAll('.top nav a').forEach(a=>{const o=a.dataset.n===p||(p==='go'&&a.dataset.n==='exam')||(p==='plan'&&a.dataset.n==='home');a.classList.toggle('on',o);o?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});if(!t)scrollTo(0,0)}
addEventListener('hashchange',route);let dd=today();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==dd){dd=today();if(atHome())route()}});route();
}
