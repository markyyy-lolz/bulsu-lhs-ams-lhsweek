import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';

const SB_URL = 'https://rfxzbuocxersgbshczbj.supabase.co';
const SB_KEY = 'sb_publishable_CR-CJKna_rcjQi7gg1CZGQ__DnXI6Lb';
const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
const root = document.getElementById('app');
const state = {
  demo: false, user: null, role: null, page: 'overview', loading: false,
  students: [], logs: [], classes: [], assignments: [], classId: null, lastResult: null, query: '', photoStatus: null, photoFilter: 'all', sdGrade: '', sdSection: '', sdStatus: '', sdPage: 1, photoChecking: false, recordDate: todayPH(),
  busy: false, mobileNav: false, loginMode:'email', otpSent:false, otpEmail:'', showPasswordSetup:false,
  live:{data:null,error:null,at:null,busy:false},corr:{data:[],error:null,busy:false},tgLink:null,settings:{data:null,error:null,busy:false},
  schoolYears:[],activeSchoolYearId:null,activeSchoolYearLabel:'',recordSchoolYearId:null,yearPreview:null,yearRoster:null,
};
let clearResultTimer = null;
let lastAnimatedPage = null;
const iconPaths=Object.freeze({"idcards":"<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2.5\"/><circle cx=\"9\" cy=\"11\" r=\"2.2\"/><path d=\"M5.5 17c.6-2 2-3 3.5-3s2.9 1 3.5 3M15 9.5h3.5M15 13h3.5\"/>","overview":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"9\" rx=\"1.5\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"5\" rx=\"1.5\"/><rect x=\"14\" y=\"12\" width=\"7\" height=\"9\" rx=\"1.5\"/><rect x=\"3\" y=\"16\" width=\"7\" height=\"5\" rx=\"1.5\"/>","students":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75\"/>","classes":"<path d=\"M4 22V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16\"/><path d=\"M2 22h20M9 22v-6h6v6M8 9h.01M16 9h.01M8 13h.01M16 13h.01\"/>","officials":"<circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2\"/><path d=\"m16 8 2 2 4-4\"/>","records":"<rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M8 2v4M16 2v4M3 10h18m-13 6 2 2 5-5\"/>","security":"<rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/><circle cx=\"12\" cy=\"16\" r=\"1\"/><path d=\"M12 17v2\"/>","kiosk":"<path d=\"M7 3H5a2 2 0 0 0-2 2v2m14-4h2a2 2 0 0 1 2 2v2m0 10v2a2 2 0 0 1-2 2h-2M3 17v2a2 2 0 0 0 2 2h2M4 12h16\"/>","logout":"<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><path d=\"m16 17 5-5-5-5M21 12H9\"/>","external":"<path d=\"M13 5h6v6M19 5l-9 9\"/><path d=\"M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6\"/>","movie":"<rect x=\"2\" y=\"3\" width=\"20\" height=\"18\" rx=\"2\"/><path d=\"M7 3v18M17 3v18M2 8h5M2 16h5M17 8h5M17 16h5\"/>","corrections":"<path d=\"M12 20h9\"/><path d=\"M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z\"/>","close":"<path d=\"M18 6 6 18M6 6l12 12\"/>","menu":"<path d=\"M4 6h16M4 12h16M4 18h16\"/>"});
function navIcon(name){return '<svg class="outline-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(iconPaths[name]||iconPaths.overview)+'</svg>';}
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function todayPH(){
  const p = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const v = Object.fromEntries(p.filter(x=>x.type !== 'literal').map(x=>[x.type,x.value]));
  return v.year + '-' + v.month + '-' + v.day;
}
function timePH(ts){return ts ? new Date(ts).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit',second:'2-digit'}) : '—';}
function datePH(ts){return ts ? new Date(ts).toLocaleDateString('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',year:'numeric'}) : '—';}
function stampPH(){return new Date().toLocaleString('en-PH',{timeZone:'Asia/Manila',weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'});}
function toast(message, err=false){
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div'); el.className='toast'+(err?' err':'');
  el.textContent=message; document.body.appendChild(el); setTimeout(()=>el.remove(),4500);
}
function demoStart(asMayor=false){
  state.demo=true; state.user={email:'demo@preview.invalid'}; state.role=asMayor?'class_mayor':'official';
  state.classes=[{id:'demo-class',grade_level:'10',section:'Sample Section'},{id:'demo-class-2',grade_level:'9',section:'Demo Section'}];state.classId=asMayor?'demo-class':null;state.assignments=[];
  state.students=[
    {id:'demo1',student_id:'2023107337',full_name:'Demo Student',grade_level:'10',section:'Sample Section',class_id:'demo-class',active:true},
    {id:'demo2',student_id:'2023999999',full_name:'Sample Learner',grade_level:'9',section:'Demo Section',class_id:'demo-class-2',active:true}
  ]; if(asMayor){state.students=state.students.filter(x=>x.class_id==='demo-class');state.classes=state.classes.filter(x=>x.id==='demo-class');}state.logs=[];state.page='overview'; state.lastResult=null; location.hash='overview'; render();
  toast('Demo mode: entries are not saved to Supabase.');
}
async function verifySession(){
  const {data:{session},error}=await sb.auth.getSession();
  if(error || !session){state.user=null;state.role=null;render();return;}
  const {data:role,error:roleError}=await sb.from('lsc_staff_roles').select('role,class_id').eq('user_id',session.user.id).maybeSingle();
  if(roleError || !role){
    // Volunteer is permitted to operate the supervised Student Attendance terminal,
    // but never receives Class Mayor/LSC dashboard permissions.
    const {data:volunteer,error:volunteerError}=await sb.rpc('lsc_attendance_access');
    if(!volunteerError&&volunteer?.role==='attendance_volunteer'){
      location.replace('./student.html');
      return;
    }
    await sb.auth.signOut();state.user=null;state.role=null;render();
    toast('Your account is not authorized for LSC Attendance. Ask an LSC Official for approval.',true);
    return;
  }
  state.user=session.user;state.role=role.role;state.classId=role.class_id; await loadData();render();
 if(state.page==='students'||state.page==='classes')void loadPhotoStatus(true);
}
async function fetchDailyLogs(date,year){
 const rows=[],seen=new Set();
 for(let from=0;;from+=500){
  const r=await sb.from('lsc_attendance_events').select('id,student_id,class_id,school_year_id,student_number_snapshot,student_name_snapshot,grade_level_snapshot,section_snapshot,event_type,event_date,recorded_at,recorded_by,recorded_by_email,recorded_by_role,lsc_students(student_id,full_name,grade_level,section)').eq('event_date',date).eq('school_year_id',year).order('recorded_at',{ascending:false}).order('id',{ascending:false}).range(from,from+499);
  if(r.error)return {data:null,error:r.error};
  const page=r.data||[];
  for(const row of page)if(!seen.has(row.id)){seen.add(row.id);rows.push(row);}
  if(page.length<500)return {data:rows,error:null};
 }
}
async function refreshLogs(){
 if(state.demo||!state.user)return false;
 const noYear='00000000-0000-0000-0000-000000000000';
 const date=state.recordDate,year=state.recordSchoolYearId||state.activeSchoolYearId||noYear,user=state.user?.id;
 const r=await fetchDailyLogs(date,year);
 if(date!==state.recordDate||year!==(state.recordSchoolYearId||state.activeSchoolYearId||noYear)||user!==state.user?.id)return false;
 if(r.error)return false;
 const next=r.data||[];
 const sig=a=>JSON.stringify(a);
 if(sig(next)===sig(state.logs||[]))return false;
 state.logs=next;return true;
}
async function loadData(){
 if(state.demo)return;
 const [meta,years,ms]=await Promise.all([sb.rpc('lsc_active_school_year'),state.role==='official'?sb.rpc('lsc_school_year_list'):Promise.resolve(null),state.role==='official'?Promise.resolve(sb.rpc('lsc_mayor_students')).catch(()=>null):Promise.resolve(null)]);
 if(meta.error){toast(meta.error.message||'Unable to load the active school year.',true);return;}
 state.activeSchoolYearId=meta.data?.id||null;
 state.activeSchoolYearLabel=meta.data?.label||'No active school year';
 if(!state.recordSchoolYearId)state.recordSchoolYearId=state.activeSchoolYearId;
 if(state.role==='official'){
  if(years.error){toast(years.error.message||'Unable to load school year history.',true);return;}
  state.schoolYears=years.data?.years||[];
  state.activeSchoolYearId=years.data?.active_year_id||state.activeSchoolYearId;
 }
 const noYear='00000000-0000-0000-0000-000000000000';
 const studentQuery=sb.from('lsc_students').select('id,student_id,full_name,grade_level,section,class_id,school_year_id,active,id_origin,created_at,sex,archived_at').order('full_name',{ascending:true}).limit(2000);
 if(state.role==='official')studentQuery.eq('school_year_id',state.activeSchoolYearId||noYear);
 else if(state.classId)studentQuery.eq('class_id',state.classId).is('archived_at',null);
 else studentQuery.eq('id',noYear);
 const logQuery=fetchDailyLogs(state.recordDate,state.recordSchoolYearId||state.activeSchoolYearId||noYear);
 const classQuery=sb.from('lsc_classes').select('id,grade_level,section,school_year_id').order('grade_level').order('section');
 if(state.role==='official')classQuery.eq('school_year_id',state.activeSchoolYearId||noYear);
 else if(state.classId)classQuery.eq('id',state.classId);
 else classQuery.eq('id',noYear);
 const [s,l,c,a]=await Promise.all([studentQuery,logQuery,classQuery,state.role==='official'?sb.rpc('lsc_list_roles'):Promise.resolve({data:[],error:null})]);
 if(s.error||l.error||c.error||a.error){toast(s.error?.message||l.error?.message||c.error?.message||a.error?.message||'Unable to load data.',true);return;}
 state.students=s.data||[];state.logs=l.data||[];state.classes=c.data||[];state.assignments=a.data||[];
 state.mayorStudents={};
 if(state.role==='official'&&!ms?.error){(ms?.data||[]).forEach(x=>{state.mayorStudents[String(x.email).toLowerCase()]=x.student_id+' · '+x.full_name;});}
}
function brand(){return '<img src="./assets/lsc-glass-logo.png?v=2" class="lsc-logo" alt="LSC official crest"><span><span class="brand-title" style="display:block">Attendance System</span><span class="brand-sub">BULSU LABORATORY HIGH SCHOOL</span></span>';}
function loginHTML(){
  let form='';
  if(state.loginMode==='password'){
    form='<form id="passwordLoginForm" class="stack">'+
      '<label class="field">Email address<input type="email" name="email" required autocomplete="username" placeholder="official@school.edu.ph" value="'+esc(state.otpEmail)+'"></label>'+
      '<label class="field">Backup password<input type="password" name="password" required autocomplete="current-password" placeholder="Your account password"></label>'+
      '<button class="btn" type="submit" style="width:100%;height:50px">Sign in with password</button></form>'+
      '<button type="button" class="btn btn-quiet" style="width:100%;margin-top:14px" data-act="useEmailLogin">← Sign in using email verification instead</button>';
  } else if(state.otpSent) {
    form='<div class="notice" role="status" style="margin-bottom:20px">Verification requested for <strong>'+esc(state.otpEmail)+'</strong>. Enter the 6-digit code from your email, or open the sign-in link in that email. The email template determines which method is sent.</div>'+
      '<form id="verifyEmailForm" class="stack">'+
      '<label class="field">Email verification code<input type="text" name="token" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required placeholder="000000" class="otp-code"></label>'+
      '<button class="btn" type="submit" style="width:100%;height:50px">Verify email & sign in</button></form>'+
      '<div class="form-actions" style="justify-content:space-between"><button type="button" class="btn btn-quiet" data-act="changeEmail">Change email</button><button type="button" class="btn btn-secondary" data-act="resendOtp">Resend email</button></div>';
  } else {
    form='<form id="sendEmailForm" class="stack">'+
      '<label class="field">Approved account email<input type="email" name="email" required autocomplete="username" placeholder="official@school.edu.ph" value="'+esc(state.otpEmail)+'"></label>'+
      '<button class="btn" type="submit" style="width:100%;height:50px">Send verification email →</button></form>'+
      '<button type="button" class="btn btn-quiet" style="width:100%;margin-top:14px" data-act="usePasswordLogin">Have a backup password? Sign in with password</button>';
  }
  return '<div class="login"><section class="login-art"><div style="display:flex;align-items:center;gap:12px">'+brand()+'</div>'+
    '<div><span class="eyebrow" style="color:#a9c7ff">LABORATORY HIGH SCHOOL • LSC</span>'+
    '<h2 class="big">Every arrival.<br>Every departure.<br>Accounted for.</h2>'+
    '<p>Secure, email-verified access for Class Mayors, LSC Officials and authorized attendance volunteers.</p></div>'+
    '<div class="art-bottom small" style="color:#adc2e6">LSC Attendance Monitor · Powered by Azure&lt;3</div></section>'+
    '<section class="login-side"><div class="login-box"><div class="eyebrow">LSC OFFICIAL, CLASS MAYOR &amp; VOLUNTEER ACCESS</div>'+
    '<h1>'+(state.otpSent && state.loginMode==='email'?'Verify your email':'Welcome back')+'</h1>'+
    '<p>'+(state.loginMode==='password'?'Use a backup password previously set in your account.':
      state.otpSent?'Check your email to complete sign-in.':
      'Enter your approved email address. No password is needed for your primary sign-in method.')+'</p>'+
    form+
    '<div style="display:flex;align-items:center;gap:12px;margin:22px 0;color:#9aa6b9;font-size:12px"><div style="height:1px;background:#e2e8f0;flex:1"></div>OR TRY THE INTERFACE<div style="height:1px;background:#e2e8f0;flex:1"></div></div>'+
    '<button type="button" class="btn btn-secondary" style="width:100%" data-act="demo">Preview LSC Official</button>'+
    '<button type="button" class="btn btn-secondary" style="width:100%;margin-top:9px" data-act="demoMayor">Preview Class Mayor</button>'+
    '<div class="login-footer">Email verification uses Supabase Auth. Approved volunteers can access only the supervised Student Attendance terminal; administrative dashboards remain for Class Mayors and LSC Officials. A backup password is an alternative sign-in method, not an additional mandatory factor. Demo Mode never saves attendance.</div>'+
    '</div></section></div>';
}
function sidebar(){
  let menu=[['overview','Dashboard'],['records','Attendance Records'],['security','Account Security']];
  if(state.role==='class_mayor'){menu.splice(1,0,['masterlist','Class Masterlist'],['corrections','Corrections']);}
  if(state.role==='official'){menu.splice(1,0,['live','Live Dashboard'],['students','Student Directory'],['classes','Classes'],['schoolyears','School Year Management'],['officials','Role Assignments'],['idcards','ID Cards'],['corrections','Correction Requests'],['settings','Admin Settings']);}
  return '<aside id="lsc-sidebar" class="sidebar'+(state.mobileNav?' open':'')+'" aria-label="Workspace navigation"><button type="button" class="lsc-mobile-close" data-act="closeMenu" aria-label="Close navigation menu">'+navIcon('close')+'</button><div class="brand">'+brand()+'</div><div><div class="nav-section">WORKSPACE</div><nav class="nav">'+menu.map(v=>'<button class="nav-btn '+(state.page===v[0]?'active':'')+'" data-nav="'+v[0]+'"><span class="nav-ico">'+navIcon(v[0])+'</span>'+v[1]+'</button>').join('')+'<a class="nav-btn" href="./student.html"><span class="nav-ico">'+navIcon('kiosk')+'</span>Student Attendance<span class="nav-external">'+navIcon('external')+'</span></a>'+(state.role==='official'?'<a class="nav-btn" href="./movie.html"><span class="nav-ico">'+navIcon('movie')+'</span>Movie Booth POS<span class="nav-external">'+navIcon('external')+'</span></a>':'')+'<a class="nav-btn" href="./reserve.html"><span class="nav-ico">'+navIcon('movie')+'</span>Online Movie Booking<span class="nav-external">'+navIcon('external')+'</span></a>'+'</nav></div><div class="sidebar-foot"><div class="small">Signed in as</div><div style="font-size:12px;font-weight:800;margin:5px 0;word-break:break-word">'+esc(state.user?.email || 'Demo Administrator')+'</div><div class="small">'+(state.demo?'PREVIEW MODE':state.role==='class_mayor'?'CLASS MAYOR':'LSC OFFICIAL')+'</div><button class="side-signout" data-act="logout">'+navIcon('logout')+'<span>Sign out</span></button><div class="small" style="margin-top:25px">Powered by Azure&lt;3 · School approval required</div></div></aside>';
}
function titleFor(){return ({overview:'Dashboard',kiosk:'Attendance Kiosk',students:'Student Directory',live:'Live Dashboard',settings:'Admin Settings',masterlist:'Class Masterlist',records:'Attendance Records',classes:'Classes',schoolyears:'School Year Management',officials:'Role Assignments',security:'Account Security',corrections:'Corrections',idcards:'ID Cards',classlists:'Class Lists'})[state.page]||'Dashboard';}
function appHTML(){
  return '<div class="shell"><div class="lsc-nav-backdrop" data-act="closeMenu" aria-hidden="true"></div>'+sidebar()+'<main class="main"><header class="top"><div class="top-left"><button class="hamb" data-act="menu" aria-label="Open navigation menu" aria-controls="lsc-sidebar" aria-expanded="'+(state.mobileNav?'true':'false')+'">'+navIcon('menu')+'</button><div class="top-title">'+titleFor()+'</div></div><span class="top-time mono" id="clock">'+esc(stampPH())+' PHT</span><span class="tag"><span class="dot"></span>'+(state.demo?'DEMO SESSION':state.role==='official'?'LSC OFFICIAL':'CLASS MAYOR')+'</span></header><div class="content">'+(state.page==='overview'?overviewHTML():state.page==='students'?studentsHTML():state.page==='live'?liveHTML():state.page==='settings'?settingsHTML():state.page==='masterlist'?masterlistHTML():state.page==='corrections'?correctionsHTML():state.page==='records'?recordsHTML():state.page==='classes'?classesHTML():state.page==='schoolyears'?schoolYearsHTML():state.page==='officials'?officialsHTML():state.page==='idcards'?idCardsHTML():state.page==='classlists'?classListsHTML():state.page==='security'?securityHTML():overviewHTML())+'</div></main></div>';
}
function header(head,sub,extra=''){return '<div class="page-header"><div><div class="eyebrow" style="margin-bottom:8px">LSC ATTENDANCE MONITOR</div><h1>'+head+'</h1><p>'+sub+'</p></div>'+extra+'</div>';}
function metrics(){
  const day=todayPH(), todays=state.logs.filter(x=>x.event_date===day);
  const ins=todays.filter(x=>x.event_type==='IN').length;
  const outs=todays.filter(x=>x.event_type==='OUT').length;
  const latest=new Map(); [...todays].sort((a,b)=>new Date(a.recorded_at)-new Date(b.recorded_at)).forEach(x=>latest.set(x.student_id,x.event_type));
  const inside=[...latest.values()].filter(v=>v==='IN').length;
  return [['Students in Roster',state.students.filter(s=>!s.archived_at).length,'♙',state.students.filter(s=>!s.active&&!s.archived_at).length+' pending/inactive'],['Time IN Today',ins,'↗','Recorded arrivals'],['Time OUT Today',outs,'↘','Recorded departures'],['Currently Inside',inside,'◉','Latest status is IN']];
}
function overviewHTML(){
  const m=metrics();
  return header(state.role==='class_mayor'?'Class Attendance Dashboard':'Whole-School Attendance',state.role==='class_mayor'?'Your assigned classmates only · '+esc(state.classes.map(c=>c.id===state.classId?c.grade_level+' · '+c.section:'').find(Boolean)||'Class assigned'):'Student attendance at a glance · '+esc(datePH(new Date())))+
  '<section class="stats">'+m.map(x=>'<div class="card stat"><div class="stat-ico">'+x[2]+'</div><div class="stat-label">'+x[0]+'</div><div class="stat-num mono">'+x[1]+'</div><div class="stat-foot">'+x[3]+'</div></div>' ).join('')+'</section>'+
 '<div class="two-col"><div class="card pad"><div class="section-title"><h3>Recent Activity</h3><button class="btn btn-secondary" data-nav="records">View All</button></div>'+logTable(state.logs.filter(x=>x.event_date===todayPH()).slice(0,8),true)+'</div><div class="stack"><div class="log-ribbon"><div><h3>'+ (state.role==='class_mayor'?'Class monitoring':'Student check-in') +'</h3><p>'+ (state.role==='class_mayor'?'Record your classmates’ Time IN/OUT; every entry is audited to your login.':'Open the separate student attendance terminal.') +'</p></div>'+ '<a class="btn btn-light" href="./student.html">Open</a>' +'</div><div class="card pad"><div class="section-title"><h3>Quick Notes</h3></div><div class="info"><div class="bubble">✓</div><div><strong>Automatic alternation</strong><p>First entry of the Philippine school day is IN, then OUT, then IN.</p></div></div><div class="info"><div class="bubble">◷</div><div><strong>Reliable timestamps</strong><p>Real entries use the Supabase database clock, not the device clock.</p></div></div><div class="notice'+(state.demo?' warn':'')+'">'+(state.demo?'Demo mode only. No records are written to the school database.':'Read access is restricted by role and class assignment.')+'</div></div></div></div>';
}
function kioskHTML(){
  let r=state.lastResult;
  const result=r?'<div class="result '+(r.status==='ERROR'?'err':r.event_type==='OUT'?'out':'')+'" role="status"><div class="eyebrow" style="color:inherit;margin-bottom:6px">'+(r.status==='DUPLICATE'?'DUPLICATE ENTRY • NO NEW RECORD':r.status==='ERROR'?'NOT RECORDED':'ATTENDANCE RECORDED')+'</div><div class="result-title">'+(r.status==='ERROR'?'Unable to record attendance':r.event_type==='IN'?'✓ Time IN':'✓ Time OUT')+'</div><div class="result-meta">'+(r.status==='ERROR'?esc(r.message):'<b>'+esc(r.full_name)+'</b> · '+esc(r.student_id)+'<br>'+esc(r.grade_level||'')+' '+esc(r.section||'')+' · '+esc(timePH(r.recorded_at))+' PHT')+'</div></div>':'';
  return header('Attendance Kiosk','Enter a registered Student ID to log the next attendance event.')+
  '<div class="kiosk-layout"><section class="card kiosk-main"><div class="kiosk-icon">▣</div><h2>Student ID Entry</h2><p>Type or scan your Student ID, then press Enter.</p><form id="scanForm"><label for="studentID" class="hidden">Student ID</label><input id="studentID" class="id-input mono" name="studentID" type="text" inputmode="numeric" pattern="[0-9]{7,12}" maxlength="12" autocomplete="off" placeholder="2023••••••" aria-label="Student ID" required><div class="keypad">'+['1','2','3','4','5','6','7','8','9','Clear','0','⌫'].map(x=>'<button type="button" class="key '+(isNaN(Number(x))?'alt':'')+'" data-key="'+esc(x)+'">'+x+'</button>').join('')+'</div><button class="btn btn-record" id="scanBtn" type="submit"'+(state.busy?' disabled':'')+'>'+(state.busy?'Recording…':'Record Attendance →')+'</button></form>'+result+'<p class="tiny" style="color:#8b98ae;margin-top:25px">The next valid entry alternates between Time IN and Time OUT. A repeat within 45 seconds does not create a new record.</p></section>'+
  '<aside class="card kiosk-side"><h3>How it works</h3><div class="info"><div class="bubble">01</div><div><strong>Enter your Student ID</strong><p>Use the keyboard, touchscreen keypad, or a compatible scanner that types an ID.</p></div></div><div class="info"><div class="bubble">02</div><div><strong>Automatic detection</strong><p>The system finds your previous event for the current Philippine date and determines IN or OUT.</p></div></div><div class="info"><div class="bubble">03</div><div><strong>Instant confirmation</strong><p>Your event and database-recorded time appear here.</p></div></div><div class="notice warn">Attendance is recorded under the signed-in staff account. Keep this device supervised to prevent another student from entering someone else’s ID.</div></aside></div>';
}
function getStudent(log){
 const linked=log.lsc_students||state.students.find(s=>s.id===log.student_id)||{};
 return {...linked,student_id:log.student_number_snapshot||linked.student_id||'',
  full_name:log.student_name_snapshot||linked.full_name||'',
  grade_level:log.grade_level_snapshot||linked.grade_level||'',
  section:log.section_snapshot||linked.section||''};
}
function recorderLabel(log) {
 const role=log.recorded_by_role==='class_mayor'?'Class Mayor':log.recorded_by_role==='official'?'LSC Official':'Role not captured';
 return {email:log.recorded_by_email||log.recorded_by||'Not available',role};
}
function logTable(rows,compact=false){
 if(!rows.length)return '<div class="empty"><div class="empty-icon">◷</div>No attendance entries for this date.</div>';
 return '<div class="table-wrap"><table class="table"><thead><tr><th>Student ID</th><th>Student Name</th><th>Event</th>'+
 (compact?'':'<th>Grade / Section</th>')+'<th>Time (PHT)</th><th>Recorded By</th></tr></thead><tbody>'+
 rows.map(l=>{
  const student=getStudent(l),actor=recorderLabel(l);
  return '<tr><td class="mono strong">'+esc(student.student_id||'—')+'</td><td>'+esc(student.full_name||'—')+'</td>'+
  '<td><span class="badge '+(l.event_type==='OUT'?'out':'')+'">TIME '+esc(l.event_type)+'</span></td>'+
  (compact?'':'<td>'+esc(student.grade_level||'')+' · '+esc(student.section||'')+'</td>')+
  '<td class="mono">'+esc(timePH(l.recorded_at))+'</td>'+
  '<td><div class="strong" style="font-size:12px">'+esc(actor.email)+'</div><div class="muted tiny">'+esc(actor.role)+'</div></td></tr>';
 }).join('')+'</tbody></table></div>';
}
function recordsHTML(){
 const q=state.query.trim().toLowerCase();
 const ev=state.recEvent||'',secF=state.recSection||'';
 const secKey=l=>{const st=getStudent(l);return (st.grade_level||'')+' · '+(st.section||'');};
 const base=state.logs.filter(x=>{let s=getStudent(x);return !q||(s.full_name||'').toLowerCase().includes(q)||(s.student_id||'').includes(q);});
 const secs=[...new Set(base.map(secKey))].sort((x,y)=>x.localeCompare(y,undefined,{numeric:true}));
 const rows=base.filter(l=>(!ev||l.event_type===ev)&&(!secF||secKey(l)===secF));
 const nIn=base.filter(l=>l.event_type==='IN').length,nOut=base.filter(l=>l.event_type==='OUT').length;
 const uniq=new Set(base.map(l=>getStudent(l).student_id||l.student_id)).size;
 const isToday=state.recordDate===todayPH();
 const yearField=state.role==='official'?'<label class="field">School year<select name="school_year_id">'+state.schoolYears.map(y=>'<option value="'+esc(y.id)+'"'+(y.id===state.recordSchoolYearId?' selected':'')+'>'+esc(y.label)+' · '+esc(y.status)+'</option>').join('')+'</select></label>':'';
 const chip=(n,l,cls)=>'<div class="sd-chip '+(cls||'')+'"><b>'+n+'</b><span>'+l+'</span></div>';
 const opt=(v,l,cur)=>'<option value="'+esc(v)+'"'+(v===cur?' selected':'')+'>'+esc(l)+'</option>';
 const table=rows.length?'<div class="table-wrap"><table class="table sd-table"><thead><tr><th>Time</th><th>Student</th><th>Event</th><th>Section</th><th>Recorded by</th></tr></thead><tbody>'+
  rows.map(l=>{const st=getStudent(l),actor=recorderLabel(l);
   return '<tr><td class="mono strong">'+esc(timePH(l.recorded_at))+'</td><td><div class="sd-name">'+esc(st.full_name||'—')+'</div><div class="sd-id mono">'+esc(st.student_id||'—')+'</div></td>'+
   '<td><span class="badge '+(l.event_type==='OUT'?'out':'')+'">TIME '+esc(l.event_type)+'</span></td><td>'+esc(st.grade_level||'')+'<div class="muted small">'+esc(st.section||'')+'</div></td>'+
   '<td><div style="font-size:12.5px;font-weight:600">'+esc(actor.email)+'</div><div class="muted tiny">'+esc(actor.role)+'</div></td></tr>';}).join('')+'</tbody></table></div>'
  :'<div class="empty"><div class="empty-icon">◷</div>No attendance entries'+(ev||secF||q?' match these filters':' for this date')+'.</div>';
 return header('Attendance Records','Daily attendance by date and school year. Past records keep the student and class details saved at the time.','<div class="rc-head"><span class="rc-live">● Live · every 5 seconds</span><button class="btn btn-secondary" data-act="refresh">↻ Refresh</button></div>')+
 '<div class="sd-stats">'+chip(base.length,'Scans '+(isToday?'today':'on this date'))+chip(uniq,'Students scanned')+chip(nIn,'Time IN','ok')+chip(nOut,'Time OUT')+'</div>'+
 '<div class="card pad sd-card"><form id="filterForm" class="rc-filters rc-main">'+yearField+
 '<div class="field rc-date">School date (PHT)<div class="rc-datebox"><button type="button" class="btn btn-secondary" data-act="recDay" data-d="-1" aria-label="Previous day">‹</button><input type="date" name="date" id="dateField" value="'+esc(state.recordDate)+'" required><button type="button" class="btn btn-secondary" data-act="recDay" data-d="1" aria-label="Next day"'+(isToday?' disabled':'')+'>›</button>'+(isToday?'':'<button type="button" class="linkbtn" data-act="recDay" data-d="0">Today</button>')+'</div></div>'+
 '<label class="field search">Search student<input type="search" name="search" id="recordSearch" placeholder="Student ID or name" value="'+esc(state.query)+'"></label>'+
 '<button type="submit" class="btn">Apply</button></form>'+
 '<div class="rc-filters rc-sub"><label class="field">Event<select data-recf="recEvent">'+opt('','All events',ev)+opt('IN','Time IN only',ev)+opt('OUT','Time OUT only',ev)+'</select></label>'+
 '<label class="field">Section<select data-recf="recSection">'+opt('','All sections',secF)+secs.map(x=>opt(x,x,secF)).join('')+'</select></label>'+
 '<div class="rc-export"><button type="button" data-act="export" class="btn btn-secondary">↓ Export CSV</button></div></div>'+
 '<div class="rc-report"><div class="rc-filters rc-sub"><label class="field">Section report (PDF) <small class="muted">uses the school date above</small><select id="arScope">'+classListScopeOptions(state.students.filter(x=>x.active))+'</select></label><div class="rc-export"><button type="button" class="btn btn-secondary" data-act="arGenerate">↓ Attendance per section (PDF)</button></div></div></div>'+
 '<div class="section-title" style="margin-top:18px"><h3>Attendance log</h3><span class="muted small">'+rows.length+' shown · all matching daily records</span></div>'+table+'</div>';
}
function masterlistHTML(){
 if(state.role!=='class_mayor')return '<div class="notice">This page is for Class Mayors. LSC Officials can use the Student Directory.</div>';
 if(!state.classId)return header('Class Masterlist','Your Class Mayor account needs a class assignment for the active school year.')+'<div class="notice warn">Your previous year assignment has been cleared. Ask an LSC Official to assign your account to your new class before using the masterlist or attendance terminal.</div>';
 const cls=state.classes.find(c=>c.id===state.classId)||state.classes[0]||{};
 const title=cls.grade_level?(/^grade/i.test(cls.grade_level)?cls.grade_level:'Grade '+cls.grade_level)+' · '+cls.section:'Your class';
 const q=state.query.toLowerCase().trim();
 const all=state.students.filter(s=>s.active&&(!state.classId||s.class_id===state.classId)).sort((a,b)=>a.full_name.localeCompare(b.full_name));
 const rows=all.filter(s=>!q||s.student_id.includes(q)||s.full_name.toLowerCase().includes(q));
 return header('Class Masterlist','Official list of your classmates · '+esc(title)+(cls.adviser_name?' · Adviser: '+esc(cls.adviser_name):''),'<button class="btn" data-act="printMasterlist">Print list</button>')+
 '<div class="card pad" id="masterlistCard"><div class="toolbar"><label class="field search">Find a classmate<input type="search" id="studentSearch" placeholder="Search by name or ID" value="'+esc(state.query)+'"></label><span class="muted small">'+rows.length+' of '+all.length+' students</span></div>'+
 '<div class="table-wrap"><table class="table"><thead><tr><th>No.</th><th>Attendance ID</th><th>Full Name</th></tr></thead><tbody>'+
 (rows.length?rows.map((s,i)=>'<tr><td>'+(i+1)+'</td><td class="mono strong">'+esc(s.student_id)+'</td><td>'+esc(s.full_name)+'</td></tr>').join(''):'<tr><td colspan="3"><div class="empty">No students found.</div></td></tr>')+
 '</tbody></table></div><div class="notice" style="margin-top:16px">Read-only. You can see only your assigned class. Ask an LSC Official to correct any name or ID.</div></div>';
}
const LIVE_LAG_POINTS=10;
function demoLiveData(){
 const secs=[['Grade 7','Ipil',46,41],['Grade 7','Lanete',46,30],['Grade 8','Apitong',37,35],['Grade 8','Mahogany',38,36],['Grade 9','Acacia',40,38],['Grade 9','Dao',40,25],['Grade 10','Narra',36,34],['Grade 10','Yakal',37,35]];
 return {date:todayPH(),lag_points:10,late:24,late_cutoff:'07:30',inside:Math.round(secs.reduce((a,x)=>a+x[3],0)*.9),
  sections:secs.map((x,i)=>({class_id:'d'+i,grade_level:x[0],section:x[1],total:x[2],present:x[3]})),
  hours:[{hour:6,arrivals:40},{hour:7,arrivals:140},{hour:8,arrivals:60},{hour:9,arrivals:18}]};
}
async function loadLive(){
 if(state.live.busy)return;
 if(state.demo){state.live={data:demoLiveData(),error:null,at:new Date(),busy:false};return;}
 state.live.busy=true;
 const r=await sb.rpc('lsc_live_stats');
 state.live={data:r.error?state.live.data:r.data,error:r.error?r.error.message:null,at:r.error?state.live.at:new Date(),busy:false};
}
const pct=(a,b)=>b>0?Math.round(a*1000/b)/10:0;
const gradeNum=g=>parseInt(String(g).replace(/\D/g,''),10)||0;
function liveHTML(){
 if(state.role!=='official')return '<div class="notice">LSC Official access required.</div>';
 const L=state.live,d=L.data;
 if(!d)return header('Live Dashboard','Whole-school attendance, refreshed automatically')+(L.error?'<div class="notice warn">'+esc(L.error)+'</div>':'<div class="card pad"><div class="empty">Loading live attendance…</div></div>');
 const secs=d.sections.map(x=>({...x,pct:pct(x.present,x.total)}));
 const total=secs.reduce((a,x)=>a+x.total,0),present=secs.reduce((a,x)=>a+x.present,0),school=pct(present,total);
 const lagPts=d.lag_points??LIVE_LAG_POINTS;
 const lagging=x=>present>0&&x.total>0&&x.pct<school-lagPts;
 const lagCount=secs.filter(lagging).length;
 const grades=[...new Set(secs.map(x=>x.grade_level))].sort((a,b)=>gradeNum(a)-gradeNum(b)).map(g=>{const r=secs.filter(x=>x.grade_level===g);const t=r.reduce((a,x)=>a+x.total,0),p=r.reduce((a,x)=>a+x.present,0);return {g,t,p,pct:pct(p,t)};});
 const byHour=new Map(d.hours.map(h=>[h.hour,h.arrivals]));
 const hrs=[];for(let h=5;h<=18;h++)hrs.push(h);
 let cum=0;const hourRows=hrs.map(h=>{const n=byHour.get(h)||0;cum+=n;return {h,n,cum,pct:pct(cum,total)};});
 const maxN=Math.max(1,...hourRows.map(r=>r.n));
 const fmtH=h=>((h+11)%12+1)+(h<12?' AM':' PM');
 const bar=(v,cls='')=>'<div class="lv-track"><div class="lv-fill '+cls+'" style="width:'+Math.min(100,v)+'%"></div></div>';
 const tile=(l,n,f)=>'<div class="card stat"><div class="stat-label">'+l+'</div><div class="stat-num mono">'+n+'</div><div class="stat-foot">'+f+'</div></div>';
 const rows=[...secs].sort((a,b)=>a.pct-b.pct||gradeNum(a.grade_level)-gradeNum(b.grade_level)||a.section.localeCompare(b.section));
 return header('Live Dashboard','Whole-school attendance for '+esc(d.date)+' · refreshes every 30 seconds','<button class="btn btn-secondary" data-act="refreshLive">'+(L.busy?'Refreshing…':'Refresh now')+'</button>')+
 (L.error?'<div class="notice warn" style="margin-bottom:14px">Could not refresh: '+esc(L.error)+'. Showing the last data received.</div>':'')+
 '<section class="stats">'+tile('Present Today',present+' / '+total,(d.late!=null?d.late+' late (after '+esc(d.late_cutoff||'')+')':'Students with a Time IN'))+tile('School Attendance',school.toFixed(1)+'%','Present ÷ active students')+tile('Currently Inside',d.inside,'Latest scan is IN')+tile('Sections Lagging',lagCount,present?'More than '+lagPts+' points below the school rate':'Waiting for the first check-in')+'</section>'+
 '<div class="two-col" style="margin-top:16px"><div class="card pad"><div class="section-title"><h3>By Grade</h3></div>'+
 grades.map(x=>'<div class="lv-row"><span class="lv-name">'+esc(x.g)+'</span>'+bar(x.pct)+'<span class="lv-val mono">'+x.pct.toFixed(1)+'% <small>'+x.p+'/'+x.t+'</small></span></div>').join('')+'</div>'+
 '<div class="card pad"><div class="section-title"><h3>By Hour (first arrivals)</h3></div>'+
 hourRows.map(r=>'<div class="lv-row"><span class="lv-name">'+fmtH(r.h)+'</span>'+bar(r.n*100/maxN,'alt')+'<span class="lv-val mono">+'+r.n+' <small>'+r.pct.toFixed(1)+'% in</small></span></div>').join('')+'</div></div>'+
 '<div class="card pad" style="margin-top:16px"><div class="section-title"><h3>By Section</h3><span class="muted small">Lowest attendance first · highlighted rows are lagging</span></div>'+
 '<div class="table-wrap"><table class="table"><thead><tr><th>Grade</th><th>Section</th><th>Present</th><th>Attendance</th><th></th><th>Status</th></tr></thead><tbody>'+
 rows.map(x=>'<tr class="'+(lagging(x)?'lv-lag':'')+'"><td>'+esc(x.grade_level)+'</td><td>'+esc(x.section)+'</td><td class="mono">'+x.present+' / '+x.total+'</td><td class="mono strong">'+x.pct.toFixed(1)+'%</td><td style="min-width:140px">'+bar(x.pct,lagging(x)?'warn':'')+'</td><td>'+(x.total===0?'<span class="badge off">No students</span>':lagging(x)?'<span class="badge out">Lagging</span>':'<span class="badge">On track</span>')+'</td></tr>').join('')+'</tbody></table></div>'+
 '<p class="muted small" style="margin-top:12px">Last updated '+esc(L.at?timePH(L.at):'—')+' PHT. “Present” means the student has at least one Time IN today; “lagging” means a section is more than '+lagPts+' percentage points below the school-wide rate.</p></div>';
}
const DEMO_SETTINGS={lag_points:10,late_cutoff:'07:30',summary_time:'09:00',eod_time:'16:00',lag_start_hour:8,lag_end_hour:11,lag_interval:30,telegram_enabled:true,student_notifications:true,student_links:0,mayor_notifications:true,mayor_reminder_time:'08:30',parent_absent_alerts:false,public_stats:false,parent_alert_time:'08:00',correction_alerts:true,official_links:0,mayor_links:0,join_code:'DEMO1234',subscribers:[{chat_id:1,label:'Demo Developer',role:'developer',active:true,joined_at:new Date().toISOString()}]};
async function loadSettings(){
 if(state.role!=='official')return;
 if(state.demo){if(!state.settings.data)state.settings={data:JSON.parse(JSON.stringify(DEMO_SETTINGS)),error:null,busy:false};return;}
 const r=await sb.rpc('lsc_get_settings');
 state.settings={data:r.error?state.settings.data:r.data,error:r.error?r.error.message:null,busy:false};
}
function settingsHTML(){
 if(state.role!=='official')return '<div class="notice">LSC Official access required.</div>';
 const S=state.settings,d=S.data;
 if(!d)return header('Admin Settings','Thresholds, cutoffs and Telegram reports')+(S.error?'<div class="notice warn">'+esc(S.error)+'</div>':'<div class="card pad"><div class="empty">Loading settings…</div></div>');
 const hourOpts=(sel,from,to)=>{let o='';for(let h=from;h<=to;h++){const l=((h+11)%12+1)+(h%24<12||h===24?' AM':' PM');o+='<option value="'+h+'"'+(h===sel?' selected':'')+'>'+(h===24?'12 AM (end of day)':l)+'</option>';}return o;};
 const intervalOpts=[5,10,15,20,30,60].map(v=>'<option value="'+v+'"'+(v===d.lag_interval?' selected':'')+'>Every '+(v===60?'hour':v+' minutes')+'</option>').join('');
 const subs=d.subscribers||[];
 const tab=state.settingsTab||'rules';
 const sw=(n,on)=>'<label class="sw"><input type="checkbox" name="'+n+'"'+(on?' checked':'')+'><i></i></label>';
 const row=(t,desc,ctl,warn)=>'<div class="set-row'+(warn?' warn':'')+'"><div class="set-txt"><b>'+t+'</b>'+(desc?'<span>'+desc+'</span>':'')+'</div><div class="set-ctl">'+ctl+'</div></div>';
 const tm=(n,v,req)=>'<input type="time" name="'+n+'" value="'+esc(v||'')+'"'+(req?' required':'')+'>';
 const panel=(id,inner)=>'<section class="set-panel" data-panel="'+id+'"'+(id===tab?'':' hidden')+'>'+inner+'</section>';
 const grp=(t,inner)=>'<div class="card pad set-card"><div class="section-title"><h3>'+t+'</h3></div>'+inner+'</div>';
 const tabs=[['rules','Attendance'],['kiosk','Kiosk & Mayors'],['telegram','Telegram'],['privacy','Public & Privacy'],['sheets','Google Sheets']];
 const P={};
 P.rules=grp('Maintenance Mode',
    '<div class="notice '+(d.maintenance_mode?'warn':'')+'"><strong>'+(d.maintenance_mode?'Attendance recording paused':'Attendance recording enabled')+'</strong></div>'+
    row('Pause attendance recording','Temporarily block new attendance entries at all stations. Existing records remain available. Save settings to apply.',sw('maintenance_mode',d.maintenance_mode),true))+
  grp('Late &amp; lagging',
   row('Late cutoff','A first Time IN after this time counts as late.',tm('late_cutoff',d.late_cutoff,1))+
   row('Lagging threshold','A section is “lagging” when it is this many points below the school-wide rate.','<input type="number" name="lag_points" min="1" max="50" step="1" value="'+esc(d.lag_points)+'" required><em>points</em>'))+
 grp('Allowed scan times <small>(PHT, empty = no limit)</small>',
   row('Time IN opens','Scans before this time are rejected.',tm('time_in_opens_at',d.time_in_opens_at))+
   row('Time IN closes','Scans after this are rejected, so late students would not be recorded. Leave empty to still record late arrivals.',tm('time_in_closes_at',d.time_in_closes_at),true)+
   row('Time OUT opens','Earliest time a student can time out.',tm('time_out_opens_at',d.time_out_opens_at))+
   row('Time OUT closes','Time OUT scans after this are rejected.',tm('time_out_closes_at',d.time_out_closes_at))+
   row('Wait after Time IN','Minutes before Time OUT is allowed (0 = no wait).','<input type="number" name="time_out_cooldown_minutes" min="0" max="600" step="5" value="'+esc(d.time_out_cooldown_minutes??60)+'"><em>min</em>'));
 P.kiosk=grp('Kiosk screen',
   '<label class="set-wide">Idle-screen announcement <small>max 140 characters, empty = none</small><input type="text" name="kiosk_announcement" maxlength="140" value="'+esc(d.kiosk_announcement||'')+'" placeholder="e.g. Welcome to LHS Week! Please have your ID ready."></label>')+
 grp('Class mayors',
   row('Selfie check','Mayors take a selfie when they open the Attendance page (once per session). Visible to officials only, automatically deleted after 11:59 PM (Philippine time) each day. Needs school approval (minors).',sw('mayor_selfie',d.mayor_selfie),true)+
   row('Auto Time IN after selfie','Records the mayor’s own Time IN once a day. Set each mayor’s Student ID under Role Assignments. The selfie is a check by people, not face matching.',sw('mayor_auto_attendance',d.mayor_auto_attendance))+
   '<div class="set-foot"><button type="button" class="btn btn-secondary" data-act="mayorCheckins">View today’s mayor check-ins</button></div>');
 P.telegram=grp('Reports &amp; alerts <small>Philippine time</small>',
   row('Telegram reports and alerts','Master switch for everything below.',sw('telegram_enabled',d.telegram_enabled))+
   row('Time IN/OUT to students and parents',(d.student_links||0)+' linked chats',sw('student_notifications',d.student_notifications))+
   row('Correction requests to officials',(d.official_links||0)+' linked',sw('correction_alerts',d.correction_alerts))+
   row('Mayor “who has not scanned in” reminder',(d.mayor_links||0)+' linked',sw('mayor_notifications',d.mayor_notifications))+
   row('Mayor reminder time','',tm('mayor_reminder_time',d.mayor_reminder_time||'08:30',1))+
   row('Absent alert to parents','Off by default. One message a day; sections where nobody has scanned yet are skipped. Get the school’s approval of the wording first. ('+(d.student_links||0)+' linked chats)',sw('parent_absent_alerts',d.parent_absent_alerts),true)+
   row('Parent alert time','',tm('parent_alert_time',d.parent_alert_time||'08:00',1))+
   row('Morning summary','',tm('summary_time',d.summary_time,1))+
   row('End-of-day report','',tm('eod_time',d.eod_time,1)))+
 grp('Lagging-section checks',
   row('Start','','<select name="lag_start_hour">'+hourOpts(d.lag_start_hour,0,23)+'</select>')+
   row('Stop','','<select name="lag_end_hour">'+hourOpts(d.lag_end_hour,1,24)+'</select>')+
   row('How often','','<select name="lag_interval">'+intervalOpts+'</select>'))+
 tgLinkCard()+
 '<div class="two-col"><div class="card pad"><div class="section-title"><h3>Join code</h3></div>'+
 '<p class="muted small">Officials send <span class="mono strong">/join CODE</span> to the bot to subscribe.</p>'+
 '<div class="join-code mono strong">'+esc(d.join_code||'—')+'</div>'+
 '<div class="set-foot"><button type="button" class="btn btn-secondary" data-act="copyJoin">Copy code</button><button type="button" class="btn btn-secondary" data-act="regenJoin">Generate new code</button></div>'+
 '<p class="muted small" style="margin-top:12px">A new code stops anyone else from joining with the old one. People already subscribed stay subscribed until you remove them.</p></div>'+
 '<div class="card pad"><div class="section-title"><h3>Subscribers</h3><span class="muted small">'+subs.filter(x=>x.active).length+' active</span></div>'+
 (subs.length?'<div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Status</th><th>Action</th></tr></thead><tbody>'+
 subs.map(x=>'<tr><td>'+esc(x.label||'(no name)')+'</td><td><span class="badge '+(x.active?'':'off')+'">'+(x.active?'Subscribed':'Removed')+'</span></td><td><button type="button" class="linkbtn" data-act="tgActive" data-id="'+esc(x.chat_id)+'" data-active="'+(x.active?'0':'1')+'">'+(x.active?'Remove':'Restore')+'</button></td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Nobody has joined yet.</div>')+
 '</div></div>';
 P.privacy=grp('Public pages',
   row('Public stats screen','<a href="./stats.html" target="_blank" rel="noopener">stats.html</a> — counts per grade only, no names. Anyone with the link can see it while on.',sw('public_stats',d.public_stats))+
   row('Public ID check','<a href="./test.html" target="_blank" rel="noopener">test.html</a> — students type or scan their ID, no sign-in. Shows a partly hidden name and class; 15 tries per 10 minutes per device.',sw('public_id_check',d.public_id_check))+
   row('Show photo on the ID check','Anyone who knows or guesses an ID number can see that photo. Needs school approval.',sw('public_id_photo',d.public_id_photo),true))+
 grp('Parent consent records',
   '<p class="muted small" style="margin-top:0">When a parent or student links Telegram from the ID card, the bot shows a privacy notice and links only after they tap “I agree”. The agreement date and notice version are saved. Links made before this was added show no consent date.</p>'+
   '<div class="set-foot"><button type="button" class="btn btn-secondary" data-act="consentLog">Download consent log (CSV)</button><button type="button" class="btn btn-secondary" data-act="linkedChats">View linked chats</button></div>');
 P.sheets=grp('Google Sheets copy',
   row('Sync today’s attendance','One tab per section plus a Summary, every 5 minutes, 5 AM–7 PM PHT. Share the sheet only with advisers’ emails, never “anyone with the link” (student data).',sw('sheets_sync_enabled',d.sheets_sync_enabled),true)+
   '<label class="set-wide">Sheet link or ID <small>share it as Editor with the Google service account email</small><input type="text" name="sheets_spreadsheet_id" value="'+esc(d.sheets_spreadsheet_id||'')+'" placeholder="https://docs.google.com/spreadsheets/d/…"></label>'+
   (d.sheets_last_status?'<div class="set-status '+(/^ERROR/.test(d.sheets_last_status)?'bad':'ok')+'">Last sync: '+esc(d.sheets_last_status)+'</div>':''));
 return header('Admin Settings','Everything that controls attendance, the kiosk, Telegram and privacy')+
 '<form id="settingsForm" class="settings-wrap"><nav class="set-tabs" role="tablist">'+tabs.map(t=>'<button type="button" role="tab" class="set-tab'+(t[0]===tab?' on':'')+'" data-act="setTab" data-tab="'+t[0]+'">'+t[1]+'</button>').join('')+'</nav>'+
 tabs.map(t=>panel(t[0],'<div class="stack">'+P[t[0]]+'</div>')).join('')+
 '<div class="set-save"><button class="btn" type="submit">'+(S.busy?'Saving…':'Save settings')+'</button><span class="muted small">Applies to every tab. Saving also updates the Telegram schedule.</span></div></form>';
}
async function saveSettings(form){
 const f=form.elements,g=n=>f[n].value;
 const p={maintenance_mode:f.maintenance_mode.checked,lag_points:parseInt(g('lag_points'),10),late_cutoff:g('late_cutoff'),summary_time:g('summary_time'),eod_time:g('eod_time'),lag_start_hour:parseInt(g('lag_start_hour'),10),lag_end_hour:parseInt(g('lag_end_hour'),10),lag_interval:parseInt(g('lag_interval'),10),telegram_enabled:f.telegram_enabled.checked,student_notifications:f.student_notifications.checked,correction_alerts:f.correction_alerts.checked,mayor_notifications:f.mayor_notifications.checked,mayor_reminder_time:g('mayor_reminder_time'),parent_absent_alerts:f.parent_absent_alerts.checked,parent_alert_time:g('parent_alert_time'),public_stats:f.public_stats.checked,mayor_selfie:f.mayor_selfie.checked,time_out_opens_at:g('time_out_opens_at')||'',time_in_opens_at:g('time_in_opens_at')||'',time_in_closes_at:g('time_in_closes_at')||'',time_out_closes_at:g('time_out_closes_at')||'',sheets_sync_enabled:f.sheets_sync_enabled.checked,sheets_spreadsheet_id:((g('sheets_spreadsheet_id')||'').match(/\/d\/([A-Za-z0-9_-]+)/)||[0,(g('sheets_spreadsheet_id')||'').trim()])[1],kiosk_announcement:g('kiosk_announcement')||'',time_out_cooldown_minutes:Math.max(0,Math.min(600,parseInt(f.time_out_cooldown_minutes.value,10)||0)),mayor_auto_attendance:f.mayor_auto_attendance.checked,public_id_check:f.public_id_check.checked,public_id_photo:f.public_id_photo.checked};
 if(!(p.lag_points>=1&&p.lag_points<=50))return toast('Lagging threshold must be between 1 and 50.',true);
 if(p.lag_start_hour>=p.lag_end_hour)return toast('Lag alerts must stop after they start.',true);
 if(p.maintenance_mode!==Boolean(state.settings.data.maintenance_mode)&&!confirm(p.maintenance_mode?'Pause attendance recording at ALL stations?':'Resume attendance recording at all stations?'))return;
 state.settings.busy=true;render();
 try{
  if(state.demo){Object.assign(state.settings.data,p);}
  else{const r=await sb.rpc('lsc_update_settings',{p});if(r.error)throw r.error;state.settings.data=r.data;}
  toast('Settings saved. Telegram schedule updated.');
 }catch(err){toast('Could not save: '+(err.message||err),true);}
 state.settings.busy=false;render();
}


// ===== Personal Telegram link (officials and class mayors) =====
const TG_BOT='lhslscbot';
function tgLinkCard(){
 const L=state.tgLink,isOff=state.role==='official';
 const what=isOff?'Get correction requests here with Approve / Reject buttons.':'Get a reminder of who has not scanned in yet, and updates on your correction requests.';
 return '<div class="card pad"><div class="section-title"><h3>Telegram for your account</h3></div><p class="muted small">'+esc(what)+' Link your own Telegram once; it is tied to your login, so only you receive it.</p>'+
 (L&&L.url?'<p><a class="btn" href="'+esc(L.url)+'" target="_blank" rel="noopener">Open Telegram and press START</a></p><p class="muted small">'+(L.linked?esc(L.linked)+' chat(s) already linked. ':'')+'Do not share this link: it connects whoever opens it to your account. Send <span class="mono">/stop</span> to the bot to unlink.</p>':
  '<button type="button" class="btn btn-secondary" data-act="tgLink">Link my Telegram</button>')+'</div>';
}
async function makeTgLink(){
 try{
  if(state.demo){state.tgLink={url:'https://t.me/'+TG_BOT,linked:0};return;}
  const r=await sb.rpc('lsc_my_telegram_link');if(r.error)throw r.error;
  state.tgLink={url:'https://t.me/'+TG_BOT+'?start=U_'+r.data.token,linked:r.data.linked};
 }catch(err){toast('Could not create link: '+(err.message||err),true);}
}

// ===== Correction requests =====
const CORR_KIND={ADD_IN:'Add missed Time IN',ADD_OUT:'Add missed Time OUT',REMOVE:'Remove wrong/duplicate scan'};
async function loadCorrections(){
 if(state.demo){return;}
 state.corr.busy=true;
 const r=await sb.rpc('lsc_list_corrections');
 state.corr={data:r.error?state.corr.data:(r.data||[]),error:r.error?r.error.message:null,busy:false};
}
function corrDesc(c){
 if(c.kind==='REMOVE')return 'Remove '+esc(c.event_type||'')+' scan'+(c.event_recorded_at?' at '+esc(timePH(c.event_recorded_at)):'')+' · '+esc(c.event_date);
 return (c.kind==='ADD_IN'?'Add Time IN':'Add Time OUT')+' at '+esc(c.event_time)+' · '+esc(c.event_date);
}

// ===== ID card generator (8.5 x 13 in, portrait, one-sided, 9 per sheet) =====
function idcCount(){
 const act=state.students.filter(x=>x.active);
 const oneMode=document.getElementById('idcOnePanel')?!document.getElementById('idcOnePanel').hidden:false;
 if(oneMode){const one=(document.getElementById('idcOne')?.value||'').trim();if(!one)return {n:0,label:'Type a Student ID or name'};
  const m=act.find(x=>x.student_id===one)||state.students.find(x=>x.student_id===one)||act.find(x=>x.full_name.toLowerCase()===one.toLowerCase());
  return m?{n:1,label:m.full_name+' · '+m.grade_level+' '+m.section}:{n:0,label:'No student found yet'};}
 const sel=document.getElementById('idcScope')?.value||'all';
 let n=act.length;
 if(sel.startsWith('g:'))n=act.filter(x=>x.grade_level===sel.slice(2)).length;
 else if(sel.startsWith('c:')){const [g,sec]=sel.slice(2).split('|');n=act.filter(x=>x.grade_level===g&&x.section===sec).length;}
 return {n,label:''};
}
function idcUpdate(){
 const {n,label}=idcCount(),box=document.getElementById('idcSummary');
 if(box)box.innerHTML=n?'<b>'+n+'</b> card'+(n===1?'':'s')+' · <b>'+Math.ceil(n/9)+'</b> sheet'+(Math.ceil(n/9)===1?'':'s')+(label?' <span class="muted">— '+esc(label)+'</span>':''):'<span class="muted">'+esc(label||'Nothing selected')+'</span>';
 const rs=document.getElementById('idcReset'),ul=document.getElementById('idcUnlink');
 if(rs&&ul){ul.disabled=!rs.checked;if(!rs.checked)ul.checked=false;const w=document.getElementById('idcDanger');if(w)w.classList.toggle('on',rs.checked);}
}
function idCardsHTML(){
 if(state.role!=='official')return '<div class="notice">Only LSC Officials can print ID cards.</div>';
 const act=state.students.filter(x=>x.active);
 const num=(a,b)=>parseInt(a.replace(/\D/g,''))-parseInt(b.replace(/\D/g,''))||a.localeCompare(b);
 const grades=[...new Set(act.map(x=>x.grade_level))].sort(num);
 const classes=[...new Set(act.map(x=>x.grade_level+'|'+x.section))].sort(num);
 const opts='<option value="all">All students ('+act.length+')</option>'+grades.map(g=>'<option value="g:'+esc(g)+'">All '+esc(g)+' ('+act.filter(x=>x.grade_level===g).length+')</option>').join('')+
  classes.map(c=>{const [g,sec]=c.split('|');return '<option value="c:'+esc(c)+'">'+esc(g)+' · '+esc(sec)+' ('+act.filter(x=>x.grade_level===g&&x.section===sec).length+')</option>';}).join('');
 const n0=act.length;
 const step=(i,t,d)=>'<li><span>'+i+'</span><div><b>'+t+'</b>'+(d?'<small>'+d+'</small>':'')+'</div></li>';
 return header('ID Cards','Print Student ID cards: 9 per sheet on 8.5 × 13 in paper, one-sided, with the attendance QR and the Telegram QR on the front.')+
 '<div class="idc-grid"><div class="card pad idc-main">'+
 '<div class="section-title"><h3>1 · Who to print</h3></div>'+
 '<div class="idc-seg" role="tablist"><button type="button" class="on" data-act="idcMode" data-m="group">Class or grade</button><button type="button" data-act="idcMode" data-m="one">One student (lost / damaged ID)</button></div>'+
 '<div id="idcGroupPanel"><label class="field">Class<select id="idcScope">'+opts+'</select></label></div>'+
 '<div id="idcOnePanel" hidden><label class="field">Student ID or name<input id="idcOne" list="idcList" placeholder="Type Student ID or name" autocomplete="off"><datalist id="idcList">'+act.slice(0,1500).map(x=>'<option value="'+esc(x.student_id)+'">'+esc(x.full_name)+'</option>').join('')+'</datalist></label></div>'+
 '<div class="idc-sum" id="idcSummary"><b>'+n0+'</b> cards · <b>'+Math.ceil(n0/9)+'</b> sheets</div>'+
 '<div class="section-title" style="margin-top:22px"><h3>2 · Telegram codes</h3><span class="muted small">Leave both off for a normal print</span></div>'+
 '<div class="idc-danger" id="idcDanger">'+
 '<label class="idc-opt"><input type="checkbox" id="idcReset"><span><b>Reset Telegram codes for this selection</b><small>The Telegram QR on any previously printed card stops working. Only the new cards work.</small></span></label>'+
 '<label class="idc-opt"><input type="checkbox" id="idcUnlink" disabled><span><b>Also disconnect parents and students already linked</b><small>They must scan the new card to get alerts again. Leave off to keep current links.</small></span></label></div>'+
 '<div class="idc-go"><button type="button" class="btn" data-act="idcGenerate"'+(state.idc?.busy?' disabled':'')+'>'+(state.idc?.busy?'Preparing…':'Generate ID sheets')+'</button>'+(state.idc?.error?'<span class="idc-err">'+esc(state.idc.error)+'</span>':'')+'</div></div>'+
 '<aside class="card pad idc-side"><div class="section-title"><h3>How to print</h3></div>'+
 '<p class="muted small" style="margin-top:0">A new tab opens with the sheets. Allow pop-ups for this site if nothing opens.</p>'+
 '<ol class="idc-steps">'+step(1,'Press Print','or Ctrl + P')+step(2,'Paper size: Legal / Custom 8.5 × 13 in','')+step(3,'Margins: None','')+step(4,'Scale: 100%','')+step(5,'Turn Background graphics on','needed for the colors')+step(6,'Cut along the dotted lines','or choose “Save as PDF” to get a file')+'</ol>'+
 '<div class="idc-sheet" aria-hidden="true">'+'<i></i>'.repeat(9)+'<span>9 cards per sheet</span></div>'+
 '<div class="notice warn" style="margin:14px 0 0">Each card’s Telegram QR is private to that student. Keep printed sheets with the LSC.</div></aside></div>';
}
function qrSvg(text,mod){
 const q=qrcode(0,'M');q.addData(String(text));q.make();const n=q.getModuleCount(),b=1;let d='';
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+='M'+(c+b)+' '+(r+b)+'h1v1h-1z';
 return '<svg viewBox="0 0 '+(n+2*b)+' '+(n+2*b)+'" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>';
}
async function generateIdCards(){
 const sel=document.getElementById('idcScope')?.value||'all',one=(document.getElementById('idcOne')?.value||'').trim();
 const w=window.open('about:blank','_blank');
 if(!w){state.idc={busy:false,error:'Pop-up blocked. Allow pop-ups for this site, then try again.'};render();return;}
 w.document.write('<title>Preparing ID cards…</title><body style="font-family:system-ui;padding:40px">Preparing ID cards…</body>');
 state.idc={busy:true,error:null};render();
 try{
  let rows;
  if(state.demo){rows=state.students.filter(x=>x.active).slice(0,9).map(x=>({student_id:x.student_id,full_name:x.full_name,grade_level:x.grade_level,section:x.section,token:'demo00000000'}));}
  else{
   const args={p_grade:null,p_section:null,p_ids:null};
   const doReset=!!document.getElementById('idcReset')?.checked,doUnlink=!!document.getElementById('idcUnlink')?.checked;
   if(one){const m=state.students.find(x=>x.student_id===one)||state.students.find(x=>x.full_name.toLowerCase()===one.toLowerCase());if(!m)throw new Error('No student found for “'+one+'”.');args.p_ids=[m.student_id];}
   else if(sel.startsWith('g:'))args.p_grade=sel.slice(2);
   else if(sel.startsWith('c:')){const [g,sec]=sel.slice(2).split('|');args.p_grade=g;args.p_section=sec;}
   if(doReset){
    const cnt=args.p_ids?1:state.students.filter(x=>x.active&&(!args.p_grade||x.grade_level===args.p_grade)&&(!args.p_section||x.section===args.p_section)).length;
    if(!confirm('Reset the Telegram codes of '+cnt+' student'+(cnt===1?'':'s')+'?\n\nTheir old printed Telegram QR codes will stop working.'+(doUnlink?'\nEveryone already linked to them will ALSO be disconnected.':''))){try{w.close()}catch(_){}state.idc={busy:false,error:null};render();return;}
    const rr=await sb.rpc('lsc_reset_telegram_codes',{...args,p_unlink:doUnlink});if(rr.error)throw rr.error;
   }
   const r=await sb.rpc('lsc_id_card_data',args);if(r.error)throw r.error;rows=r.data||[];
  }
  if(!rows.length)throw new Error('No students match that choice.');
  if(!window.qrcode){const m=await import('https://esm.sh/qrcode-generator@1.4.4');window.qrcode=m.default||m;}
  const crest=await fetch('./assets/lsc-crest-transparent.png').then(r=>r.blob()).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>ok('');f.readAsDataURL(b)})).catch(()=>'');
  const cards=rows.map(r=>{
   const name=String(r.full_name||''),i=name.indexOf(','),last=(i<0?name:name.slice(0,i)).trim().toUpperCase(),first=i<0?'':name.slice(i+1).trim();
   return '<div class="card"><div class="hd"><div class="cr"><img src="'+crest+'" alt=""></div><div class="ht"><b>BULSU LABORATORY<br>HIGH SCHOOL</b><span>LHS WEEK | ATTENDANCE PASS</span></div></div><div class="gold"></div>'+
    '<div class="nm"><div class="ln">'+esc(last)+'</div><div class="fn">'+esc(first)+'</div><div class="meta">'+esc(r.grade_level)+' - '+esc(r.section)+' &nbsp;|&nbsp; '+esc(r.student_id)+'</div></div>'+
    '<div class="qa">'+qrSvg(r.student_id)+'</div><div class="sc">SCAN TO CHECK IN</div><div class="dv"></div>'+
    '<div class="tg"><div class="qt">'+(r.token?qrSvg('https://t.me/lhslscbot?start=L_'+r.token):'')+'</div><div class="tt"><b>TELEGRAM ALERTS</b>(optional) Parent/student:<br>scan, press START.<br>The bot replies with the<br>name above. Wrong name?<br>Stop. @lhslscbot</div></div>'+
    '<div class="ft">If found, return to the LSC Office, BulSU Laboratory High School.</div></div>';
  });
  const sheets=[];for(let k=0;k<cards.length;k+=9)sheets.push('<section class="sheet">'+cards.slice(k,k+9).join('')+'</section>');
  const css='@page{size:8.5in 13in;margin:0}*{box-sizing:border-box}body{margin:0;background:#dfe5ef;font-family:Poppins,system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
   '.bar{position:sticky;top:0;z-index:9;display:flex;gap:12px;align-items:center;justify-content:center;padding:12px;background:#0d1b33;color:#fff;font-size:14px}.bar button{background:#e3a21a;border:0;border-radius:10px;padding:10px 20px;font:700 14px Poppins,sans-serif;cursor:pointer}'+
   '.sheet{width:8.5in;height:13in;margin:16px auto;background:#fff;display:grid;grid-template-columns:repeat(3,54mm);grid-template-rows:repeat(3,85.6mm);justify-content:space-evenly;align-content:space-evenly;page-break-after:always;break-after:page;overflow:hidden}'+
   '@media print{body{background:#fff}.bar{display:none}.sheet{margin:0}.sheet:last-child{page-break-after:auto;break-after:auto}}'+
   '.card{position:relative;width:54mm;height:85.6mm;border:.3mm dashed #9aa7bf;border-radius:3mm;overflow:hidden;background:#fff;text-align:center}'+
   '.hd{background:#1f3a6b;height:14mm;display:flex;align-items:center;gap:2mm;padding:0 2.6mm;text-align:left;color:#fff}.cr{width:7.4mm;height:10.2mm;background:#fff;border-radius:1.5mm;display:grid;place-items:center;flex:none}.cr img{width:5.4mm;height:8.4mm;object-fit:contain}'+
   '.ht b{display:block;font-size:6.6pt;line-height:1.35;font-weight:700}.ht span{display:block;font-size:4.5pt;color:#dce6f7;margin-top:.6mm}.gold{height:1mm;background:#e3a21a}'+
   '.nm{position:absolute;left:3mm;right:3mm;top:16mm}.ln{font-weight:700;font-size:12pt;line-height:5mm;color:#000;white-space:nowrap;overflow:hidden}.fn{font-size:8.2pt;line-height:4mm;color:#000;white-space:nowrap;overflow:hidden}.meta{font-weight:700;font-size:7pt;line-height:4mm;color:#1f3a6b}'+
   '.qa{position:absolute;left:13.5mm;top:32mm;width:27mm;height:27mm}.qa svg,.qt svg{width:100%;height:100%;display:block}.sc{position:absolute;left:0;right:0;top:59.6mm;height:3mm;line-height:3mm;font-weight:700;font-size:5.4pt;color:#555}'+
   '.dv{position:absolute;left:3mm;right:3mm;top:63.2mm;border-top:.3mm dotted #c9d3e6}.tg{position:absolute;left:3mm;right:3mm;top:64.4mm;height:17mm;display:flex;gap:2mm;text-align:left}.qt{width:17mm;height:17mm;flex:none}.tt{font-size:4.3pt;line-height:2.5mm;color:#444;overflow:hidden}.tt b{display:block;font-size:4.9pt;color:#1f3a6b}'+
   '.ft{position:absolute;left:0;right:0;bottom:0;background:#eef3fb;height:4.2mm;display:flex;align-items:center;justify-content:center;font-size:3.9pt;color:#555}';
  const html='<!doctype html><html><head><meta charset="utf-8"><title>LHS ID Cards ('+rows.length+')</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;700&display=swap" rel="stylesheet"><style>'+css+'</style></head><body><div class="bar"><span>'+rows.length+' card'+(rows.length===1?'':'s')+' · '+sheets.length+' sheet'+(sheets.length===1?'':'s')+' · 8.5 × 13 in, margins None, scale 100%, background graphics ON</span><button id="pb">Print / Save as PDF</button></div>'+sheets.join('')+'<script>document.getElementById("pb").onclick=function(){window.print()};<\/script></body></html>';
  w.document.open();w.document.write(html);w.document.close();
  state.idc={busy:false,error:null};render();
 }catch(e){try{w.close()}catch(_){}state.idc={busy:false,error:e.message||'Could not prepare the ID cards.'};render();}
}

// ===== Class lists (PDF): boys on the LEFT, girls on the RIGHT =====
const gnum=g=>parseInt(String(g).replace(/\D/g,''),10)||0;
function classListScopeOptions(act){
 const grades=[...new Set(act.map(x=>x.grade_level))].sort((a,b)=>gnum(a)-gnum(b)||a.localeCompare(b));
 const classes=[...new Set(act.map(x=>x.grade_level+'|'+x.section))].sort((a,b)=>gnum(a)-gnum(b)||a.localeCompare(b));
 return '<option value="all">All classes ('+classes.length+')</option>'+grades.map(g=>'<option value="g:'+esc(g)+'">All '+esc(g)+'</option>').join('')+
  classes.map(c=>{const [g,sec]=c.split('|');return '<option value="c:'+esc(c)+'">'+esc(g)+' · '+esc(sec)+'</option>';}).join('');
}
function classListsHTML(){
 if(state.role!=='official')return '<div class="notice">Only LSC Officials can export class lists.</div>';
 const act=state.students.filter(x=>x.active),m=act.filter(x=>x.sex==='M').length,f=act.filter(x=>x.sex==='F').length,u=act.length-m-f;
 return header('Class Lists','Export each class as a PDF page with the boys on the left and the girls on the right.')+
 '<div class="card pad"><div class="section-title"><h3>Export class lists</h3></div>'+
 '<div class="two-col" style="margin-top:0"><label class="field">Which classes<select id="clScope">'+classListScopeOptions(act)+'</select></label></div>'+
 '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:center"><button type="button" class="btn" data-act="clGenerate">Generate class list PDF</button></div>'+
 '<p class="muted small" style="margin-top:12px">A new tab opens. Press <b>Print / Save as PDF</b> (paper 8.5 × 13 in, margins None, background graphics on).</p></div>'+
 '<div class="card pad" style="margin-top:18px"><div class="section-title"><h3>Boys / girls data</h3><span class="muted small">'+m+' boys · '+f+' girls · <b style="color:'+(u?'#b3261e':'#159c79')+'">'+u+' not set</b></span></div>'+
 '<p class="muted small" style="margin-top:0">The system never guesses sex from a name. Students with no sex set are listed separately at the bottom of their class page. To fill it in quickly: download the template, fill the <b>sex</b> column with <b>M</b> or <b>F</b> (Boy/Girl also work), save as CSV, then upload it. You can also set it one by one under Student Directory → Review / Edit.</p>'+
 '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px"><button type="button" class="btn btn-secondary" data-act="clTemplate">Download template (CSV)</button>'+
 '<label class="btn btn-secondary" style="cursor:pointer">Upload filled CSV<input type="file" id="clFile" accept=".csv,text/csv" hidden></label><span id="clMsg" class="muted small"></span></div></div>';
}
function csvEsc(v){v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
function downloadSexTemplate(){
 const rows=state.students.filter(x=>x.active).sort((a,b)=>gnum(a.grade_level)-gnum(b.grade_level)||a.section.localeCompare(b.section)||a.full_name.localeCompare(b.full_name));
 const csv='student_id,full_name,grade,section,sex\r\n'+rows.map(x=>[x.student_id,x.full_name,x.grade_level,x.section,x.sex||''].map(csvEsc).join(',')).join('\r\n')+'\r\n';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));a.download='LSC-student-sex-template.csv';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
function parseCsv(t){
 const out=[];let row=[],cur='',q=false;t=t.replace(/^﻿/,'');
 for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c==='"'){if(t[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
  else if(c==='"')q=true;else if(c===','){row.push(cur);cur='';}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(cur);cur='';if(row.some(x=>x.trim()))out.push(row);row=[];}
  else cur+=c;}
 row.push(cur);if(row.some(x=>x.trim()))out.push(row);return out;
}
async function importSexCsv(file){
 const msg=document.getElementById('clMsg'),say=t=>{if(msg)msg.textContent=t;};
 try{
  const rows=parseCsv(await file.text());if(rows.length<2)throw new Error('The file has no rows.');
  const head=rows[0].map(h=>h.trim().toLowerCase().replace(/\s+/g,'_')),ci=head.indexOf('student_id'),si=head.findIndex(h=>h==='sex'||h==='gender');
  if(ci<0||si<0)throw new Error('The file needs “student_id” and “sex” columns (use the template).');
  const payload=rows.slice(1).map(r=>({student_id:(r[ci]||'').trim(),sex:(r[si]||'').trim()})).filter(x=>x.student_id&&x.sex);
  if(!payload.length)throw new Error('No rows with a sex value were found.');
  if(state.demo){say('Demo mode: nothing was saved.');return;}
  let upd=0,skip=0;
  for(let i=0;i<payload.length;i+=300){say('Saving '+Math.min(i+300,payload.length)+' of '+payload.length+'…');const r=await sb.rpc('lsc_set_student_sex',{p_rows:payload.slice(i,i+300)});if(r.error)throw r.error;upd+=r.data.updated;skip+=r.data.skipped;}
  await loadData();render();
  const m2=document.getElementById('clMsg');if(m2)m2.textContent='Saved '+upd+' students'+(skip?' · '+skip+' rows skipped (unknown ID or sex value)':'')+'.';
 }catch(e){say(e.message||'Could not read that file.');}
}
function generateClassLists(){
 const sel=document.getElementById('clScope')?.value||'all';
 const w=window.open('about:blank','_blank');
 if(!w){toast('Pop-up blocked. Allow pop-ups for this site, then try again.',true);return;}
 const act=state.students.filter(x=>x.active);
 let keys=[...new Set(act.map(x=>x.grade_level+'|'+x.section))].sort((a,b)=>gnum(a)-gnum(b)||a.localeCompare(b));
 if(sel.startsWith('g:'))keys=keys.filter(k=>k.split('|')[0]===sel.slice(2));else if(sel.startsWith('c:'))keys=keys.filter(k=>k===sel.slice(2));
 if(!keys.length){try{w.close()}catch(_){}return toast('No students in that selection.',true);}
 const nm=x=>{const n=String(x.full_name||''),i=n.indexOf(',');return i<0?'<b>'+esc(n.toUpperCase())+'</b>':'<b>'+esc(n.slice(0,i).trim().toUpperCase())+'</b>, '+esc(n.slice(i+1).trim());};
 const li=(x,i)=>'<li><span class="n">'+(i+1)+'.</span><span class="nm">'+nm(x)+'</span><span class="id">'+esc(x.student_id)+'</span></li>';
 const PER=40,pages=[],today=new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',dateStyle:'long'}).format(new Date());
 let anyUnset=0;
 keys.forEach(k=>{
  const [g,sec]=k.split('|'),cls=state.classes.find(c=>c.grade_level===g&&c.section===sec),all=act.filter(x=>x.grade_level===g&&x.section===sec).sort((a,b)=>a.full_name.toUpperCase().localeCompare(b.full_name.toUpperCase()));
  const boys=all.filter(x=>x.sex==='M'),girls=all.filter(x=>x.sex==='F'),unk=all.filter(x=>x.sex!=='M'&&x.sex!=='F');anyUnset+=unk.length;
  const n=Math.max(1,Math.ceil(Math.max(boys.length,girls.length)/PER)),head='<div class="hd"><div><div class="sch">BULACAN STATE UNIVERSITY · LABORATORY HIGH SCHOOL</div><div class="ttl">CLASS LIST</div></div><div class="cl"><b>'+esc(g)+' · '+esc(sec)+'</b><span>'+esc(state.activeSchoolYearLabel||'')+(cls?.adviser_name?' · Adviser: '+esc(cls.adviser_name):'')+'</span></div></div>';
  for(let p=0;p<n;p++){
   const bs=boys.slice(p*PER,(p+1)*PER),gs=girls.slice(p*PER,(p+1)*PER),last=p===n-1;
   pages.push('<section class="pg">'+head+'<div class="cols"><div class="col"><h3 class="b">BOYS <small>('+boys.length+')</small></h3><ol>'+bs.map((x,i)=>li(x,p*PER+i)).join('')+'</ol></div><div class="col"><h3 class="g">GIRLS <small>('+girls.length+')</small></h3><ol>'+gs.map((x,i)=>li(x,p*PER+i)).join('')+'</ol></div></div>'+
    (last&&unk.length?'<div class="unk"><h3>NO SEX RECORDED <small>('+unk.length+') — set it under Class Lists / Student Directory</small></h3><ul>'+unk.map(x=>'<li><span class="nm">'+nm(x)+'</span><span class="id">'+esc(x.student_id)+'</span></li>').join('')+'</ul></div>':'')+
    '<div class="ft"><span>Boys '+boys.length+' · Girls '+girls.length+(unk.length?' · Not set '+unk.length:'')+' · <b>Total '+all.length+'</b></span><span>Printed '+esc(today)+(n>1?' · page '+(p+1)+' of '+n:'')+'</span></div></section>');
  }
 });
 const css='@page{size:8.5in 13in;margin:0}*{box-sizing:border-box}body{margin:0;background:#dfe5ef;font-family:Poppins,system-ui,sans-serif;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
  '.bar{position:sticky;top:0;z-index:9;display:flex;gap:12px;align-items:center;justify-content:center;padding:12px;background:#0d1b33;color:#fff;font-size:14px}.bar button{background:#e3a21a;border:0;border-radius:10px;padding:10px 20px;font:700 14px Poppins,sans-serif;cursor:pointer}'+
  '.pg{position:relative;width:8.5in;height:13in;margin:16px auto;background:#fff;padding:14mm 13mm 16mm;page-break-after:always;break-after:page;overflow:hidden}'+
  '@media print{body{background:#fff}.bar{display:none}.pg{margin:0}.pg:last-child{page-break-after:auto;break-after:auto}}'+
  '.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:.8mm solid #1f3a6b;padding-bottom:3mm;margin-bottom:4mm}.sch{font-size:7.5pt;font-weight:600;letter-spacing:.6px;color:#1f3a6b}.ttl{font-size:17pt;font-weight:800;letter-spacing:1px}.cl{text-align:right}.cl b{display:block;font-size:15pt;color:#1f3a6b}.cl span{font-size:8pt;color:#555}'+
  '.cols{display:grid;grid-template-columns:1fr 1fr;gap:6mm}h3{margin:0 0 2mm;font-size:10pt;letter-spacing:1.5px;padding:1.6mm 2.4mm;border-radius:1.2mm;color:#fff}h3 small{font-weight:500;letter-spacing:0}.b{background:#2f5fbf}.g{background:#c0407b}'+
  'ol,ul{list-style:none;margin:0;padding:0}li{display:flex;align-items:baseline;gap:1.6mm;height:6.05mm;border-bottom:.2mm solid #e3e8f1;font-size:8.6pt;white-space:nowrap}li .n{width:6mm;text-align:right;color:#777;flex:none}li .nm{flex:1;overflow:hidden;text-overflow:ellipsis}li .id{font-size:6.6pt;color:#8a94a8;flex:none}'+
  '.unk{margin-top:5mm;padding:2.5mm;border:.4mm dashed #b3261e;border-radius:1.5mm}.unk h3{background:none;color:#b3261e;padding:0 0 1.5mm;font-size:8.5pt}.unk ul{columns:2;column-gap:6mm}.unk li{height:5.2mm;font-size:8pt}'+
  '.ft{position:absolute;left:13mm;right:13mm;bottom:7mm;display:flex;justify-content:space-between;font-size:7.5pt;color:#555;border-top:.3mm solid #c9d3e6;padding-top:2mm}';
 const html='<!doctype html><html><head><meta charset="utf-8"><title>LHS Class Lists</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&display=swap" rel="stylesheet"><style>'+css+'</style></head><body><div class="bar"><span>'+keys.length+' class'+(keys.length===1?'':'es')+' · '+pages.length+' page'+(pages.length===1?'':'s')+' · 8.5 × 13 in, margins None'+(anyUnset?' · <b style="color:#ffb4ae">'+anyUnset+' student(s) have no sex recorded</b>':'')+'</span><button id="pb">Print / Save as PDF</button></div>'+pages.join('')+'<script>document.getElementById("pb").onclick=function(){window.print()};<\/script></body></html>';
 w.document.open();w.document.write(html);w.document.close();
}


async function generateAttendanceReport(){
 const sel=document.getElementById('arScope')?.value||'all';
 const w=window.open('about:blank','_blank');
 if(!w){toast('Pop-up blocked. Allow pop-ups for this site, then try again.',true);return;}
 w.document.write('<p style="font:16px system-ui;padding:24px">Preparing attendance report…</p>');
 try{
  const act=state.students.filter(x=>x.active);
  let keys=[...new Set(act.map(x=>x.grade_level+'|'+x.section))].sort((a,b)=>gnum(a)-gnum(b)||a.localeCompare(b));
  if(sel.startsWith('g:'))keys=keys.filter(k=>k.split('|')[0]===sel.slice(2));else if(sel.startsWith('c:'))keys=keys.filter(k=>k===sel.slice(2));
  if(!keys.length){w.close();return toast('No students in that selection.',true);}
  const noYear='00000000-0000-0000-0000-000000000000',date=state.recordDate;
  const ev=[];
  if(state.demo)(state.logs||[]).slice().reverse().forEach(l=>ev.push({student_id:l.student_id,event_type:l.event_type,recorded_at:l.recorded_at}));
  else for(let from=0;;from+=1000){
   const r=await sb.from('lsc_attendance_events').select('student_id,event_type,recorded_at').eq('event_date',date).eq('school_year_id',state.recordSchoolYearId||state.activeSchoolYearId||noYear).order('recorded_at',{ascending:true}).range(from,from+999);
   if(r.error)throw r.error;ev.push(...(r.data||[]));if((r.data||[]).length<1000)break;
  }
  let cutoff='';
  if(state.demo)cutoff='07:30';else if(state.role==='official'){const g=await sb.rpc('lsc_get_settings');cutoff=g.data?.late_cutoff||'';}
  const hm=v=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(v));
  const t12=v=>{const [h,m]=hm(v).split(':').map(Number);return ((h%12)||12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM');};
  const by=new Map();
  ev.forEach(e=>{const o=by.get(e.student_id)||{in:null,out:null};if(e.event_type==='IN'&&!o.in)o.in=e.recorded_at;if(e.event_type==='OUT')o.out=e.recorded_at;by.set(e.student_id,o);});
  const nm=x=>{const n=String(x.full_name||''),i=n.indexOf(',');return i<0?'<b>'+esc(n.toUpperCase())+'</b>':'<b>'+esc(n.slice(0,i).trim().toUpperCase())+'</b>, '+esc(n.slice(i+1).trim());};
  const PER=42,pages=[],pretty=new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',dateStyle:'full'}).format(new Date(date+'T12:00:00+08:00'));
  const tot={p:0,l:0,a:0,n:0};
  keys.forEach(k=>{
   const [g,sec]=k.split('|'),cls=state.classes.find(c=>c.grade_level===g&&c.section===sec);
   const all=act.filter(x=>x.grade_level===g&&x.section===sec).sort((a,b)=>a.full_name.toUpperCase().localeCompare(b.full_name.toUpperCase()));
   const rows=all.map(x=>{const o=by.get(x.id)||{};const late=!!(o.in&&cutoff&&hm(o.in)>cutoff);return {x,o,st:o.in?(late?'LATE':'PRESENT'):'ABSENT'};});
   const c={p:rows.filter(r=>r.st==='PRESENT').length,l:rows.filter(r=>r.st==='LATE').length,a:rows.filter(r=>r.st==='ABSENT').length};
   tot.p+=c.p;tot.l+=c.l;tot.a+=c.a;tot.n+=rows.length;
   const n=Math.max(1,Math.ceil(rows.length/PER));
   const head='<div class="hd"><div><div class="sch">BULACAN STATE UNIVERSITY · LABORATORY HIGH SCHOOL</div><div class="ttl">ATTENDANCE REPORT</div><div class="dt">'+esc(pretty)+'</div></div><div class="cl"><b>'+esc(g)+' · '+esc(sec)+'</b><span>'+esc(state.activeSchoolYearLabel||'')+(cls?.adviser_name?' · Adviser: '+esc(cls.adviser_name):'')+'</span></div></div>';
   for(let p=0;p<n;p++){
    const part=rows.slice(p*PER,(p+1)*PER),last=p===n-1;
    pages.push('<section class="pg">'+head+'<table><thead><tr><th class="c">#</th><th>Student</th><th>ID</th><th class="c">Time IN</th><th class="c">Time OUT</th><th class="c">Status</th></tr></thead><tbody>'+
     part.map((r,i)=>'<tr class="'+r.st.toLowerCase()+'"><td class="c">'+(p*PER+i+1)+'</td><td>'+nm(r.x)+'</td><td class="id">'+esc(r.x.student_id)+'</td><td class="c">'+(r.o.in?t12(r.o.in):'—')+'</td><td class="c">'+(r.o.out?t12(r.o.out):'—')+'</td><td class="c st">'+r.st+'</td></tr>').join('')+'</tbody></table>'+
     '<div class="ft"><span>Present '+c.p+' · Late '+c.l+' · Absent '+c.a+' · <b>Total '+rows.length+'</b>'+(rows.length?' · Attendance '+Math.round((c.p+c.l)/rows.length*100)+'%':'')+'</span><span>'+(cutoff?'Late after '+esc(cutoff)+' · ':'')+'Printed '+esc(new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',dateStyle:'medium',timeStyle:'short'}).format(new Date()))+(n>1?' · page '+(p+1)+' of '+n:'')+'</span></div></section>');
   }
  });
  const css='@page{size:8.5in 13in;margin:0}*{box-sizing:border-box}body{margin:0;background:#dfe5ef;font-family:Poppins,system-ui,sans-serif;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
   '.bar{position:sticky;top:0;z-index:9;display:flex;gap:12px;align-items:center;justify-content:center;padding:12px;background:#0d1b33;color:#fff;font-size:14px}.bar button{background:#e3a21a;border:0;border-radius:10px;padding:10px 20px;font:700 14px Poppins,sans-serif;cursor:pointer}'+
   '.pg{position:relative;width:8.5in;height:13in;margin:16px auto;background:#fff;padding:14mm 13mm 16mm;page-break-after:always;break-after:page;overflow:hidden}'+
   '@media print{body{background:#fff}.bar{display:none}.pg{margin:0}.pg:last-child{page-break-after:auto;break-after:auto}}'+
   '.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:.8mm solid #1f3a6b;padding-bottom:3mm;margin-bottom:4mm}.sch{font-size:7.5pt;font-weight:600;letter-spacing:.6px;color:#1f3a6b}.ttl{font-size:17pt;font-weight:800;letter-spacing:1px}.dt{font-size:9pt;color:#444}.cl{text-align:right}.cl b{display:block;font-size:15pt;color:#1f3a6b}.cl span{font-size:8pt;color:#555}'+
   'table{width:100%;border-collapse:collapse;font-size:8.6pt}th{background:#1f3a6b;color:#fff;padding:1.6mm 2mm;text-align:left;font-size:8pt;letter-spacing:.5px}td{padding:0 2mm;height:6.3mm;border-bottom:.2mm solid #e3e8f1;white-space:nowrap}.c{text-align:center}.id{font-size:7pt;color:#8a94a8}.st{font-weight:700;font-size:7.6pt;letter-spacing:.4px}'+
   'tr.present .st{color:#0d7a5a}tr.late .st{color:#b36b00}tr.late{background:#fff7e6}tr.absent .st{color:#b3261e}tr.absent{background:#fdeceb}'+
   '.ft{position:absolute;left:13mm;right:13mm;bottom:7mm;display:flex;justify-content:space-between;font-size:7.5pt;color:#555;border-top:.3mm solid #c9d3e6;padding-top:2mm}';
  const html='<!doctype html><html><head><meta charset="utf-8"><title>LHS Attendance '+esc(date)+'</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&display=swap" rel="stylesheet"><style>'+css+'</style></head><body><div class="bar"><span>'+esc(date)+' · '+keys.length+' section'+(keys.length===1?'':'s')+' · '+pages.length+' page'+(pages.length===1?'':'s')+' · Present '+tot.p+' · Late '+tot.l+' · Absent '+tot.a+' · 8.5 × 13 in, margins None</span><button id="pb">Print / Save as PDF</button></div>'+pages.join('')+'<script>document.getElementById("pb").onclick=function(){window.print()}<\/script></body></html>';
  w.document.open();w.document.write(html);w.document.close();
 }catch(e){try{w.close()}catch(_){}toast('Could not build the report: '+(e.message||e),true);}
}



function noPhotoGroups(){
 const ps=state.photoStatus;if(!ps)return [];
 const by=new Map();
 state.students.filter(s=>s.active&&!ps.have.has(s.student_id)&&!ps.unknown.has(s.student_id)).forEach(s=>{const k=(s.grade_level||'—')+'|'+(s.section||'—');(by.get(k)||by.set(k,[]).get(k)).push(s);});
 return [...by.entries()].sort((a,b)=>gnum(a[0])-gnum(b[0])||a[0].localeCompare(b[0])).map(([k,list])=>({grade:k.split('|')[0],section:k.split('|')[1],list:list.sort((x,y)=>x.full_name.toUpperCase().localeCompare(y.full_name.toUpperCase()))}));
}
function noPhotoCsv(){
 const g=noPhotoGroups();if(!g.length)return toast('Everyone has a photo.');
 const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const rows=[['Grade','Section','Student ID','Name','Name the photo file as']];
 g.forEach(x=>x.list.forEach(s=>rows.push([x.grade,x.section,s.student_id,s.full_name,s.student_id+'.jpg'])));
 const blob=new Blob(['﻿'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='students-without-photo-'+state.recordDate+'.csv';document.body.appendChild(a);a.click();a.remove();
}
function noPhotoPdf(){
 const g=noPhotoGroups();if(!g.length)return toast('Everyone has a photo.');
 const w=window.open('about:blank','_blank');if(!w)return toast('Pop-up blocked. Allow pop-ups for this site, then try again.',true);
 const PER=40,pages=[],total=g.reduce((n,x)=>n+x.list.length,0);
 const today=new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',dateStyle:'full'}).format(new Date());
 const nm=x=>{const n=String(x.full_name||''),i=n.indexOf(',');return i<0?'<b>'+esc(n.toUpperCase())+'</b>':'<b>'+esc(n.slice(0,i).trim().toUpperCase())+'</b>, '+esc(n.slice(i+1).trim());};
 g.forEach(x=>{
  const n=Math.max(1,Math.ceil(x.list.length/PER));
  for(let p=0;p<n;p++){
   const part=x.list.slice(p*PER,(p+1)*PER);
   pages.push('<section class="pg"><div class="hd"><div><div class="sch">BULACAN STATE UNIVERSITY · LABORATORY HIGH SCHOOL</div><div class="ttl">STUDENTS WITHOUT A PHOTO</div><div class="dt">'+esc(today)+'</div></div><div class="cl"><b>'+esc(x.grade)+' · '+esc(x.section)+'</b><span>'+x.list.length+' student'+(x.list.length===1?'':'s')+' need a photo</span></div></div>'+
    '<div class="tip">Please send a clear, front-facing photo for each student below. Name each file with the student’s ID number, e.g. <b>2024001040.jpg</b> (JPG, PNG, HEIC and others all work).</div>'+
    '<table><thead><tr><th class="c">#</th><th>Student</th><th>Student ID</th><th>File name to use</th><th class="c">Sent</th></tr></thead><tbody>'+
    part.map((s,i)=>'<tr><td class="c">'+(p*PER+i+1)+'</td><td>'+nm(s)+'</td><td class="id">'+esc(s.student_id)+'</td><td class="id">'+esc(s.student_id)+'.jpg</td><td class="c"><span class="bx"></span></td></tr>').join('')+'</tbody></table>'+
    '<div class="ft"><span>'+total+' student'+(total===1?'':'s')+' without a photo in all sections</span><span>'+(n>1?'page '+(p+1)+' of '+n:'')+'</span></div></section>');
  }
 });
 const css='@page{size:8.5in 13in;margin:0}*{box-sizing:border-box}body{margin:0;background:#dfe5ef;font-family:Poppins,system-ui,sans-serif;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
  '.bar{position:sticky;top:0;z-index:9;display:flex;gap:12px;align-items:center;justify-content:center;padding:12px;background:#0d1b33;color:#fff;font-size:14px}.bar button{background:#e3a21a;border:0;border-radius:10px;padding:10px 20px;font:700 14px Poppins,sans-serif;cursor:pointer}'+
  '.pg{position:relative;width:8.5in;height:13in;margin:16px auto;background:#fff;padding:14mm 13mm 16mm;page-break-after:always;break-after:page;overflow:hidden}@media print{body{background:#fff}.bar{display:none}.pg{margin:0}.pg:last-child{page-break-after:auto;break-after:auto}}'+
  '.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:.8mm solid #1f3a6b;padding-bottom:3mm;margin-bottom:3mm}.sch{font-size:7.5pt;font-weight:600;letter-spacing:.6px;color:#1f3a6b}.ttl{font-size:16pt;font-weight:800;letter-spacing:1px}.dt{font-size:9pt;color:#444}.cl{text-align:right}.cl b{display:block;font-size:15pt;color:#1f3a6b}.cl span{font-size:8pt;color:#b3261e;font-weight:600}'+
  '.tip{font-size:8.5pt;background:#fff7e6;border:.3mm solid #f0d28c;border-radius:2mm;padding:2mm 3mm;margin-bottom:3mm;color:#5b4300}'+
  'table{width:100%;border-collapse:collapse;font-size:8.6pt}th{background:#1f3a6b;color:#fff;padding:1.6mm 2mm;text-align:left;font-size:8pt;letter-spacing:.5px}td{padding:0 2mm;height:6.4mm;border-bottom:.2mm solid #e3e8f1;white-space:nowrap}.c{text-align:center}.id{font-size:8pt;color:#44506b;font-variant-numeric:tabular-nums}.bx{display:inline-block;width:4mm;height:4mm;border:.35mm solid #1f3a6b;border-radius:.8mm;vertical-align:middle}'+
  '.ft{position:absolute;left:13mm;right:13mm;bottom:7mm;display:flex;justify-content:space-between;font-size:7.5pt;color:#555;border-top:.3mm solid #c9d3e6;padding-top:2mm}';
 w.document.open();w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Students without a photo</title><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&display=swap" rel="stylesheet"><style>'+css+'</style></head><body><div class="bar"><span>'+total+' students · '+g.length+' section'+(g.length===1?'':'s')+' · '+pages.length+' page'+(pages.length===1?'':'s')+' · 8.5 × 13 in, margins None</span><button id="pb">Print / Save as PDF</button></div>'+pages.join('')+'<script>document.getElementById("pb").onclick=function(){window.print()}<\/script></body></html>');w.document.close();
}

async function fnToken(){const {data:{session}}=await sb.auth.getSession();return session?.access_token||null;}
async function loadPhotoStatus(auto){
 if(state.demo||state.role!=='official'||state.photoChecking)return;
 if(auto&&state.photoStatus)return;
 state.photoChecking=true;render();
 try{
  const tk=await fnToken();if(!tk)throw new Error('Sign in again');
  const r=await fetch(SB_URL+'/functions/v1/lsc-student-photo',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+tk,'Content-Type':'application/json'},body:JSON.stringify({action:'photo_status'})});
  if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||('HTTP '+r.status));
  const d=await r.json();
  state.photoStatus={have:new Set(d.have||[]),missing:new Set(d.missing||[]),unknown:new Set([...(d.unknown||[]),...(d.no_folder||[])])};
 }catch(e){toast('Could not check photos: '+(e.message||e),true);}
 state.photoChecking=false;render();
}
// Directory thumbnails use the same authenticated endpoint as the former preview.
const sdPhotoCache=new Map(),sdPhotoPending=new Map();
let sdPhotoScope=null,sdPhotoGeneration=0,sdPhotoInFlight=0;
function clearDirectoryPhotos(){
 sdPhotoGeneration++;
 for(const url of sdPhotoCache.values())if(url)URL.revokeObjectURL(url);
 sdPhotoCache.clear();sdPhotoPending.clear();
}
function syncDirectoryPhotos(){
 const owner=!state.demo&&state.role==='official'?state.user?.id||null:null;
 if(owner!==sdPhotoScope){clearDirectoryPhotos();sdPhotoScope=owner;}
 if(!owner||state.page!=='students')return;
 const nodes=[...root.querySelectorAll('[data-sd-photo]')];
 const pageIds=new Set(nodes.map(el=>el.dataset.sdPhoto));
 const visible=new Set(nodes.filter(el=>{const r=el.getBoundingClientRect();return r.bottom>=-240&&r.top<=window.innerHeight+240&&r.right>=0&&r.left<=window.innerWidth;}).map(el=>el.dataset.sdPhoto));
 for(const el of nodes){
  const url=sdPhotoCache.get(el.dataset.sdPhoto);
  if(url&&!el.querySelector('img')){
   const img=document.createElement('img');
   img.alt='';img.decoding='async';
   img.onerror=()=>img.remove();
   img.src=url;el.appendChild(img);
  }
 }
 // Keep a small session-only cache; never evict an image on the current page.
 for(const [sid,url] of sdPhotoCache){
  if(sdPhotoCache.size<=120)break;
  if(!pageIds.has(sid)){if(url)URL.revokeObjectURL(url);sdPhotoCache.delete(sid);}
 }
 if(state.photoChecking)return;
 for(const sid of visible){
  if(sdPhotoInFlight>=4)break;
  if(sdPhotoCache.has(sid)||sdPhotoPending.has(sid))continue;
  const request={generation:sdPhotoGeneration,owner};
  sdPhotoPending.set(sid,request);sdPhotoInFlight++;
  void loadDirectoryPhoto(sid,request);
 }
}
let directoryPhotoFrame=0;
function scheduleDirectoryPhotos(){if(state.page==='students'&&!directoryPhotoFrame)directoryPhotoFrame=requestAnimationFrame(()=>{directoryPhotoFrame=0;syncDirectoryPhotos();});}
window.addEventListener('scroll',scheduleDirectoryPhotos,{capture:true,passive:true});
window.addEventListener('resize',scheduleDirectoryPhotos,{passive:true});
async function loadDirectoryPhoto(sid,request){
 let url=null;
 try{
  const {data:{session}}=await sb.auth.getSession();
  if(!session||session.user.id!==request.owner||request.generation!==sdPhotoGeneration)return;
  const r=await fetch(SB_URL+'/functions/v1/lsc-student-photo',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({student_id:sid})});
  if(r.ok){
   const blob=await r.blob();
   if(blob.size&&blob.type.startsWith('image/'))url=URL.createObjectURL(blob);
  }
 }catch{/* Keep initials if the photo cannot be loaded. */}
 finally{
  sdPhotoInFlight--;
  if(sdPhotoPending.get(sid)===request)sdPhotoPending.delete(sid);
  if(request.generation===sdPhotoGeneration&&request.owner===sdPhotoScope){
   sdPhotoCache.set(sid,url);
  }else if(url)URL.revokeObjectURL(url);
  syncDirectoryPhotos();
 }
}

function showPanel(title,html){
 const o=document.createElement('div');
 o.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(15,28,52,.55);display:flex;align-items:flex-end;justify-content:center;padding:0';
 o.innerHTML='<div style="background:#fff;width:min(100%,900px);max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px 28px;box-shadow:0 -10px 40px rgba(0,0,0,.25)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h2 style="margin:0;font-size:19px">'+title+'</h2><button type="button" style="border:0;background:#e6edfb;border-radius:12px;padding:8px 16px;font:600 14px system-ui;color:#193a68">Close</button></div>'+html+'</div>';
 o.addEventListener('click',e=>{if(e.target===o||e.target.tagName==='BUTTON')o.remove();});
 document.body.appendChild(o);
}
async function showMayorCheckins(){
 if(state.demo)return toast('Not available in demo mode.',true);
 const r=await sb.rpc('lsc_selfie_list',{p_day:null});if(r.error)return toast(r.error.message,true);
 const e=v=>String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const t=v=>new Date(v).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit'});
 const cards=(r.data||[]).map(x=>'<div style="width:170px;border:1px solid #ccc;border-radius:10px;padding:8px;text-align:center;font-size:12px">'+(x.image&&/^data:image\/jpeg;base64,/.test(x.image)?'<img src="'+x.image+'" style="width:100%;border-radius:8px">':'<div style="height:120px;display:flex;align-items:center;justify-content:center;color:#b45309">No selfie<br>'+e(x.skip_reason)+'</div>')+'<b>'+e(x.class_label)+'</b><br>'+e(x.email)+'<br>'+t(x.taken_at)+'</div>').join('');
 showPanel('Class mayor check-ins today','<div style="display:flex;gap:10px;flex-wrap:wrap">'+(cards||'<p>No check-ins yet today.</p>')+'</div>');
}
async function showLinkedChats(){
 if(state.demo)return toast('Not available in demo mode.',true);
 const r=await sb.rpc('lsc_consent_log');if(r.error)return toast(r.error.message,true);
 const e=v=>String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const by={};(r.data||[]).filter(x=>x.active).forEach(x=>{(by[x.student_id]=by[x.student_id]||{n:x.full_name,g:x.grade_level+' · '+x.section,c:[]}).c.push({l:x.chat_label||'(no name)',at:x.linked_at,ca:x.consent_at,v:x.consent_version});});
 const rows=Object.entries(by).sort((a,b)=>b[1].c.length-a[1].c.length||a[1].n.localeCompare(b[1].n));
 const chats=rows.reduce((n,x)=>n+x[1].c.length,0);
 const fd=v=>v?new Date(v).toLocaleString('en-PH',{timeZone:'Asia/Manila',dateStyle:'medium',timeStyle:'short'}):'';
 showPanel('Linked Telegram chats','<p>'+rows.length+' students · '+chats+' active chats</p><div style="overflow-x:auto"><table border="1" cellpadding="6" style="border-collapse:collapse;font-size:13px"><tr><th>Student</th><th>Class</th><th>Chats</th><th>Telegram account (name · @username if any)</th></tr>'+rows.map(([id,x])=>'<tr><td>'+e(x.n)+'<br><small>'+e(id)+'</small></td><td>'+e(x.g)+'</td><td align="center">'+x.c.length+'</td><td>'+x.c.map(k=>e(k.l)+'<br><small>Linked '+e(fd(k.at))+' · '+(k.ca?'✅ Agreed '+e(fd(k.ca)):'⚠️ No consent record (linked before tracking)')+'</small>').join('<hr style="margin:4px 0;border:0;border-top:1px solid #ddd">')+'</td></tr>').join('')+'</table></div>');
}
async function downloadConsentLog(){
 if(state.demo)return toast('Not available in demo mode.',true);
 const r=await sb.rpc('lsc_consent_log');if(r.error)return toast(r.error.message,true);
 const f=v=>v?new Date(v).toLocaleString('en-PH',{timeZone:'Asia/Manila'}):'';
 const rows=(r.data||[]).map(x=>[x.student_id,x.full_name,x.grade_level,x.section,x.chat_label,x.consent_at?f(x.consent_at):'(linked before consent tracking)',x.consent_version||'',x.withdrawn_at?f(x.withdrawn_at):'',x.active?'Linked':'Not linked'].map(csvEsc).join(','));
 const csv='student_id,student_name,grade,section,telegram_name,consent_agreed_at,notice_version,withdrawn_at,status\r\n'+rows.join('\r\n')+'\r\n';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));a.download='LSC-telegram-consent-log.csv';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
 toast(rows.length+' record'+(rows.length===1?'':'s')+' downloaded.');
}
function correctionsHTML(){
 const isOff=state.role==='official',C=state.corr,list=[...(C.data||[])].sort((a,b)=>(a.status==='pending'?0:1)-(b.status==='pending'?0:1));
 const pending=list.filter(x=>x.status==='pending').length;
 const mine=state.students.filter(x=>x.active&&(isOff||!state.classId||x.class_id===state.classId)).sort((a,b)=>a.full_name.localeCompare(b.full_name));
 const today=todayPH();
 const form='<div class="card pad"><div class="section-title"><h3>Request a correction</h3></div>'+
 '<form id="corrForm" class="stack"><div class="two-col" style="margin-top:0">'+
 '<label class="field">Student<input name="student" list="corrStudents" placeholder="Type name or ID" autocomplete="off" required><datalist id="corrStudents">'+mine.map(x=>'<option value="'+esc(x.student_id)+'">'+esc(x.full_name)+'</option>').join('')+'</datalist></label>'+
 '<label class="field">What needs fixing?<select name="kind" id="corrKind"><option value="ADD_IN">'+CORR_KIND.ADD_IN+'</option><option value="ADD_OUT">'+CORR_KIND.ADD_OUT+'</option><option value="REMOVE">'+CORR_KIND.REMOVE+'</option></select></label>'+
 '<label class="field">Date<input type="date" name="date" value="'+today+'" max="'+today+'" required></label>'+
 '<label class="field" id="corrTimeWrap">Time (PHT)<input type="time" name="time" required></label>'+
 '<label class="field" id="corrEventWrap" hidden>Scan to remove<select name="event_id" id="corrEvent"><option value="">Press “Load scans” first</option></select></label>'+
 '</div><label class="field">Reason<input name="reason" maxlength="300" placeholder="e.g. Scanner was offline, student arrived at 6:50" required></label>'+
 '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn btn-secondary" id="corrLoadBtn" data-act="corrLoadEvents" hidden>Load scans</button><button class="btn" type="submit"'+(C.busy?' disabled':'')+'>'+(isOff?'Add correction':'Submit for approval')+'</button></div></form>'+
 '<p class="muted small" style="margin-top:12px">'+(isOff?'As an official your request is saved as pending until you approve it below.':'An LSC Official will review your request. You can see its status here.')+'</p></div>';
 const rows=list.length?'<div class="table-wrap"><table class="table"><thead><tr><th>Student</th><th>Request</th><th>Reason</th><th>Status</th>'+(isOff?'<th>Action</th>':'')+'</tr></thead><tbody>'+
 list.map(c=>'<tr><td><strong>'+esc(c.full_name)+'</strong><br><span class="muted small mono">'+esc(c.student_id)+' · '+esc(c.grade_level)+' '+esc(c.section)+'</span></td><td>'+corrDesc(c)+'<br><span class="muted small">by '+esc(c.requested_by_email||'')+' · '+esc(datePH(c.requested_at))+'</span></td><td>'+esc(c.reason)+(c.decision_note?'<br><span class="muted small">Note: '+esc(c.decision_note)+'</span>':'')+'</td><td><span class="badge '+(c.status==='approved'?'':'off')+'">'+(c.status==='pending'?'Pending':c.status==='approved'?'Approved':'Rejected')+'</span>'+(c.decided_by_email?'<br><span class="muted small">'+esc(c.decided_by_email)+'</span>':'')+'</td>'+
  (isOff?'<td>'+(c.status==='pending'?'<button type="button" class="btn" data-act="corrApprove" data-id="'+esc(c.id)+'">Approve</button> <button type="button" class="linkbtn" data-act="corrReject" data-id="'+esc(c.id)+'">Reject</button>':'')+'</td>':'')+'</tr>').join('')+'</tbody></table></div>':'<div class="empty">No correction requests yet.</div>';
 return header(isOff?'Correction Requests':'Corrections',isOff?'Review requests from class mayors. Approved fixes are applied to attendance and kept in the audit trail.':'Missed or wrong scan? Request a fix and an LSC Official will approve it.')+
 (C.error?'<div class="notice warn">'+esc(C.error)+'</div>':'')+
 '<div class="stack">'+tgLinkCard()+form+'<div class="card pad"><div class="section-title"><h3>'+(isOff?'Requests':'Your section’s requests')+'</h3><span class="muted small">'+(pending?pending+' pending':'none pending')+'</span></div>'+rows+'</div></div>';
}
async function submitCorrection(form){
 const f=form.elements,kind=f.kind.value;
 const body={p_student_id:f.student.value.trim(),p_kind:kind,p_date:f.date.value,p_time:kind==='REMOVE'?null:f.time.value,p_event_id:kind==='REMOVE'?(Number(f.event_id.value)||null):null,p_reason:f.reason.value.trim()};
 if(kind==='REMOVE'&&!body.p_event_id)return toast('Press “Load scans” and choose the scan to remove.',true);
 try{
  if(state.demo){
   const st=state.students.find(x=>x.student_id===body.p_student_id);if(!st)throw new Error('Student not found in your section');
   state.corr.data.unshift({id:Date.now(),kind,status:'pending',event_date:body.p_date,event_time:body.p_time,reason:body.p_reason,requested_by_email:state.user.email,requested_at:new Date().toISOString(),student_id:st.student_id,full_name:st.full_name,grade_level:st.grade_level,section:st.section});
  }else{const r=await sb.rpc('lsc_request_correction',body);if(r.error)throw r.error;await loadCorrections();}
  toast(state.role==='official'?'Correction saved as pending.':'Request sent to the LSC Officials.');
  form.reset();render();
 }catch(err){toast('Could not send: '+(err.message||err),true);}
}
async function corrLoadEvents(){
 const form=document.getElementById('corrForm');if(!form)return;
 const sid=form.elements.student.value.trim(),date=form.elements.date.value,sel=document.getElementById('corrEvent');
 if(!sid||!date)return toast('Enter the student and date first.',true);
 try{
  let rows;
  if(state.demo){const st=state.students.find(x=>x.student_id===sid);rows=state.logs.filter(l=>st&&l.student_id===st.id&&l.event_date===date).map(l=>({id:l.id,event_type:l.event_type,recorded_at:l.recorded_at}));}
  else{const r=await sb.rpc('lsc_student_day_events',{p_student_id:sid,p_date:date});if(r.error)throw r.error;rows=r.data||[];}
  sel.innerHTML=rows.length?rows.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.event_type)+' · '+esc(timePH(x.recorded_at))+'</option>').join(''):'<option value="">No scans on that day</option>';
 }catch(err){toast('Could not load scans: '+(err.message||err),true);}
}
async function decideCorrection(id,approve){
 let note='';
 if(!approve){note=prompt('Reason for rejecting (optional):')??null;if(note===null)return;}
 else if(!confirm('Approve and apply this correction to the attendance record?'))return;
 try{
  if(state.demo){const c=state.corr.data.find(x=>String(x.id)===String(id));if(c){c.status=approve?'approved':'rejected';c.decision_note=note;c.decided_by_email=state.user.email;}}
  else{const r=await sb.rpc('lsc_decide_correction',{p_id:Number(id),p_approve:approve,p_note:note});if(r.error)throw r.error;await loadCorrections();await loadData();}
  toast(approve?'Correction applied.':'Request rejected.');
 }catch(err){toast('Could not save: '+(err.message||err),true);}
 render();
}
function studentsHTML(){
 if(state.role!=='official')return '<div class="notice">LSC Official access required.</div>';
 const q=state.query.toLowerCase().trim();
 const ps=state.photoStatus,photoOf=s=>!ps?'?':ps.have.has(s.student_id)?'yes':ps.unknown.has(s.student_id)?'?':'no';
 const gr=state.sdGrade||'',sec=state.sdSection||'',stt=state.sdStatus||'';
 const archived=state.students.filter(s=>s.archived_at),all=state.students.filter(s=>stt==='archived'?!!s.archived_at:!s.archived_at);
 const grades=[...new Set(all.map(s=>s.grade_level).filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y),undefined,{numeric:true}));
 const sections=[...new Set(all.filter(s=>!gr||s.grade_level===gr).map(s=>s.section).filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y),undefined,{numeric:true}));
 const rows=all.filter(s=>(!q||s.student_id.includes(q)||s.full_name.toLowerCase().includes(q)||(s.section||'').toLowerCase().includes(q))
  &&(!gr||s.grade_level===gr)&&(!sec||s.section===sec)&&(!stt||stt==='archived'||(stt==='active'?s.active:!s.active))
  &&(state.photoFilter==='all'||(state.photoFilter==='missing'&&s.active&&photoOf(s)==='no')||(state.photoFilter==='has'&&photoOf(s)==='yes')));
 const pending=all.filter(x=>x.id_origin==='generated_pending_verification').length;
 const actv=all.filter(s=>s.active),nHave=ps?actv.filter(s=>photoOf(s)==='yes').length:0,nMiss=ps?actv.filter(s=>photoOf(s)==='no').length:0;
 const PER=50,pages=Math.max(1,Math.ceil(rows.length/PER)),pg=Math.min(Math.max(1,state.sdPage||1),pages);
 const slice=rows.slice((pg-1)*PER,pg*PER);
 const opt=(v,l,cur)=>'<option value="'+esc(v)+'"'+(String(v)===String(cur)?' selected':'')+'>'+esc(l)+'</option>';
 const ini=n=>{const p=String(n||'?').split(',');return ((p[0]||'?').trim()[0]||'?')+(((p[1]||'').trim()[0])||'');};
 const chip=(n,l,cls)=>'<div class="sd-chip '+(cls||'')+'"><b>'+n+'</b><span>'+l+'</span></div>';
 const stats='<div class="sd-stats">'+chip(all.length,'Students')+chip(actv.length,'Active')+chip(archived.length,'Archived')+
  (ps?chip(nHave,'With photo','ok')+chip(nMiss,'No photo',nMiss?'bad':'ok'):chip('—','Photos not checked'))+
  (pending?chip(pending,'Unverified ID','warn'):'')+'</div>';
 const pager=rows.length>PER?'<div class="sd-pager"><span class="muted small">Showing '+((pg-1)*PER+1)+'–'+Math.min(pg*PER,rows.length)+' of '+rows.length+'</span><div><button type="button" class="btn btn-secondary" data-act="sdPage" data-p="'+(pg-1)+'"'+(pg<=1?' disabled':'')+'>← Prev</button><span class="sd-pg">Page '+pg+' / '+pages+'</span><button type="button" class="btn btn-secondary" data-act="sdPage" data-p="'+(pg+1)+'"'+(pg>=pages?' disabled':'')+'>Next →</button></div></div>':'<div class="sd-pager"><span class="muted small">'+rows.length+' student'+(rows.length===1?'':'s')+'</span></div>';
 const filtered=!!(q||gr||sec||stt||state.photoFilter!=='all');
 return header('Student Directory','Find students, check who has a photo, and manage enrollment.','<button class="btn" data-act="addStudent">+ Add Student</button>')+
 (pending?'<div class="notice warn" style="margin-bottom:16px"><strong>'+pending+' generated attendance IDs require verification.</strong> The imported numbers are not official university Student IDs. Imported students are inactive until an LSC Official verifies an ID and explicitly activates the record. Do not use unverified IDs for real attendance.</div>':'')+
 stats+
 '<div class="card pad sd-card"><div class="sd-filters">'+
 '<label class="field search">Find a student<input type="search" id="studentSearch" placeholder="Name, ID or section" value="'+esc(state.query)+'"></label>'+
 '<label class="field">Grade<select data-sdf="sdGrade">'+opt('','All grades',gr)+grades.map(g=>opt(g,g,gr)).join('')+'</select></label>'+
 '<label class="field">Section<select data-sdf="sdSection">'+opt('','All sections',sec)+sections.map(g=>opt(g,g,sec)).join('')+'</select></label>'+
 '<label class="field">Status<select data-sdf="sdStatus">'+opt('','Any status',stt)+opt('active','Active',stt)+opt('inactive','Inactive',stt)+opt('archived','Archived students',stt)+'</select></label>'+
 '<label class="field">Photo<select id="photoFilter">'+opt('all','All students',state.photoFilter)+opt('missing','No photo only',state.photoFilter)+opt('has','With photo only',state.photoFilter)+'</select></label>'+
 '</div><div class="sd-actions"><button type="button" class="btn btn-secondary" data-act="checkPhotos"'+(state.photoChecking?' disabled':'')+'>'+(state.photoChecking?'Checking photos…':'↻ Check photos')+'</button>'+
 (nMiss?'<button type="button" class="btn btn-secondary" data-act="noPhotoPdf">↓ No-photo list (PDF)</button><button type="button" class="btn btn-secondary" data-act="noPhotoCsv">↓ No-photo list (Excel)</button>':'')+
 (filtered?'<button type="button" class="linkbtn" data-act="sdClear">Clear filters</button>':'')+'</div>'+
 '<div class="table-wrap sd-wrap"><table class="table sd-table"><thead><tr><th>Student</th><th>Grade &amp; section</th><th>Photo</th><th>Status</th><th></th></tr></thead><tbody>'+
 slice.map(s=>{const p=photoOf(s),unv=s.id_origin==='generated_pending_verification';
  return '<tr class="'+(s.active?'':'sd-off')+'"><td><div class="sd-who"><span class="sd-av" aria-hidden="true"'+(!state.demo&&p!=='no'?' data-sd-photo="'+esc(s.student_id)+'"':'')+'>'+esc(ini(s.full_name))+'</span><div><div class="sd-name">'+esc(s.full_name)+'</div><div class="sd-id mono">'+esc(s.student_id)+(unv?' <span class="badge out">Unverified ID</span>':'')+'</div></div></div></td>'+
  '<td>'+esc(s.grade_level||'—')+'<div class="muted small">'+esc(s.section||'—')+'</div></td>'+
  '<td>'+(p==='yes'?'<span class="badge">✓ Available</span>':p==='no'?'<span class="badge off">✗ No photo</span>':'<span class="muted small">—</span>')+'</td>'+
  '<td><span class="badge '+(s.active?'':'off')+'">'+(s.archived_at?'Archived':s.active?'Active':'Inactive')+'</span></td>'+
  '<td class="sd-end">'+(s.archived_at?'<button type="button" class="linkbtn" data-act="restoreStudent" data-id="'+esc(s.id)+'">Restore</button>':'<button class="linkbtn" data-act="editStudent" data-id="'+esc(s.id)+'">Edit</button> <button type="button" class="linkbtn" data-act="archiveStudent" data-id="'+esc(s.id)+'">Archive</button>')+' <button type="button" class="linkbtn" style="color:#b42318" data-act="deleteStudent" data-id="'+esc(s.id)+'">Delete</button></td></tr>';}).join('')+'</tbody></table></div>'+
 (rows.length?'':'<div class="empty">No matching students.</div>')+pager+'</div>';
}
function schoolYearsHTML(){
 if(state.role!=='official')return '<div class="notice">LSC Official access required.</div>';
 if(state.demo)return header('School Year Management','Manage academic years and preserved attendance history.')+'<div class="notice warn">School Year Management is available to signed-in LSC Officials only. Demo Mode does not save school-year changes.</div>';
 const active=state.schoolYears.find(y=>y.status==='active'),preview=state.yearPreview;
 const dateRange=y=>(y.starts_on||y.ends_on)?esc(y.starts_on||'—')+' → '+esc(y.ends_on||'—'):'Dates not set';
 const badge=y=>'<span class="badge '+(y.status==='active'?'':y.status==='draft'?'out':'off')+'">'+esc(y.status.toUpperCase())+'</span>';
 const yearRows=state.schoolYears.map(y=>'<tr><td><strong>'+esc(y.label)+'</strong></td><td>'+dateRange(y)+'</td><td>'+badge(y)+'</td><td>'+Number(y.active_students||0)+' / '+Number(y.student_count||0)+'</td><td>'+Number(y.class_count||0)+'</td><td>'+Number(y.attendance_events||0)+'</td><td>'+'<button class="linkbtn" data-act="viewSchoolYearRoster" data-id="'+esc(y.id)+'">View roster</button> '+(y.status==='draft'?'<button class="linkbtn" data-act="previewSchoolYear" data-id="'+esc(y.id)+'">Preview rollover</button>':'')+'</td></tr>').join('');
 return header('School Year Management','Create the next academic year, review promotions, and keep each year’s roster and attendance history.', '<button class="btn btn-secondary" data-act="refreshSchoolYears">↻ Refresh</button>')+
 '<div class="card pad" style="margin-bottom:18px"><div class="eyebrow">CURRENT SCHOOL YEAR</div><div class="section-title" style="margin-top:8px"><h2>'+esc(active?.label||'No active school year')+'</h2>'+badge(active||{status:'closed'})+'</div><p class="muted small">'+(active?dateRange(active):'Create a school year draft and activate it after checking the transition preview.')+'</p><div class="toolbar" style="margin-top:18px"><span class="tag">'+Number(active?.active_students||0)+' active students</span><span class="tag">'+Number(active?.class_count||0)+' classes</span><span class="tag">'+Number(active?.attendance_events||0)+' saved attendance events</span></div>'+(active?'<form id="activeYearDatesForm" class="toolbar" style="margin-top:18px"><input type="hidden" name="year_id" value="'+esc(active.id)+'"><label class="field">School year start<input type="date" name="starts_on" value="'+esc(active.starts_on||'')+'" required></label><label class="field">School year end<input type="date" name="ends_on" value="'+esc(active.ends_on||'')+'" required></label><button class="btn btn-secondary" type="submit">Save Current Year Dates</button></form>':'')+'</div>'+
 '<div class="two-col" style="margin-top:0;grid-template-columns:1fr 1.35fr;align-items:start"><div class="card pad"><div class="section-title"><h3>Create School Year</h3></div><form id="schoolYearForm" class="stack"><label class="field">School year label<input name="label" required maxlength="30" placeholder="2027-2028" pattern="[0-9]{4}-[0-9]{4}"></label><div class="field-row"><label class="field">Start date<input type="date" name="starts_on" required></label><label class="field">End date<input type="date" name="ends_on" required></label></div><button class="btn" type="submit">+ Create Draft Year</button></form><div class="notice" style="margin-top:18px">Creating a draft does not change attendance or student enrollment. You can preview the rollover before activating it.</div></div>'+
 '<div class="card pad"><div class="section-title"><h3>School Year History</h3><span class="muted small">'+state.schoolYears.length+' year(s)</span></div><div class="table-wrap"><table class="table"><thead><tr><th>School Year</th><th>Dates</th><th>Status</th><th>Active / Total</th><th>Classes</th><th>Events</th><th>Action</th></tr></thead><tbody>'+yearRows+'</tbody></table></div>'+(state.schoolYears.length?'':'<div class="empty">No school years registered.</div>')+'</div></div>'+
 (preview?'<div class="card pad" style="margin-top:18px"><div class="section-title"><div><div class="eyebrow">ROLLOVER PREVIEW</div><h2 style="margin-top:5px">'+esc(preview.target_year?.label||'Selected year')+'</h2></div><span class="badge out">DRAFT · NOT ACTIVE</span></div><p class="muted small">Current: '+esc(preview.current_year?.label||'—')+' → Next: '+esc(preview.target_year?.label||'—')+'</p><div class="stats" style="margin-top:18px">'+[['Students in current roster',preview.student_count],['Active students',preview.active_students],['Students advancing grades',preview.students_to_promote],['Grade 10 completers',preview.grade_10_completers],['Classes to create',preview.classes_to_create],['Incoming Grade 7 section templates',preview.incoming_grade_7_sections],['Class Mayor assignments to reset',preview.class_mayor_assignments_to_reset],['Attendance volunteer permissions to disable',preview.attendance_volunteers_to_disable]].map(x=>'<div class="stat"><div class="stat-label">'+esc(x[0])+'</div><div class="stat-num">'+Number(x[1]||0)+'</div></div>').join('')+'</div>'+(preview.unmapped_students?'<div class="notice warn" style="margin-top:18px">'+Number(preview.unmapped_students)+' student(s) are not assigned to a class in the current year. Fix the roster before activation.</div>':'<div class="notice" style="margin-top:18px">No unassigned students detected. Grade 7–9 students advance one grade; Grade 10 completers are archived as inactive; new Grade 7 sections are created from the current Grade 7 section names. Class Mayor assignments are cleared for reassignment, and temporary attendance volunteer access is disabled.</div>')+'<div class="notice warn" style="margin-top:12px">Starting the year closes the current year, updates student enrollments, and cannot be undone from this screen. Existing attendance events and archived year rosters are retained.</div><div class="form-actions" style="margin-top:18px"><button type="button" class="btn btn-secondary" data-act="clearYearPreview">Close Preview</button><button type="button" class="btn" data-act="startSchoolYear" data-id="'+esc(preview.target_year?.id||'')+'" '+(preview.unmapped_students?'disabled':'')+'>Activate '+esc(preview.target_year?.label||'Next Year')+'</button></div></div>':'')+
 (state.yearRoster?'<div class="card pad" style="margin-top:18px"><div class="section-title"><div><div class="eyebrow">ARCHIVED YEAR ROSTER</div><h2 style="margin-top:5px">'+esc(state.yearRoster.school_year?.label||'Selected Year')+'</h2><p class="muted small">'+state.yearRoster.roster.length+' saved enrollment record(s) · read only</p></div><div class="form-actions"><button type="button" class="btn btn-secondary" data-act="closeYearRoster">Close</button><button type="button" class="btn btn-secondary" data-act="exportYearRoster">↓ Export CSV</button></div></div><div class="table-wrap"><table class="table"><thead><tr><th>Student ID</th><th>Full Name</th><th>Grade</th><th>Section</th><th>Status</th></tr></thead><tbody>'+state.yearRoster.roster.map(e=>'<tr><td class="mono strong">'+esc(e.student_number)+'</td><td>'+esc(e.full_name)+'</td><td>'+esc(e.grade_level)+'</td><td>'+esc(e.section)+'</td><td><span class="badge '+(e.active?'':'off')+'">'+(e.active?'Active at year close':'Inactive')+'</span></td></tr>').join('')+'</tbody></table></div></div>':'')+
 '<div class="notice" style="margin-top:18px"><strong>Rollover rules:</strong> Student IDs and portraits are retained. Attendance events keep the student name, grade, section, and school year recorded at the time. Existing classes are copied into the new year with their portrait folder settings; Grade 7–9 students advance, Grade 10 completers are deactivated, and Grade 7 section templates are recreated without student assignments.</div>';
}
async function updateActiveYearDates(form){
 if(state.role!=='official'||state.demo)return toast('LSC Official access required.',true);
 const yearId=form.elements.year_id.value,starts_on=form.elements.starts_on.value,ends_on=form.elements.ends_on.value;
 const btn=form.querySelector('button[type=submit]');btn.disabled=true;
 try{
  if(!starts_on||!ends_on||ends_on<starts_on)throw new Error('Enter a valid start and end date.');
  const {error}=await sb.rpc('lsc_school_year_update_dates',{p_year_id:yearId,p_starts_on:starts_on,p_ends_on:ends_on});
  if(error)throw error;
  await loadData();render();toast('Current school year dates saved.');
 }catch(e){toast(e.message||'Unable to update school year dates.',true);}
 finally{btn.disabled=false;}
}
async function createSchoolYear(form){
 if(state.role!=='official'||state.demo)return toast('Use a signed-in LSC Official account to manage school years.',true);
 const label=form.elements.label.value.trim(),starts_on=form.elements.starts_on.value,ends_on=form.elements.ends_on.value;
 const btn=form.querySelector('button[type=submit]');btn.disabled=true;
 try{
  if(!/^\d{4}-\d{4}$/.test(label))throw new Error('Use a label like 2027-2028.');
  if(!starts_on||!ends_on||ends_on<starts_on)throw new Error('Enter a valid start and end date.');
  const {data,error}=await sb.rpc('lsc_school_year_create',{p_label:label,p_starts_on:starts_on,p_ends_on:ends_on});
  if(error)throw error;
  state.yearPreview=null;await loadData();render();toast('Draft school year '+label+' created.');
 }catch(e){toast(e.message||'Unable to create school year.',true);}
 finally{btn.disabled=false;}
}
async function loadSchoolYearRoster(id){
 try{
  const {data,error}=await sb.rpc('lsc_school_year_roster',{p_year_id:id});
  if(error)throw error;
  state.yearRoster=data;render();
 }catch(e){toast(e.message||'Unable to load the saved year roster.',true);}
}
function exportSchoolYearRoster(){
 if(!state.yearRoster?.roster?.length)return toast('No roster entries to export.',true);
 const rows=[['School Year','Student ID','Full Name','Grade Level','Section','Active at Year Close'],
  ...state.yearRoster.roster.map(r=>[state.yearRoster.school_year?.label||'',r.student_number,r.full_name,r.grade_level,r.section,r.active?'Yes':'No'])];
 const csv='\\uFEFF'+rows.map(row=>row.map(toCsvCell).join(',')).join('\\r\\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 a.download='LSC-Roster-'+(state.yearRoster.school_year?.label||'School-Year')+'.csv';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function previewSchoolYear(id){
 try{const {data,error}=await sb.rpc('lsc_school_year_preview',{p_year_id:id});if(error)throw error;state.yearPreview=data;render();}
 catch(e){toast(e.message||'Unable to preview this school year.',true);}
}
async function startSchoolYear(id){
 if(state.role!=='official'||state.demo)return toast('LSC Official access required.',true);
 const year=state.schoolYears.find(y=>y.id===id);
 if(!year||year.status!=='draft')return toast('Select a draft school year.',true);
 if(!state.yearPreview||state.yearPreview.target_year?.id!==id)return toast('Preview the selected year first.',true);
 if(state.yearPreview.unmapped_students>0)return toast('Resolve unassigned students before activation.',true);
 const warning='Activate school year '+year.label+'?\n\nThis closes '+(state.yearPreview.current_year?.label||'the current year')+', promotes continuing students, archives Grade 10 completers, clears Class Mayor assignments and disables attendance volunteer permissions. Existing attendance is preserved.\n\nThis action cannot be undone from the dashboard.';
 if(!confirm(warning))return;
 const btn=document.querySelector('[data-act="startSchoolYear"]');if(btn)btn.disabled=true;
 try{
  const {data,error}=await sb.rpc('lsc_school_year_start',{p_year_id:id});if(error)throw error;
  state.yearPreview=null;state.recordSchoolYearId=null;await loadData();render();
  toast('School year '+data.active_year+' is now active. '+data.promoted_students+' student profiles advanced.');
 }catch(e){toast(e.message||'Unable to activate the school year.',true);if(btn)btn.disabled=false;}
}
function passwordSetupReminder(){
  return '<div class="notice" style="margin-bottom:20px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">'+
    '<span><strong>Email verified.</strong> You can now set a backup password to use when email verification is unavailable. This is optional, not two-factor authentication.</span>'+
    '<div style="display:flex;gap:8px"><button type="button" class="btn btn-secondary" data-act="skipPasswordSetup">Maybe later</button>'+
    '<button type="button" class="btn" data-nav="security">Set backup password</button></div></div>';
}
function securityHTML(){
  return header('Account Security','Email is your primary sign-in method. Set a backup password for future logins.')+
    '<div class="card pad" style="max-width:620px"><div class="section-title"><h3>Backup Password</h3></div>'+
    '<div class="notice" style="margin-bottom:22px">Your email was verified through Supabase Auth. A backup password allows an alternative sign-in method; it does not create an additional authentication factor.</div>'+
    (state.demo?'<div class="notice warn">Password changes are unavailable in Demo Mode.</div>':
    '<form id="backupPasswordForm" class="stack">'+
      '<label class="field">New backup password<input name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="At least 12 characters"></label>'+
      '<label class="field">Confirm backup password<input name="confirmation" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="Repeat the password"></label>'+
      '<button type="submit" class="btn">Set / Change Backup Password</button></form>')+
    '</div>';
}
async function sendEmailOtp(email){
  const clean=String(email||'').trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)){toast('Enter a valid email address.',true);return;}
  try{
    const {error}=await sb.auth.signInWithOtp({
      email:clean,
      options:{shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname}
    });
    if(error)throw error;
    state.otpEmail=clean;state.otpSent=true;state.loginMode='email';
    render();toast('If this account is registered, check its email for a code or verification link.');
  }catch(e){
    toast('Could not send verification email. Check the approved account and email-service configuration.',true);
  }
}
async function verifyEmailCode(form){
  const token=form.elements.token.value.trim();
  if(!/^[0-9]{6}$/.test(token)){toast('Enter the 6-digit code.',true);return;}
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;
  try{
    const {error}=await sb.auth.verifyOtp({email:state.otpEmail,token,type:'email'});
    if(error)throw error;
    state.otpSent=false;state.showPasswordSetup=true;
    await verifySession();
  }catch(e){toast(e.message||'Code invalid or expired.',true);}
  finally{btn.disabled=false;}
}
async function loginWithBackup(form){
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;
  try{
    const email=form.elements.email.value.trim(),password=form.elements.password.value;
    const {error}=await sb.auth.signInWithPassword({email,password});
    if(error)throw error;
    state.otpEmail=email;state.showPasswordSetup=false;
    await verifySession();
  }catch(e){toast(e.message||'Unable to sign in.',true);}
  finally{btn.disabled=false;}
}
async function updateBackupPassword(form){
  if(state.demo)return;
  const password=form.elements.password.value;
  if(password.length<12){toast('Use at least 12 characters.',true);return;}
  if(password!==form.elements.confirmation.value){toast('Passwords do not match.',true);return;}
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;
  try{
    const {error}=await sb.auth.updateUser({password});
    if(error)throw error;
    form.reset();state.showPasswordSetup=false;
    render();toast('Backup password saved. Email verification remains the primary sign-in method.');
  }catch(e){toast(e.message||'Password could not be saved.',true);}
  finally{btn.disabled=false;}
}

