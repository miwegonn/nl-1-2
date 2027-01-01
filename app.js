/* NL 1+2: ข้อมูลอยู่ใน data/*.js, ความคืบหน้าเก็บในเครื่อง และซิงก์ด้วย db ของ artifact ถ้ามี */
{
const $=(s,r=document)=>r.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/==(.+?)==/g,'<mark>$1</mark>');
const CATS=window.CATS||[],SUM=window.SUMMARY||{},Q=window.QS||[];
if(window.IMG)for(const q of Q)if(q.img)q.img=window.IMG[q.img.slice(4)]||q.img;
const QM=Object.fromEntries(Q.map(q=>[q.id,q])),CM=Object.fromEntries(CATS.map(c=>[c.id,c]));
const TASK={dx:'Diagnosis',lab:'Investigation',tx:'Treatment',mech:'Mechanism',prog:'Prognosis & risk',gen:'General'};
const L='ABCDEFGH',N=(n,w)=>`${n.toLocaleString('en')} ${w}${n===1?'':'s'}`;
/* Trick: กล่องสรุปของอาจารย์ในคลิป เรียบเรียงใหม่ */
const TR=window.TRICK||{},trk=(c,t)=>(TR[c]||{})[t]||[];
const trow=s=>inl(s).replace(/^([^:=<;,]{1,44}?)(:| =)(?= )/,'<b>$1</b>$2');
const tbox=b=>`<div class="tk"><h5><span>Trick</span>${esc(b[0])}</h5><ul>${b[1].map(x=>`<li class="k">${trow(x)}</li>`).join('')}</ul></div>`;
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
window.NL={merge,data:()=>({a:S.a,b:S.b,r:S.run}),onSave:f=>sinks.push(f),clear(){S={a:{},b:{},run:null};local()},refresh(){if(atHome())route()},count:()=>Object.keys(S.a).length,paint:null,
  // ตัวเลขสรุปให้ widget: ทั้งหมด, ทำแล้ว, ถูก, และข้อที่เหลือของแต่ละวันในแผน (ไม่มีโจทย์หรือคำตอบ)
  sum(){const a=stat(Q);return{n:a.n,d:a.d,ok:a.ok,s:`${P0[0]}-${P0[1]+1}-${P0[2]}`,p:PLAN.map(d=>load(d).q)}}};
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
const PLAN=window.PLAN||[],P0=[2026,11,30],WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dayAt=i=>new Date(P0[0],P0[1],P0[2]+i),dm=i=>{const d=dayAt(i);return d.getDate()+' '+MO[d.getMonth()]},dl=i=>WD[dayAt(i).getDay()]+' '+dm(i);
const dayOf=t=>{const n=new Date(t);return Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(...P0))/864e5)},today=()=>dayOf(Date.now());
const RK=(c,t)=>'r:'+c+'-'+t,isRead=(c,t)=>S.b[RK(c,t)]>0,TT=(c,t)=>((SUM[c]||[]).find(x=>x.id===t)||{}).title||t;
const left=x=>x[3].filter(i=>QM[i]&&!st(i)),needRead=x=>x[2]>0&&!isRead(x[0],x[1]),undone=x=>needRead(x)||left(x).length>0;
const load=xs=>{let r=0,q=0,m=0;for(const x of xs){if(needRead(x)){r++;m+=x[2]}const n=left(x).length;q+=n;m+=n*2}return{r,q,m}};
const ltxt=l=>[l.v?`${l.v} to review`:'',l.r?N(l.r,'topic'):'',l.q?N(l.q,'question'):''].filter(Boolean).join(' · ');
// งานถึงวันนี้ของหัวข้อหนึ่ง (รวมที่ทบมา)
const topicTodo=(c,t)=>{const o=[];PLAN.slice(0,Math.max(0,today())+1).forEach(d=>d.forEach(x=>{if(x[0]===c&&x[1]===t)o.push(...left(x))}));return o};
const planRow=(x,i,j)=>{const n=left(x).length,d=!undone(x),rd=isRead(x[0],x[1]);return`<li class="${d?'dn':''}"><div><b>${esc(TT(x[0],x[1]))}${x[2]?'':' (cont.)'}</b><small>${esc(SH[x[0]]||'')}</small></div><span class="r"><a class="b ${rd?'did':''}" href="#read-${x[0]}-${x[1]}">${rd?'Read again':x[2]?'Read':'Summary'}</a><button class="b ${n?'':'did'}" data-start="pd:${i}:${j}">${n?N(n,'question'):`All ${x[3].length} done`}</button></span></li>`};
const rowsOf=(i,only)=>PLAN[i].map((x,j)=>only&&!undone(x)?'':planRow(x,i,j)).join('');
const BL=()=>(window.WEEKS||[]).slice(11).map((w,k)=>({...w,i:PLAN.length+k*7,go:k===0?['#redo','Open review']:k===1?['tx','Treatment questions']:k===2?['er','Emergency questions']:['#mock','Open mock exam']}));
/* ---------- ชุดคละทุกวันอาทิตย์: ครึ่งหนึ่งข้อใหม่ ครึ่งหนึ่งข้อที่เคยถูก จากหัวข้อที่เรียนแล้วเมื่อวันก่อนๆ ---------- */
const MX=30,isSun=i=>i>0&&i<PLAN.length&&dayAt(i).getDay()===0,mxDone=i=>S.b['m:'+i]>0;
const inPlan=new Set(PLAN.flatMap(d=>d.flatMap(x=>x[3])));
const spread=(qs,n)=>{const g={};for(const q of qs)(g[q.c+q.t]=g[q.c+q.t]||[]).push(q);const k=shuf(Object.values(g)),o=[];for(let i=0;o.length<n&&k.some(a=>a[i]);i++)for(const a of k)if(a[i]&&o.length<n)o.push(a[i]);return o};
function mixSet(){const D=today(),seen=new Set();
  for(const q of Q){const r=st(q.id);if(r&&dayOf(r[3])<D)seen.add(q.c+'-'+q.t)}
  for(const k in S.b)if(k.slice(0,2)==='r:'&&S.b[k]>0&&dayOf(S.b[k])<D)seen.add(k.slice(2));
  const pool=Q.filter(q=>seen.has(q.c+'-'+q.t)),fresh=shuf(pool.filter(q=>!st(q.id)&&!inPlan.has(q.id)));
  const old=pool.filter(q=>{const r=st(q.id);return r&&r[2]&&!rv(r)&&dayOf(r[3])<=D-3}).sort((a,b)=>st(a.id)[3]-st(b.id)[3]).slice(0,90);
  let o=spread(shuf(old),Math.max(MX/2,MX-fresh.length)),n=spread(fresh,MX-o.length);
  return{o,n}}
