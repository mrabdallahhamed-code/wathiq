'use strict';
/* ================= config ================= */
const SB_URL='https://nnhtllairoufeqrllctl.supabase.co';
const SB_KEY='sb_publishable_hCjZyf1HtJay665XxLEwsw_rcAO1AIS';
const sb=window.__mockSupabase||window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});

/* ================= helpers ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n||0).toLocaleString('ar-SA');
const nid=n=>Number(n).toLocaleString('ar-SA',{useGrouping:false});
const sar=n=>num(n)+' ر.س';
const pad=n=>String(n).padStart(2,'0');
const isoDate=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const TODAY=isoDate(new Date());
const fd=s=>{if(!s)return '—';const d=new Date(s+'T00:00');return d.toLocaleDateString('ar-SA-u-ca-gregory',{weekday:'short',day:'numeric',month:'long'})};
const fdy=s=>{if(!s)return '—';const d=new Date(s+'T00:00');return d.toLocaleDateString('ar-SA-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'})};
const addDays=(s,n)=>{const d=new Date(s+'T00:00');d.setDate(d.getDate()+n);return isoDate(d)};
const dDiff=(a,b)=>Math.round((new Date(a+'T00:00')-new Date(b+'T00:00'))/864e5);
function toast(m,bad){document.querySelectorAll('.toast').forEach(x=>x.remove());const t=document.createElement('div');t.className='toast';if(bad)t.style.background='var(--bad)';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2600)}
function closeL(){$('#layer').innerHTML=''}
function modal(title,body,onSubmit,submitLabel='حفظ'){
 $('#layer').innerHTML=`<div class="modal"><form id="mf" novalidate><h2 style="margin:0;font-family:var(--display);font-size:19px">${title}</h2>${body}<div id="mferr"></div><div class="actions"><button class="btn pri" type="submit">${submitLabel}</button><button class="btn" type="button" onclick="closeL()">إلغاء</button></div></form></div>`;
 const f=$('#mf');const first=f.querySelector('input,select,textarea');first&&first.focus();
 f.onsubmit=async e=>{e.preventDefault();if(!f.reportValidity())return;const b=f.querySelector('.btn.pri');b.disabled=true;
  try{await onSubmit(f);}catch(err){$('#mferr').innerHTML=`<div class="err">${esc(arMsg(err))}</div>`;b.disabled=false}};
}
const val=id=>{const el=document.getElementById(id);return el?el.value.trim():''};
function arMsg(err){const m=(err&&(err.message||err.error_description))||String(err);
 if(/Invalid login/i.test(m))return 'البريد أو كلمة المرور غير صحيحة.';
 if(/Email not confirmed/i.test(m))return 'لم يُفعَّل البريد بعد. افتح الرسالة التي وصلتك واضغط رابط التفعيل.';
 if(/already registered|already been registered/i.test(m))return 'هذا البريد مسجل مسبقًا. سجّل الدخول بدل إنشاء حساب.';
 if(/Password should be/i.test(m))return 'كلمة المرور قصيرة. استخدم ٨ أحرف على الأقل.';
 if(/rate limit|too many/i.test(m))return 'محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.';
 if(/Failed to fetch|NetworkError/i.test(m))return 'تعذّر الاتصال بالخادم. تحقق من الإنترنت ثم حاول مرة أخرى.';
 if(/TRUST_INSUFFICIENT/.test(m))return m.replace(/^.*TRUST_INSUFFICIENT:\s*/,'');
 if(/row-level security|permission denied/i.test(m))return 'ليست لديك صلاحية لهذا الإجراء.';
 return 'حدث خطأ: '+m}

/* ================= data layer ================= */
const S={user:null,me:null,office:null,members:[],invites:[],clients:[],cases:[],events:[],tasks:[],payments:[],expenses:[],visits:[],attendance:[],custody:[],trust_tx:[]};
const ORDER={clients:['name',true],cases:['id',false],events:['event_date',true],tasks:['due_date',true],payments:['due_date',true],expenses:['spent_on',false],visits:['created_at',false],members:['created_at',true],invites:['created_at',false],attendance:['day',false],custody:['tx_date',false],trust_tx:['tx_date',false]};
async function load(...tables){await Promise.all(tables.map(async t=>{
  if(t==='invites'&&!isAdmin()){S.invites=[];return}
  const [col,asc]=ORDER[t];const {data,error}=await sb.from(t).select('*').order(col,{ascending:asc});if(error)throw error;S[t]=data||[]}))}
async function ins(t,row){const {data,error}=await sb.from(t).insert(row).select().single();if(error)throw error;return data}
async function upd(t,id,patch,key='id'){const {error}=await sb.from(t).update(patch).eq(key,id);if(error)throw error}
async function del(t,id,key='id'){const {error}=await sb.from(t).delete().eq(key,id);if(error)throw error}
const isAdmin=()=>S.me&&S.me.role==='admin';
const ROLE={admin:'مدير المكتب',lawyer:'محامٍ',secretary:'سكرتارية',accountant:'محاسب'};
const cl=id=>S.clients.find(c=>c.id===id)||{name:'—'};
const mem=id=>S.members.find(m=>m.user_id===id)||{full_name:'غير مسند'};
const cs=id=>S.cases.find(c=>c.id===id);
const casePaid=c=>S.payments.filter(p=>p.case_id===c.id&&p.status==='مسددة').reduce((s,p)=>s+Number(p.amount),0);
const nextHearing=c=>{const e=S.events.filter(e=>e.case_id===c.id&&e.event_date>=TODAY).sort((a,b)=>(a.event_date+(a.event_time||'')).localeCompare(b.event_date+(b.event_time||'')))[0];return e?e.event_date:''};
const CHECKS=[['court','تحديد المحكمة ودرجة التقاضي',c=>!!(c.court&&c.degree)],['lawyer','إسناد محامٍ مسؤول',c=>!!c.lawyer_id],['poa','إرفاق الوكالة',c=>!!c.checklist?.poa],['petition','صحيفة الدعوى',c=>!!c.checklist?.petition],['docs','المستندات المؤيدة',c=>!!c.checklist?.docs],['najiz','قيد الدعوى في ناجز',c=>!!c.najiz_no]];
const ready=c=>Math.round(CHECKS.filter(k=>k[2](c)).length/CHECKS.length*100);
const isLate=p=>p.status!=='مسددة'&&p.due_date&&p.due_date<TODAY;
const payState=p=>p.status==='مسددة'?'مسددة':isLate(p)?'متأخرة':'مستحقة';
const taskLate=t=>t.status!=='منجزة'&&t.due_date&&t.due_date<TODAY;
const appealDeadline=c=>c.judged_on?addDays(c.judged_on,30):null;

/* ================= icons ================= */
const IC={home:'<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',cases:'<path d="M4 7h16v13H4zM9 7V4h6v3M4 12h16"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',clients:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 3.5 6"/>',tasks:'<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',finance:'<rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="12" cy="12.5" r="2.5"/><path d="M6 10v5M18 10v5"/>',team:'<circle cx="12" cy="7" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/>',library:'<path d="M4 4h5v16H4zM10 4h5v16h-5zM16 5l4 1-3 14-4-1z"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',intake:'<path d="M4 4h16v6H4zM4 14h7v6H4zM15 14l2 2 4-4"/>',more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',collapse:'<path d="M9 6l6 6-6 6"/><path d="M4 4v16"/>',expand:'<path d="M15 6l-6 6 6 6"/><path d="M20 4v16"/>',download:'<path d="M12 3v12M7 10l5 5 5-5M4 19h16"/>',out:'<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11"/>'};
const svg=(k,s)=>`<svg ${s?`width="${s}" height="${s}"`:''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;

/* ================= auth screens ================= */
const authCard=(inner)=>`<div class="auth"><div class="auth-card"><div class="auth-brand"><div class="seal">و</div><div><b>منصة وثيق</b><small style="display:block;color:var(--muted)">لإدارة مكاتب المحاماة · من إتقان</small></div></div>${inner}</div></div>`;
function showLogin(msg){document.body.dataset.screen='auth';$('#root').innerHTML=authCard(`<h1>تسجيل الدخول</h1>${msg?`<div class="okmsg">${esc(msg)}</div>`:''}
 <form id="lf" class="fld" style="gap:12px;color:inherit"><label class="fld">البريد الإلكتروني<input id="le" type="email" dir="ltr" autocomplete="email" required></label><label class="fld">كلمة المرور<input id="lp" type="password" dir="ltr" autocomplete="current-password" required></label><div id="lerr"></div><button class="btn pri" style="justify-content:center;padding:11px">دخول</button></form>
 <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:14px"><button class="linkbtn" onclick="showSignup()">إنشاء حساب جديد</button><button class="linkbtn" onclick="showForgot()">نسيت كلمة المرور؟</button></div>${standalone()?'':`<button class="btn" style="justify-content:center" onclick="installApp()">${svg('download',16)} ثبّت وثيق كتطبيق على جهازك</button>`}`);
 $('#le').focus();
 $('#lf').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.btn');b.disabled=true;$('#lerr').innerHTML='';
  const {error}=await sb.auth.signInWithPassword({email:$('#le').value.trim(),password:$('#lp').value});
  if(error){$('#lerr').innerHTML=`<div class="err">${esc(arMsg(error))}</div>`;b.disabled=false;return}
  boot()}}
function showSignup(){$('#root').innerHTML=authCard(`<h1>إنشاء حساب</h1><p>إذا دعاك مكتبك، سجّل بنفس البريد الذي وصلته الدعوة عليه.</p>
 <form id="sf" style="display:flex;flex-direction:column;gap:12px"><label class="fld">الاسم الكامل<input id="sn" required autocomplete="name"></label><label class="fld">البريد الإلكتروني<input id="se" type="email" dir="ltr" autocomplete="email" required></label><label class="fld">كلمة المرور (٨ أحرف على الأقل)<input id="sp" type="password" dir="ltr" minlength="8" autocomplete="new-password" required></label><div id="serr"></div><button class="btn pri" style="justify-content:center;padding:11px">إنشاء الحساب</button></form>
 <button class="linkbtn" style="font-size:14px" onclick="showLogin()">لديّ حساب، أريد الدخول</button>`);
 $('#sn').focus();
 $('#sf').onsubmit=async e=>{e.preventDefault();if(!e.target.reportValidity())return;const b=e.target.querySelector('.btn');b.disabled=true;$('#serr').innerHTML='';
  const {data,error}=await sb.auth.signUp({email:$('#se').value.trim(),password:$('#sp').value,options:{data:{full_name:$('#sn').value.trim()},emailRedirectTo:location.origin+location.pathname}});
  if(error){$('#serr').innerHTML=`<div class="err">${esc(arMsg(error))}</div>`;b.disabled=false;return}
  if(data.session){boot();return}
  showLogin('أرسلنا رسالة تفعيل إلى بريدك. افتحها واضغط رابط التفعيل، ثم سجّل الدخول هنا.')}}
function showForgot(){$('#root').innerHTML=authCard(`<h1>استعادة كلمة المرور</h1><p>أسرع طريقة: اطلب من مدير مكتبك أن يعيّن لك كلمة مرور جديدة من قسم الفريق. أو اكتب بريدك هنا وسنرسل لك رابطًا.</p>
 <form id="ff" style="display:flex;flex-direction:column;gap:12px"><label class="fld">البريد الإلكتروني<input id="fe" type="email" dir="ltr" required></label><div id="ferr"></div><button class="btn pri" style="justify-content:center;padding:11px">أرسل الرابط</button></form><button class="linkbtn" style="font-size:14px" onclick="showLogin()">رجوع لتسجيل الدخول</button>`);
 $('#ff').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.btn');b.disabled=true;
  const {error}=await sb.auth.resetPasswordForEmail($('#fe').value.trim(),{redirectTo:location.origin+location.pathname});
  if(error){$('#ferr').innerHTML=`<div class="err">${esc(arMsg(error))}</div>`;b.disabled=false;return}
  showLogin('إذا كان البريد مسجلًا، فستصلك رسالة فيها رابط تعيين كلمة المرور.')}}
function showNewPassword(){document.body.dataset.screen='auth';$('#root').innerHTML=authCard(`<h1>كلمة مرور جديدة</h1><form id="np" style="display:flex;flex-direction:column;gap:12px"><label class="fld">كلمة المرور الجديدة<input id="npp" type="password" dir="ltr" minlength="8" required autocomplete="new-password"></label><div id="nperr"></div><button class="btn pri" style="justify-content:center;padding:11px">حفظ</button></form>`);
 $('#np').onsubmit=async e=>{e.preventDefault();if(!e.target.reportValidity())return;const {error}=await sb.auth.updateUser({password:$('#npp').value});
  if(error){$('#nperr').innerHTML=`<div class="err">${esc(arMsg(error))}</div>`;return}history.replaceState(null,'',location.pathname);toast('تم تغيير كلمة المرور');boot()}}