function labelTables(){
 document.querySelectorAll('table.table').forEach(t=>{
  const h=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim());
  t.querySelectorAll('tbody tr').forEach(tr=>[...tr.children].forEach((td,i)=>{if(h[i]&&!td.hasAttribute('colspan'))td.setAttribute('data-label',h[i]);}));
 });
}
function render(){
 document.body.classList.toggle('lsc-menu-open',Boolean(state.user&&state.mobileNav));
 if(!state.user){state.mobileNav=false;lastAnimatedPage=null;root.innerHTML=loginHTML();syncDirectoryPhotos();return;}
 if((['students','classes','officials','live','settings'].includes(state.page)&&state.role!=='official')||state.page==='kiosk')state.page='overview';
 const newPage=lastAnimatedPage!==state.page;
 root.innerHTML=appHTML();
 labelTables();
 syncDirectoryPhotos();
 if(newPage){
   root.querySelector('.content')?.classList.add('page-enter');
   lastAnimatedPage=state.page;
 }
 document.getElementById('studentID')?.focus();
}
async function logOut(){
 if(!state.demo)await sb.auth.signOut();
 Object.assign(state,{demo:false,user:null,role:null,students:[],logs:[],photoStatus:null,photoChecking:false,lastResult:null,query:'',page:'overview',mobileNav:false,classId:null,classes:[],assignments:[],loginMode:'email',otpSent:false,otpEmail:'',showPasswordSetup:false});
 render();
}
async function scan(){
 if(state.busy)return;
 const field=document.getElementById('studentID');
 const id=(field?.value||'').trim();
 if(!/^[0-9]{7,12}$/.test(id)){state.lastResult={status:'ERROR',message:'Enter a numeric Student ID (7–12 digits).'};render();return;}
 state.busy=true;
 const btn=document.getElementById('scanBtn');if(btn){btn.disabled=true;btn.textContent='Recording…';}
 try{
  let result;
  if(state.demo){
   const student=state.students.find(s=>s.student_id===id&&s.active);
   if(!student)throw new Error('Demo Student ID not registered. Try 2023107337.');
   const latest=state.logs.filter(x=>x.student_id===student.id&&x.event_date===todayPH()).sort((a,b)=>new Date(b.recorded_at)-new Date(a.recorded_at))[0];
   const now=new Date();
   if(latest && now-new Date(latest.recorded_at)<45000){
    result={status:'DUPLICATE',event_type:latest.event_type,recorded_at:latest.recorded_at};
   }else{
    const event_type=latest?.event_type==='IN'?'OUT':'IN';
    state.logs.unshift({id:'demo-'+Date.now(),student_id:student.id,event_type,event_date:todayPH(),recorded_at:now.toISOString(),lsc_students:student});
    result={status:'SUCCESS',event_type,recorded_at:now.toISOString()};
   }
   result={...result,student_id:student.student_id,full_name:student.full_name,grade_level:student.grade_level,section:student.section};
  }else{
   const {data,error}=await sb.rpc('lsc_record_attendance',{p_student_id:id});
   if(error)throw error;result=data;
  }
  state.lastResult=result;
  if(!state.demo)await loadData();
  render();
  if(clearResultTimer)clearTimeout(clearResultTimer);
  clearResultTimer=setTimeout(()=>{state.lastResult=null;if(state.page==='kiosk')render();},7000);
 }catch(e){state.lastResult={status:'ERROR',message:e.message||'Please try again.'};render();}
 finally{state.busy=false;const btn2=document.getElementById('scanBtn');if(btn2){btn2.disabled=false;btn2.textContent='Record Attendance →';}}
}