// ชุดของวันอาทิตย์ล่าสุด ค้างได้ 7 วันจนกว่าชุดใหม่จะมาแทน
const mxAt=()=>{const t=today();for(let i=t;i>t-7;i--)if(isSun(i))return i;return 0};
const mxOpen=()=>{const i=mxAt();if(!i||mxDone(i))return 0;const m=mixSet();return mxHalf()||m.o.length+m.n.length>=10?i:0};
// ชุดคละที่ทำค้าง: ถ้าเปิดชุดอื่นแทรก จะพักไว้ใน run.hold แล้วกลับมาทำต่อได้
const mxHalf=()=>[S.run,(S.run||{}).hold].find(r=>r&&r.mx&&r.mx===mxAt()&&!mxDone(r.mx)&&r.i<r.ids.length);
const mxRow=()=>{const i=mxAt(),o=mxOpen();if(!i||(!o&&!mxDone(i)))return'';return`<div class="rv"><div><b>Weekly mixed set</b><small>${o?mxHalf()?`${mxHalf().i} of ${mxHalf().ids.length} done`:'30 questions from topics you have studied':'Done for this week'}</small></div>${o?`<button class="b" data-start="mx">${mxHalf()?'Continue':'Start'}</button>`:'<span class="b did">Done</span>'}</div>`};
const blockAt=t=>BL().filter(b=>b.i<=t).pop();
const goBtn=(g,y)=>g[0][0]==='#'?`<a class="b ${y}" href="${g[0]}">${g[1]}</a>`:`<button class="b ${y}" data-start="${g[0]}">${g[1]}</button>`;
const backlog=t=>{const o=[];for(let i=0;i<Math.min(t,PLAN.length);i++)PLAN[i].forEach((x,j)=>{if(undone(x))o.push([x,i,j])});return o};
// เรื่องถัดไปที่ต้องทำ เรียงจากงานค้างเก่าสุด
const nextUp=()=>{const t=Math.max(0,today());for(let i=0;i<=Math.min(t,PLAN.length-1);i++)for(let j=0;j<PLAN[i].length;j++)if(undone(PLAN[i][j]))return[PLAN[i][j],i,j];return null};
const nextBtn=y=>{const v=review().length;if(v)return`<button class="b ${y}" data-start="rv">Review ${N(v,'question')}</button>`;if(mxOpen())return`<button class="b ${y}" data-start="mx">Weekly mixed set</button>`;const n=nextUp();if(!n)return'';const[x,i,j]=n;return needRead(x)?`<a class="b ${y}" href="#read-${x[0]}-${x[1]}">Read next topic</a>`:`<button class="b ${y}" data-start="pd:${i}:${j}">Next topic questions</button>`};
function todayCard(){
  const t=today(),last=PLAN.length-1;if(!PLAN.length||t>last+42)return'';
  const bk=backlog(t),bl=bk.length?`<h3>Carried over <span>${ltxt(load(bk.map(b=>b[0])))}</span></h3><ul class="pl">${bk.slice(0,6).map(b=>planRow(...b)).join('')}</ul>${bk.length>6?`<details class="more"><summary>${bk.length-6} more carried over</summary><ul class="pl">${bk.slice(6).map(b=>planRow(...b)).join('')}</ul></details>`:''}`:'';
  const rn=review().length,rd=rdone(),rb=rn||rd?`<div class="rv"><div><b>Review weak questions</b><small>${rn?`${rd?`${rd} done, ${rn} left`:`${rn} missed or skipped earlier`}`:`${rd} reviewed today`}</small></div>${rn?`<button class="b" data-start="rv">Review ${rn}</button>`:'<span class="b did">Done</span>'}</div>`:'';
  const all='<p class="more"><a href="#plan">See every day</a></p>';
  if(t>last){const b=blockAt(t);return`<div class="sheet day"><h2>${dl(t)} <span>${esc(b.t)}</span></h2><div class="act">${goBtn(b.go,'')}</div>${rb}${mxRow()}${bl}${all}</div>`}
  const i=Math.max(0,t),mo=mxOpen()&&!mxHalf(),mr=mxRow(),l=load(PLAN[i]),ok=!l.q&&!l.r,tot=load([...bk.map(b=>b[0]),...PLAN[i]]);tot.v=rn;tot.m+=Math.ceil(rn*1.2)+(mo?60:0);tot.q+=mo?MX:0;
  let h=`<div class="sheet day"><h2>${t<0?'Plan starts':'Today,'} ${dl(i)} <span>${bl||rn||mo?ltxt(tot):ok?'Done':ltxt(l)}</span></h2>${rb}${mr}${bl}${bl||rb||mr?`<h3>${bl?'Today':'New topics'} <span>${ok?'Done':ltxt(l)}</span></h3>`:''}<ul class="pl">${rowsOf(i)}</ul>`;
  if(ok&&!bk.length&&!rn&&!mxOpen()){let k=i+1;while(k<=last&&!PLAN[k].some(undone))k++;if(k<=last)h+=`<details class="more"><summary>Work ahead: ${dl(k)}</summary><ul class="pl">${rowsOf(k)}</ul></details>`}
  return h+all+'</div>'}