function showCreateOffice(){document.body.dataset.screen='auth';const nm=S.user?.user_metadata?.full_name||'';
 $('#root').innerHTML=authCard(`<h1>أنشئ مكتبك</h1><p>حسابك جاهز، لكنه غير مرتبط بمكتب. إذا كان مكتبك يستخدم وثيق، اطلب من مدير المكتب دعوتك ببريدك <b dir="ltr">${esc(S.user.email)}</b>. أو أنشئ مكتبًا جديدًا وتصبح مديره.</p>
 <form id="cf" style="display:flex;flex-direction:column;gap:12px"><label class="fld">اسم المكتب<input id="co" required placeholder="مثال: شركة تكافؤ للمحاماة والاستشارات القانونية"></label><label class="fld">اسمك<input id="cn" required value="${esc(nm)}"></label><div id="cerr"></div><button class="btn pri" style="justify-content:center;padding:11px">إنشاء المكتب</button></form>
 <div style="display:flex;justify-content:space-between;gap:8px;font-size:14px"><button class="linkbtn" onclick="boot()">وصلتني دعوة، تحقق مرة أخرى</button><button class="linkbtn" onclick="signOut()">تسجيل الخروج</button></div>`);
 $('#cf').onsubmit=async e=>{e.preventDefault();if(!e.target.reportValidity())return;const b=e.target.querySelector('.btn');b.disabled=true;
  const {error}=await sb.rpc('create_office',{p_office_name:$('#co').value.trim(),p_full_name:$('#cn').value.trim()});
  if(error){$('#cerr').innerHTML=`<div class="err">${esc(arMsg(error))}</div>`;b.disabled=false;return}boot()}}
async function signOut(){await sb.auth.signOut();Object.keys(S).forEach(k=>S[k]=Array.isArray(S[k])?[]:null);location.hash='';showLogin()}

/* ================= boot ================= */
let booting=false;
async function boot(){if(booting)return;booting=true;
 try{
  $('#root').innerHTML='<div class="loading">جارٍ التحميل…</div>';
  const {data:{session}}=await sb.auth.getSession();
  if(!session){showLogin();return}
  S.user=session.user;
  if(/access_token|error_description/.test(location.hash))history.replaceState(null,'',location.pathname);
  await sb.rpc('join_by_invite');
  const {data:me,error}=await sb.from('members').select('*').eq('user_id',S.user.id).maybeSingle();
  if(error)throw error;
  if(!me){showCreateOffice();return}
  S.me=me;
  const {data:off}=await sb.from('offices').select('*').eq('id',me.office_id).single();S.office=off;
  await load('members','invites','clients','cases','events','tasks','payments','expenses','visits','attendance','custody','trust_tx');
  shell();render();
 }catch(err){$('#root').innerHTML=authCard(`<div class="err">${esc(arMsg(err))}</div><button class="btn pri" style="justify-content:center" onclick="boot()">حاول مرة أخرى</button><button class="linkbtn" onclick="signOut()">تسجيل الخروج</button>`)}
 finally{booting=false}}

/* ================= shell ================= */
const MAIN=[['home','الرئيسية'],['cases','القضايا'],['calendar','التقويم والجلسات'],['clients','الموكلون'],['tasks','المهام'],['finance','الأتعاب والمصروفات']];
const MORE=[['intake','الاستقبال والزيارات'],['team','الفريق'],['library','المكتبة القانونية']];
const LBL=Object.fromEntries([...MAIN,...MORE,['settings','الإعدادات']]);
let moreOpen=false,mini=false;try{mini=localStorage.getItem('wq-mini')==='1'}catch(e){}
function shell(){document.body.dataset.screen='app';
 $('#root').innerHTML=`<div class="app ${mini?'mini':''}"><aside class="side" id="side">
 <div class="brand"><div class="seal">و</div><div class="brand-txt"><b style="font-size:19px">منصة وثيق</b><small>لإدارة مكاتب المحاماة</small></div></div>
 <div class="ws-chip"><small style="opacity:.6;display:block">مساحة عمل المكتب</small><b>${esc(S.office?.name||'')}</b></div>
 <nav class="nav" id="nav"></nav><div class="nav2" id="nav2"></div><div class="foot">وثيق من إتقان لخدمات الأعمال</div></aside>
 <div class="side-bg" onclick="$('#side').classList.remove('open')"></div>
 <div class="main"><header class="top"><label class="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" placeholder="ابحث برقم القضية أو اسم الموكل…" aria-label="بحث"></label>
 <div class="user"><button class="iconbtn" id="themeBtn" aria-label="تبديل السمة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button><div class="av">${esc((S.me.full_name||'؟')[0])}</div><div class="nm"><b style="font-size:13.5px;display:block;line-height:1.2">${esc(S.me.full_name)}</b><small style="color:var(--muted);font-size:12px">${ROLE[S.me.role]}</small></div></div></header>
 <main class="content" id="view"></main></div></div><nav class="tabbar" id="tabbar" aria-label="التنقل السريع"></nav>`;
 $('#q').addEventListener('input',()=>{if(route()!=='cases')location.hash='cases';else renderView()});
 $('#themeBtn').onclick=()=>{const r=document.documentElement;const dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=dark?'light':'dark'};}
function navItem(k,r){const c=k==='cases'?S.cases.filter(c=>c.stage<4).length:k==='tasks'?S.tasks.filter(t=>t.status!=='منجزة').length:k==='intake'?S.visits.filter(v=>v.status==='بانتظار الفحص').length:0;
 return `<a href="#${k}" class="${k===r?'on':''}" title="${LBL[k]}">${svg(k)}<span class="lbl">${LBL[k]}</span>${c?`<span class="cnt">${num(c)}</span>`:''}</a>`}
function renderNav(r){const show=moreOpen||MORE.some(m=>m[0]===r);
 $('#nav').innerHTML=MAIN.map(m=>navItem(m[0],r)).join('')+`<button class="more-btn" onclick="moreOpen=!moreOpen;renderNav(route())" aria-expanded="${show}" title="المزيد">${svg('more')}<span class="lbl">${show?'إخفاء الأدوات':'المزيد من الأدوات'}</span></button>`+(show?MORE.map(m=>navItem(m[0],r)).join(''):'');
 $('#nav2').innerHTML=(standalone()?'':`<button class="more-btn" style="opacity:.85;color:#f0d49d" onclick="installApp()" title="تثبيت التطبيق">${svg('download')}<span class="lbl">تثبيت التطبيق</span></button>`)+navItem('settings',r)+`<button class="more-btn" onclick="toggleMini()" title="${mini?'توسيع القائمة':'تصغير القائمة'}">${svg(mini?'expand':'collapse')}<span class="lbl">تصغير القائمة</span></button>`;
 $('#tabbar').innerHTML=['home','cases','calendar','clients'].map(k=>`<a href="#${k}" class="${k===r?'on':''}">${svg(k)}<span>${LBL[k].split(' ')[0]}</span></a>`).join('')+`<button onclick="moreOpen=true;renderNav(route());$('#side').classList.add('open')">${svg('more')}<span>المزيد</span></button>`}
function toggleMini(){mini=!mini;$('.app').classList.toggle('mini',mini);try{localStorage.setItem('wq-mini',mini?'1':'0')}catch(e){}renderNav(route())}
const V={};
function route(){const h=location.hash.slice(1);return V[h]?h:'home'}
function renderView(){$('#view').innerHTML=V[route()]()}
function render(){if(document.body.dataset.screen!=='app')return;const r=route();renderNav(r);renderView();$('#side')&&$('#side').classList.remove('open')}
window.addEventListener('hashchange',()=>{closeL();render();window.scrollTo(0,0)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeL()});
async function refresh(...t){await load(...t);render()}
async function run(fn,okMsg){try{await fn();if(okMsg)toast(okMsg)}catch(err){toast(arMsg(err),true)}}

/* ================= shared bits ================= */
const STAGES=['دراسة وقبول','تجهيز وإيداع','منظورة','صدر حكم','مغلقة'];
const stPill=s=>`<span class="pill ${['p-mute','p-warn','p-info','p-acc','p-ok'][s]}">${STAGES[s]}</span>`;
const TYPES=['تجاري','عمالي','عام','أحوال شخصية','تنفيذ','إداري','جزائي'];
const COURT_BY={'تجاري':'المحكمة التجارية','عمالي':'المحكمة العمالية','عام':'المحكمة العامة','أحوال شخصية':'محكمة الأحوال الشخصية','تنفيذ':'محكمة التنفيذ','إداري':'المحكمة الإدارية (ديوان المظالم)','جزائي':'المحكمة الجزائية'};
const KINDS={'جلسة':'var(--brand)','استشارة':'var(--info)','مهمة':'var(--muted)','خبير':'var(--accent)','موعد نظامي':'var(--bad)'};
const evStyle=k=>`background:color-mix(in srgb,${KINDS[k]||'var(--muted)'} 16%,transparent);color:${KINDS[k]||'var(--muted)'}`;
const opts=(arr,sel)=>arr.map(a=>{const [v,l]=Array.isArray(a)?a:[a,a];return `<option value="${esc(v)}" ${String(v)===String(sel??'')?'selected':''}>${esc(l)}</option>`}).join('');
const clientOpts=sel=>`<option value="">— بدون —</option>`+opts(S.clients.map(c=>[c.id,c.name]),sel);
const memberOpts=sel=>`<option value="">— غير مسند —</option>`+opts(S.members.map(m=>[m.user_id,m.full_name]),sel);
const caseOpts=sel=>`<option value="">— بدون قضية —</option>`+opts(S.cases.map(c=>[c.id,nid(c.id)+' — '+c.title]),sel);
const emptyBox=(t,s,btn)=>`<div class="empty"><b>${t}</b>${s}${btn?`<div style="margin-top:12px">${btn}</div>`:''}</div>`;
const nOrNull=v=>v===''?null:Number(v);

/* ================= HOME ================= */
V.home=()=>{
 const h=new Date().getHours();const greet=h<12?'صباح الخير':'مساء الخير';
 const deadlines=S.cases.filter(c=>c.judged_on&&c.stage===3).map(c=>({c,d:appealDeadline(c)})).filter(x=>x.d>=TODAY).sort((a,b)=>a.d.localeCompare(b.d));
 const upcoming=S.events.filter(e=>e.event_date>=TODAY).sort((a,b)=>(a.event_date+(a.event_time||'')).localeCompare(b.event_date+(b.event_time||''))).slice(0,6);
 const lateTasks=S.tasks.filter(taskLate);
 const dueAll=S.payments.filter(p=>p.status!=='مسددة');const due=dueAll.reduce((s,p)=>s+Number(p.amount),0);const lateCount=dueAll.filter(isLate).length;
 const week=S.events.filter(e=>e.kind==='جلسة'&&e.event_date>=TODAY&&e.event_date<=addDays(TODAY,7)).length;
 const incomplete=S.cases.filter(c=>c.stage<2&&ready(c)<100);
 const pending=S.visits.filter(v=>v.status==='بانتظار الفحص').length;
 const first=!S.cases.length&&!S.clients.length;
 return `<div class="head"><div><p>${fdy(TODAY)}</p><h1>${greet} يا ${esc(S.me.full_name.split(' ')[0])}</h1></div><div class="actions"><button class="btn" onclick="newEvent()">+ موعد</button><button class="btn pri" onclick="newCase()">+ قضية جديدة</button></div></div>
 ${first?`<section class="panel" style="border-color:var(--brand);background:var(--brand-soft)"><h2 style="margin-bottom:6px">أهلًا بك في وثيق 👋</h2><p style="margin:0 0 12px;color:var(--muted)">ابدأ بثلاث خطوات: أضف أول موكل، ثم افتح له قضية، ثم سجّل موعد الجلسة. وادعُ زملاءك من قسم الفريق.</p><div class="actions"><button class="btn pri" onclick="editClient()">١. أضف موكلًا</button><button class="btn" onclick="newCase()">٢. افتح قضية</button><button class="btn" onclick="location.hash='team'">٣. ادعُ فريقك</button></div></section>`:''}
 ${deadlines.map(x=>`<div class="alert"><div><b>موعد اعتراض يقترب:</b> القضية ${nid(x.c.id)} «${esc(x.c.title)}»، وآخر يوم للاعتراض هو <b>${fd(x.d)}</b> (بعد ${num(dDiff(x.d,TODAY))} يومًا). <a href="#" onclick="openCase(${x.c.id});return false" style="color:var(--bad);font-weight:600">افتح القضية</a></div></div>`).join('')}
 ${pending?`<a href="#intake" class="panel" style="display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit"><span style="color:var(--warn)">${svg('intake',22)}</span><b style="flex:1">${num(pending)} زيارة بانتظار قرار القبول</b><span class="btn">اعرضها ←</span></a>`:''}
 <div class="kpis"><div class="kpi"><span>قضايا منظورة</span><b>${num(S.cases.filter(c=>c.stage<4).length)}</b></div><div class="kpi"><span>جلسات خلال ٧ أيام</span><b>${num(week)}</b></div><div class="kpi"><span>مهام متأخرة</span><b style="${lateTasks.length?'color:var(--bad)':''}">${num(lateTasks.length)}</b></div><div class="kpi"><span>أتعاب لم تُحصّل</span><b>${sar(due)}</b>${lateCount?`<em class="down">${num(lateCount)} دفعة متأخرة</em>`:''}</div></div>
 <div class="grid g2"><section class="panel"><h2>المواعيد القادمة <a href="#calendar">التقويم ←</a></h2>${upcoming.length?`<div class="list">${upcoming.map(evRow).join('')}</div>`:emptyBox('لا مواعيد قادمة','سجّل جلساتك واستشاراتك لتظهر هنا.',`<button class="btn" onclick="newEvent()">+ موعد</button>`)}</section>
 <section class="panel"><h2>مهام متأخرة <a href="#tasks">كل المهام ←</a></h2>${lateTasks.length?`<div class="list">${lateTasks.map(t=>`<div class="row"><div class="t"><b>${esc(t.title)}</b><small>${esc(mem(t.assignee).full_name)} · كان موعدها ${fd(t.due_date)}</small></div><span class="pill p-bad">متأخرة</span></div>`).join('')}</div>`:emptyBox('لا مهام متأخرة','عمل منظم 👍')}</section></div>
 ${incomplete.length?`<section class="panel"><h2>ملفات لم تكتمل للإيداع <a href="#cases">القضايا ←</a></h2><div class="list">${incomplete.map(c=>`<div class="row" style="cursor:pointer" onclick="openCase(${c.id})"><div class="ring" style="--v:${ready(c)}"><span>${num(ready(c))}٪</span></div><div class="t"><b>${esc(c.title)}</b><small>${esc(cl(c.client_id).name)} · ${esc(c.court||'المحكمة لم تُحدد')}</small></div>${stPill(c.stage)}</div>`).join('')}</div></section>`:''}`};