function classTitle(id){
 const c=state.classes.find(x=>x.id===id);
 return c?c.grade_level+' · '+c.section:'Unassigned';
}
function classesHTML(){
 if(state.role!=='official')return '<div class="notice">LSC Official access required.</div>';
 const ps=state.photoStatus;
 const num=(x,y)=>String(x).localeCompare(String(y),undefined,{numeric:true});
 const mayorOf=c=>state.assignments.filter(a=>a.role==='class_mayor'&&a.class_id===c.id);
 const info=c=>{const st=state.students.filter(s=>s.class_id===c.id&&!s.archived_at),act=st.filter(s=>s.active);
  return {c,total:st.length,active:act.length,mayors:mayorOf(c),noPhoto:ps?act.filter(s=>!ps.have.has(s.student_id)&&!ps.unknown.has(s.student_id)).length:null};};
 const list=state.classes.map(info);
 const grades=[...new Set(list.map(x=>x.c.grade_level))].sort(num);
 const noMayor=list.filter(x=>!x.mayors.length).length,totalStudents=state.students.filter(s=>s.active).length;
 const chip=(n,l,cls)=>'<div class="sd-chip '+(cls||'')+'"><b>'+n+'</b><span>'+l+'</span></div>';
 const card=x=>'<div class="cl-card'+(x.mayors.length?'':' warn')+'"><div class="cl-top"><div class="cl-sec">'+esc(x.c.section)+'</div><div class="cl-n"><b>'+x.active+'</b><span>students</span></div></div>'+
  '<div class="cl-meta">'+(x.mayors.length?'<span class="cl-ok">● Mayor</span> '+x.mayors.map(m=>esc(m.email)).join(', '):'<span class="badge out">No class mayor yet</span>')+'</div>'+
  '<div class="cl-meta">'+(x.total!==x.active?'<span class="muted">'+(x.total-x.active)+' inactive · </span>':'')+(x.noPhoto==null?'<span class="muted">Photos not checked</span>':x.noPhoto?'<span class="cl-bad">'+x.noPhoto+' without photo</span>':'<span class="cl-ok">All have photos</span>')+'</div>'+
  '<div class="cl-foot"><button type="button" class="linkbtn" data-act="viewClass" data-grade="'+esc(x.c.grade_level)+'" data-section="'+esc(x.c.section)+'">View students</button></div></div>';
 return header('Classes & Sections','Every section, its class mayor and photo coverage. Create classes before registering students or assigning mayors.')+
 '<div class="sd-stats">'+chip(list.length,'Sections')+chip(grades.length,'Grade levels')+chip(totalStudents,'Active students')+chip(noMayor,'Without a mayor',noMayor?'warn':'ok')+'</div>'+
 '<details class="card pad cl-add"'+(state.classes.length?'':' open')+'><summary>+ Add a class</summary><form id="classForm" class="cl-form"><label class="field">Grade level<input name="grade_level" placeholder="Grade 10" maxlength="30" required></label>'+
 '<label class="field">Section<input name="section" placeholder="Mt. Makiling" maxlength="80" required></label><button class="btn" type="submit">Add Class</button></form>'+
 '<p class="muted small" style="margin:10px 0 0">Each Class Mayor is assigned to exactly one class. Only LSC Officials may create classes.</p></details>'+
 (list.length?grades.map(g=>{const xs=list.filter(x=>x.c.grade_level===g).sort((p,q)=>num(p.c.section,q.c.section));
  return '<div class="cl-group"><div class="section-title"><h3>'+esc(g)+'</h3><span class="muted small">'+xs.length+' section'+(xs.length===1?'':'s')+' · '+xs.reduce((n,x)=>n+x.active,0)+' students</span></div><div class="cl-grid">'+xs.map(card).join('')+'</div></div>';}).join(''):'<div class="card pad"><div class="empty">No classes yet. Create your first class.</div></div>');
}
function officialsHTML(){
 if(state.role!=='official')return '<div class="notice">LSC Official access required.</div>';
 const num=(x,y)=>String(x).localeCompare(String(y),undefined,{numeric:true});
 const q=(state.roleQuery||'').trim().toLowerCase();
 const cls=id=>state.classes.find(c=>c.id===id);
 const opts=[...state.classes].sort((p,r)=>num(p.grade_level,r.grade_level)||num(p.section,r.section)).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.grade_level+' · '+c.section)+'</option>').join('');
 const officials=state.assignments.filter(a=>a.role==='official');
 const mayors=state.assignments.filter(a=>a.role==='class_mayor').sort((p,r)=>{const cp=cls(p.class_id)||{},cr=cls(r.class_id)||{};return num(cp.grade_level||'',cr.grade_level||'')||num(cp.section||'',cr.section||'');});
 const idOf=a=>(state.mayorStudents||{})[String(a.email).toLowerCase()]||'';
 const covered=new Set(mayors.map(m=>m.class_id));
 const uncovered=state.classes.filter(c=>!covered.has(c.id)).sort((p,r)=>num(p.grade_level,r.grade_level)||num(p.section,r.section));
 const noId=mayors.filter(m=>!idOf(m)).length;
 const chip=(n,l,cls)=>'<div class="sd-chip '+(cls||'')+'"><b>'+n+'</b><span>'+l+'</span></div>';
 const shown=mayors.filter(m=>!q||String(m.email).toLowerCase().includes(q)||((cls(m.class_id)||{}).section||'').toLowerCase().includes(q)||idOf(m).includes(q));
 const revoke=a=>a.user_id===state.user?.id?'<span class="muted small">You</span>':'<button type="button" class="linkbtn" data-act="revokeRole" data-id="'+esc(a.user_id)+'">Revoke</button>';
 return header('Role Assignments','Who can do what. Only LSC Officials may assign, change, or revoke roles.')+
 '<div class="sd-stats">'+chip(officials.length,'LSC Officials')+chip(mayors.length,'Class mayors')+chip(uncovered.length,'Sections without a mayor',uncovered.length?'warn':'ok')+chip(noId,'Mayors without own ID',noId?'warn':'ok')+'</div>'+
 (uncovered.length?'<div class="notice warn" style="margin-bottom:16px"><strong>No class mayor yet:</strong> '+uncovered.map(c=>esc(c.grade_level+' '+c.section)).join(' · ')+'</div>':'')+
 '<details class="card pad cl-add"><summary>+ Assign a role</summary><form id="roleForm" class="rl-form">'+
 '<label class="field">Existing account email<input type="email" name="email" placeholder="mayor@school.example" required></label>'+
 '<label class="field">Access role<select name="role" id="roleSelect" required><option value="class_mayor">Class Mayor</option><option value="official">LSC Official</option></select></label>'+
 '<label class="field" id="roleClassWrap">Assigned class<select name="class_id" id="roleClassSelect" required><option value="">Select class…</option>'+opts+'</select></label>'+
 '<label class="field" id="roleStudentWrap">Mayor’s own Student ID <small class="muted">optional, for automatic attendance</small><input type="text" name="mayor_student" inputmode="numeric" maxlength="12" placeholder="e.g. 2023000028"></label>'+
 '<button class="btn" type="submit">Assign / Update role</button></form>'+
 '<div class="notice warn" style="margin-top:14px">The account must already exist in Supabase Authentication. Invitations and password creation remain under the school administrator’s control.</div></details>'+
 '<div class="card pad sd-card"><div class="section-title"><h3>Class mayors</h3><span class="muted small">'+shown.length+' of '+mayors.length+'</span></div>'+
 '<div class="sd-filters" style="grid-template-columns:1fr"><label class="field search">Find a mayor<input type="search" id="roleSearch" placeholder="Email, section or Student ID" value="'+esc(state.roleQuery||'')+'"></label></div>'+
 (shown.length?'<div class="table-wrap"><table class="table sd-table"><thead><tr><th>Class</th><th>Mayor account</th><th>Own Student ID</th><th></th></tr></thead><tbody>'+
 shown.map(a=>{const c=cls(a.class_id),id=idOf(a);return '<tr><td><div class="sd-name">'+esc(c?c.section:'—')+'</div><div class="muted small">'+esc(c?c.grade_level:'')+'</div></td><td>'+esc(a.email)+'</td><td>'+(id?'<span class="mono">'+esc(id)+'</span>':'<span class="badge out">Not set</span>')+'</td><td class="sd-end">'+revoke(a)+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="empty">No matching mayors.</div>')+'</div>'+
 '<div class="card pad" style="margin-top:16px"><div class="section-title"><h3>LSC Officials</h3><span class="muted small">'+officials.length+' accounts · full access</span></div>'+
 (officials.length?'<div class="table-wrap"><table class="table sd-table"><thead><tr><th>Account</th><th>Title</th><th></th></tr></thead><tbody>'+officials.map(a=>'<tr><td>'+esc(a.email)+'</td><td><span class="badge">'+esc(a.display_title||'LSC Official')+'</span></td><td class="sd-end">'+revoke(a)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">No officials.</div>')+'</div>';
}
function studentModal(student){
 document.querySelector('.modal-backdrop')?.remove();
 if(!state.classes.length){toast('Create a class first under Classes.',true);return;}
 const editing=!!student;
 const options=state.classes.map(c=>'<option value="'+esc(c.id)+'"'+(student?.class_id===c.id?' selected':'')+'>'+esc(c.grade_level+' · '+c.section)+'</option>').join('');
 const provisional=student?.id_origin==='generated_pending_verification';
 const modal=document.createElement('div');modal.className='modal-backdrop';
 modal.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-label="'+(editing?'Review student':'Add student')+'"><div class="modal-header"><h2>'+(editing?'Review Student':'Add Student')+'</h2><button class="modal-close" data-act="closeModal" aria-label="Close dialog">✕</button></div>'+
 (provisional?'<div class="notice warn" style="margin-bottom:18px">This student has a <strong>system-generated temporary number</strong>. It is NOT the student’s official university ID. Enter the correct ID after checking an authorized school record, then check the verification box to activate.</div>':'')+
 '<form id="studentForm"><input type="hidden" name="rowid" value="'+esc(student?.id||'')+'"><div class="stack">'+
 '<label class="field">Student ID<input name="student_id" type="text" pattern="[0-9]{7,12}" maxlength="12" inputmode="numeric" required value="'+esc(student?.student_id||'')+'"></label>'+
 '<label class="field">Full Name<input name="full_name" required minlength="2" maxlength="160" value="'+esc(student?.full_name||'')+'"></label>'+
 '<label class="field">Class / Section<select name="class_id" required><option value="">Select class…</option>'+options+'</select></label>'+
 '<label class="field">Sex (for boys / girls class lists)<select name="sex"><option value="">Not set</option><option value="M"'+(student?.sex==='M'?' selected':'')+'>Boy</option><option value="F"'+(student?.sex==='F'?' selected':'')+'>Girl</option></select></label>'+
 '<label class="field">Enrollment status<select name="active"><option value="false"'+(!student||!student.active?' selected':'')+'>Inactive / Pending</option><option value="true"'+(student?.active?' selected':'')+'>Active — enable attendance</option></select></label>'+
 '<label class="field" style="display:flex;align-items:flex-start;gap:10px;font-weight:600"><input type="checkbox" name="verified" style="width:18px;height:18px;margin:0;flex-shrink:0"'+(student?.id_origin==='official_verified'?' checked':'')+'><span>I have checked the student’s official ID against an authorized school record. The ID above is correct.</span></label></div>'+
 '<div class="form-actions"><button type="button" class="btn btn-secondary" data-act="closeModal">Cancel</button><button type="submit" class="btn" id="saveStudentBtn">Save Student</button></div></form></div>';
 root.appendChild(modal);
 modal.querySelector('input[name=student_id]')?.focus();
}
const deletingStudents=new Set();
async function setStudentArchived(id,archive,button){
 if(state.role!=='official'||deletingStudents.has(id))return;
 const student=state.students.find(s=>s.id===id);if(!student||Boolean(student.archived_at)===archive)return;
 if(!confirm((archive?'Archive ':'Restore ')+student.full_name+' ('+student.student_id+')? '+(archive?'Attendance will be disabled and the student will be hidden from the normal directory. All linked records are kept.':'The student returns to the directory as Inactive. Review the record before reactivating attendance.')))return;
 deletingStudents.add(id);if(button)button.disabled=true;
 try{
  let patch={archived_at:archive?new Date().toISOString():null,active:false};
  if(!state.demo){const {data,error}=await sb.from('lsc_students').update(patch).eq('id',id).eq('school_year_id',state.activeSchoolYearId).select('id,archived_at,active');if(error)throw error;if(data?.length!==1)throw new Error('Student was not updated. Refresh the directory.');patch={archived_at:data[0].archived_at,active:data[0].active};}
  Object.assign(student,patch);state.sdPage=1;render();toast(archive?'Student archived. Attendance history preserved.':'Student restored as Inactive.');
 }catch(e){toast(e.message||'Could not update archive status.',true);}
 finally{deletingStudents.delete(id);if(button)button.disabled=false;}
}
async function deleteStudent(id,button){
 if(state.role!=='official'||deletingStudents.has(id))return;
 const student=state.students.find(s=>s.id===id);
 if(!student)return toast('Student not found. Refresh the directory.',true);
 if(!confirm('Delete '+student.full_name+' ('+student.student_id+')? This permanently removes an unlinked student. Students with attendance or other linked records cannot be deleted; use Archive instead.'))return;
 deletingStudents.add(id);if(button)button.disabled=true;
 try{
  if(!state.demo){
   const {data,error}=await sb.from('lsc_students').delete().eq('id',id).eq('school_year_id',state.activeSchoolYearId).select('id');
   if(error)throw error;
   if(data?.length!==1)throw new Error('Student was not deleted. Check permissions and refresh the directory.');
  }else if(state.logs.some(l=>l.student_id===id))throw new Error('Student has attendance history. Set enrollment status to Inactive instead.');
  state.students=state.students.filter(s=>s.id!==id);
  const url=sdPhotoCache.get(student.student_id);if(url)URL.revokeObjectURL(url);sdPhotoCache.delete(student.student_id);
  for(const key of ['have','missing','unknown'])state.photoStatus?.[key]?.delete(student.student_id);
  document.querySelector('.modal-backdrop')?.remove();render();toast('Student deleted successfully.');
 }catch(e){if(e.code==='23503'&&!student.archived_at){deletingStudents.delete(id);await setStudentArchived(id,true,button);}else toast(e.message||'Could not delete student.',true);}
 finally{deletingStudents.delete(id);if(button)button.disabled=false;}
}
async function saveStudent(form){
 if(state.role!=='official')return toast('LSC Official access required.',true);
 const rowid=form.elements.rowid.value;
 const classId=form.elements.class_id.value;
 const cls=state.classes.find(c=>c.id===classId);
 if(!cls)return toast('Select an existing class.',true);
 const existing=state.students.find(s=>s.id===rowid);
 const checked=form.elements.verified.checked;
 const value={
  student_id:form.elements.student_id.value.trim(),full_name:form.elements.full_name.value.trim(),
  class_id:cls.id,grade_level:cls.grade_level,section:cls.section,school_year_id:existing?.school_year_id||state.activeSchoolYearId,
  active:form.elements.active.value==='true',sex:form.elements.sex.value||null,
  id_origin:checked?'official_verified':(existing?.id_origin==='generated_pending_verification'?'generated_pending_verification':'official_verified')
 };
 const btn=document.getElementById('saveStudentBtn');btn.disabled=true;
 try {
  if(!/^[0-9]{7,12}$/.test(value.student_id))throw new Error('Student ID must contain 7–12 digits.');
  if(value.active&&!checked)throw new Error('Confirm the Student ID is verified before activating attendance.');
  if(existing?.id_origin==='generated_pending_verification'&&checked&&existing.student_id===value.student_id){
    throw new Error('Replace the generated temporary ID with the verified official Student ID before confirmation.');
  }
  if(state.demo){
   if(state.students.some(s=>s.student_id===value.student_id&&s.id!==rowid))throw new Error('Student ID is already registered.');
   if(rowid)Object.assign(existing,value);
   else state.students.push({...value,id:'demo'+Date.now()});
  }else{
   const q=rowid?sb.from('lsc_students').update(value).eq('id',rowid):sb.from('lsc_students').insert(value);
   const {error}=await q;if(error)throw error;await loadData();
  }
  document.querySelector('.modal-backdrop')?.remove();render();toast('Student saved successfully.');
 }catch(e){toast(e.message||'Could not save student.',true);}
 finally{btn.disabled=false;}
}
async function createClass(form){
 if(state.role!=='official')return;
 const value={grade_level:form.elements.grade_level.value.trim(),section:form.elements.section.value.trim(),school_year_id:state.activeSchoolYearId};
 try{
  if(!value.grade_level||!value.section)throw new Error('Enter both grade level and section.');
  if(state.demo){
   if(state.classes.some(c=>c.grade_level===value.grade_level&&c.section===value.section))throw new Error('Class already exists.');
   state.classes.push({...value,id:'demo-class-'+Date.now()});
  }else{
   const {error}=await sb.from('lsc_classes').insert(value);if(error)throw error;await loadData();
  }
  render();toast('Class created.');
 }catch(e){toast(e.message||'Unable to create class.',true);}
}
async function assignRole(form){
 if(state.role!=='official')return;
 const email=form.elements.email.value.trim().toLowerCase();
 const role=form.elements.role.value;
 const class_id=role==='class_mayor'?form.elements.class_id.value:null;
 if(role==='class_mayor'&&!class_id)return toast('Select the Class Mayor’s class.',true);
 try{
  if(state.demo){
   const existing=state.assignments.find(a=>a.email===email);
   if(existing)Object.assign(existing,{role,class_id});
   else state.assignments.push({user_id:'demo-user-'+Date.now(),email,role,class_id});
  }else{
   const {error}=await sb.rpc('lsc_assign_role',{p_email:email,p_role:role,p_class_id:class_id||null});
   if(error)throw error;
   if(role==='class_mayor'){const mine=form.elements.mayor_student.value.trim();const r2=await sb.rpc('lsc_set_mayor_student',{p_email:email,p_student_number:mine});if(r2.error)throw r2.error;}
   await loadData();
  }
  render();toast('Role assigned successfully.');
 }catch(e){toast(e.message||'Could not assign role.',true);}
}
async function revokeRole(userId){
 if(state.role!=='official'||userId===state.user?.id)return;
 if(!confirm('Revoke this user’s LSC access?'))return;
 try{
  if(state.demo)state.assignments=state.assignments.filter(a=>a.user_id!==userId);
  else{const {error}=await sb.rpc('lsc_revoke_role',{p_user_id:userId});if(error)throw error;await loadData();}
  render();toast('Role revoked.');
 }catch(e){toast(e.message||'Could not revoke access.',true);}
}
function toCsvCell(value){let x=String(value??'');if(/^[=+\-@\t\r]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"';}
function exportCsv(){
 if(!state.logs.length){toast('No attendance entries to export.');return;}
 const q=state.query.trim().toLowerCase(), rows=state.logs.filter(l=>{const s=getStudent(l);return !q||(s.student_id||'').includes(q)||(s.full_name||'').toLowerCase().includes(q);});
 const body=[['School Year','Student ID','Full Name','Grade Level','Section','Date','Event','Time PHT','Recorded By Email','Recorded By Role','Recorder User ID'],...rows.map(l=>{const s=getStudent(l),year=state.schoolYears.find(y=>y.id===l.school_year_id);return [year?.label||state.activeSchoolYearLabel,s.student_id,s.full_name,s.grade_level,s.section,l.event_date,l.event_type,timePH(l.recorded_at),l.recorded_by_email||'',l.recorded_by_role||'Legacy (not captured)',l.recorded_by||''];})];
 const csv='\uFEFF'+body.map(row=>row.map(toCsvCell).join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='LSC-Attendance-'+(state.schoolYears.find(y=>y.id===state.recordSchoolYearId)?.label||state.recordDate)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
root.addEventListener('submit',async e=>{
 if(e.target.id==='sendEmailForm'){e.preventDefault();await sendEmailOtp(e.target.elements.email.value);}
 if(e.target.id==='verifyEmailForm'){e.preventDefault();await verifyEmailCode(e.target);}
 if(e.target.id==='passwordLoginForm'){e.preventDefault();await loginWithBackup(e.target);}
 if(e.target.id==='backupPasswordForm'){e.preventDefault();await updateBackupPassword(e.target);}
 if(e.target.id==='scanForm'){e.preventDefault();await scan();}
 if(e.target.id==='studentForm'){e.preventDefault();await saveStudent(e.target);}
 if(e.target.id==='classForm'){e.preventDefault();await createClass(e.target);}
 if(e.target.id==='schoolYearForm'){e.preventDefault();await createSchoolYear(e.target);}
 if(e.target.id==='activeYearDatesForm'){e.preventDefault();await updateActiveYearDates(e.target);}
 if(e.target.id==='roleForm'){e.preventDefault();await assignRole(e.target);}
 if(e.target.id==='settingsForm'){e.preventDefault();await saveSettings(e.target);}
 if(e.target.id==='corrForm'){e.preventDefault();await submitCorrection(e.target);}
 if(e.target.id==='filterForm'){e.preventDefault();state.recordDate=e.target.elements.date.value||todayPH();state.query=e.target.elements.search.value.trim();state.recordSchoolYearId=e.target.elements.school_year_id?.value||state.activeSchoolYearId;await loadData();render();}
});
document.addEventListener('click',async e=>{
 const nav=e.target.closest('[data-nav]');
 if(nav){state.page=nav.dataset.nav;state.mobileNav=false;state.query='';if(state.page==='live')await loadLive();if(state.page==='students'||state.page==='classes')void loadPhotoStatus(true);if(state.page==='settings')await loadSettings();if(state.page==='corrections')await loadCorrections();if(state.page==='schoolyears')await loadData();if(state.page==='overview'&&state.recordDate!==todayPH()){state.recordDate=todayPH();await loadData();}location.hash=state.page;render();return;}
 const key=e.target.closest('[data-key]');
 if(key){const input=document.getElementById('studentID');if(!input)return;const value=key.dataset.key;if(value==='Clear')input.value='';else if(value==='⌫')input.value=input.value.slice(0,-1);else input.value=(input.value+value).slice(0,12);input.focus();return;}
 const b=e.target.closest('[data-act]');if(!b)return;
 const act=b.dataset.act;
 if(act==='setTab'){state.settingsTab=b.dataset.tab;document.querySelectorAll('.set-tab').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.set-panel').forEach(x=>{x.hidden=x.dataset.panel!==b.dataset.tab;});return;}
 if(act==='usePasswordLogin'){state.loginMode='password';state.otpSent=false;render();}
 if(act==='useEmailLogin'){state.loginMode='email';state.otpSent=false;render();}
 if(act==='changeEmail'){state.otpSent=false;render();}
 if(act==='resendOtp'){await sendEmailOtp(state.otpEmail);}
 if(act==='skipPasswordSetup'){state.showPasswordSetup=false;render();}
 if(act==='demo')demoStart();
 if(act==='demoMayor')demoStart(true);
 if(act==='copyJoin'){try{await navigator.clipboard.writeText(state.settings.data.join_code);toast('Join code copied.');}catch{toast('Select the code and copy it manually.',true);}}
 if(act==='regenJoin'&&confirm('Generate a new join code? The old code will stop working for new subscribers.')){
  try{if(state.demo)state.settings.data.join_code='DEMO'+Math.floor(1000+Math.random()*9000);else{const r=await sb.rpc('lsc_regenerate_join_code');if(r.error)throw r.error;state.settings.data.join_code=r.data;}toast('New join code generated.');}catch(err){toast('Could not generate: '+(err.message||err),true);}
  render();}
 if(act==='tgActive'){
  const chat=b.dataset.id,on=b.dataset.active==='1';
  try{if(!state.demo){const r=await sb.rpc('lsc_telegram_set_active',{p_chat_id:Number(chat),p_active:on});if(r.error)throw r.error;}
   const sub=state.settings.data.subscribers.find(x=>String(x.chat_id)===chat);if(sub)sub.active=on;toast(on?'Subscriber restored.':'Subscriber removed.');}catch(err){toast('Could not update: '+(err.message||err),true);}
  render();}
 if(act==='idcGenerate'){await generateIdCards();return;}
 if(act==='consentLog'){await downloadConsentLog();return;}
 if(act==='linkedChats'){await showLinkedChats();return;}
 if(act==='mayorCheckins'){await showMayorCheckins();return;}
 if(act==='clGenerate'){generateClassLists();return;}
 if(act==='arGenerate'){generateAttendanceReport();return;}
 if(act==='clTemplate'){downloadSexTemplate();return;}
 if(act==='refreshLive'){await loadLive();render();}
 if(act==='tgLink'){await makeTgLink();render();}
 if(act==='corrLoadEvents')await corrLoadEvents();
 if(act==='corrApprove')await decideCorrection(b.dataset.id,true);
 if(act==='corrReject')await decideCorrection(b.dataset.id,false);
 if(act==='printMasterlist')window.print();
 if(act==='logout')await logOut();
 if(act==='menu'){
  state.mobileNav=!state.mobileNav;
  document.querySelector('.sidebar')?.classList.toggle('open',state.mobileNav);
  document.body.classList.toggle('lsc-menu-open',state.mobileNav);
  const button=document.querySelector('.hamb');
  if(button)button.setAttribute('aria-expanded',String(state.mobileNav));
 }
 if(act==='closeMenu'){
  state.mobileNav=false;
  document.querySelector('.sidebar')?.classList.remove('open');
  document.body.classList.remove('lsc-menu-open');
  document.querySelector('.hamb')?.setAttribute('aria-expanded','false');
 }
 if(act==='refresh'){await loadData();render();toast('Attendance refreshed.');}
 if(act==='refreshSchoolYears'){await loadData();render();toast('School years refreshed.');}
 if(act==='previewSchoolYear')await previewSchoolYear(b.dataset.id);
 if(act==='viewSchoolYearRoster')await loadSchoolYearRoster(b.dataset.id);
 if(act==='closeYearRoster'){state.yearRoster=null;render();}
 if(act==='exportYearRoster')exportSchoolYearRoster();
 if(act==='startSchoolYear')await startSchoolYear(b.dataset.id);
 if(act==='clearYearPreview'){state.yearPreview=null;render();}
 if(act==='export')exportCsv();
 if(act==='addStudent')studentModal(null);
 if(act==='noPhotoPdf'){noPhotoPdf();return;}
 if(act==='noPhotoCsv'){noPhotoCsv();return;}
 if(act==='checkPhotos'){clearDirectoryPhotos();state.photoStatus=null;void loadPhotoStatus();return;}
 if(act==='viewClass'){state.sdGrade=b.dataset.grade;state.sdSection=b.dataset.section;state.sdStatus='';state.photoFilter='all';state.query='';state.sdPage=1;location.hash='students';return;}
 if(act==='recDay'){const d=Number(b.dataset.d);let v=todayPH();if(d){const t=new Date((state.recordDate||todayPH())+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+d);v=t.toISOString().slice(0,10);if(v>todayPH())v=todayPH();}state.recordDate=v;await loadData();render();return;}
 if(act==='idcMode'){const one=b.dataset.m==='one';document.getElementById('idcGroupPanel').hidden=one;document.getElementById('idcOnePanel').hidden=!one;document.querySelectorAll('.idc-seg button').forEach(x=>x.classList.toggle('on',x===b));if(!one){const o=document.getElementById('idcOne');if(o)o.value='';}idcUpdate();if(one)document.getElementById('idcOne')?.focus();return;}
 if(act==='sdPage'){state.sdPage=Number(b.dataset.p)||1;render();document.querySelector('.sd-card')?.scrollIntoView({block:'start'});return;}
 if(act==='sdClear'){state.query='';state.sdGrade='';state.sdSection='';state.sdStatus='';state.photoFilter='all';state.sdPage=1;render();return;}
 if(act==='editStudent')studentModal(state.students.find(s=>s.id===b.dataset.id));
 if(act==='deleteStudent'){await deleteStudent(b.dataset.id,b);return;}
 if(act==='archiveStudent'||act==='restoreStudent'){await setStudentArchived(b.dataset.id,act==='archiveStudent',b);return;}
 if(act==='revokeRole')await revokeRole(b.dataset.id);
 if(act==='closeModal')document.querySelector('.modal-backdrop')?.remove();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&state.mobileNav){
  state.mobileNav=false;
  document.querySelector('.sidebar')?.classList.remove('open');
  document.body.classList.remove('lsc-menu-open');
  document.querySelector('.hamb')?.setAttribute('aria-expanded','false');
  document.querySelector('.hamb')?.focus();
 }
});
root.addEventListener('change',e=>{if(e.target.id==='idcScope'||e.target.id==='idcReset'||e.target.id==='idcOne'){idcUpdate();}if(e.target.dataset&&e.target.dataset.recf){state[e.target.dataset.recf]=e.target.value;render();return;}if(e.target.dataset&&e.target.dataset.sdf){const k=e.target.dataset.sdf;state[k]=e.target.value;if(k==='sdGrade')state.sdSection='';state.sdPage=1;render();return;}if(e.target.id==='photoFilter'){state.photoFilter=e.target.value;state.sdPage=1;render();return;}if(e.target.id==='clFile'&&e.target.files?.[0]){const f=e.target.files[0];e.target.value='';void importSexCsv(f);return;}if(e.target.id==='corrKind'){const rm=e.target.value==='REMOVE';document.getElementById('corrTimeWrap').hidden=rm;document.getElementById('corrEventWrap').hidden=!rm;document.getElementById('corrLoadBtn').hidden=!rm;const t=document.querySelector('#corrForm [name=time]');if(t)t.required=!rm;}if(e.target.id==='roleSelect'){const wrap=document.getElementById('roleClassWrap');if(wrap){wrap.hidden=e.target.value==='official';const sw=document.getElementById('roleStudentWrap');if(sw)sw.hidden=e.target.value==='official';document.getElementById('roleClassSelect').required=e.target.value==='class_mayor';}}});
let directorySearchTimer;
root.addEventListener('input',e=>{
 if(e.target.id==='idcOne'){idcUpdate();return;}
 if(e.target.id==='roleSearch'){state.roleQuery=e.target.value;const sel=e.target.selectionStart;render();const nx=document.getElementById('roleSearch');nx?.focus();nx?.setSelectionRange(sel,sel);return;}
 if(e.target.id==='studentSearch'){
  state.query=e.target.value;state.sdPage=1;
  clearTimeout(directorySearchTimer);
  const query=state.query;
  directorySearchTimer=setTimeout(()=>{
   if(state.page!=='students'||state.query!==query)return;
   const focused=document.activeElement?.id==='studentSearch';
   render();
   if(focused)document.getElementById('studentSearch')?.focus({preventScroll:true});
  },150);
 }
});
window.addEventListener('hashchange',async()=>{
 const page=location.hash.slice(1);
 if(['overview','students','live','settings','corrections','masterlist','records','classes','schoolyears','officials','idcards','classlists','security'].includes(page)&&state.user&&page!==state.page){state.page=page;state.query='';if(page==='live')await loadLive();if(page==='students'||page==='classes')void loadPhotoStatus(true);if(page==='settings')await loadSettings();if(page==='corrections')await loadCorrections();render();}
});
let recPoll=false;
setInterval(async()=>{
 if(recPoll||state.page!=='records'||!state.user||state.demo||document.hidden||!navigator.onLine)return;
 const ae=document.activeElement;if(ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName))return;
 recPoll=true;
 try{if(await refreshLogs()&&state.page==='records'){const y=window.scrollY;render();window.scrollTo(0,y);}}catch{}
 recPoll=false;
},5000);
setInterval(async()=>{if(state.page==='live'&&state.user&&!document.hidden){await loadLive();if(state.page==='live')render();}},30000);
setInterval(()=>{const c=document.getElementById('clock');if(c)c.textContent=stampPH()+' PHT';},15000);
state.page=['overview','students','live','settings','masterlist','records','classes','schoolyears','officials','security'].includes(location.hash.slice(1))?location.hash.slice(1):'overview';
verifySession().catch(e=>{root.innerHTML=loginHTML();toast('Could not connect to the attendance service: '+e.message,true);});