function plan(){
  const t=today(),wk=[];PLAN.forEach((d,i)=>{const m=dayAt(i).getDay()===1;if(!i||m)wk.push([]);wk[wk.length-1].push(i)});
  const op=new Set([...document.querySelectorAll('.wkd[open]')].map(e=>e.dataset.w)),first=!op.size;
  app.innerHTML=`<div class="w pad"><h1>Daily plan</h1><p style="max-width:42em;color:var(--ink2)">Read the summary, then do that topic's questions the same day. If you already know a topic, try 5 questions before reading. Sundays have fewer new topics and a mixed set of 30 questions that does not say which topic each one is from. Basic science topics are spread through the systems they belong to. Unfinished work moves to the next day's list until it is done. Questions you miss or skip come back the next day and again 7 days later, up to ${RMAX} a day.</p>
  ${wk.map((w,k)=>{const xs=w.flatMap(i=>PLAN[i]),l=load(xs),cur=w.includes(Math.max(0,t)),dn=w.filter(i=>!PLAN[i].some(undone)).length;return`<details class="tp wkd" data-w="${k}" ${(first?cur:op.has(''+k))?'open':''}><summary>${dm(w[0])} – ${dm(w[w.length-1])}<small>${dn===w.length?'Done':`${dn}/${w.length} days done`} · ${[...new Set(xs.map(x=>SH[x[0]]))].join(', ')}</small></summary>${w.map(i=>{const y=load(PLAN[i]);if(isSun(i)&&!mxDone(i)&&(i>t||(i===mxAt()&&mxOpen()))){y.q+=MX;y.m+=MX*2}const late=i<t&&(y.r||y.q);return`<section class="dy ${i===t?'now':''}"><h3>${dl(i)}${i===t?', today':''} <span class="${late?'late':''}">${y.r||y.q?(late?'Left: ':'')+ltxt(y):'Done'}</span></h3><ul class="pl">${rowsOf(i)}${isSun(i)?`<li class="${mxDone(i)?'dn':''}"><div><b>Weekly mixed set</b><small>All topics studied so far</small></div><span class="r">${mxDone(i)?'<span class="b did">Done</span>':i===mxAt()&&mxOpen()?'<button class="b" data-start="mx">30 questions</button>':`<small>${i<mxAt()?'Replaced by a newer set':'Opens '+dl(i)}</small>`}</span></li>`:''}</ul></section>`}).join('')}</details>`}).join('')}
  <h2 class="sec">Revision weeks</h2><div class="sys" style="display:block">${BL().map(b=>`<div><span><b>${esc(b.t)}</b><small>${dm(b.i)} – ${dm(Math.min(b.i+6,PLAN.length+39))}</small></span>${goBtn(b.go,'')}</div>`).join('')}</div></div>`;
  if(first){const e=$('.dy.now');if(e)e.scrollIntoView()}
}
// ภาพรวม: แต่ละระบบอยู่ช่วงวันไหน แล้วต่อด้วยช่วงทบทวน
const segs=()=>{const m={},o=[];PLAN.forEach((d,i)=>d.forEach(x=>{if(x[0]==='basic')return;if(!m[x[0]])o.push(m[x[0]]={c:x[0],a:i});m[x[0]].z=i}));
  return[...o.map(s=>({h:'#read-'+s.c,s:`${dm(s.a)} – ${dm(s.z)}`,t:SH[s.c],a:s.a,z:s.z})),...BL().map(b=>({h:'#plan',s:`${dm(b.i)} – ${dm(Math.min(b.i+6,PLAN.length+39))}`,t:b.t,a:b.i,z:b.i+6}))]};