function evRow(e){const c=e.case_id&&cs(e.case_id);return `<div class="row ev-click" onclick="editEvent(${e.id})"><span class="time" style="width:auto;min-width:52px">${esc(e.event_time||'—')}</span><div class="t"><b>${esc(e.title)}</b><small>${fd(e.event_date)}${c?' · '+esc(c.court||'')+' · '+esc(mem(c.lawyer_id).full_name):''}</small></div><span class="pill" style="${evStyle(e.kind)}">${esc(e.kind)}</span></div>`}

/* ================= CASES ================= */
let caseMode='table',caseFilter='الكل';
V.cases=()=>{const q=(($('#q')||{}).value||'').trim();
 const list=S.cases.filter(c=>(caseFilter==='الكل'||c.case_type===caseFilter)&&(!q||[c.title,cl(c.client_id).name,String(c.id),c.opponent,c.najiz_no].join(' ').includes(q)));
 return `<div class="head"><div><h1>القضايا</h1><p>كل الملفات في مكان واحد: من دراسة القضية حتى إغلاقها.</p></div><div class="actions"><button class="btn pri" onclick="newCase()">+ قضية جديدة</button></div></div>
 ${S.cases.length?`<div class="toolbar"><div class="seg"><button class="${caseMode==='table'?'on':''}" onclick="caseMode='table';renderView()">جدول</button><button class="${caseMode==='board'?'on':''}" onclick="caseMode='board';renderView()">مراحل العمل</button></div><select class="f" aria-label="نوع القضية" onchange="caseFilter=this.value;renderView()">${opts(['الكل',...TYPES],caseFilter)}</select><span style="color:var(--muted);font-size:13px">${num(list.length)} قضية</span></div>
 ${caseMode==='table'?`<div class="tablewrap"><table><thead><tr><th>الرقم</th><th>القضية</th><th>الموكل</th><th>النوع</th><th>المحكمة</th><th>المرحلة</th><th>المحامي</th><th>الجلسة القادمة</th><th>الجاهزية</th></tr></thead><tbody>${list.map(c=>`<tr onclick="openCase(${c.id})"><td class="num">${nid(c.id)}</td><td><b>${esc(c.title)}</b></td><td>${esc(cl(c.client_id).name)}</td><td>${esc(c.case_type)}</td><td>${esc(c.court||'—')}</td><td>${stPill(c.stage)}</td><td>${esc(mem(c.lawyer_id).full_name)}</td><td>${fd(nextHearing(c))}</td><td><div style="display:flex;gap:8px;align-items:center"><div class="bar" style="width:70px"><i style="width:${ready(c)}%;${ready(c)<100?'background:var(--warn)':''}"></i></div><small class="num">${num(ready(c))}٪</small></div></td></tr>`).join('')}</tbody></table></div>`
 :`<div class="board">${STAGES.map((s,i)=>{const L=list.filter(c=>c.stage===i);return `<div class="col"><h3>${s}<span class="pill p-mute">${num(L.length)}</span></h3>${L.map(c=>`<div class="card" onclick="openCase(${c.id})"><small>#${nid(c.id)} · ${esc(c.case_type)}</small><b>${esc(c.title)}</b><small>${esc(cl(c.client_id).name)}</small><div class="bar"><i style="width:${ready(c)}%;${ready(c)<100?'background:var(--warn)':''}"></i></div></div>`).join('')||'<small style="color:var(--muted);padding:4px">لا توجد ملفات</small>'}</div>`}).join('')}</div>`}`
 :emptyBox('لا توجد قضايا بعد','افتح أول قضية، ويمكنك إضافة الموكل من نفس النافذة.',`<button class="btn pri" onclick="newCase()">+ قضية جديدة</button>`)}`};

function caseForm(c={}){return `<label class="fld">عنوان القضية<input id="c_title" required value="${esc(c.title||'')}" placeholder="مثال: مطالبة مستحقات عقد مقاولة"></label>
 <div class="grid2f"><label class="fld">الموكل<select id="c_client">${clientOpts(c.client_id)}<option value="__new">+ موكل جديد…</option></select></label><label class="fld">الطرف الآخر<input id="c_opp" value="${esc(c.opponent||'')}"></label></div>
 <div id="c_newclient" hidden><label class="fld">اسم الموكل الجديد<input id="c_newname"></label></div>
 <div class="grid2f"><label class="fld">نوع القضية<select id="c_type" onchange="const ct=document.getElementById('c_court');if(!ct.value)ct.value=(COURT_BY[this.value]||'')">${opts(TYPES,c.case_type||'تجاري')}</select></label><label class="fld">المحامي المسؤول<select id="c_lawyer">${memberOpts(c.lawyer_id??(c.id?'':S.me.user_id))}</select></label></div>
 <div class="grid2f"><label class="fld">المحكمة<input id="c_court" value="${esc(c.court??(c.id?'':COURT_BY['تجاري']))}"></label><label class="fld">درجة التقاضي<select id="c_degree">${opts(['الدرجة الأولى','الاستئناف','العليا','—'],c.degree||'الدرجة الأولى')}</select></label></div>
 <div class="grid2f"><label class="fld">الأتعاب المتفق عليها (ر.س)<input id="c_fee" type="number" min="0" step="any" value="${esc(c.fee??'')}"></label><label class="fld">رقم القضية في ناجز<input id="c_najiz" dir="ltr" value="${esc(c.najiz_no||'')}"></label></div>
 <label class="fld">ملاحظات<textarea id="c_notes" rows="2">${esc(c.notes||'')}</textarea></label>`}
function wireCaseForm(){const s=$('#c_client');s.onchange=()=>{$('#c_newclient').hidden=s.value!=='__new';if(s.value==='__new')$('#c_newname').focus()}}
async function readCaseForm(){let client=$('#c_client').value;
 if(client==='__new'){const n=val('c_newname');if(!n)throw new Error('اكتب اسم الموكل الجديد');const nc=await ins('clients',{name:n,kind:/^(شركة|مؤسسة|مصنع)/.test(n)?'شركة':'فرد'});client=nc.id;await load('clients')}
 return {title:val('c_title'),client_id:nOrNull(client),opponent:val('c_opp')||null,case_type:val('c_type'),lawyer_id:val('c_lawyer')||null,court:val('c_court')||null,degree:val('c_degree'),fee:Number(val('c_fee')||0),najiz_no:val('c_najiz')||null,notes:val('c_notes')||null}}
function newCase(){modal('قضية جديدة',caseForm(),async()=>{const row=await readCaseForm();
 const hits=row.opponent?S.clients.filter(c=>c.name.includes(row.opponent)||row.opponent.includes(c.name)):[];
 const c=await ins('cases',row);closeL();await refresh('cases');
 if(location.hash!=='#cases'){location.hash='cases';await new Promise(r=>setTimeout(r,60))}
 toast(hits.length?'⚠️ تنبيه تعارض: الطرف الآخر موكل لديكم ('+hits[0].name+')':'حُفظت القضية رقم '+nid(c.id),!!hits.length);openCase(c.id)},'حفظ القضية');wireCaseForm()}

let caseTab=0;
function openCase(id,tab){const c=cs(id);if(!c)return;if(tab!=null)caseTab=tab;
 const evs=S.events.filter(e=>e.case_id===id).sort((a,b)=>a.event_date.localeCompare(b.event_date));
 const tks=S.tasks.filter(t=>t.case_id===id);const pays=S.payments.filter(p=>p.case_id===id);const exps=S.expenses.filter(x=>x.case_id===id);
 const paid=casePaid(c),dl=appealDeadline(c);
 const tabs=['البيانات','الجاهزية','المواعيد','المهام','المالية'];
 const body=[
 `<dl class="dl"><dt>الموكل</dt><dd>${esc(cl(c.client_id).name)}</dd><dt>الطرف الآخر</dt><dd>${esc(c.opponent||'—')}</dd><dt>النوع</dt><dd>${esc(c.case_type)}</dd><dt>المحكمة</dt><dd>${esc(c.court||'—')}</dd><dt>الدرجة</dt><dd>${esc(c.degree||'—')}</dd><dt>المحامي المسؤول</dt><dd>${esc(mem(c.lawyer_id).full_name)}</dd><dt>رقم ناجز</dt><dd class="num">${esc(c.najiz_no||'لم تُقيَّد بعد')}</dd><dt>الجلسة القادمة</dt><dd>${fd(nextHearing(c))}</dd>${c.judged_on?`<dt>تاريخ الحكم</dt><dd>${fd(c.judged_on)}</dd>`:''}</dl>${c.notes?`<p style="white-space:pre-wrap;background:var(--surface2);padding:10px 12px;border-radius:8px;margin:12px 0 0">${esc(c.notes)}</p>`:''}<div class="actions" style="margin-top:14px"><button class="btn" onclick="editCase(${id})">تعديل البيانات</button><button class="btn" style="color:var(--bad)" onclick="deleteCase(${id})">حذف القضية</button></div>`,
 `<div style="display:flex;gap:14px;align-items:center;margin-bottom:8px"><div class="ring" style="--v:${ready(c)}"><span>${num(ready(c))}٪</span></div><b>${ready(c)<100?'الملف غير جاهز للإيداع بعد':'الملف مكتمل'}</b></div>${CHECKS.map(k=>{const ok=k[2](c),manual=['poa','petition','docs'].includes(k[0]);return `<div class="check ${manual?'tog':''}" ${manual?`onclick="toggleCheck(${id},'${k[0]}')" role="button" tabindex="0"`:''}><i style="background:${ok?'var(--ok-soft)':'var(--surface2)'};color:${ok?'var(--ok)':'var(--muted)'}">${ok?'✓':''}</i>${k[1]}${manual?'':' <small style="color:var(--muted)">(تلقائي من البيانات)</small>'}</div>`}).join('')}<small style="color:var(--muted)">اضغط على البند لتأشيره.</small>`,
 `${evs.length?`<div class="list">${evs.map(evRow).join('')}</div>`:'<p style="color:var(--muted)">لا مواعيد مسجلة.</p>'}<button class="btn" style="margin-top:10px" onclick="newEvent(${id})">+ موعد أو جلسة</button>`,
 `${tks.length?`<div class="list">${tks.map(t=>`<div class="row"><div class="t"><b>${esc(t.title)}</b><small>${esc(mem(t.assignee).full_name)} · ${fd(t.due_date)}</small></div><span class="pill ${taskLate(t)?'p-bad':t.status==='منجزة'?'p-ok':'p-mute'}">${taskLate(t)?'متأخرة':esc(t.status)}</span></div>`).join('')}</div>`:'<p style="color:var(--muted)">لا مهام.</p>'}<button class="btn" style="margin-top:10px" onclick="newTask(${id})">+ مهمة</button>`,
 `<dl class="dl"><dt>الأتعاب المتفق عليها</dt><dd>${sar(c.fee)}</dd><dt>المحصّل</dt><dd class="up">${sar(paid)}</dd><dt>المتبقي</dt><dd style="color:${c.fee-paid>0?'var(--warn)':'var(--ok)'}">${sar(Math.max(0,c.fee-paid))}</dd><dt>المصروفات</dt><dd>${sar(exps.reduce((s,x)=>s+Number(x.amount),0))}</dd></dl>${c.fee?`<div class="bar" style="margin-top:12px"><i style="width:${Math.min(100,paid/c.fee*100)}%"></i></div>`:''}
  <h3 style="font-size:14px;margin:16px 0 4px">الدفعات</h3>${pays.length?`<div class="list">${pays.map(payRow).join('')}</div>`:'<p style="color:var(--muted);margin:0">لا دفعات.</p>'}
  <div class="actions" style="margin-top:10px"><button class="btn" onclick="newPayment(${id})">+ دفعة مستحقة</button><button class="btn" onclick="newExpense(${id})">+ مصروف</button></div>`][caseTab];
 $('#layer').innerHTML=`<div class="drawer-bg" onclick="closeL()"></div><aside class="drawer" role="dialog" aria-label="ملف القضية">
 <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div style="min-width:0"><small style="color:var(--muted)">قضية رقم ${nid(c.id)} · ${esc(c.case_type)}</small><h2 style="font-family:var(--display);margin:2px 0 6px;font-size:21px">${esc(c.title)}</h2>${stPill(c.stage)}</div><button class="iconbtn" onclick="closeL()" aria-label="إغلاق">✕</button></div>
 ${dl&&c.stage===3?`<div class="alert"><div><b>آخر يوم للاعتراض: ${fd(dl)}</b><br><small>صدر الحكم ${fd(c.judged_on)}${dl>=TODAY?'، والمتبقي '+num(dDiff(dl,TODAY))+' يومًا':'، وقد انتهت المدة'}. (٣٠ يومًا من تسلّم الحكم، راجع المدة النظامية لنوع الدعوى)</small></div></div>`:''}
 <div class="tabs">${tabs.map((t,i)=>`<button class="${i===caseTab?'on':''}" onclick="openCase(${id},${i})">${t}</button>`).join('')}</div><div>${body}</div>
 <div class="actions" style="margin-top:auto;padding-top:10px;border-top:1px solid var(--line)">${c.client_id?`<button class="btn" onclick="waCase(${id})">واتساب للموكل</button>`:''}${c.stage>0?`<button class="btn" onclick="setStage(${id},${c.stage-1})">← رجوع إلى: ${STAGES[c.stage-1]}</button>`:''}${c.stage<4?`<button class="btn pri" onclick="setStage(${id},${c.stage+1})">نقل إلى: ${STAGES[c.stage+1]} →</button>`:''}</div></aside>`}