/* ---------- หน้าแรก ---------- */
const TOS=CATS.reduce((a,c)=>a+c.tos,0);
const SH={basic:'Basic science',gen:'Law & statistics',er:'Emergency',id:'Infection',heme:'Blood & cancer',endo:'Endocrine',psy:'Psychiatry',neuro:'Neurology',eye:'Eye',ent:'ENT',cvs:'Cardiovascular',resp:'Respiratory',gi:'GI & surgery',skin:'Skin',msk:'Bone & joint',gu:'Renal & gyn',ob:'Obstetrics',ped:'Pediatrics'};
function home(){
  const a=stat(Q),rows=CATS.map(c=>{const s=stat(byCat(c.id));return`<a href="#exam-${c.id}" aria-label="${esc(c.name)} ${s.ok} of ${s.n} correct"><span>${SH[c.id]||esc(c.name)}</span><small>${s.ok}/${s.n}</small><i><b style="width:${s.n?s.ok/s.n*100:0}%"></b></i></a>`}).join('');
  const now=new Date(),t0=Math.max(0,today());
  const togo=Math.ceil((new Date(2027,4,1)-now)/864e5),last=S.run&&S.run.ids&&S.run.i<S.run.ids.length;
  const nd=due().length;
  app.innerHTML=`<section class="hero"><div class="w"><div><h1>NL1</h1><p>${togo>0?`${N(togo,'day')} to the 1 May 2027 exam. `:''}${Q.length.toLocaleString('en')} past questions with answers, and summaries of every system in the official blueprint.</p>
  <div class="act">${last?`<a class="b y" href="#go">Continue, ${S.run.i+1} of ${S.run.ids.length}</a>`:nextBtn('y')||'<button class="b y" data-start="new20">20 random questions</button>'}<a class="b g" href="#plan">Daily plan</a>${nd?`<a class="b g" href="#redo">${nd} weak</a>`:''}</div><div id="acct"></div></div>
  ${todayCard()}</div></section>
  <div class="w pad"><h2>Road to exam day</h2><div class="wk">${segs().map(x=>`<a href="${x.h}" class="${t0>=x.a&&t0<=x.z?'now':''}"><small>${x.s}</small><b>${esc(x.t)}</b></a>`).join('')}</div>
  <div class="sheet sec"><h2>Correct so far <span>${a.ok.toLocaleString('en')} of ${a.n.toLocaleString('en')}</span></h2><div class="pgs">${rows}</div></div>
  <h2 class="sec">All systems</h2><div class="sys">${CATS.map(c=>{const s=stat(byCat(c.id));return`<div><span><b>${esc(c.name)}</b><small>${c.tos} in the real exam · ${s.n} here${s.d?` · ${s.ok}/${s.d} correct`:''}</small></span><span class="r"><a class="b" href="#read-${c.id}">Summary</a><a class="b p" href="#exam-${c.id}">Questions</a></span></div>`}).join('')}</div>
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
  <div class="tools"><input type="search" id="sq" placeholder="Search all summaries" aria-label="Search all summaries"><button class="b" id="hy" aria-pressed="${hy}">${hy?'Show everything':'High-yield only'}</button>${TR[c]?`<button class="b" id="tko" aria-pressed="${tko}">${tko?'Full summary':'Tricks only'}</button>`:''}<a class="b p" href="#exam-${c}">Questions</a></div>
  <p class="lg"><span>🔥 Frequent</span><span>🧠 Memory aid</span><span><mark>Answer point</mark></span></p><div id="tl">${tko&&TR[c]?T.filter(t=>trk(c,t.id).length).map(t=>`<section class="tks"><h2>${esc(t.title)}</h2>${tset(c,t.id)}</section>`).join(''):T.length?T.map(t=>topic(c,t,cnt[t.id],t.id===open)).join(''):'<p>No summary for this system yet.</p>'}</div></div>`;
  $('#hy').onclick=()=>{hy=!hy;const o=[...document.querySelectorAll('.tp[open]')].map(x=>x.dataset.t);read(c);o.forEach(t=>{const e=$(`.tp[data-t="${t}"]`);if(e)e.open=true})};
  const tb=$('#tko');if(tb)tb.onclick=()=>{tko=!tko;read(c);$('#tko').focus()};
  $('#sq').oninput=e=>{const v=e.target.value.trim().toLowerCase();if(v.length<2){if(tko){read(c);$('#sq').focus();return}$('#tl').innerHTML=T.map(t=>topic(c,t,cnt[t.id])).join('');return}
    const r=[];for(const x of CATS)for(const t of SUM[x.id]||[])if((t.title+' '+t.html.replace(/<[^>]+>/g,' ')+' '+JSON.stringify(trk(x.id,t.id))).toLowerCase().includes(v))r.push(topic(x.id,t,0,false,x.name));
    $('#tl').innerHTML=r.length?r.slice(0,40).join(''):`<p>No summary mentions “${esc(e.target.value)}”.</p>`};
  const on=$('.chip.on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-16;
  figs();if(open){const e=$(`.tp[data-t="${open}"]`);if(e)e.scrollIntoView()}
}
const doneBtns=(c,t,n)=>{const k=topicTodo(c,t).length,rd=isRead(c,t);return`<p class="k act" data-rd="${c}:${t}">${rd?`<button class="b ${k?'y':''}" data-start="pt:${c}:${t}">Do ${N(k||n,'question')}</button><button class="b did" data-read="${c}:${t}" aria-pressed="true">Read</button>`:`<button class="b y" data-read="${c}:${t}" data-go="1">Finished, do ${N(k||n,'question')}</button><button class="b" data-read="${c}:${t}" aria-pressed="false">Mark as read</button>`}</p>`};
const topic=(c,t,n,o,cn)=>`<details class="tp" data-t="${t.id}" ${o?'open':''}><summary>${esc(t.title)}${n?`<small>${N(n,'question')}</small>`:cn?`<small>${esc(cn)}</small>`:''}</summary><div class="md" lang="th">${n&&!isRead(c,t.id)&&preQ(c,t.id).length>=8?`<p class="k pre" lang="en"><span>Know this topic already?</span><button class="b" data-start="pre:${c}:${t.id}">Try 5 questions first</button></p>`:''}${t.html}${tset(c,t.id)}${n?`${doneBtns(c,t.id,n)}`:''}</div></details>`;
/* ---------- เลือกข้อสอบ ---------- */
// รอบสอบเก็บเป็น '1 Apr 68' = NL1, '2 Apr 68' = NL2; q.x=2 คือข้อจากชุด NL2
const rds=(q,n)=>(q.r||[]).filter(r=>+r[0]===n).map(r=>r.slice(2)),exOf=q=>(q.r||[]).length?[1,2].filter(n=>rds(q,n).length):[q.x||1];
const asked=q=>{const n=(q.r||[]).length;return(n>1?`<span class="tag hot">Asked ${n} times</span>`:'')+(n?exOf(q).map(e=>`<span class="tag ex${e}">NL${e}: ${rds(q,e).join(', ')}</span>`).join(''):`<span class="tag ex${q.x||1}">NL${q.x||1} ${q.u===1?'tutorial set':'(round unknown)'}</span>`)};
function exam(c){
  if(!CM[c]){
    const ss={};for(const q of Q)for(const r of q.r||[])ss[r]=(ss[r]||0)+1;
    const mo=['Jan','Apr','July','Sep','Oct','Nov','Year'],k=Object.keys(ss).sort((a,b)=>{const[,x,y]=a.split(' '),[,u,v]=b.split(' ');return v-y||mo.indexOf(u)-mo.indexOf(x)});
    const hot=Q.filter(q=>(q.r||[]).length>1).length;
    app.innerHTML=`<div class="w pad"><h1>Past questions</h1><div class="act"><button class="b y" data-start="hot">Repeated questions (${hot})</button><button class="b" data-start="new20">20 new questions</button><button class="b" data-start="er">Emergencies</button><button class="b" data-start="tx">Treatment</button>${stars().length?`<button class="b" data-start="bm">Saved (${stars().length})</button>`:''}</div>
    <h2 class="sec">Search questions</h2><div class="tools"><input type="search" id="qq" placeholder="e.g. pheochromocytoma, DKA" aria-label="Search questions"></div><div id="qr"></div>
    <h2 class="sec">By system</h2><div class="opt" style="margin-top:14px">${CATS.map(x=>`<a class="chip" href="#exam-${x.id}">${esc(x.name)} (${byCat(x.id).length})</a>`).join('')}</div>
    <h2 class="sec">By exam round</h2>${[1,2].map(n=>`<h3 class="exh">NL${n} <span>${n===1?'Basic science':'Clinical'}, ${N(Q.filter(q=>exOf(q).includes(n)).length,'question')}</span></h3><div class="opt">${k.filter(r=>+r[0]===n).map(r=>`<button class="chip" data-start="r:${r}">${r.slice(2)} (${ss[r]})</button>`).join('')}</div>`).join('')}</div>`;
    $('#qq').oninput=e=>{const v=e.target.value.trim().toLowerCase();const r=v.length<2?[]:Q.filter(q=>(q.s+' '+q.o.join(' ')).toLowerCase().includes(v));
      $('#qr').innerHTML=v.length<2?'':r.length?`<p>${N(r.length,'question')} found <button class="b" data-ids="${r.map(q=>q.id).join(' ')}">Do them all</button></p>`:'<p>No question matches that search.</p>'};
    return}
  const qs=byCat(c),s=stat(qs),wk=due().filter(q=>q.c===c).length,T=SUM[c]||[],cnt={};for(const q of qs)cnt[q.t]=(cnt[q.t]||0)+1;
  app.innerHTML=`<div class="w pad"><h1>${esc(CM[c].name)}: questions</h1>${chips(c,'exam')}<div class="card2">${s.d} of ${s.n} done, ${s.ok} correct</div>
  <div class="act"><button class="b y" data-start="cn:${c}">${s.d&&s.d<s.n?'Do the new ones':'Start all'}</button><button class="b" data-start="c:${c}">Start over</button>${wk?`<button class="b" data-start="cw:${c}">Weak (${wk})</button>`:''}<a class="b" href="#read-${c}">Read the summary first</a></div>
  <h2 class="sec">By topic</h2><div class="sys" style="display:block">${T.filter(t=>cnt[t.id]).map(t=>{const x=stat(qs.filter(q=>q.t===t.id));return`<div><span><b>${esc(t.title)}</b><small>${N(x.n,'question')}${x.d?` · ${x.ok}/${x.d} correct`:''}</small></span><button class="b" data-start="t:${c}:${t.id}">Start</button></div>`}).join('')}</div></div>`;
  const on=$('.chip.on');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-16;
}
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function pick(k){const[p,x,y]=k.split(':');
  if(k==='new20'){const n=shuf(Q.filter(q=>!st(q.id)));return[(n.length?n:shuf(Q)).slice(0,20),'20 questions']}
  if(k==='hot')return[shuf(Q.filter(q=>(q.r||[]).length>1)).sort((a,b)=>b.r.length-a.r.length),'Repeated questions'];
  if(k==='er')return[shuf(Q.filter(q=>q.er)),'Emergencies'];if(k==='tx')return[shuf(Q.filter(q=>q.k==='tx')),'Treatment'];
  if(k==='bm')return[Q.filter(q=>S.b[q.id]>0),'Saved'];if(k==='wrong')return[shuf(due()),'Weak questions'];if(k==='rv')return[shuf(review()),'Review',1];if(k==='rdy')return[shuf(ready()),'Review',1];
  if(k==='mx'){const m=mixSet();return[shuf([...m.o,...m.n]),'Weekly mixed set',1,{mx:mxAt(),old:m.o.map(q=>q.id)}]}
  if(p==='pre')return[shuf(preQ(x,y)).slice(0,5),'Try first: '+TT(x,y),1,{pre:x+'-'+y}];
  if(p==='why')return[shuf(due().filter(q=>why(q.id)===+x)),'Weak questions: '+WHY[x][0].toLowerCase()];
  if(p==='r')return[Q.filter(q=>(q.r||[]).includes(x)),`NL${x[0]} ${x.slice(2)}`];
  if(p==='c')return[byCat(x),CM[x].name];if(p==='cn'){const n=byCat(x).filter(q=>!st(q.id));return[n.length?n:byCat(x),CM[x].name]}
  if(p==='cw')return[due().filter(q=>q.c===x),CM[x].name+': weak questions'];
  if(p==='pd'){const v=PLAN[+x][+y],n=left(v);return[(n.length?n:v[3]).map(i=>QM[i]).filter(Boolean),TT(v[0],v[1]),1]}
  if(p==='pt'){const n=topicTodo(x,y);return[n.length?n.map(i=>QM[i]):Q.filter(q=>q.c===x&&q.t===y),TT(x,y),1]}
  if(p==='t')return[Q.filter(q=>q.c===x&&q.t===y),((SUM[x]||[]).find(t=>t.id===y)||{}).title||''];return[[],'']}
// สาเหตุที่พลาด: S.b['w:'+id]=เวลาปัดลงหลักสิบ+รหัส จึง merge ข้ามเครื่องได้เหมือนรายการอื่น
const WHY=[,["Didn't know",'Reread the summary, then try again.'],['Mixed it up','Read why your choice is wrong and compare the two.'],['Misread','Find what the question asks before looking at the choices.']];
const why=id=>{const v=S.b['w:'+id]||0;return v>0?v%10:0};
const preQ=(c,t)=>{const L=Q.filter(q=>q.c===c&&q.t===t&&!st(q.id)),a=L.filter(q=>inPlan.has(q.id));return a.length>=5?a:L};
function start(ids,title,mock,pl,ex){if(!ids.length)return;const h=mxHalf();if(h)delete h.hold;S.run={ids,title,i:0,p:{},pl:pl?1:0,mock:mock?1:0,t0:Date.now(),u:Date.now(),...ex,...(h&&!(ex&&ex.mx)?{hold:h}:{})};save();if(location.hash==='#go')quiz();else location.hash='go'}
/* ---------- ทำข้อสอบ ---------- */
const tp=q=>{const t=(SUM[q.c]||[]).find(t=>t.id===q.t),k=trk(q.c,q.t);return t?`${k.length?`<details class="tp in"><summary>${N(k.length,'Trick')} on this topic</summary><div class="md" lang="th">${tset(q.c,q.t)}</div></details>`:''}<details class="tp in"><summary>Summary: ${esc(t.title)}</summary><div class="md" lang="th">${t.html}</div></details>`:''};
// เฉลยสั้น: คำตอบ + เหตุผลของข้อที่เลือกผิด ปุ่มเดียวเปิด/ปิดฉบับเต็ม จำค่าล่าสุดและซิงก์ใน S.b['v:full']
const full=()=>S.b['v:full']>0,FXT=()=>full()?'Hide full explanation':'Show full explanation';
const whyNot=(q,p)=>{const d=document.createElement('div');d.innerHTML=q.d;const e=[...d.querySelectorAll('li[data-x]')].find(e=>e.dataset.x.includes(L[p]));return e?`<p class="yr"><span lang="en">Why not ${L[p]}</span>${e.innerHTML.replace(/^<b>.*?<\/b> /,'')}</p>`:''};
function quiz(){
  const R=S.run;if(!R||!R.ids){location.hash='exam';return}R.ids=R.ids.filter(i=>QM[i]);
  if(R.i>=R.ids.length)return result();
  const q=QM[R.ids[R.i]],p=R.p[q.id],shown=!R.mock&&p!==undefined||R.done;
  app.innerHTML=`<div class="q"><div class="qh"><span>${esc(R.title)}</span><span style="margin-left:auto">${R.i+1}/${R.ids.length}</span>${R.mock&&!R.done?`<span id="clk"></span>`:''}<span class="pg"><i style="width:${(R.i+1)/R.ids.length*100}%"></i></span>
  ${(R.mock&&!R.done)||(R.mx&&!shown)?'':`${R.mx?`<span class="tag">${esc(TT(q.c,q.t))}</span>`:''}<span class="tag">${esc(CM[q.c].name)}</span><span class="tag">${TASK[q.k]||''}</span>${asked(q)}`}</div>
  <div class="stem">${esc(q.s)}</div>${q.img?`<img class="qi" src="${q.img}" alt="Question image" data-z>`:''}
  <div class="op">${q.o.map((o,i)=>`<button data-o="${i}" ${shown?'disabled':''} class="${shown?(i===q.a?'ok':i===p?'no':''):(i===p?'sel':'')}"><i>${L[i]}</i><span>${esc(o)}</span></button>`).join('')}</div>
  ${shown?`<div class="ex" lang="th" aria-live="polite"><h3>${p===undefined?'Skipped. Answer '+L[q.a]:p===q.a?'Correct':'Answer '+L[q.a]}: ${esc(q.o[q.a])}</h3><p>${inl(q.e||'')}</p>${q.g?`<div class="note"><b lang="en">Current guideline: ${esc(q.g[0])}</b>${q.g[1]}</div>`:q.n?`<p class="note">${inl(q.n)}</p>`:''}${q.d?`${p!==undefined&&p!==q.a?whyNot(q,p):''}<button class="b fx" lang="en" data-full aria-expanded="${full()}" aria-controls="det">${FXT()}</button><div class="md det" id="det" ${full()?'':'hidden'}>${q.d}</div>`:''}<p class="src">${q.v?'Matches the answer circled in class':'Answered by Claude, not checked against a teacher'}</p>${p!==undefined&&p!==q.a?`<div class="wy" lang="en" role="group" aria-label="Why did you miss it?"><span>Why did you miss it?</span>${[1,2,3].map(n=>`<button class="chip ${why(q.id)===n?'on':''}" data-why="${n}" aria-pressed="${why(q.id)===n}">${WHY[n][0]}</button>`).join('')}</div>`:''}${tp(q)}</div>`:''}
  </div><div class="foot"><div><button class="b s" data-a="prev" aria-label="Previous question" ${R.i?'':'disabled'}>←</button><button class="b s" data-a="bm" aria-pressed="${!!S.b[q.id]>0}" aria-label="Save this question" style="${S.b[q.id]>0?'background:var(--acc);color:var(--on)':''}">★</button><button class="b ${shown||p!==undefined?'p':''}" data-a="next">${R.i+1<R.ids.length?(shown||p!==undefined?'Next':'Skip'):R.mock&&!R.done?'Submit':shown?'See results':'Skip'}</button></div></div>`;
  figs();clock();
}
// รูปประกอบในเฉลยและสรุป: เก็บครั้งเดียวใน FIG ใช้ซ้ำได้ แตะเพื่อขยาย วาดเฉพาะที่เปิดดูอยู่ (หัวข้อที่พับไว้วาดตอนกดเปิด)
document.addEventListener('toggle',e=>{if(e.target.open)figs()},true);
const figs=()=>{for(const e of document.querySelectorAll('figure[data-f]:empty')){if(e.closest('details:not([open])'))continue;const f=(window.FIG||{})[e.dataset.f];if(!f){e.remove();continue}
  e.innerHTML=(f.s||`<img src="${f.u}" alt="${esc(f.c)}" loading="lazy" referrerpolicy="no-referrer" data-z>`)+`<figcaption>${esc(f.c)}${f.by?` <a href="${f.l}" target="_blank" rel="noopener">${esc(f.by)}</a>`:''}</figcaption>`;
  const i=e.querySelector('img');if(i)i.onerror=()=>e.remove()}};
let ck=0;function clock(){clearInterval(ck);const e=$('#clk');if(!e)return;const f=()=>{const s=(Date.now()-S.run.t0)/1000|0,x=$('#clk');if(!x)return clearInterval(ck);x.textContent=`${s/3600|0}:${String((s/60|0)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};f();ck=setInterval(f,1000)}
function answer(i){const R=S.run,q=QM[R.ids[R.i]];if(R.done||(!R.mock&&R.p[q.id]!==undefined))return;R.p[q.id]=i;R.u=Date.now();if(!R.mock)mark(q,i);else save();const y=scrollY;quiz();scrollTo(0,y);if(!R.mock){const e=$('.ex');if(e&&e.getBoundingClientRect().top>innerHeight-140)e.scrollIntoView({block:'center',behavior:'smooth'})}}
function move(d){const R=S.run,cq=R.ids[R.i];if(d>0&&cq&&!R.mock&&!R.done&&R.p[cq]===undefined)mark(QM[cq],-1);if(d>0&&R.i+1>=R.ids.length&&R.mock&&!R.done){for(const id of R.ids)mark(QM[id],R.p[id]===undefined?-1:R.p[id]);R.done=1;R.t1=Date.now()}R.i=Math.max(0,R.i+d);R.u=Date.now();save();quiz();scrollTo(0,0)}
// ผลชุดคละ: แยกข้อที่เคยถูก (ลืมไหม) กับข้อใหม่ แล้วชี้หัวข้อที่ควรกลับไปอ่าน
const mxSum=(R,qs,bad)=>{const o=new Set(R.old||[]),f=a=>`${a.filter(q=>R.p[q.id]===q.a).length} of ${a.length}`,A=qs.filter(q=>o.has(q.id)),B=qs.filter(q=>!o.has(q.id)),t=[...new Set(bad.map(q=>q.c+'-'+q.t))];
  return`${A.length?`<p>Questions you got right before: ${f(A)} still right.</p>`:''}${B.length?`<p>New questions: ${f(B)} right.</p>`:''}${t.length?`<h2 class="sec">Topics to reread</h2><div class="opt" style="margin:12px 0 20px">${t.map(k=>{const[c,x]=k.split('-');return`<a class="chip" href="#read-${k}">${esc(TT(c,x))}</a>`}).join('')}</div>`:''}`};
function result(){const R=S.run;if(R.mx&&!mxDone(R.mx)){S.b['m:'+R.mx]=Date.now();save()}const qs=R.ids.map(i=>QM[i]),ok=qs.filter(q=>R.p[q.id]===q.a).length,g={};
  for(const q of qs){const x=g[q.c]=g[q.c]||[0,0];x[1]++;if(R.p[q.id]===q.a)x[0]++}
  const wr=qs.filter(q=>R.p[q.id]!==undefined&&R.p[q.id]!==q.a),sk=qs.filter(q=>R.p[q.id]===undefined);
  app.innerHTML=`<div class="q"><h1>${esc(R.title)}</h1><p class="big">${Math.round(ok/qs.length*100)}%</p><p>${ok} of ${qs.length} correct${sk.length?`, ${sk.length} skipped`:''}${R.mock&&R.t1?`, ${Math.round((R.t1-R.t0)/6e4)} min`:''}</p>${wr.length+sk.length?`<p style="color:var(--ink2)">Missed and skipped questions come back for review tomorrow.</p>`:''}${R.mx?mxSum(R,qs,[...wr,...sk]):''}${R.pre?`<p>${wr.length+sk.length?'Now read the summary, looking for the points you missed.':'You know this one. Skim the summary, then finish the questions.'}</p>`:''}
  <div class="act">${R.pre?`<a class="b y" href="#read-${R.pre}">Read the summary</a>`:''}${sk.length?`<button class="b" data-ids="${sk.map(q=>q.id).join(' ')}">Do the ${sk.length} skipped</button>`:''}${wr.length?`<button class="b ${R.pre?'':'y'}" data-ids="${wr.map(q=>q.id).join(' ')}">Retry the ${wr.length} missed</button>`:''}${R.pl?`${nextBtn(wr.length||R.pre?'':'y')||'<span class="tag">Today is done</span>'}<a class="b" href="#home">Back to today</a>`:'<a class="b" href="#exam">Pick another set</a>'}</div>
  <h2 class="sec">Tap a number to see its answer</h2><div class="grid">${qs.map((q,i)=>`<button data-j="${i}" class="${R.p[q.id]===undefined?'sk':R.p[q.id]===q.a?'ok':'no'}">${i+1}</button>`).join('')}</div>
  ${Object.keys(g).length>1?`<h2 class="sec">By system</h2><div class="sys" style="display:block">${CATS.filter(c=>g[c.id]).map(c=>`<div><b>${esc(c.name)}</b><span>${g[c.id][0]}/${g[c.id][1]}</span><span class="bar"><i style="width:${g[c.id][0]/g[c.id][1]*100}%"></i></span></div>`).join('')}</div>`:''}</div>`}
/* ---------- mock / ทำซ้ำ ---------- */
function mockIds(n){const out=[],u=new Set();for(const c of [...CATS].sort((a,b)=>a.tos-b.tos)){const k=Math.max(1,Math.round(c.tos/TOS*n)),p=(c.id==='er'?Q.filter(q=>q.er):byCat(c.id)).filter(q=>!u.has(q.id)),x=shuf(p.filter(q=>!st(q.id))).concat(shuf(p.filter(q=>st(q.id)))).slice(0,k);x.forEach(q=>u.add(q.id));out.push(...x)}return shuf(out).slice(0,n).map(q=>q.id)}
function mock(){app.innerHTML=`<div class="w pad"><h1>Mock exam</h1><p style="max-width:40em">Questions are drawn from every system in the proportions of the official blueprint. Answers stay hidden until you submit. The exam length has not been announced, so the clock counts up.</p><div class="act"><button class="b" data-mock="50">50 questions</button><button class="b" data-mock="100">100 questions</button><button class="b y" data-mock="250">250, same as the real exam</button></div>
  <table style="max-width:560px;margin-top:28px"><thead><tr><th>System</th><th>Questions in the real exam</th></tr></thead><tbody>${CATS.map(c=>`<tr><td>${esc(c.name)}</td><td>${c.tos}</td></tr>`).join('')}</tbody></table></div>`}
function redo(){const w=due(),n=ready().length,g={};for(const q of w)g[q.c]=(g[q.c]||0)+1;
  app.innerHTML=`<div class="w pad"><h1>Weak questions</h1>${w.length?`<p style="max-width:42em">${N(w.length,'question')} missed or skipped${n?`, ${n} due for review now`:', none due today'}. A question leaves this list after two correct reviews: the next day, then 7 days later. Missing or skipping it again starts the count over.</p><div class="act">${n?`<button class="b y" data-start="rdy">Review the ${n} due</button>`:''}<button class="b" data-start="wrong">Do all ${w.length}</button></div>${[1,2,3].some(k=>w.some(q=>why(q.id)===k))?`<h2 class="sec">Why you missed them</h2><div class="sys" style="display:block">${[1,2,3].map(k=>[k,w.filter(q=>why(q.id)===k).length]).filter(x=>x[1]).map(([k,n])=>`<div><span><b>${WHY[k][0]}</b><small>${WHY[k][1]}</small></span><button class="b" data-start="why:${k}">${N(n,'question')}</button></div>`).join('')}</div><h2 class="sec">By system</h2>`:''}<div class="sys" style="display:block">${CATS.filter(c=>g[c.id]).map(c=>`<div><b>${esc(c.name)}</b><button class="b" data-start="cw:${c.id}">${N(g[c.id],'question')}</button></div>`).join('')}</div>`:'<p>Nothing here yet. Questions you miss or skip will collect on this page.</p><div class="act"><a class="b p" href="#exam">Go to questions</a></div>'}</div>`}
/* ---------- เหตุการณ์ ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-start],[data-read],[data-ids],[data-o],[data-a],[data-j],[data-mock],[data-z],[data-why],[data-full]');if(e.target.closest('#lb')){$('#lb').hidden=true;return}if(!b)return;const d=b.dataset;
  if('full'in d){S.b['v:full']=full()?-Date.now():Date.now();save();$('#det').hidden=!full();b.textContent=FXT();b.setAttribute('aria-expanded',full())}
  else if(d.why){const id=S.run.ids[S.run.i],n=+d.why;S.b['w:'+id]=(why(id)===n?-1:1)*(Date.now()-Date.now()%10+n);save();const y=scrollY;quiz();scrollTo(0,y);const f=$(`[data-why="${n}"]`);if(f)f.focus({preventScroll:true})}
  else if(d.start==='mx'&&mxHalf()){S.run={...mxHalf(),u:Date.now()};save();location.hash==='#go'?quiz():location.hash='go'}
  else if(d.start){const[q,t,pl,ex]=pick(d.start);start(q.map(x=>x.id),t,0,pl,ex)}else if(d.read){const[c,t]=d.read.split(':'),k=RK(c,t);S.b[k]=S.b[k]>0&&!d.go?-Date.now():Date.now();save();if(d.go){const[q,n]=pick('pt:'+d.read);start(q.map(x=>x.id),n,0,1)}else{const e=b.closest('[data-rd]');e.outerHTML=doneBtns(c,t,Q.filter(q=>q.c===c&&q.t===t).length);const f=$(`[data-rd="${d.read}"] button`);if(f)f.focus({preventScroll:true})}}else if(d.ids)start(d.ids.split(' '),'Selected set');else if(d.o)answer(+d.o);
  else if(d.mock)start(mockIds(+d.mock),`Mock ${d.mock}`,1);else if(d.j){S.run.i=+d.j;S.run.done=1;quiz();scrollTo(0,0)}
  else if('z'in d){$('#lb').innerHTML=`<img src="${b.getAttribute('src')}" alt="">`;$('#lb').hidden=false}
  else if(d.a==='bm'){const id=S.run.ids[S.run.i];S.b[id]=S.b[id]>0?-Date.now():Date.now();save();const y=scrollY;quiz();scrollTo(0,y)}else if(d.a)move(d.a==='next'?1:-1)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#lb').hidden=true;if(!location.hash.startsWith('#go')||/INPUT|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k==='arrowright')move(1);else if(k==='arrowleft')move(-1);else{const i='abcde'.indexOf(k)>=0?'abcde'.indexOf(k):+k-1,b=$(`[data-o="${i}"]`);if(b)b.click()}});
function route(){const[p,c,t]=(location.hash.slice(1)||'home').split('-');clearInterval(ck);if(p!=='read')document.body.classList.remove('hy');
  ({home,plan,read:()=>read(c,t),exam:()=>exam(c),mock,redo,go:quiz}[p]||home)();
  document.querySelectorAll('.top nav a').forEach(a=>{const o=a.dataset.n===p||(p==='go'&&a.dataset.n==='exam')||(p==='plan'&&a.dataset.n==='home');a.classList.toggle('on',o);o?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});if(!t)scrollTo(0,0)}
addEventListener('hashchange',route);let dd=today();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==dd){dd=today();if(atHome())route()}});route();
}