function editCase(id){const c=cs(id);modal('تعديل القضية',caseForm(c),async()=>{const row=await readCaseForm();await upd('cases',id,row);closeL();await refresh('cases');openCase(id,0);toast('حُفظت التعديلات')});wireCaseForm()}
function deleteCase(id){const c=cs(id);modal('حذف القضية',`<p style="margin:0">سيُحذف ملف «${esc(c.title)}» مع مواعيده نهائيًا. المهام والدفعات تبقى دون ربط بقضية. لا يمكن التراجع.</p>`,async()=>{await del('cases',id);closeL();await refresh('cases','events','tasks','payments','expenses');toast('حُذفت القضية')},'نعم، احذف')}
async function toggleCheck(id,k){const c=cs(id);const ch={...(c.checklist||{})};ch[k]=!ch[k];await run(async()=>{await upd('cases',id,{checklist:ch});c.checklist=ch;openCase(id);renderView()})}
function setStage(id,stage){const c=cs(id);
 if(stage===3&&!c.judged_on){modal('تسجيل صدور الحكم',`<label class="fld">تاريخ تسلّم الحكم<input id="j_d" type="date" required value="${TODAY}" max="${TODAY}"></label><small style="color:var(--muted)">سيحسب وثيق آخر يوم للاعتراض (٣٠ يومًا) ويضيفه للتقويم وينبّهك في الرئيسية.</small>`,async()=>{const d=val('j_d');await upd('cases',id,{stage:3,judged_on:d});await ins('events',{case_id:id,event_date:addDays(d,30),kind:'موعد نظامي',title:'آخر يوم للاعتراض — '+c.title});closeL();await refresh('cases','events');openCase(id,0);toast('سُجّل الحكم وأُضيف موعد الاعتراض للتقويم')});return}
 run(async()=>{await upd('cases',id,{stage});c.stage=stage;openCase(id);renderView()},'نُقلت القضية إلى «'+STAGES[stage]+'»')}

/* ================= CALENDAR ================= */
let calY=new Date().getFullYear(),calM=new Date().getMonth();
V.calendar=()=>{const first=new Date(calY,calM,1),start=first.getDay(),days=new Date(calY,calM+1,0).getDate();
 const name=first.toLocaleDateString('ar-SA-u-ca-gregory',{month:'long',year:'numeric'});const rows=Math.ceil((start+days)/7);
 let cells='';for(let i=0;i<rows*7;i++){const dn=i-start+1,inM=dn>=1&&dn<=days;const ds=inM?`${calY}-${pad(calM+1)}-${pad(dn)}`:'';const evs=inM?S.events.filter(e=>e.event_date===ds):[];
  cells+=`<div class="d ${inM?'':'o'} ${ds===TODAY?'today':''}" ${inM?`ondblclick="newEvent(null,'${ds}')"`:''}><span class="n">${inM?num(dn):''}</span>${evs.map(e=>`<span class="ev ev-click" style="${evStyle(e.kind)}" title="${esc(e.title)}" onclick="editEvent(${e.id})">${esc(e.event_time||'')} ${esc(e.title)}</span>`).join('')}</div>`}
 const up=S.events.filter(e=>e.event_date>=TODAY).sort((a,b)=>(a.event_date+(a.event_time||'')).localeCompare(b.event_date+(b.event_time||''))).slice(0,8);
 return `<div class="head"><div><h1>التقويم والجلسات</h1><p>كل المواعيد في تقويم واحد. اضغط على أي موعد لتعديله أو لتسجيل ما تم فيه.</p></div><div class="actions"><button class="btn" onclick="calShift(-1)">→ السابق</button><b style="align-self:center;min-width:120px;text-align:center">${name}</b><button class="btn" onclick="calShift(1)">التالي ←</button><button class="btn" onclick="displayScreen()">شاشة العرض</button><button class="btn pri" onclick="newEvent()">+ موعد</button></div></div>
 <div class="legend">${Object.keys(KINDS).map(k=>`<span><i style="background:${KINDS[k]}"></i>${k}</span>`).join('')}</div>
 <div class="grid g2" style="grid-template-columns:minmax(0,2.2fr) minmax(0,1fr)"><div class="cal">${['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].map(d=>`<div class="dh">${d}</div>`).join('')}${cells}</div>
 <section class="panel"><h2>المواعيد القادمة</h2>${up.length?`<div class="list">${up.map(evRow).join('')}</div>`:emptyBox('لا مواعيد قادمة','')}</section></div>`};
function calShift(n){calM+=n;if(calM<0){calM=11;calY--}if(calM>11){calM=0;calY++}renderView()}
function eventForm(e={}){return `<label class="fld">العنوان<input id="e_t" required value="${esc(e.title||'')}" placeholder="مثال: جلسة مرافعة"></label>
 <div class="grid2f"><label class="fld">النوع<select id="e_k">${opts(Object.keys(KINDS),e.kind||'جلسة')}</select></label><label class="fld">القضية<select id="e_c">${caseOpts(e.case_id)}</select></label></div>
 <div class="grid2f"><label class="fld">التاريخ<input id="e_d" type="date" required value="${esc(e.event_date||TODAY)}"></label><label class="fld">الوقت<input id="e_h" type="time" value="${esc(e.event_time||'')}"></label></div>
 ${e.id?`<label class="fld">ما تم في الموعد / القرار<textarea id="e_o" rows="3">${esc(e.outcome||'')}</textarea></label>`:''}`}
const readEvent=()=>({title:val('e_t'),kind:val('e_k'),case_id:nOrNull(val('e_c')),event_date:val('e_d'),event_time:val('e_h')||null});
function newEvent(caseId,date){modal('موعد جديد',eventForm({case_id:caseId,event_date:date}),async()=>{await ins('events',readEvent());closeL();await refresh('events');caseId&&openCase(caseId,2);toast('أُضيف الموعد')})}
function editEvent(id){const e=S.events.find(x=>x.id===id);modal('تعديل الموعد',eventForm(e)+`<button type="button" class="linkbtn" style="color:var(--bad);align-self:flex-start" onclick="removeEvent(${id})">حذف الموعد</button>`,async()=>{await upd('events',id,{...readEvent(),outcome:val('e_o')||null});closeL();await refresh('events');toast('حُفظ الموعد')})}
async function removeEvent(id){await run(async()=>{await del('events',id);closeL();await refresh('events')},'حُذف الموعد')}

/* ================= CLIENTS ================= */
let clientTab='الكل';
V.clients=()=>{const list=S.clients.filter(c=>clientTab==='الكل'||c.kind===clientTab);
 const dueOf=c=>S.payments.filter(p=>p.client_id===c.id&&p.status!=='مسددة').reduce((s,p)=>s+Number(p.amount),0);
 return `<div class="head"><div><h1>الموكلون</h1><p>الأفراد والشركات، وفحص تعارض المصالح قبل قبول أي قضية.</p></div><div class="actions"><button class="btn" onclick="conflict()">فحص تعارض المصالح</button><button class="btn pri" onclick="editClient()">+ موكل جديد</button></div></div>
 ${S.clients.length?`<div class="seg" style="align-self:flex-start">${[['الكل','الكل'],['شركة','الشركات'],['فرد','الأفراد']].map(([k,l])=>`<button class="${k===clientTab?'on':''}" onclick="clientTab='${k}';renderView()">${l}</button>`).join('')}</div>
 <div class="tablewrap"><table><thead><tr><th>الموكل</th><th>النوع</th><th>الهوية / السجل</th><th>الجوال</th><th>القضايا</th><th>المستحق عليه</th></tr></thead><tbody>${list.map(c=>{const d=dueOf(c);return `<tr onclick="editClient(${c.id})"><td><b>${esc(c.name)}</b></td><td><span class="pill ${c.kind==='شركة'?'p-info':'p-mute'}">${esc(c.kind)}</span></td><td class="num">${esc(c.id_number||'—')}</td><td class="num" dir="ltr" style="text-align:right">${esc(c.phone||'—')}</td><td class="num">${num(S.cases.filter(x=>x.client_id===c.id).length)}</td><td class="num">${d?sar(d):'<span class="pill p-ok">لا شيء</span>'}</td></tr>`}).join('')}</tbody></table></div>`
 :emptyBox('لا يوجد موكلون بعد','أضف موكليك من هنا، أو من نافذة القضية الجديدة.',`<button class="btn pri" onclick="editClient()">+ موكل جديد</button>`)}`};
function editClient(id){const c=id?S.clients.find(x=>x.id===id):{};const related=id?S.cases.filter(x=>x.client_id===id):[];
 modal(id?'بيانات الموكل':'موكل جديد',`<label class="fld">الاسم<input id="k_n" required value="${esc(c.name||'')}"></label>
 <div class="grid2f"><label class="fld">النوع<select id="k_k">${opts(['فرد','شركة'],c.kind||'فرد')}</select></label><label class="fld">رقم الهوية أو السجل التجاري<input id="k_i" dir="ltr" value="${esc(c.id_number||'')}"></label></div>
 <div class="grid2f"><label class="fld">الجوال<input id="k_p" dir="ltr" inputmode="tel" value="${esc(c.phone||'')}"></label><label class="fld">البريد<input id="k_e" dir="ltr" type="email" value="${esc(c.email||'')}"></label></div>
 <label class="fld">ملاحظات<textarea id="k_o" rows="2">${esc(c.notes||'')}</textarea></label>
 ${related.length?`<div><small style="color:var(--muted)">قضاياه:</small> ${related.map(r=>`<a href="#" onclick="closeL();openCase(${r.id});return false">${nid(r.id)} — ${esc(r.title)}</a>`).join('، ')}</div>`:''}
 ${id&&!related.length?`<button type="button" class="linkbtn" style="color:var(--bad);align-self:flex-start" onclick="removeClient(${id})">حذف الموكل</button>`:''}`,
 async()=>{const row={name:val('k_n'),kind:val('k_k'),id_number:val('k_i')||null,phone:val('k_p')||null,email:val('k_e')||null,notes:val('k_o')||null};
  if(id)await upd('clients',id,row);else await ins('clients',row);closeL();await refresh('clients');toast(id?'حُفظت البيانات':'أُضيف الموكل')})}
async function removeClient(id){await run(async()=>{await del('clients',id);closeL();await refresh('clients')},'حُذف الموكل')}
function conflict(){modal('فحص تعارض المصالح',`<label class="fld">اسم الطرف أو رقم هويته أو سجله<input id="cq" required placeholder="مثال: شركة الأفق"></label><div id="cr"></div>`,async()=>{const q=val('cq');
 const asClient=S.clients.filter(c=>c.name.includes(q)||(c.id_number||'').includes(q)),asOpp=S.cases.filter(c=>(c.opponent||'').includes(q));
 $('#cr').innerHTML=asClient.length||asOpp.length?`<div class="alert"><div><b>يوجد تعارض محتمل:</b><br>${asClient.map(c=>`موكل لديكم: ${esc(c.name)}`).join('<br>')}${asClient.length&&asOpp.length?'<br>':''}${asOpp.map(c=>`طرف آخر في القضية ${nid(c.id)} «${esc(c.title)}»`).join('<br>')}</div></div>`:`<div class="okmsg"><b>لا يوجد تعارض</b> في سجلات المكتب.</div>`;
 $('#mf .btn.pri').disabled=false},'افحص')}

/* ================= TASKS ================= */
V.tasks=()=>{const cols=['جديدة','جارية','منجزة'];const pc={'عالية':'p-bad','متوسطة':'p-warn','منخفضة':'p-mute'};
 return `<div class="head"><div><h1>المهام</h1><p>توزيع العمل على الفريق ومتابعة إنجازه.</p></div><div class="actions"><button class="btn pri" onclick="newTask()">+ مهمة جديدة</button></div></div>
 ${S.tasks.length?`<div class="board" style="grid-template-columns:repeat(3,minmax(220px,1fr))">${cols.map(s=>{const L=S.tasks.filter(t=>t.status===s);return `<div class="col"><h3>${s}<span class="pill p-mute">${num(L.length)}</span></h3>${L.map(t=>`<div class="card" onclick="editTask(${t.id})"><b>${esc(t.title)}</b><small>${esc(mem(t.assignee).full_name)} · ${fd(t.due_date)}${t.case_id&&cs(t.case_id)?' · قضية '+nid(t.case_id):''}</small><span style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill ${pc[t.priority]}">${t.priority}</span>${taskLate(t)?'<span class="pill p-bad">متأخرة</span>':''}</span>${s!=='منجزة'?`<button class="btn" style="padding:4px 10px;font-size:12.5px;align-self:flex-start" onclick="event.stopPropagation();moveTask(${t.id},'${s==='جديدة'?'جارية':'منجزة'}')">${s==='جديدة'?'ابدأ ←':'تمّت ✓'}</button>`:''}</div>`).join('')||'<small style="color:var(--muted);padding:4px">لا مهام</small>'}</div>`}).join('')}</div>`
 :emptyBox('لا مهام بعد','وزّع العمل على الفريق وتابع إنجازه من هنا.',`<button class="btn pri" onclick="newTask()">+ مهمة جديدة</button>`)}`};
function taskForm(t={}){return `<label class="fld">المهمة<input id="t_t" required value="${esc(t.title||'')}"></label>
 <div class="grid2f"><label class="fld">المسؤول<select id="t_a">${memberOpts(t.assignee??S.me.user_id)}</select></label><label class="fld">تاريخ الإنجاز<input id="t_d" type="date" value="${esc(t.due_date||'')}"></label></div>
 <div class="grid2f"><label class="fld">الأولوية<select id="t_p">${opts(['عالية','متوسطة','منخفضة'],t.priority||'متوسطة')}</select></label><label class="fld">القضية<select id="t_c">${caseOpts(t.case_id)}</select></label></div>
 ${t.id?`<label class="fld">الحالة<select id="t_s">${opts(['جديدة','جارية','منجزة'],t.status)}</select></label><button type="button" class="linkbtn" style="color:var(--bad);align-self:flex-start" onclick="removeTask(${t.id})">حذف المهمة</button>`:''}`}
const readTask=()=>({title:val('t_t'),assignee:val('t_a')||null,due_date:val('t_d')||null,priority:val('t_p'),case_id:nOrNull(val('t_c'))});
function newTask(caseId){modal('مهمة جديدة',taskForm({case_id:caseId}),async()=>{await ins('tasks',readTask());closeL();await refresh('tasks');caseId&&openCase(caseId,3);toast('أُضيفت المهمة')})}
function editTask(id){const t=S.tasks.find(x=>x.id===id);modal('تعديل المهمة',taskForm(t),async()=>{await upd('tasks',id,{...readTask(),status:val('t_s')});closeL();await refresh('tasks');toast('حُفظت المهمة')})}
async function moveTask(id,st){await run(async()=>{await upd('tasks',id,{status:st});await refresh('tasks')},'حُدّثت المهمة: '+st)}
async function removeTask(id){await run(async()=>{await del('tasks',id);closeL();await refresh('tasks')},'حُذفت المهمة')}

/* ================= FINANCE ================= */
function payRow(p){const st=payState(p);const pc={'مسددة':'p-ok','مستحقة':'p-warn','متأخرة':'p-bad'}[st];
 return `<div class="row" style="flex-wrap:wrap"><div class="t" style="min-width:180px"><b>${esc(p.label)} — ${sar(p.amount)}</b><small>${esc(cl(p.client_id).name)}${p.case_id&&cs(p.case_id)?' · قضية '+nid(p.case_id):''} · ${p.status==='مسددة'?'سُددت '+fd(p.paid_on):'تستحق '+fd(p.due_date)}</small></div><span class="pill ${pc}">${st}</span>${p.status!=='مسددة'?`<button class="btn" style="padding:4px 10px;font-size:12.5px" onclick="markPaid(${p.id})">تسجيل السداد</button>`:''}<button class="iconx" aria-label="حذف" onclick="removePayment(${p.id})">✕</button></div>`}
V.finance=()=>{const P=S.payments,paid=P.filter(p=>p.status==='مسددة').reduce((s,p)=>s+Number(p.amount),0),open=P.filter(p=>p.status!=='مسددة'),due=open.reduce((s,p)=>s+Number(p.amount),0),late=open.filter(isLate);
 const agreed=S.cases.reduce((s,c)=>s+Number(c.fee||0),0),ex=S.expenses.reduce((s,x)=>s+Number(x.amount),0);
 return `<div class="head"><div><h1>الأتعاب والمصروفات</h1><p>الأتعاب المتفق عليها، والدفعات المستحقة والمحصّلة، ومصروفات القضايا.</p></div><div class="actions"><button class="btn" onclick="newExpense()">+ مصروف</button><button class="btn pri" onclick="newPayment()">+ دفعة مستحقة</button></div></div>
 <div class="kpis"><div class="kpi"><span>أتعاب متفق عليها</span><b>${sar(agreed)}</b></div><div class="kpi"><span>محصّل</span><b class="up">${sar(paid)}</b></div><div class="kpi"><span>بانتظار السداد</span><b style="color:var(--warn)">${sar(due)}</b>${late.length?`<em class="down">${num(late.length)} متأخرة</em>`:''}</div><div class="kpi"><span>مصروفات القضايا</span><b>${sar(ex)}</b></div></div>
 <div class="grid g2"><section class="panel"><h2>دفعات الأتعاب</h2>${P.length?`<div class="list">${[...late,...open.filter(p=>!isLate(p)),...P.filter(p=>p.status==='مسددة')].map(payRow).join('')}</div>`:emptyBox('لا دفعات بعد','سجّل الدفعات المستحقة على موكليك لتتابع تحصيلها.',`<button class="btn" onclick="newPayment()">+ دفعة مستحقة</button>`)}</section>
 <section class="panel"><h2>مصروفات القضايا</h2>${S.expenses.length?`<div class="list">${S.expenses.map(x=>`<div class="row"><div class="t"><b>${esc(x.title)}</b><small>${x.case_id&&cs(x.case_id)?'قضية '+nid(x.case_id)+' · ':''}${esc(mem(x.spent_by).full_name)} · ${fd(x.spent_on)}</small></div><b class="num">${sar(x.amount)}</b><button class="iconx" aria-label="حذف" onclick="removeExpense(${x.id})">✕</button></div>`).join('')}</div>`:emptyBox('لا مصروفات','رسوم، وتنقلات، وترجمة… سجّلها على قضاياها.')}</section></div>`};
function newPayment(caseId){const c=caseId&&cs(caseId);modal('دفعة أتعاب مستحقة',`<label class="fld">البيان<input id="p_l" required value="${c?'دفعة أتعاب':''}" placeholder="مثال: الدفعة الأولى من الأتعاب"></label>
 <div class="grid2f"><label class="fld">المبلغ (ر.س)<input id="p_a" type="number" min="1" step="any" required></label><label class="fld">تاريخ الاستحقاق<input id="p_d" type="date" value="${TODAY}"></label></div>
 <div class="grid2f"><label class="fld">القضية<select id="p_c" onchange="const cc=cs(Number(this.value));if(cc)document.getElementById('p_k').value=cc.client_id||''">${caseOpts(caseId)}</select></label><label class="fld">الموكل<select id="p_k" required>${clientOpts(c?c.client_id:'')}</select></label></div>`,
 async()=>{const k=val('p_k');if(!k)throw new Error('اختر الموكل');await ins('payments',{label:val('p_l'),amount:Number(val('p_a')),due_date:val('p_d')||null,case_id:nOrNull(val('p_c')),client_id:Number(k)});closeL();await refresh('payments');caseId&&openCase(caseId,4);toast('أُضيفت الدفعة')})}
function markPaid(id){const p=S.payments.find(x=>x.id===id);const fromDrawer=!!document.querySelector('.drawer');modal('تسجيل سداد',`<p style="margin:0">${esc(p.label)} — <b>${sar(p.amount)}</b> من ${esc(cl(p.client_id).name)}</p><div class="grid2f"><label class="fld">تاريخ السداد<input id="m_d" type="date" required value="${TODAY}"></label><label class="fld">طريقة السداد<select id="m_m">${opts(['تحويل بنكي','نقدًا','شيك'])}</select></label></div>`,
 async()=>{await upd('payments',id,{status:'مسددة',paid_on:val('m_d'),method:val('m_m')});closeL();await refresh('payments');if(fromDrawer&&p.case_id)openCase(p.case_id,4);toast('سُجّل السداد')},'تسجيل')}
async function removePayment(id){await run(async()=>{await del('payments',id);await refresh('payments')},'حُذفت الدفعة')}
function newExpense(caseId){modal('مصروف على قضية',`<label class="fld">البيان<input id="x_t" required placeholder="مثال: رسوم ترجمة معتمدة"></label><div class="grid2f"><label class="fld">المبلغ (ر.س)<input id="x_a" type="number" min="1" step="any" required></label><label class="fld">التاريخ<input id="x_d" type="date" value="${TODAY}"></label></div><div class="grid2f"><label class="fld">القضية<select id="x_c">${caseOpts(caseId)}</select></label><label class="fld">صرفه<select id="x_b">${memberOpts(S.me.user_id)}</select></label></div>`,
 async()=>{await ins('expenses',{title:val('x_t'),amount:Number(val('x_a')),spent_on:val('x_d')||TODAY,case_id:nOrNull(val('x_c')),spent_by:val('x_b')||null});closeL();await refresh('expenses');caseId&&openCase(caseId,4);toast('سُجّل المصروف')})}
async function removeExpense(id){await run(async()=>{await del('expenses',id);await refresh('expenses')},'حُذف المصروف')}

/* ================= INTAKE ================= */
V.intake=()=>{const sp={'بانتظار الفحص':'p-warn','تمت الاستشارة':'p-ok','مرفوضة':'p-mute','قُبلت وفُتح ملف':'p-ok'};const wait=S.visits.filter(v=>v.status==='بانتظار الفحص');
 return `<div class="head"><div><h1>الاستقبال والزيارات</h1><p>سجّل كل زائر. طلبات القضايا الجديدة تنتظر قرار القبول، فإذا قُبلت يُفتح ملفها تلقائيًا.</p></div><div class="actions"><button class="btn pri" onclick="newVisit()">+ تسجيل زيارة</button></div></div>
 ${wait.length?`<section class="panel"><h2>بانتظار قرار القبول <span class="pill p-warn">${num(wait.length)}</span></h2><div class="list">${wait.map(v=>`<div class="row" style="flex-wrap:wrap"><div class="t" style="min-width:220px"><b>${esc(v.name)}</b><small>${esc(v.subject)}</small><small style="display:block">${new Date(v.created_at).toLocaleString('ar-SA-u-ca-gregory',{dateStyle:'medium',timeStyle:'short'})}</small></div><div class="actions"><button class="btn" onclick="conflictFor('${esc(v.name).replace(/'/g,'&#39;')}')">فحص التعارض</button><button class="btn pri" onclick="acceptVisit(${v.id})">قبول وفتح ملف</button><button class="btn" onclick="rejectVisit(${v.id})">رفض</button></div></div>`).join('')}</div></section>`:''}
 ${S.visits.length?`<div class="tablewrap"><table><thead><tr><th>الزائر</th><th>الجوال</th><th>التاريخ</th><th>النوع</th><th>الموضوع</th><th>الحالة</th></tr></thead><tbody>${S.visits.map(v=>`<tr style="cursor:default"><td><b>${esc(v.name)}</b></td><td class="num" dir="ltr" style="text-align:right">${esc(v.phone||'—')}</td><td>${fd(v.created_at.slice(0,10))}</td><td>${esc(v.kind)}</td><td style="white-space:normal;min-width:220px">${esc(v.subject)}</td><td><span class="pill ${sp[v.status]}">${esc(v.status)}</span></td></tr>`).join('')}</tbody></table></div>`:emptyBox('لا زيارات مسجلة','سجّل الزوار وطلباتهم لتتابعها وتقرر قبولها.',`<button class="btn pri" onclick="newVisit()">+ تسجيل زيارة</button>`)}`};
function newVisit(){modal('تسجيل زيارة',`<div class="grid2f"><label class="fld">اسم الزائر<input id="v_n" required></label><label class="fld">الجوال<input id="v_p" dir="ltr" inputmode="tel"></label></div><label class="fld">نوع الزيارة<select id="v_k">${opts(['قضية جديدة','استشارة','متابعة قضية قائمة'])}</select></label><label class="fld">الموضوع<textarea id="v_s" rows="3" required></textarea></label>`,
 async()=>{const k=val('v_k');await ins('visits',{name:val('v_n'),phone:val('v_p')||null,kind:k,subject:val('v_s'),status:k==='قضية جديدة'?'بانتظار الفحص':'تمت الاستشارة'});closeL();await refresh('visits');toast(k==='قضية جديدة'?'سُجّلت وأُحيلت لقرار القبول':'سُجّلت الزيارة')})}
function conflictFor(n){conflict();$('#cq').value=n;$('#mf').requestSubmit()}
async function acceptVisit(id){const v=S.visits.find(x=>x.id===id);await run(async()=>{
 let c=S.clients.find(x=>x.name===v.name);if(!c)c=await ins('clients',{name:v.name,phone:v.phone,kind:/^(شركة|مؤسسة|مصنع)/.test(v.name)?'شركة':'فرد'});
 const nc=await ins('cases',{title:v.subject.slice(0,120),client_id:c.id,lawyer_id:S.me.user_id});await upd('visits',id,{status:'قُبلت وفُتح ملف'});
 await refresh('visits','clients','cases');openCase(nc.id,0)},'قُبل الطلب وفُتح ملف قضية')}
async function rejectVisit(id){await run(async()=>{await upd('visits',id,{status:'مرفوضة'});await refresh('visits')},'رُفض الطلب')}

/* ================= TEAM ================= */
V.team=()=>`<div class="head"><div><h1>الفريق</h1><p>أعضاء المكتب وصلاحياتهم وحجم عملهم.</p></div>${isAdmin()?`<div class="actions"><button class="btn pri" onclick="addMember()">+ إضافة عضو</button></div>`:''}</div>
 <div class="grid g3">${S.members.map(m=>{const open=S.cases.filter(c=>c.lawyer_id===m.user_id&&c.stage<4).length,tk=S.tasks.filter(t=>t.assignee===m.user_id&&t.status!=='منجزة').length;
 return `<section class="panel" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;gap:12px;align-items:center"><div class="av" style="width:44px;height:44px">${esc(m.full_name[0])}</div><div style="min-width:0"><b style="display:block">${esc(m.full_name)}${m.user_id===S.me.user_id?' (أنت)':''}</b><small style="color:var(--muted)" dir="ltr">${esc(m.email||'')}</small></div></div>
 <dl class="dl"><dt>الصلاحية</dt><dd><span class="pill p-info role-pill">${ROLE[m.role]}</span></dd><dt>قضايا مسندة</dt><dd class="num">${num(open)}</dd><dt>مهام مفتوحة</dt><dd class="num">${num(tk)}</dd></dl>
 ${isAdmin()&&m.user_id!==S.me.user_id?`<div class="actions"><button class="btn" style="padding:5px 12px;font-size:13px" onclick="editMember('${m.user_id}')">تعديل الصلاحية</button></div>`:''}</section>`}).join('')}</div>
 ${isAdmin()&&S.invites.length?`<section class="panel"><h2>دعوات بانتظار التسجيل</h2><div class="list">${S.invites.map(i=>`<div class="row"><div class="t"><b>${esc(i.full_name)}</b><small dir="ltr" style="text-align:right;display:block">${esc(i.email)}</small></div><span class="pill p-warn">${ROLE[i.role]}</span><button class="iconx" aria-label="إلغاء الدعوة" onclick="cancelInvite(${i.id})">✕</button></div>`).join('')}</div><small style="color:var(--muted)">أرسل لكل مدعو رابط المنصة، ويسجّل بنفس البريد، فينضم إلى مكتبك تلقائيًا.</small></section>`:''}`;
async function adminFn(body){const {data,error}=await sb.functions.invoke('admin-users',{body});
 if(error){let m=error.message;try{const j=await error.context.json();if(j&&j.error)m=j.error}catch(e){}throw new Error(m)}
 if(data&&data.error)throw new Error(data.error);return data}
const genPass=()=>{const a='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';const r=new Uint32Array(10);crypto.getRandomValues(r);r.forEach(x=>s+=a[x%a.length]);return s};
function credsBox(email,pw){const link=location.origin+location.pathname;return `<div class="okmsg" style="display:flex;flex-direction:column;gap:6px"><b>أرسل له هذه البيانات:</b><div>الرابط: <span dir="ltr">${esc(link)}</span></div><div>البريد: <span dir="ltr">${esc(email)}</span></div><div>كلمة المرور المؤقتة: <b dir="ltr" style="font-family:monospace;font-size:15px">${esc(pw)}</b></div><small>ونبّهه أن يغيّرها من الإعدادات بعد أول دخول.</small><button type="button" class="btn" style="align-self:flex-start" onclick="copyCreds(this)" data-t="${esc(`منصة وثيق\nالرابط: ${link}\nالبريد: ${email}\nكلمة المرور المؤقتة: ${pw}\nغيّر كلمة المرور من الإعدادات بعد أول دخول.`)}">نسخ البيانات</button></div>`}
function copyCreds(b){const t=b.dataset.t;try{navigator.clipboard.writeText(t).then(()=>toast('نُسخت البيانات'),()=>toast('حدّد النص وانسخه يدويًا'))}catch(e){toast('حدّد النص وانسخه يدويًا')}}
function addMember(){const pw=genPass();modal('إضافة عضو للمكتب',`<label class="fld">الاسم الكامل<input id="a_n" required></label><label class="fld">البريد الإلكتروني (يستخدمه للدخول)<input id="a_e" type="email" dir="ltr" required></label><div class="grid2f"><label class="fld">الصلاحية<select id="a_r">${opts(Object.entries(ROLE),'lawyer')}</select></label><label class="fld">كلمة مرور مؤقتة<input id="a_p" dir="ltr" minlength="8" required value="${pw}"></label></div><small style="color:var(--muted)">يُنشأ الحساب فورًا دون رسالة تفعيل، ويدخل العضو مباشرة بهذه البيانات.</small>`,
 async(f)=>{const email=val('a_e').toLowerCase(),p=val('a_p');await adminFn({action:'create',full_name:val('a_n'),email,password:p,role:val('a_r')});await load('members');renderView();
  f.innerHTML=`<h2 style="margin:0;font-family:var(--display);font-size:19px">أُضيف ${esc(val('a_n')||'العضو')} ✓</h2>${credsBox(email,p)}<div class="actions"><button class="btn pri" type="button" onclick="closeL()">تم</button></div>`},'إنشاء الحساب')}
function resetMemberPw(uid){const m=S.members.find(x=>x.user_id===uid);const pw=genPass();modal('كلمة مرور جديدة لـ '+esc(m.full_name),`<label class="fld">كلمة المرور الجديدة<input id="rp" dir="ltr" minlength="8" required value="${pw}"></label>`,
 async(f)=>{const p=val('rp');await adminFn({action:'reset_password',user_id:uid,password:p});f.innerHTML=`<h2 style="margin:0;font-family:var(--display);font-size:19px">تم تغيير كلمة المرور ✓</h2>${credsBox(m.email||'',p)}<div class="actions"><button class="btn pri" type="button" onclick="closeL()">تم</button></div>`},'تعيين')}
function invite(){modal('دعوة عضو للمكتب',`<label class="fld">الاسم<input id="i_n" required></label><label class="fld">البريد الإلكتروني<input id="i_e" type="email" dir="ltr" required></label><label class="fld">الصلاحية<select id="i_r">${opts(Object.entries(ROLE).map(([k,v])=>[k,v]),'lawyer')}</select></label><small style="color:var(--muted)">بعد الحفظ، أرسل له رابط المنصة <b dir="ltr">${esc(location.origin+location.pathname)}</b> ليسجّل بنفس البريد.</small>`,
 async()=>{await ins('invites',{full_name:val('i_n'),email:val('i_e').toLowerCase(),role:val('i_r')});closeL();await refresh('invites');toast('حُفظت الدعوة')},'حفظ الدعوة')}
async function cancelInvite(id){await run(async()=>{await del('invites',id);await refresh('invites')},'أُلغيت الدعوة')}
function editMember(uid){const m=S.members.find(x=>x.user_id===uid);modal('صلاحية '+esc(m.full_name),`<label class="fld">الصلاحية<select id="r_r">${opts(Object.entries(ROLE),m.role)}</select></label><button type="button" class="linkbtn" style="align-self:flex-start" onclick="resetMemberPw('${uid}')">نسي كلمة المرور؟ عيّن له كلمة جديدة</button><button type="button" class="linkbtn" style="color:var(--bad);align-self:flex-start" onclick="removeMember('${uid}')">إزالة العضو من المكتب</button>`,
 async()=>{await upd('members',uid,{role:val('r_r')},'user_id');closeL();await refresh('members');toast('حُدّثت الصلاحية')})}
function removeMember(uid){const m=S.members.find(x=>x.user_id===uid);modal('إزالة عضو',`<p style="margin:0">سيفقد ${esc(m.full_name)} الوصول إلى بيانات المكتب فورًا. قضاياه ومهامه تبقى.</p>`,async()=>{await del('members',uid,'user_id');closeL();await refresh('members');toast('أُزيل العضو')},'نعم، أزله')}

/* ================= LIBRARY ================= */
const DEADLINES=[['٣٠','الاعتراض بالاستئناف على الأحكام','من تاريخ تسلّم صورة الحكم، وفق نظام المرافعات الشرعية'],['١٠','الاعتراض في المسائل المستعجلة','للأحكام الصادرة في الدعاوى المستعجلة'],['٣٠','الاعتراض بطلب النقض أمام المحكمة العليا','من تاريخ تسلّم صورة حكم الاستئناف'],['٣٠','التماس إعادة النظر','من تاريخ ظهور سبب الالتماس'],['٦٠','التظلم من القرار الإداري قبل رفع الدعوى','أمام الجهة مصدرة القرار، وفق نظام المرافعات أمام ديوان المظالم']];
V.library=()=>`<div class="head"><div><h1>المكتبة القانونية</h1><p>المواعيد النظامية ودرجات التقاضي في المملكة.</p></div></div>
 <section style="display:flex;flex-direction:column;gap:12px"><h2 style="margin:0;font-size:17px">المواعيد النظامية</h2><div class="dgrid">${DEADLINES.map(d=>`<div class="dcard"><div class="dnum"><b>${d[0]}</b><span>يومًا</span></div><h3>${d[1]}</h3><small>${d[2]}</small></div>`).join('')}</div><small style="color:var(--muted)">مرجع إرشادي، ويُراجع مع نص النظام لكل نوع دعوى.</small></section>
 <section class="panel"><h2>درجات التقاضي</h2>${[['القضاء العام','المحاكم العامة والتجارية والعمالية والجزائية والأحوال الشخصية والتنفيذ',['الدرجة الأولى','الاستئناف','المحكمة العليا']],['القضاء الإداري (ديوان المظالم)','المحاكم الإدارية للمنازعات مع الجهات الحكومية',['المحكمة الإدارية','الاستئناف الإدارية','الإدارية العليا']]].map(x=>`<div class="tier"><b>${x[0]}</b><small>${x[1]}</small><div class="flow">${x[2].map((s,i)=>`${i?'<i>←</i>':''}<span>${s}</span>`).join('')}</div></div>`).join('')}</section>`;

/* ================= SETTINGS ================= */
V.settings=()=>`<div class="head"><div><h1>الإعدادات</h1><p>بيانات المكتب وحسابك.</p></div></div>
 <div class="grid g2"><section class="panel"><h2>بيانات المكتب</h2><dl class="dl"><dt>الاسم</dt><dd>${esc(S.office.name)}</dd><dt>الرقم الموحد</dt><dd class="num" dir="ltr" style="text-align:right">${esc(S.office.unified_no||'—')}</dd><dt>بداية الدوام</dt><dd class="num">${esc(workStart())}</dd><dt>عدد الأعضاء</dt><dd class="num">${num(S.members.length)}</dd><dt>مكان البيانات</dt><dd>خوادم مشفّرة، وكل مكتب منفصل تمامًا عن غيره</dd></dl>${isAdmin()?`<button class="btn" style="margin-top:12px" onclick="editOffice()">تعديل بيانات المكتب</button>`:''}</section>
 <section class="panel"><h2>حسابي</h2><dl class="dl"><dt>الاسم</dt><dd>${esc(S.me.full_name)}</dd><dt>البريد</dt><dd dir="ltr" style="text-align:right">${esc(S.user.email)}</dd><dt>الصلاحية</dt><dd>${ROLE[S.me.role]}</dd></dl>
 <div class="actions" style="margin-top:12px"><button class="btn" onclick="changePassword()">تغيير كلمة المرور</button><button class="btn" style="color:var(--bad)" onclick="signOut()">${svg('out',16)} تسجيل الخروج</button></div></section></div>`;
function editOffice(){modal('بيانات المكتب',`<label class="fld">الاسم<input id="o_n" required value="${esc(S.office.name)}"></label><label class="fld">الرقم الموحد<input id="o_u" dir="ltr" inputmode="numeric" value="${esc(S.office.unified_no||'')}"></label><label class="fld">بداية الدوام (لحساب التأخير)<input id="o_w" type="time" required value="${esc(workStart())}"></label>`,async()=>{await upd('offices',S.office.id,{name:val('o_n'),unified_no:val('o_u')||null,work_start:val('o_w')||'08:00'});S.office.name=val('o_n');S.office.unified_no=val('o_u')||null;S.office.work_start=val('o_w')||'08:00';closeL();shell();render();toast('حُفظ الاسم')})}
function changePassword(){modal('تغيير كلمة المرور',`<label class="fld">كلمة المرور الجديدة (٨ أحرف على الأقل)<input id="pw" type="password" dir="ltr" minlength="8" required autocomplete="new-password"></label>`,async()=>{const {error}=await sb.auth.updateUser({password:$('#pw').value});if(error)throw error;closeL();toast('تم تغيير كلمة المرور')})}

/* ================= staff management ================= */
const tTime=ts=>ts?new Date(ts).toLocaleTimeString('ar-SA',{hour:'numeric',minute:'2-digit'}):'—';
const hm=ts=>{const d=new Date(ts);return pad(d.getHours())+':'+pad(d.getMinutes())};
const workStart=()=>String(S.office?.work_start||'08:00').slice(0,5);
const myToday=()=>S.attendance.find(a=>a.user_id===S.me.user_id&&a.day===TODAY);
function attStatus(uid){const a=S.attendance.find(x=>x.user_id===uid&&x.day===TODAY);
 if(!a||!a.check_in)return ['لم يسجّل بعد','p-mute'];if(a.check_out)return ['انصرف '+tTime(a.check_out),'p-mute'];
 const late=hm(a.check_in)>workStart();return [(late?'متأخر · ':'حاضر · ')+tTime(a.check_in),late?'p-warn':'p-ok']}
async function punch(){const a=myToday();await run(async()=>{
 if(!a)await ins('attendance',{user_id:S.me.user_id,day:TODAY,check_in:new Date().toISOString()});
 else if(!a.check_out)await upd('attendance',a.id,{check_out:new Date().toISOString()});
 await refresh('attendance')},!a?'سُجّل حضورك الساعة '+tTime(new Date()):'سُجّل انصرافك، يومك سعيد')}
const workload=uid=>S.cases.filter(c=>c.lawyer_id===uid&&c.stage<4).length+S.tasks.filter(t=>t.assignee===uid&&t.status!=='منجزة').length;
let attMonth=TODAY.slice(0,7);
function monthReport(){const rows=S.members.map(m=>{const L=S.attendance.filter(a=>a.user_id===m.user_id&&a.day.startsWith(attMonth)&&a.check_in);
 const late=L.filter(a=>hm(a.check_in)>workStart()).length,noOut=L.filter(a=>!a.check_out&&a.day<TODAY).length;
 const hrs=L.filter(a=>a.check_out).reduce((s,a)=>s+(new Date(a.check_out)-new Date(a.check_in))/36e5,0);
 return `<tr style="cursor:default"><td><b>${esc(m.full_name)}</b></td><td class="num">${num(L.length)}</td><td class="num">${late?`<span class="pill p-warn">${num(late)}</span>`:num(0)}</td><td class="num">${num(Math.round(hrs))}</td><td class="num">${noOut?`<span class="pill p-bad">${num(noOut)}</span>`:num(0)}</td></tr>`}).join('');
 return `<div class="tablewrap" style="border:0"><table style="min-width:520px"><thead><tr><th>الموظف</th><th>أيام الحضور</th><th>أيام التأخير</th><th>ساعات العمل</th><th>بلا تسجيل انصراف</th></tr></thead><tbody>${rows}</tbody></table></div>`}
V.team=()=>{const a=myToday();
 const punchBtn=!a?`<button class="btn pri" onclick="punch()">سجّل حضوري</button>`:!a.check_out?`<button class="btn pri" onclick="punch()">سجّل انصرافي</button>`:`<span class="pill p-mute" style="align-self:center">انتهى دوامك اليوم</span>`;
 const today=S.members.map(m=>{const r=S.attendance.find(x=>x.user_id===m.user_id&&x.day===TODAY);const st=attStatus(m.user_id);
  return `<tr style="cursor:default"><td><b>${esc(m.full_name)}</b></td><td class="num">${r&&r.check_in?tTime(r.check_in):'—'}</td><td class="num">${r&&r.check_out?tTime(r.check_out):'—'}</td><td><span class="pill ${st[1]}">${st[0].split(' · ')[0]}</span></td></tr>`}).join('');
 return `<div class="head"><div><h1>الفريق</h1><p>بيانات الموظفين، والحضور والانصراف، وتوزيع العمل.</p></div><div class="actions">${punchBtn}${isAdmin()?`<button class="btn" onclick="addMember()">+ إضافة موظف</button>`:''}</div></div>
 <div class="grid g3">${S.members.map(m=>{const w=workload(m.user_id),st=attStatus(m.user_id);
 return `<section class="panel" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;gap:12px;align-items:center"><div class="av" style="width:44px;height:44px">${esc(m.full_name[0])}</div><div style="min-width:0"><b style="display:block">${esc(m.full_name)}${m.user_id===S.me.user_id?' (أنت)':''}</b><small style="color:var(--muted)">${esc(m.title||ROLE[m.role])}</small></div></div>
 <dl class="dl"><dt>الصلاحية</dt><dd><span class="pill p-info role-pill">${ROLE[m.role]}</span></dd><dt>اليوم</dt><dd><span class="pill ${st[1]}">${st[0]}</span></dd>${m.license_no?`<dt>رقم الترخيص</dt><dd class="num">${esc(m.license_no)}</dd>`:''}${m.phone?`<dt>الجوال</dt><dd class="num" dir="ltr" style="text-align:right">${esc(m.phone)}</dd>`:''}<dt>قضايا مسندة</dt><dd class="num">${num(S.cases.filter(c=>c.lawyer_id===m.user_id&&c.stage<4).length)}</dd><dt>مهام مفتوحة</dt><dd class="num">${num(S.tasks.filter(t=>t.assignee===m.user_id&&t.status!=='منجزة').length)}</dd></dl>
 <div><small style="color:var(--muted)">ضغط العمل</small><div class="bar"><i style="width:${Math.min(100,w*10)}%;${w>=8?'background:var(--bad)':w>=5?'background:var(--warn)':''}"></i></div></div>
 ${isAdmin()?`<button class="btn" style="padding:5px 12px;font-size:13px;align-self:flex-start" onclick="editMember('${m.user_id}')">تعديل بيانات الموظف</button>`:''}</section>`}).join('')}</div>
 <section class="panel"><h2>الحضور اليوم <small style="color:var(--muted);font-weight:400">بداية الدوام ${esc(workStart())}</small></h2><div class="tablewrap" style="border:0"><table style="min-width:440px"><thead><tr><th>الموظف</th><th>الحضور</th><th>الانصراف</th><th>الحالة</th></tr></thead><tbody>${today}</tbody></table></div></section>
 <section class="panel"><h2>التقرير الشهري <input type="month" class="f" aria-label="الشهر" value="${attMonth}" max="${TODAY.slice(0,7)}" onchange="attMonth=this.value||attMonth;renderView()"></h2>${monthReport()}</section>`};
function editMember(uid){const m=S.members.find(x=>x.user_id===uid);const self=uid===S.me.user_id;
 modal('بيانات '+esc(m.full_name),`<label class="fld">الاسم<input id="r_n" required value="${esc(m.full_name)}"></label>
 <div class="grid2f"><label class="fld">المسمى الوظيفي<input id="r_t" value="${esc(m.title||'')}" placeholder="مثال: محامٍ أول"></label><label class="fld">الصلاحية<select id="r_r" ${self?'disabled':''}>${opts(Object.entries(ROLE),m.role)}</select></label></div>
 <div class="grid2f"><label class="fld">رقم ترخيص المحاماة<input id="r_l" dir="ltr" value="${esc(m.license_no||'')}"></label><label class="fld">الجوال<input id="r_p" dir="ltr" inputmode="tel" value="${esc(m.phone||'')}"></label></div>
 ${self?'':`<button type="button" class="linkbtn" style="align-self:flex-start" onclick="resetMemberPw('${uid}')">نسي كلمة المرور؟ عيّن له كلمة جديدة</button><button type="button" class="linkbtn" style="color:var(--bad);align-self:flex-start" onclick="removeMember('${uid}')">إزالة الموظف من المكتب</button>`}`,
 async()=>{const p={full_name:val('r_n'),title:val('r_t')||null,license_no:val('r_l')||null,phone:val('r_p')||null};if(!self)p.role=val('r_r');
  await upd('members',uid,p,'user_id');if(self)Object.assign(S.me,p);closeL();await refresh('members');toast('حُفظت بيانات الموظف')})}

/* ================= custody (عهد) ================= */
const custodyBal=uid=>S.custody.filter(x=>x.user_id===uid).reduce((s,x)=>s+(x.kind==='استلام'?1:-1)*Number(x.amount),0);
function custodyPanel(){const ids=[...new Set(S.custody.map(x=>x.user_id))];
 return `<section class="panel"><h2>العُهد لدى الموظفين <span class="actions">${isAdmin()?`<button class="btn" style="padding:4px 10px;font-size:13px" onclick="custodyOp('استلام')">+ صرف عهدة</button>`:''}<button class="btn" style="padding:4px 10px;font-size:13px" onclick="custodyOp('صرف')">− مصروف من عهدة</button></span></h2>
 ${ids.length?`<div class="list">${ids.map(u=>{const got=S.custody.filter(x=>x.user_id===u&&x.kind==='استلام').reduce((s,x)=>s+Number(x.amount),0),spent=S.custody.filter(x=>x.user_id===u&&x.kind==='صرف').reduce((s,x)=>s+Number(x.amount),0),b=got-spent;
 return `<div class="row" style="flex-wrap:wrap"><div class="t" style="min-width:180px"><b>${esc(mem(u).full_name)}</b><small>استلم ${sar(got)} · صرف ${sar(spent)}</small><div class="bar" style="margin-top:6px"><i style="width:${got?Math.min(100,spent/got*100):0}%;background:var(--accent)"></i></div></div><span class="pill ${b<0?'p-bad':'p-info'}">المتبقي ${sar(b)}</span></div>`}).join('')}</div>
 <details style="margin-top:8px"><summary style="cursor:pointer;color:var(--brand);font-weight:600">آخر الحركات</summary><div class="list">${S.custody.slice(0,10).map(x=>`<div class="row"><div class="t"><b>${esc(x.note||x.kind)}</b><small>${esc(mem(x.user_id).full_name)} · ${fd(x.tx_date)}${x.case_id&&cs(x.case_id)?' · قضية '+nid(x.case_id):''}</small></div><b class="num ${x.kind==='استلام'?'up':'down'}">${x.kind==='استلام'?'+':'−'}${sar(x.amount)}</b>${isAdmin()?`<button class="iconx" aria-label="حذف" onclick="delCustody(${x.id})">✕</button>`:''}</div>`).join('')}</div></details>`
 :emptyBox('لا عُهد مسجلة','عندما تسلّم موظفًا مبلغًا لمصروفات القضايا، سجّله هنا وتابع صرفه.')}</section>`}
function custodyOp(kind){const recv=kind==='استلام';
 modal(recv?'صرف عهدة لموظف':'مصروف من عهدة',`<div class="grid2f"><label class="fld">الموظف<select id="u_u" ${!isAdmin()?'disabled':''}>${opts(S.members.map(m=>[m.user_id,m.full_name]),S.me.user_id)}</select></label><label class="fld">المبلغ (ر.س)<input id="u_a" type="number" min="1" step="any" required></label></div>
 <label class="fld">البيان<input id="u_n" required placeholder="${recv?'مثال: عهدة رسوم ومصروفات الشهر':'مثال: رسوم تصديق وكالة'}"></label>
 <div class="grid2f"><label class="fld">التاريخ<input id="u_d" type="date" value="${TODAY}"></label>${recv?'':`<label class="fld">القضية<select id="u_c">${caseOpts()}</select></label>`}</div><div id="u_w"></div>`,
 async()=>{const u=isAdmin()?val('u_u'):S.me.user_id,a=Number(val('u_a'));
  if(!recv&&a>custodyBal(u)&&!$('#u_w').dataset.ok){$('#u_w').dataset.ok=1;$('#u_w').innerHTML=`<div class="alert"><div>المبلغ أكبر من المتبقي في العهدة (${sar(custodyBal(u))}). اضغط حفظ مرة أخرى إذا كان صحيحًا.</div></div>`;$('#mf .btn.pri').disabled=false;return}
  await ins('custody',{user_id:u,kind,amount:a,note:val('u_n'),tx_date:val('u_d')||TODAY,case_id:recv?null:nOrNull(val('u_c'))});closeL();await refresh('custody');toast('سُجّلت الحركة')})}
async function delCustody(id){await run(async()=>{await del('custody',id);await refresh('custody')},'حُذفت الحركة')}

/* ================= client trust (أمانات) ================= */
const trustBal=cid=>S.trust_tx.filter(x=>x.client_id===cid).reduce((s,x)=>s+(x.kind==='إيداع'?1:-1)*Number(x.amount),0);
function trustPanel(){const ids=[...new Set(S.trust_tx.map(x=>x.client_id))];const total=ids.reduce((s,c)=>s+trustBal(c),0);
 return `<section class="panel"><h2>أمانات الموكلين <span class="actions"><button class="btn" style="padding:4px 10px;font-size:13px" onclick="trustOp('إيداع')">+ إيداع</button><button class="btn" style="padding:4px 10px;font-size:13px" onclick="trustOp('صرف')">− صرف</button></span></h2>
 <p style="margin:0 0 10px;color:var(--muted);font-size:13px">أموال يودعها الموكل لرسوم ومصروفات قضيته، منفصلة عن أتعاب المكتب. لا يسمح النظام بالصرف بأكثر من رصيد الموكل.</p>
 ${ids.length?`<div class="list">${ids.map(c=>`<div class="row"><div class="t"><b>${esc(cl(c).name)}</b><small>${num(S.trust_tx.filter(x=>x.client_id===c).length)} حركة</small></div><b class="num">${sar(trustBal(c))}</b></div>`).join('')}<div class="row"><div class="t"><b>إجمالي الأمانات لدى المكتب</b></div><b class="num" style="color:var(--brand)">${sar(total)}</b></div></div>
 <details style="margin-top:8px"><summary style="cursor:pointer;color:var(--brand);font-weight:600">آخر الحركات</summary><div class="list">${S.trust_tx.slice(0,10).map(x=>`<div class="row"><div class="t"><b>${esc(x.note)}</b><small>${esc(cl(x.client_id).name)} · ${fd(x.tx_date)}${x.case_id&&cs(x.case_id)?' · قضية '+nid(x.case_id):''}</small></div><b class="num ${x.kind==='إيداع'?'up':'down'}">${x.kind==='إيداع'?'+':'−'}${sar(x.amount)}</b></div>`).join('')}</div></details>`
 :emptyBox('لا أمانات','سجّل المبالغ التي يودعها الموكلون لدى المكتب لدفع الرسوم والمصروفات.')}</section>`}
function trustOp(kind){const dep=kind==='إيداع';const list=dep?S.clients:S.clients.filter(c=>trustBal(c.id)>0);
 if(!list.length){toast(dep?'أضف موكلًا أولًا':'لا يوجد موكل لديه رصيد أمانة',true);return}
 modal(dep?'إيداع أمانة':'صرف من أمانة',`<label class="fld">الموكل<select id="w_c" required>${opts(list.map(c=>[c.id,c.name+(dep?'':' — الرصيد '+sar(trustBal(c.id)))]))}</select></label>
 <div class="grid2f"><label class="fld">المبلغ (ر.س)<input id="w_a" type="number" min="1" step="any" required></label><label class="fld">التاريخ<input id="w_d" type="date" value="${TODAY}"></label></div>
 <label class="fld">البيان<input id="w_n" required placeholder="${dep?'مثال: إيداع لأتعاب الخبير':'مثال: سداد رسوم ترجمة'}"></label><label class="fld">القضية<select id="w_k">${caseOpts()}</select></label>`,
 async()=>{const c=Number(val('w_c'));await ins('trust_tx',{client_id:c,kind,amount:Number(val('w_a')),note:val('w_n'),tx_date:val('w_d')||TODAY,case_id:nOrNull(val('w_k'))});closeL();await refresh('trust_tx');toast('سُجّلت الحركة، والرصيد الآن '+sar(trustBal(c)))})}
const _finBase=V.finance;V.finance=()=>_finBase()+`<div class="grid g2">${trustPanel()}${custodyPanel()}</div>`;

/* ================= office display screen ================= */
let dispTimer=null;
function displayScreen(){const draw=()=>{const el=document.getElementById('disp');if(!el)return;
 const ev=S.events.filter(e=>e.event_date>=TODAY&&e.event_date<=addDays(TODAY,1)).sort((a,b)=>(a.event_date+(a.event_time||'')).localeCompare(b.event_date+(b.event_time||'')));
 el.querySelector('.disp-list').innerHTML=ev.length?ev.map(e=>{const c=e.case_id&&cs(e.case_id);return `<div style="display:grid;grid-template-columns:auto 1fr auto;gap:18px;align-items:center;padding:16px 20px;border-radius:12px;background:rgba(255,255,255,${e.event_date===TODAY?'.08':'.04'})"><b style="font-family:var(--display);font-size:26px;color:#f0d49d;font-variant-numeric:tabular-nums">${esc(e.event_time||'—')}</b><div style="min-width:0"><b style="font-size:19px">${esc(e.title)}</b><small style="display:block;opacity:.7;font-size:14px">${e.event_date===TODAY?'اليوم':'غدًا'}${c?' · '+esc(c.court||'')+' · '+esc(mem(c.lawyer_id).full_name):''}</small></div><span class="pill" style="background:rgba(255,255,255,.12);color:inherit;font-size:14px">${esc(e.kind)}</span></div>`}).join(''):'<p style="opacity:.7;font-size:18px;text-align:center;padding:40px">لا مواعيد اليوم ولا غدًا</p>';
 el.querySelector('.disp-clock').textContent=new Date().toLocaleTimeString('ar-SA',{hour:'numeric',minute:'2-digit'})};
 $('#layer').innerHTML=`<div id="disp" class="modal" style="background:var(--ink);color:var(--ink-fg);place-items:stretch;overflow:auto;padding:max(28px,env(safe-area-inset-top,0px)) max(28px,env(safe-area-inset-left,0px))"><div style="display:flex;flex-direction:column;gap:14px;max-width:1200px;margin:0 auto;width:100%">
 <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div style="display:flex;gap:12px;align-items:center"><div class="seal">و</div><div><b style="font-family:var(--display);font-size:24px">جدول الجلسات والمواعيد</b><small style="display:block;opacity:.6">${esc(S.office.name)} · يتحدث كل ٥ دقائق</small></div></div><div style="display:flex;gap:10px;align-items:center"><b class="disp-clock" style="font-family:var(--display);font-size:28px;color:#f0d49d"></b><button class="btn" onclick="clearInterval(dispTimer);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});closeL()">إغلاق</button></div></div>
 <div class="disp-list" style="display:flex;flex-direction:column;gap:10px"></div></div></div>`;
 draw();clearInterval(dispTimer);dispTimer=setInterval(async()=>{if(!document.getElementById('disp')){clearInterval(dispTimer);return}try{await load('events')}catch(e){}draw()},300000);
 try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}}

/* ================= WhatsApp ready messages ================= */
function waNum(p){let d=String(p||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('05')&&d.length===10)d='966'+d.slice(1);else if(d.startsWith('5')&&d.length===9)d='966'+d;return d.length>=11?d:null}
const sig=()=>'\n\n'+S.office.name;
function waCompose(phone,name,text){const n=waNum(phone);
 modal('رسالة واتساب',`<p style="margin:0;color:var(--muted)">إلى: <b style="color:var(--fg)">${esc(name||'الموكل')}</b> ${n?`<span dir="ltr">+${esc(n)}</span>`:''}</p>${n?'':`<div class="err">لا يوجد رقم جوال صحيح لهذا الموكل. أضفه من قسم الموكلين، أو اكتب الرقم هنا:</div><label class="fld">رقم الجوال<input id="wa_p" dir="ltr" inputmode="tel" placeholder="05XXXXXXXX" required></label>`}<label class="fld">نص الرسالة (يمكنك تعديله)<textarea id="wa_t" rows="6" required>${esc(text)}</textarea></label><small style="color:var(--muted)">سيفتح واتساب والرسالة جاهزة، وتضغط أنت «إرسال».</small>`,
 async()=>{const num2=n||waNum(val('wa_p'));if(!num2)throw new Error('رقم الجوال غير صحيح، اكتبه بصيغة 05XXXXXXXX');window.open('https://wa.me/'+num2+'?text='+encodeURIComponent($('#wa_t').value),'_blank','noopener');closeL()},'فتح واتساب')}
function waEvent(id){const e=S.events.find(x=>x.id===id),c=e.case_id&&cs(e.case_id),k=c?cl(c.client_id):{};
 waCompose(k.phone,k.name,`السلام عليكم ورحمة الله${k.name?' '+k.name:''}،\nنذكّركم بموعد ${e.kind} «${e.title}» يوم ${fd(e.event_date)}${e.event_time?' الساعة '+e.event_time:''}${c&&c.court?'، في '+c.court:''}.`+sig())}
function waPayment(id){const p=S.payments.find(x=>x.id===id),k=cl(p.client_id);
 waCompose(k.phone,k.name,`السلام عليكم ورحمة الله ${k.name||''}،\nنود تذكيركم بدفعة الأتعاب «${p.label}» بمبلغ ${sar(p.amount)}${p.due_date?'، المستحقة بتاريخ '+fd(p.due_date):''}.\nشاكرين تعاونكم.`+sig())}
function waCase(id){const c=cs(id),k=cl(c.client_id),nx=nextHearing(c);
 waCompose(k.phone,k.name,`السلام عليكم ورحمة الله ${k.name||''}،\nنفيدكم بمستجدات قضيتكم «${c.title}»: المرحلة الحالية «${STAGES[c.stage]}»${nx?'، والجلسة القادمة يوم '+fd(nx):''}.\nنحن في خدمتكم لأي استفسار.`+sig())}
const waBtn=(fn,id)=>`<button class="iconx" title="رسالة واتساب" aria-label="رسالة واتساب" style="color:#1f9d55" onclick="event.stopPropagation();${fn}(${id})"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5l1.3-4A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 9.5c.3 1.6 2 3.6 3.9 4.3l1.2-1.2 2 1-.4 1.5c-3 .2-6.6-3-6.8-6l1.4-.5 1 2z"/></svg></button>`;
function evRow(e){const c=e.case_id&&cs(e.case_id);return `<div class="row ev-click" onclick="editEvent(${e.id})"><span class="time" style="width:auto;min-width:52px">${esc(e.event_time||'—')}</span><div class="t"><b>${esc(e.title)}</b><small>${fd(e.event_date)}${c?' · '+esc(c.court||'')+' · '+esc(mem(c.lawyer_id).full_name):''}</small></div><span class="pill" style="${evStyle(e.kind)}">${esc(e.kind)}</span>${c&&c.client_id&&e.event_date>=TODAY?waBtn('waEvent',e.id):''}</div>`}
function payRow(p){const st=payState(p);const pc={'مسددة':'p-ok','مستحقة':'p-warn','متأخرة':'p-bad'}[st];
 return `<div class="row" style="flex-wrap:wrap"><div class="t" style="min-width:180px"><b>${esc(p.label)} — ${sar(p.amount)}</b><small>${esc(cl(p.client_id).name)}${p.case_id&&cs(p.case_id)?' · قضية '+nid(p.case_id):''} · ${p.status==='مسددة'?'سُددت '+fd(p.paid_on):'تستحق '+fd(p.due_date)}</small></div><span class="pill ${pc}">${st}</span>${p.status!=='مسددة'?`<button class="btn" style="padding:4px 10px;font-size:12.5px" onclick="markPaid(${p.id})">تسجيل السداد</button>${waBtn('waPayment',p.id)}`:''}<button class="iconx" aria-label="حذف" onclick="removePayment(${p.id})">✕</button></div>`}

/* ================= install as app ================= */
let deferredInstall=null;
function standalone(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e});
window.addEventListener('appinstalled',()=>{deferredInstall=null;toast('ثُبّت وثيق على جهازك ✓')});
async function installApp(){
 if(deferredInstall){deferredInstall.prompt();const c=await deferredInstall.userChoice;deferredInstall=null;if(c.outcome==='accepted')toast('جارٍ التثبيت…');return}
 const ua=navigator.userAgent,ios=/iphone|ipad|ipod/i.test(ua)||(/macintosh/i.test(ua)&&navigator.maxTouchPoints>1),android=/android/i.test(ua);
 const steps=ios?['افتح هذه الصفحة في متصفح <b>Safari</b>.','اضغط زر <b>المشاركة</b> (المربع الذي يخرج منه سهم) أسفل الشاشة.','انزل واختر <b>إضافة إلى الشاشة الرئيسية</b>.','اضغط <b>إضافة</b>، فتظهر أيقونة وثيق مع تطبيقاتك.']
  :android?['افتح هذه الصفحة في متصفح <b>Chrome</b>.','اضغط النقاط الثلاث <b>⋮</b> أعلى الشاشة.','اختر <b>تثبيت التطبيق</b> أو <b>إضافة إلى الشاشة الرئيسية</b>.','اضغط <b>تثبيت</b>.']
  :['افتح هذه الصفحة في <b>Chrome</b> أو <b>Edge</b>.','في شريط العنوان أعلى المتصفح، اضغط أيقونة <b>التثبيت</b> (شاشة صغيرة عليها سهم).','أو من قائمة المتصفح <b>⋮</b> اختر <b>تثبيت وثيق</b>.','بعدها يفتح وثيق في نافذة مستقلة، وتجده في قائمة البرامج.'];
 modal('ثبّت وثيق كتطبيق',`<p style="margin:0;color:var(--muted)">${ios?'على الآيفون والآيباد':android?'على جوال أندرويد':'على الكمبيوتر'}:</p><ol style="margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:8px;line-height:1.7">${steps.map(s=>`<li>${s}</li>`).join('')}</ol><small style="color:var(--muted)">التطبيق مجاني، ولا يحتاج متجر التطبيقات، ويتحدث تلقائيًا.</small>`,async()=>closeL(),'فهمت')}
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ================= start ================= */
sb.auth.onAuthStateChange((ev)=>{if(ev==='PASSWORD_RECOVERY')setTimeout(showNewPassword,0);if(ev==='SIGNED_OUT'&&document.body.dataset.screen==='app')showLogin()});
if(/type=recovery/.test(location.hash)){setTimeout(()=>{if(!document.body.dataset.screen)boot()},4000)}else boot();
