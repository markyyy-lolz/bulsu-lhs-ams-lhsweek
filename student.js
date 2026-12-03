import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';

const SUPABASE_URL = 'https://rfxzbuocxersgbshczbj.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_CR-CJKna_rcjQi7gg1CZGQ__DnXI6Lb';
const client = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
);
const $ = selector => document.querySelector(selector);
const studentInput = $('#studentID');
const recordButton = $('#recordButton');
const stationLabel = $('#stationLabel');
const stationDetail = $('#stationDetail');
const stationDot = $('#stationDot');
const activationNotice = $('#activationNotice');
const confirmation = $('#confirmation');
function revealResult(){try{if(innerWidth<=900&&!document.body.classList.contains('kiosk'))confirmation.closest('.result-card')?.scrollIntoView({block:'nearest',behavior:'smooth'});}catch{}}
const demoButton = $('#demoButton');
const signOutButton = $('#stationSignOut');

const state = {
  maintenance: false,
  mayorSession: null,
  endingSession: false,
  timeOutOpensAt: null,
  timeOutClosesAt: null,
  authorized: false,
  operatorEmail: '',
  operatorRole: '',
  operatorClass: '',
  operatorScope: '',
  operatorExpires: '',
  demo: false,
  busy: false,
  demoLogs: [],
  lastResult: null,
  resetTimer: null
};
const demoRoster = [
  {student_id:'2023107337',full_name:'Demo Student',grade_level:'10',section:'Sample Section'},
  {student_id:'2023999999',full_name:'Sample Learner',grade_level:'9',section:'Demo Section'}
];

const camera={
  mode:'manual', scanner:null, generation:0, scanBusy:false, lastScans:new Map(),
  task:Promise.resolve(), starting:false, ready:false, recoveryCount:0, frameTimer:null, resumePending:false
};
let scannerLibraryPromise=null;
const cameraStatus=$('#cameraStatus');
const cameraRetry=$('#restartCameraButton');
const scannerPlaceholder=$('#scannerPlaceholder');
const cameraSwitch=$('#switchCameraButton');
function scannerMessage(message,failed=false){
  if(cameraStatus){cameraStatus.textContent=message;cameraStatus.classList.toggle('failed',failed);}
}
function cameraAllowed(){
  return camera.mode==='camera'&&!document.hidden&&!state.endingSession&&!selfieBusy&&!document.getElementById('selfieGate')&&(state.demo||(state.authorized&&!state.maintenance&&(state.operatorRole!=='class_mayor'||['ACTIVE','DISABLED','SKIPPED'].includes(state.mayorSession))));
}
async function releaseScanner(){
  clearInterval(camera.frameTimer);camera.frameTimer=null;
  const old=camera.scanner;camera.scanner=null;camera.ready=false;
  if(!old)return;
  try{await old.stop();}catch{}
  const video=document.querySelector('#attendanceReader video');
  try{video?.srcObject?.getTracks().forEach(t=>t.stop());}catch{}
  try{old.clear();}catch{}
}
function stopCamera(){
  camera.generation++;camera.starting=false;camera.ready=false;
  clearInterval(camera.frameTimer);camera.frameTimer=null;
  camera.task=camera.task.catch(()=>{}).then(releaseScanner);
  if(scannerPlaceholder)scannerPlaceholder.hidden=false;
  if(cameraRetry)cameraRetry.hidden=true;
  if(cameraSwitch)cameraSwitch.hidden=true;
  return camera.task;
}
async function ensureBarcodeLibrary(){
  if(window.Html5Qrcode)return;
  if(!scannerLibraryPromise){
    scannerLibraryPromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
      script.async=true;
      const timer=setTimeout(()=>{script.remove();reject(new Error('Scanner library timed out. Check your connection and retry.'));},15000);
      script.onload=()=>{clearTimeout(timer);if(window.Html5Qrcode)resolve();else{script.remove();reject(new Error('Scanner library unavailable'));}};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error('Camera scanning library failed to load'));};
      document.head.appendChild(script);
    }).catch(error=>{scannerLibraryPromise=null;throw error;});
  }
  await scannerLibraryPromise;
}
function studentIdFromScan(raw){
  const value=String(raw||'').trim();
  if(/^[0-9]{7,12}$/.test(value))return value;
  const tagged=value.match(/^(?:STUDENT[_ -]?ID|ID)[:= ]\s*([0-9]{7,12})$/i);
  return tagged?tagged[1]:null;
}
async function onCameraScan(raw){
  if(!cameraAllowed()||camera.scanBusy||state.busy)return;
  const studentId=studentIdFromScan(raw);
  if(!studentId){
    scannerMessage('Code read, but it does not contain a 7–12 digit Student ID. Use a school ID QR/barcode.',true);
    return;
  }
  const time=Date.now();
  if(camera.failedId===studentId&&time<(camera.failedUntil||0))return;
  for(const [id,stamp] of camera.lastScans){
    if(time-stamp>8000)camera.lastScans.delete(id);
  }
  // A card held in front of the camera must not generate an accidental OUT.
  if(camera.lastScans.has(studentId)){
    // Refresh the timestamp while the same QR is still in view; do not turn IN into OUT.
    camera.lastScans.set(studentId,time);
    return;
  }
  camera.scanBusy=true;
  camera.lastScans.set(studentId,time);
  scannerMessage('ID read. Checking attendance securely…');
  try{
    const status=await recordAttendance(null,studentId);
    if(status==='SUCCESS'){
      scannerMessage('Attendance recorded. Scan the next student ID.');
    }else if(status==='QUEUED'){
      scannerMessage('Saved offline. It will upload when the connection returns. Scan the next student ID.');
    }else if(status==='DUPLICATE'){
      scannerMessage('This ID was already recorded recently. No duplicate attendance was added.');
    }else if(status==='COOLDOWN'){
      scannerMessage('Attendance is outside the permitted time or cooldown. See the result message.',true);
    }else{
      camera.lastScans.delete(studentId);camera.failedId=studentId;camera.failedUntil=Date.now()+2000;
      scannerMessage('Attendance was not recorded. Verify the ID or class and scan again.',true);
    }
  }catch(error){camera.lastScans.delete(studentId);camera.failedId=studentId;camera.failedUntil=Date.now()+2000;scannerMessage('Scan could not be processed. Check the connection and try again.',true);}
  finally{camera.scanBusy=false;}
}
function startCamera(force=false,automatic=false){
  if(!cameraAllowed()){
    if(camera.mode==='camera'){camera.resumePending=true;if(!document.hidden){scannerMessage('Complete sign-in and attendance check-in first. If maintenance is active, wait for it to end.',true);if(cameraRetry)cameraRetry.hidden=false;}}
    return Promise.resolve();
  }
  camera.resumePending=false;
  if(!force&&(camera.starting||camera.ready))return camera.task;
  if(!automatic)camera.recoveryCount=0;
  stopCamera();
  const generation=camera.generation;
  camera.starting=true;
  scannerMessage('Opening device camera…');
  camera.task=camera.task.catch(()=>{}).then(async()=>{
    const current=()=>generation===camera.generation&&cameraAllowed();
    try{
      if(!current())return;
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('Camera access is unsupported in this browser');
      await ensureBarcodeLibrary();
      if(!current())return;
      const formats=window.Html5QrcodeSupportedFormats||{};
      const supported=['QR_CODE','CODE_128','CODE_39','CODE_93','EAN_13','EAN_8','UPC_A','ITF'].map(key=>formats[key]).filter(value=>value!==undefined);
      const options=[camera.camId?{deviceId:{exact:camera.camId}}:{facingMode:'environment'},{facingMode:'user'}];
      let failure;
      for(let i=0;i<options.length;i++){
        if(!current())return;
        const reader=new window.Html5Qrcode('attendanceReader',{formatsToSupport:supported.length?supported:undefined,verbose:false});
        camera.scanner=reader;
        if(scannerPlaceholder)scannerPlaceholder.hidden=true;
        try{
          await reader.start(options[i],{fps:10},raw=>{if(current())void onCameraScan(raw);},()=>{});
          failure=null;
          if(i>0)camera.camId=null;
          break;
        }catch(error){
          failure=error;await releaseScanner();
          if(!/notfound|overconstrained|constraint|requested device|not found|no camera/i.test(String(error?.message||error)))throw error;
        }
      }
      if(failure)throw failure;
      if(!current()){await releaseScanner();return;}
      camera.ready=true;
      if(cameraRetry)cameraRetry.hidden=false;
      if(cameraSwitch)cameraSwitch.hidden=false;
      scannerMessage('Camera ready. Scan a classmate’s Student ID QR code or barcode.');
      monitorCamera(generation);
    }catch(error){
      await releaseScanner();
      if(!current())return;
      if(scannerPlaceholder)scannerPlaceholder.hidden=false;
      scannerMessage('Could not start camera: '+String(error?.message||error||'Camera unavailable')+'. Allow camera access, retry, or enter the ID manually.',true);
      if(cameraRetry)cameraRetry.hidden=false;
      if(cameraSwitch)cameraSwitch.hidden=false;
    }finally{if(generation===camera.generation)camera.starting=false;}
  });
  return camera.task;
}
camera.camId=null;
async function nextCamera(){
  const generation=camera.generation;
  if(!cameraAllowed())return;
  try{
    await ensureBarcodeLibrary();
    const list=await window.Html5Qrcode.getCameras();
    if(generation!==camera.generation||!cameraAllowed())return;
    const real=(list||[]).filter(c=>!/\b(ir|infrared|depth|virtual)\b/i.test(c.label||''));
    const devices=real.length?real:list||[];
    if(devices.length<2){scannerMessage('Only one usable camera was found. Try Restart Camera or manual entry.',true);return;}
    const currentId=document.querySelector('#attendanceReader video')?.srcObject?.getVideoTracks()?.[0]?.getSettings()?.deviceId||camera.camId;
    camera.camId=devices[(devices.findIndex(c=>c.id===currentId)+1)%devices.length].id;
    void startCamera(true);
  }catch{scannerMessage('Could not list cameras. Check camera permissions or enter the ID manually.',true);}
}
function monitorCamera(generation){
  clearInterval(camera.frameTimer);
  let previous=-1,stalled=0;
  camera.frameTimer=setInterval(()=>{
    if(generation!==camera.generation||!cameraAllowed())return;
    const v=document.querySelector('#attendanceReader video');
    const track=v?.srcObject?.getVideoTracks()?.[0];
    if(v&&v.readyState>=2&&v.videoWidth&&v.currentTime!==previous&&track?.readyState!=='ended'){
      previous=v.currentTime;stalled=0;return;
    }
    if(++stalled<3&&track?.readyState!=='ended')return;
    clearInterval(camera.frameTimer);camera.frameTimer=null;
    if(camera.recoveryCount<1){camera.recoveryCount++;void startCamera(true,true);}
    else{stopCamera();scannerMessage('Camera stopped responding. Tap Restart Camera or use manual entry.',true);if(cameraRetry)cameraRetry.hidden=false;if(cameraSwitch)cameraSwitch.hidden=false;}
  },2500);
}
window.addEventListener('kiosk:switchcam',()=>void nextCamera());
cameraSwitch?.addEventListener('click',()=>void nextCamera());
function resumeCameraIfNeeded(){
  if(camera.resumePending&&cameraAllowed()&&!camera.ready&&!camera.starting)void startCamera();
}
function selectAttendanceMethod(method){
  const next=method==='camera'?'camera':'manual';
  if(camera.mode===next && next==='manual')return;
  camera.mode=next;
  const manual=next==='manual';
  $('#manualAttendancePanel').hidden=!manual;
  $('#cameraAttendancePanel').hidden=manual;
  $('#manualMethodButton').classList.toggle('selected',manual);
  $('#cameraMethodButton').classList.toggle('selected',!manual);
  $('#manualMethodButton').setAttribute('aria-selected',String(manual));
  $('#cameraMethodButton').setAttribute('aria-selected',String(!manual));
  confirmation.replaceChildren();
  if(manual){
    camera.resumePending=false;stopCamera();
    scannerMessage('Camera stopped. Manual entry is ready.');
    studentInput.focus();
  }else{
    void startCamera();
  }
}
$('#manualMethodButton').addEventListener('click',()=>selectAttendanceMethod('manual'));
$('#cameraMethodButton').addEventListener('click',()=>selectAttendanceMethod('camera'));
cameraRetry.addEventListener('click',()=>{if(camera.mode==='camera')void startCamera(true);});

const clockFormatter=new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const dateFormatter=new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',weekday:'short',month:'short',day:'numeric',year:'numeric'});
function formatTime(value) {return clockFormatter.format(new Date(value));}
function phDay(value=new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(value);
  const fields = Object.fromEntries(parts.filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
  return fields.year+'-'+fields.month+'-'+fields.day;
}
function updateClock() {
  const date=new Date();
  $('#clockTime').textContent=formatTime(date);
  const dateLabel=dateFormatter.format(date)+' · PHT';
  if($('#clockDate').textContent!==dateLabel)$('#clockDate').textContent=dateLabel;
  if(window.lscKiosk?.isOn())window.lscKiosk.tick({ready:state.demo||state.authorized,demo:state.demo,label:state.operatorRole==='class_mayor'?'Class Mayor':state.operatorRole==='attendance_volunteer'?'Volunteer':state.operatorRole==='official'?'LSC Official':'Station ready',offline:!navigator.onLine,queued:getQueue().length});
}
function formatAttendanceTime(value){
  const m=/^(\d{2}):(\d{2})$/.exec(String(value||''));
  if(!m)return '';
  const hour=Number(m[1]);return (hour%12||12)+':'+m[2]+' '+(hour<12?'AM':'PM');
}
function updateStation() {
  if(state.demo) {
    stationLabel.textContent='Demo terminal active';
    stationDetail.textContent='Simulated attendance only. No data is being sent to Supabase.';
  } else if(state.authorized) {
    stationLabel.textContent='Attendance station ready';
    stationDetail.textContent=(state.operatorRole==='class_mayor'?'Class Mayor · your assigned class only':state.operatorRole==='attendance_volunteer'?'Approved Volunteer · '+(state.operatorScope==='whole_school'?'whole-school station':'assigned section only'):'LSC Official · whole-school access')+'\nRecorded by: '+state.operatorEmail+(state.operatorClass?'\nAssigned class: '+state.operatorClass:'')+(state.operatorExpires?'\nAuthorized until: '+new Date(state.operatorExpires).toLocaleString('en-PH',{timeZone:'Asia/Manila',dateStyle:'medium',timeStyle:'short'}):'');
    stationDetail.style.whiteSpace='pre-line';
  } else {
    stationLabel.textContent='LSC account sign-in required';
    stationDetail.textContent='An LSC Official, Class Mayor, or approved attendance volunteer must sign in on this browser before live entries can be recorded.';
  }
  if(state.maintenance&&!state.demo&&state.authorized){stationLabel.textContent='Maintenance Mode';stationDetail.textContent='Attendance recording is temporarily paused.';}
  stationDot.classList.toggle('ok',state.demo||(state.authorized&&!state.maintenance));
  const sessionLocked=!state.demo&&state.operatorRole==='class_mayor'&&!['ACTIVE','DISABLED','SKIPPED'].includes(state.mayorSession);
  recordButton.disabled=state.busy||state.endingSession||sessionLocked||(!state.demo&&(!state.authorized||state.maintenance));
  if(signOutButton){
    const mayor=state.operatorRole==='class_mayor';
    signOutButton.textContent=state.endingSession?'Signing out…':mayor?'Sign Out with Time OUT':'Sign out attendance station';
    signOutButton.disabled=state.endingSession||state.busy;
    const opens=formatAttendanceTime(state.timeOutOpensAt),closes=formatAttendanceTime(state.timeOutClosesAt);
    if(mayor&&state.authorized&&!state.demo&&!state.maintenance&&state.mayorSession==='ACTIVE'){
      stationDetail.textContent+='\nSign Out with Time OUT'+(opens||closes?': '+(opens&&closes?opens+' – '+closes:opens?'from '+opens:'until '+closes)+' PHT':': records your actual sign-out time.');
    }
  }
  studentInput.disabled=!state.demo&&state.maintenance;
  demoButton.textContent=state.demo?'Exit Demo Mode':'Try Demo Mode';
  activationNotice.hidden=state.demo||(state.authorized&&!state.maintenance);
  if(signOutButton)signOutButton.hidden=state.demo||!state.authorized;
  activationNotice.innerHTML=state.maintenance&&state.authorized&&!state.demo?'<strong>System maintenance in progress.</strong> Time IN and Time OUT are temporarily unavailable.':'<strong>Attendance terminal is locked.</strong> Sign in as a <a href="./login.html">Class Mayor or LSC Official</a> using this browser. Only supervised stations can record real attendance.';
}

// ===== Offline queue: scans made while the connection is down are kept on this device and synced later =====
const QUEUE_KEY='lsc_offline_queue_v1',FAILED_KEY='lsc_offline_failed_v1',AUTH_KEY='lsc_offline_auth_v1';
const readJSON=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const writeJSON=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
function isNetworkError(e){
  if(!e)return false;
  const m=String(e.message||e);
  return e.name==='AuthRetryableFetchError'||e.status===0||/failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(m);
}
const getQueue=()=>readJSON(QUEUE_KEY,[]);
const setQueue=q=>{writeJSON(QUEUE_KEY,q);renderSyncBar();};
const syncBar=document.createElement('div');
syncBar.id='syncBar';syncBar.setAttribute('role','status');syncBar.hidden=true;
syncBar.style.cssText='max-width:460px;margin:14px auto 0;border-radius:12px;padding:12px 16px;font-size:12px;line-height:1.6;text-align:left;border:1px solid #f4dfb2;background:#fff7e8;color:#9a6b22';
activationNotice.parentNode.insertBefore(syncBar,activationNotice.nextSibling);
let syncing=false;
function renderSyncBar(){
  const q=getQueue(),failed=readJSON(FAILED_KEY,[]),offline=!navigator.onLine;
  if(!q.length&&!failed.length&&!offline){syncBar.hidden=true;return;}
  syncBar.hidden=false;syncBar.replaceChildren();
  const line=(t,b)=>{const d=document.createElement('div');if(b)d.style.fontWeight='800';d.textContent=t;syncBar.append(d);};
  if(offline)line('⚠ No connection — scanning still works.',true);
  if(q.length)line((syncing?'Syncing ':'')+q.length+' scan'+(q.length===1?'':'s')+' saved on this device'+(offline?' · will upload when you are back online.':syncing?'…':' · uploading shortly.'));
  if(failed.length){
    line(failed.length+' scan'+(failed.length===1?'':'s')+' could not be recorded:',true);
    failed.slice(-5).forEach(f=>line('• '+f.student_id+' at '+formatTime(f.at)+' — '+f.reason));
    const btn=document.createElement('button');btn.type='button';btn.textContent='Dismiss';btn.style.cssText='margin-top:6px;border:1px solid #e0c98f;background:#fff;border-radius:8px;padding:5px 10px;font-weight:700';
    btn.onclick=()=>{writeJSON(FAILED_KEY,[]);renderSyncBar();};syncBar.append(btn);
  }
}
function queueScan(id){
  const q=getQueue(),now=Date.now();
  const recent=q.filter(x=>x.student_id===id).at(-1);
  if(recent&&now-new Date(recent.at).getTime()<45000)return {status:'DUPLICATE_QUEUED',at:recent.at};
  const key=(crypto.randomUUID?crypto.randomUUID():String(now)+Math.random().toString(16).slice(2))+'';
  const at=new Date(now).toISOString();
  q.push({key,student_id:id,at});setQueue(q);
  return {status:'QUEUED',at};
}
async function flushQueue(){
  if(syncing||state.demo||!state.authorized||state.maintenance||!navigator.onLine)return;
  let q=getQueue();if(!q.length)return;
  syncing=true;renderSyncBar();
  try{
    while(q.length){
      const item=q[0];
      const {data,error}=await client.rpc('lsc_record_attendance_offline',{p_student_id:item.student_id,p_scanned_at:item.at,p_key:item.key});
      if(error){
        if(isNetworkError(error))break;
        if(/attendance paused for maintenance/i.test(error.message||'')){state.maintenance=true;updateStation();break;}
        const failed=readJSON(FAILED_KEY,[]);failed.push({student_id:item.student_id,at:item.at,reason:error.message||'Rejected'});writeJSON(FAILED_KEY,failed);
      }
      else if(data?.status==='TOO_EARLY'||data?.status==='TOO_LATE'){const failed=readJSON(FAILED_KEY,[]);failed.push({student_id:item.student_id,at:item.at,reason:(data.action==='IN'?'Time IN ':'Time OUT ')+(data.status==='TOO_EARLY'?'not open yet':'already closed')});writeJSON(FAILED_KEY,failed);}
      else if(data?.status==='COOLDOWN'){const failed=readJSON(FAILED_KEY,[]);failed.push({student_id:item.student_id,at:item.at,reason:'Too early for Time OUT (cooldown)'});writeJSON(FAILED_KEY,failed);}
      q=q.slice(1);setQueue(q);
    }
  }finally{syncing=false;renderSyncBar();}
}
window.addEventListener('online',()=>{renderSyncBar();checkAuthorization().then(flushQueue);});
window.addEventListener('offline',renderSyncBar);
setInterval(()=>{if(getQueue().length&&navigator.onLine)flushQueue();},15000);
let authorizationTask=null;
function checkAuthorization(){
  if(authorizationTask)return authorizationTask;
  authorizationTask=checkAuthorizationOnce().finally(()=>{authorizationTask=null;});
  return authorizationTask;
}
async function checkAuthorizationOnce() {
  if(state.demo||state.endingSession)return;
  const prev={authorized:state.authorized,operatorEmail:state.operatorEmail,operatorRole:state.operatorRole,operatorClass:state.operatorClass,operatorScope:state.operatorScope,operatorExpires:state.operatorExpires};
  let offlineFail=false;
  try {
    if(!navigator.onLine)throw Object.assign(new Error('Failed to fetch'),{status:0});
    const {data:{user},error}=await client.auth.getUser();
    if(error&&isNetworkError(error))throw error;
    if(error||!user){
      state.authorized=false;state.operatorEmail='';state.operatorRole='';state.operatorClass='';state.operatorScope='';state.operatorExpires='';
      photoBlobs.clear();window.lscKiosk?.clearPhotos?.();
      state.mayorSession=null;
      updateStation();
      if(camera.mode==='camera'){
        stopCamera();
        scannerMessage('Session expired or missing. Sign in as an authorized attendance operator.',true);
      }
      return;
    }
    const {data:access,error:accessError}=await client.rpc('lsc_attendance_access');
    if(accessError&&isNetworkError(accessError))throw accessError;
    state.authorized=!accessError&&access?.authorized===true &&
      ['official','class_mayor','attendance_volunteer'].includes(access.role);
    if(state.authorized){
      state.operatorEmail=user.email||access.email||'';
      state.operatorRole=access.role;
      state.operatorScope=access.scope||'';
      state.operatorClass=access.class_label||'';
      state.operatorExpires=access.expires_at||'';
      writeJSON(AUTH_KEY,{uid:user.id,email:state.operatorEmail,role:state.operatorRole,scope:state.operatorScope,cls:state.operatorClass,exp:state.operatorExpires});
    }else{state.operatorEmail='';state.operatorRole='';state.operatorClass='';state.operatorScope='';state.operatorExpires='';state.mayorSession=null;try{localStorage.removeItem(AUTH_KEY)}catch{}}
  }catch(error) {
    if(isNetworkError(error)){
      offlineFail=true;
      // Stay usable offline: keep the last verified authorization (the database re-checks everything when scans sync).
      if(prev.authorized)Object.assign(state,prev);
      else{
        const cached=readJSON(AUTH_KEY,null);
        const {data:{session}}=await client.auth.getSession().catch(()=>({data:{session:null}}));
        const stillValid=cached&&(!cached.exp||new Date(cached.exp)>new Date());
        if(cached&&session?.user?.id===cached.uid&&stillValid){
          state.authorized=true;state.operatorEmail=cached.email;state.operatorRole=cached.role;state.operatorScope=cached.scope;state.operatorClass=cached.cls;state.operatorExpires=cached.exp;
        }
      }
    }else console.warn('LSC station authorization failed:',error?.message||'unknown error');
  }
  renderSyncBar();
  updateStation();
  if(!state.authorized&&!offlineFail&&camera.mode==='camera'&&!state.demo&&camera.scanner){
    stopCamera();
    scannerMessage('Your attendance session is no longer authorized. Sign in again.',true);
  }
  if(state.authorized&&state.operatorRole==='class_mayor'&&!state.endingSession)await selfieGate();
  resumeCameraIfNeeded();
}
// ===== Last 5 scans (shown under the result so a wrong scan can be spotted later) =====
const RECENT_KEY='lsc_recent_scans_v1';
let recentScans=(()=>{try{const a=JSON.parse(sessionStorage.getItem(RECENT_KEY));return Array.isArray(a)?a.slice(0,5):[]}catch{return []}})();
const recentBox=document.createElement('div');
recentBox.id='recentScans';recentBox.hidden=true;
confirmation.parentNode.insertBefore(recentBox,confirmation.nextSibling);
const RK={in:['TIME IN','in'],out:['TIME OUT','out'],dup:['ALREADY SCANNED','dup'],queued:['SAVED OFFLINE','queued'],err:['NOT RECORDED','err']};
function renderRecent(){
  recentBox.replaceChildren();recentBox.hidden=!recentScans.length;
  if(!recentScans.length)return;
  const h=document.createElement('div');h.className='recent-title';h.textContent='LAST '+recentScans.length+' SCAN'+(recentScans.length===1?'':'S');
  recentBox.append(h);
  recentScans.forEach(x=>{
    const row=document.createElement('div');row.className='recent-row '+(RK[x.kind]?.[1]||'');
    const tag=document.createElement('span');tag.className='recent-tag';tag.textContent=RK[x.kind]?.[0]||'';
    const who=document.createElement('span');who.className='recent-who';
    const n=document.createElement('b');n.textContent=x.name||'';
    const m=document.createElement('small');m.textContent=[x.sub,x.id].filter(Boolean).join(' · ');
    who.append(n,m);
    const t=document.createElement('time');t.textContent=x.time||'';
    row.append(tag,who,t);recentBox.append(row);
  });
}
function pushRecent(o){
  recentScans.unshift({kind:o.kind,name:o.name||'',sub:o.sub||'',id:o.id||'',time:o.time||''});
  recentScans=recentScans.slice(0,5);
  try{sessionStorage.setItem(RECENT_KEY,JSON.stringify(recentScans))}catch{}
  renderRecent();
}
renderRecent();
function appendMessage(type,title,lines) {
  if(state.resetTimer)clearTimeout(state.resetTimer);
  releaseArrivalPhotoUrl();
  confirmation.replaceChildren();
  const card=document.createElement('div');
  card.className='result'+(type==='OUT'?' out':type==='ERROR'?' err':'');
  const small=document.createElement('div');
  small.className='eyebrow';
  small.style.marginBottom='8px';
  small.style.color='inherit';
  small.textContent=type==='ERROR'?'NOT RECORDED':type==='QUEUED'?'SAVED OFFLINE — NOT YET UPLOADED':type==='DUPLICATE'?'DUPLICATE ENTRY — NO NEW RECORD':'ATTENDANCE RECORDED'+(state.demo?' — DEMO':'');
  const heading=document.createElement('div');
  heading.className='result-title';
  heading.textContent=title;
  const metadata=document.createElement('div');
  metadata.className='result-meta';
  metadata.textContent=lines.join('\n');
  metadata.style.whiteSpace='pre-line';
  card.append(small,heading,metadata);
  confirmation.append(card);revealResult();
  {
    const kind=type==='ERROR'?'err':type==='QUEUED'?'queued':type==='DUPLICATE'?'dup':'out';
    const named=kind==='out'||kind==='dup';
    const sig={kind,name:named?String(lines[0]||title).split(' · ')[0]:title,
      sub:named?String(lines[1]||'').trim():'',time:named?String(lines[2]||'').split(' · ')[0]:'',
      note:named?(kind==='dup'?'No new record was added.':''):lines[0]||'',id:named?String(lines[0]||'').split(' · ')[1]:null};
    window.lscKiosk?.isOn()&&window.lscKiosk.signal(sig);
    pushRecent(kind==='queued'?{...sig,name:String(lines[0]||'Saved offline'),time:formatTime(Date.now())}:kind==='err'?{...sig,name:title,sub:lines[0]||''}:sig);
  }
  if(state.resetTimer)clearTimeout(state.resetTimer);
  if(type!=='ERROR')state.resetTimer=setTimeout(()=>{
    confirmation.replaceChildren();
    if(camera.mode==='manual')studentInput.focus();
  },8000);
}
let activeArrivalPhotoUrl=null;
function releaseArrivalPhotoUrl() {
  if(activeArrivalPhotoUrl){URL.revokeObjectURL(activeArrivalPhotoUrl);activeArrivalPhotoUrl=null;}
}
const photoBlobs=new Map(); // id -> {p:Promise<Blob|null>, t:ms}; lets the photo download run while the attendance RPC is still saving
function fetchPhotoBlob(id){
  const hit=photoBlobs.get(id);
  if(hit&&Date.now()-hit.t<1800000){photoBlobs.delete(id);photoBlobs.set(id,hit);return hit.p;}
  const p=(async()=>{
    try{
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError||!session?.access_token)return null;
      const response=await fetch(SUPABASE_URL+'/functions/v1/lsc-student-photo',{
        method:'POST',
        headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({student_id:id}),cache:'no-store'
      });
      if(!response.ok)return null;
      const blob=await response.blob();
      if(!/^image\/(jpeg|png|webp)$/.test(blob.type)||!blob.size||blob.size>5*1024*1024)return null;
      return blob;
    }catch(error){console.warn('Student photo unavailable; showing placeholder.');return null;}
  })();
  photoBlobs.set(id,{p,t:Date.now()});
  p.then(b=>{const entry=photoBlobs.get(id);if(entry?.p===p&&!b){entry.t=Date.now()-1740000;}});
  while(photoBlobs.size>32){photoBlobs.delete(photoBlobs.keys().next().value);}
  return p;
}

async function loadStudentPhotoUrl(studentId) {
  const id=String(studentId||'').trim();
  if(!/^[0-9]{7,12}$/.test(id)||state.demo)return null;
  const blob=await fetchPhotoBlob(id);
  return blob?URL.createObjectURL(blob):null;
}
function attachArrivalPhoto(card,url,studentName) {
  if(!card?.isConnected||!url){if(url)URL.revokeObjectURL(url);return;}
  releaseArrivalPhotoUrl();activeArrivalPhotoUrl=url;
  const frame=card.querySelector('.arrival-photo');
  const placeholder=card.querySelector('.arrival-photo-placeholder');
  if(!frame||!placeholder)return;
  const image=document.createElement('img');
  image.className='arrival-photo-image';
  image.alt=(studentName||'Student')+' photo';
  image.decoding='async';
  image.addEventListener('load',()=>{
    if(!card.isConnected)return;
    placeholder.hidden=true;
    frame.classList.add('has-photo');
  },{once:true});
  image.addEventListener('error',()=>{image.remove();if(activeArrivalPhotoUrl===url)releaseArrivalPhotoUrl();},{once:true});
  image.src=url;
  frame.append(image);
}
function appendArrivalCard(result,studentId) {
  if(state.resetTimer)clearTimeout(state.resetTimer);
  releaseArrivalPhotoUrl();
  confirmation.replaceChildren();
  const card=document.createElement('div');
  card.className='result arrival-result';
  const eyebrow=document.createElement('div');
  eyebrow.className='eyebrow arrival-eyebrow';
  eyebrow.textContent='ATTENDANCE RECORDED'+(state.demo?' — DEMO':'');
  const layout=document.createElement('div');
  layout.className='arrival-layout';
  const frame=document.createElement('div');
  frame.className='arrival-photo';
  const placeholder=document.createElement('div');
  placeholder.className='arrival-photo-placeholder';
  const placeholderIcon=document.createElement('span');
  placeholderIcon.className='arrival-placeholder-icon';
  placeholderIcon.setAttribute('aria-hidden','true');
  placeholderIcon.textContent='👤';
  const placeholderText=document.createElement('span');
  placeholderText.textContent='No photo';
  placeholder.append(placeholderIcon,placeholderText);
  frame.append(placeholder);
  const details=document.createElement('div');
  details.className='arrival-details';
  const title=document.createElement('h3');
  title.className='arrival-name';
  title.textContent=result.full_name||'Student';
  const section=document.createElement('p');
  section.className='arrival-section';
  const sectionName=[result.grade_level?'Grade '+result.grade_level:'',result.section||''].filter(Boolean).join(' · ');
  section.textContent=sectionName||'Section not provided';
  const timeLabel=document.createElement('div');
  timeLabel.className='arrival-time-label';
  timeLabel.textContent='TIME IN';
  const time=document.createElement('time');
  time.className='arrival-time';
  time.dateTime=result.recorded_at||'';
  time.textContent=formatTime(result.recorded_at)+' PHT';
  const studentCode=document.createElement('div');
  studentCode.className='arrival-student-id';
  studentCode.textContent='Student ID · '+(result.student_id||studentId);
  const operator=document.createElement('div');
  operator.className='arrival-operator';
  operator.textContent='Recorded by · '+(result.recorded_by_email||state.operatorEmail||'Demo Mode');
  details.append(title,section,timeLabel,time,studentCode,operator);
  layout.append(frame,details);
  card.append(eyebrow,layout);
  confirmation.append(card);revealResult();
  {const sig={kind:'in',id:result.student_id||studentId,name:result.full_name||'Student',sub:sectionName||'',time:formatTime(result.recorded_at)};window.lscKiosk?.signal(sig);pushRecent(sig);}
  if(state.resetTimer)clearTimeout(state.resetTimer);
  state.resetTimer=setTimeout(()=>{
    if(card.isConnected)confirmation.replaceChildren();
    releaseArrivalPhotoUrl();state.resetTimer=null;
    if(camera.mode==='manual')studentInput.focus();
  },6500);
  return card;
}
function simulate(studentId) {
  const student=demoRoster.find(s=>s.student_id===studentId);
  if(!student)throw new Error('Not a registered demo ID. Try 2023107337.');
  const previous=state.demoLogs.filter(l=>l.student_id===studentId&&l.day===phDay()).at(-1);
  const now=new Date();
  if(previous&&now-new Date(previous.recorded_at)<45000){
    return {...student,status:'DUPLICATE',event_type:previous.event_type,recorded_at:previous.recorded_at};
  }
  const event_type=previous?.event_type==='IN'?'OUT':'IN';
  const recorded_at=now.toISOString();
  state.demoLogs.push({student_id:studentId,event_type,day:phDay(now),recorded_at});
  return {...student,status:'SUCCESS',event_type,recorded_at,recorded_by_email:'Demo Mode',recorded_by_role:'demo'};
}
async function recordAttendance(event=null,scannedId=null) {
  if(event)event.preventDefault();
  if(state.busy||state.endingSession)return false;
  if(!state.demo&&state.operatorRole==='class_mayor'&&!['ACTIVE','DISABLED','SKIPPED'].includes(state.mayorSession)){appendMessage('ERROR','Attendance session not ready',['Complete your session check-in first.']);return false;}
  if(state.maintenance&&!state.demo){appendMessage('ERROR','Maintenance Mode',['Attendance recording is temporarily paused. No record was created.']);return false;}
  const id=String(scannedId??studentInput.value).trim();
  if(!/^[0-9]{7,12}$/.test(id)){
    appendMessage('ERROR','Invalid Student ID',['Please enter a numeric ID containing 7–12 digits.']);return false;
  }
  if(!state.demo&&!state.authorized){
    appendMessage('ERROR','Station not activated',['Sign in with your approved LSC or Volunteer Attendance account on this device.']);return false;
  }
  state.busy=true;updateStation();
  recordButton.textContent='Saving attendance…';
  try {
    let result;
    if(state.demo){
      result=simulate(id);
    } else {
      let queued=null;
      if(!navigator.onLine)queued=queueScan(id);
      else{
        const {data,error}=await client.rpc('lsc_record_attendance',{p_student_id:id});
        if(error&&isNetworkError(error))queued=queueScan(id);
        else if(error)throw error;
        else{result=data;void flushQueue();}
      }
      if(queued){
        const dup=queued.status==='DUPLICATE_QUEUED';
        appendMessage(dup?'DUPLICATE':'QUEUED',dup?'Already saved':'Saved offline',[
          'Student ID · '+id,
          formatTime(queued.at)+' · Philippine Standard Time',
          dup?'Scanned a moment ago. No extra entry was saved.':'No connection. This scan is kept on this device and uploads automatically when the internet is back.',
          'IN or OUT is decided when it syncs.'
        ]);
        studentInput.value='';
        return dup?'DUPLICATE':'QUEUED';
      }
    }
    const status=result.status||'SUCCESS';
    if(status==='TOO_EARLY'||status==='TOO_LATE'){
      const f12=v=>{const [hh,mm]=String(v||'').split(':').map(Number);return isNaN(hh)?'the set time':((hh%12)||12)+':'+String(mm).padStart(2,'0')+' '+(hh>=12?'PM':'AM');};
      const act=result.action==='IN'?'Time IN':'Time OUT';
      const early=status==='TOO_EARLY';
      appendMessage('ERROR',early?act+' is not open yet':act+' is closed',[
        (result.full_name||'Student')+' · '+(result.student_id||id),
        ((result.grade_level||'')+' '+(result.section||'')).trim(),
        early?act+' opens at '+f12(result.opens_at)+'.':act+' closed at '+f12(result.closes_at)+'.',
        'No attendance record was created.'
      ]);
      studentInput.value='';
      return 'COOLDOWN';
    }
    if(status==='COOLDOWN'){
      const t=v=>new Date(v).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit'});
      appendMessage('ERROR','Too early for Time OUT',[
        (result.full_name||'Student')+' · '+(result.student_id||id),
        ((result.grade_level||'')+' '+(result.section||'')).trim(),
        'Time IN was at '+t(result.last_in_at)+'. Time OUT opens at '+t(result.available_at)+' ('+result.minutes_left+' min left).',
        'No attendance record was created.'
      ]);
      studentInput.value='';
      return 'COOLDOWN';
    }
    if(status==='SUCCESS'&&result.event_type==='IN'){
      const arrivalCard=appendArrivalCard(result,id);
      void loadStudentPhotoUrl(result.student_id||id).then(url=>{
        if(url){attachArrivalPhoto(arrivalCard,url,result.full_name);window.lscKiosk?.photo(url,result.student_id||id);}
      });
    }else{
      if(window.lscKiosk?.isOn()&&!window.lscKiosk.cachedPhoto(result.student_id||id)){
        void loadStudentPhotoUrl(result.student_id||id).then(url=>{if(url)window.lscKiosk.photo(url,result.student_id||id,true);});
      }
      appendMessage(status==='DUPLICATE'?'DUPLICATE':result.event_type,
        result.complete?'Already done today':(status==='DUPLICATE'?'Previous ':'Time ')+result.event_type,
        [
          (result.full_name||'Student')+' · '+(result.student_id||id),
          (result.grade_level||'')+' '+(result.section||''),
          formatTime(result.recorded_at)+' · Philippine Standard Time',
          'Recorded by: '+(result.recorded_by_email||state.operatorEmail||'Unknown operator')+
             (result.recorded_by_role==='class_mayor'?' (Class Mayor)':result.recorded_by_role==='official'?' (LSC Official)':result.recorded_by_role==='attendance_volunteer'?' (Approved Volunteer)':''),
          ...(result.complete?['Time IN and Time OUT are both recorded. No more records for today.']:status==='DUPLICATE'?['No extra attendance record was created.']:[])
        ]
      );
    }
    studentInput.value='';
    return status;
  }catch(e){
    if(/attendance paused for maintenance/i.test(e.message||'')){state.maintenance=true;appendMessage('ERROR','Maintenance Mode',['Attendance recording is temporarily paused. No record was created.']);}
    else appendMessage('ERROR','Unable to record attendance',[e.message||'Please contact the station operator.']);
    if(e.code==='42501'&&!state.demo)await checkAuthorization();
    return false;
  }finally{
    state.busy=false;recordButton.textContent='Record Attendance →';updateStation();
    if(camera.mode==='manual')studentInput.focus();
  }
}
$('#studentForm').addEventListener('submit',recordAttendance);
$('#keypad').addEventListener('click',event=>{
  const key=event.target.closest('[data-key]')?.dataset.key;
  if(!key)return;
  if(key==='Clear')studentInput.value='';
  else if(key==='Back')studentInput.value=studentInput.value.slice(0,-1);
  else studentInput.value=(studentInput.value+key).slice(0,12);
  studentInput.focus();
});
studentInput.addEventListener('input',()=>{
  studentInput.value=studentInput.value.replace(/\D/g,'').slice(0,12);
});
demoButton.addEventListener('click',async()=>{
  if(camera.mode==='camera')selectAttendanceMethod('manual');
  if(state.demo){
    state.demo=false;state.demoLogs=[];confirmation.replaceChildren();
    if(state.resetTimer)clearTimeout(state.resetTimer);
    releaseArrivalPhotoUrl();
    await checkAuthorization();
  }else{
    state.demo=true;state.demoLogs=[];confirmation.replaceChildren();
    if(state.resetTimer)clearTimeout(state.resetTimer);
    releaseArrivalPhotoUrl();
    updateStation();
  }
  studentInput.focus();
});
if(signOutButton)signOutButton.addEventListener('click',async()=>{
  if(state.busy||state.endingSession)return;
  const mayor=state.operatorRole==='class_mayor';
  if(!window.confirm(mayor?(state.mayorSession==='ACTIVE'?'Sign Out with Time OUT? Your own attendance Time OUT will be recorded using the server clock, then your account will be signed out. Your classmates’ records will not change.':'Sign out of this attendance station? Time OUT will be recorded only if you have an active attendance session.'): 'Sign out of this supervised attendance station?'))return;
  state.endingSession=true;updateStation();
  if(mayor){
    try{await flushQueue();if(getQueue().length)throw new Error('Pending scans must sync before signing out.');const {data,error}=await client.rpc('lsc_mayor_attendance_session',{p_action:'end'});if(error)throw error;state.mayorSession='CLOSED';}
    catch(e){state.endingSession=false;updateStation();appendMessage('ERROR','Sign Out with Time OUT unavailable',[(e.message||'Please retry.').replace(/\b(\d{2}:\d{2})\b/g,t=>formatAttendanceTime(t)||t),'Your attendance session has not been signed out.']);return;}
  }
  selectAttendanceMethod('manual');
  if(state.resetTimer)clearTimeout(state.resetTimer);
  releaseArrivalPhotoUrl();
  const {error}=await client.auth.signOut();
  if(error){state.endingSession=false;updateStation();appendMessage('ERROR','Sign-out unavailable',[error.message]);return}
  photoBlobs.clear();window.lscKiosk?.clearPhotos?.();
  state.mayorSession=null;state.endingSession=false;try{sessionStorage.removeItem(SELFIE_DAY_KEY);localStorage.removeItem(AUTH_KEY)}catch{}
  confirmation.replaceChildren();
  studentInput.value='';
  await checkAuthorization();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&camera.mode==='camera'){
    camera.resumePending=true;stopCamera();
    scannerMessage('Camera paused while the page was in the background.');
    if(cameraRetry)cameraRetry.hidden=false;
  }else if(!document.hidden){if(state.demo)resumeCameraIfNeeded();else void checkAuthorization();}
});
window.addEventListener('pagehide',()=>{camera.resumePending=camera.mode==='camera';stopCamera();});
window.addEventListener('pageshow',e=>{if(e.persisted){if(state.demo)resumeCameraIfNeeded();else void checkAuthorization();}});

// ===== Class mayor selfie check-in (once per day, when enabled by the LSC) =====
const SELFIE_DAY_KEY='lsc_selfie_day',SELFIE_Q_KEY='lsc_selfie_queue';
const phtDay=()=>new Date(Date.now()+8*3600e3).toISOString().slice(0,10);
function expireSelfieQueue(){try{const q=readJSON(SELFIE_Q_KEY,null);if(q&&q.day!==phtDay())localStorage.removeItem(SELFIE_Q_KEY);}catch{}}
expireSelfieQueue();setInterval(expireSelfieQueue,15000);window.addEventListener('pageshow',expireSelfieQueue);
let selfieBusy=false;
async function beginMayorSession(){
 if(state.demo||!state.authorized||state.operatorRole!=='class_mayor'||state.endingSession||state.mayorSession==='CLOSED'||!navigator.onLine)return;
 try{const {data,error}=await client.rpc('lsc_mayor_attendance_session',{p_action:'start'});if(error)throw error;state.mayorSession=data.status;updateStation();}
 catch(e){state.mayorSession=null;appendMessage('ERROR','Attendance session unavailable',[e.message||'Please contact an LSC Official.']);updateStation();}
}
async function flushSelfieQueue(){
  const q=readJSON(SELFIE_Q_KEY,null);if(!q)return;
  if(q.day!==phtDay()||q.email!==state.operatorEmail||!q.image){localStorage.removeItem(SELFIE_Q_KEY);return;}
  try{const {error}=await client.rpc('lsc_submit_selfie',{p_image:q.image||null,p_reason:q.reason||null,p_auto:false});
    if(!error||!isNetworkError(error))localStorage.removeItem(SELFIE_Q_KEY);}catch{}
}
async function selfieGate(){
  if(selfieBusy||state.demo)return;
  try{if(sessionStorage.getItem(SELFIE_DAY_KEY)===phtDay()+':'+state.operatorEmail){await flushSelfieQueue();await beginMayorSession();return;}}catch{}
  selfieBusy=true;
  // Fail closed: if the server cannot be reached, fall back to the last known "required" answer.
  let required=false;
  try{required=localStorage.getItem('lsc_selfie_req')==='1'}catch{}
  if(navigator.onLine){
    try{
      const {data,error}=await client.rpc('lsc_selfie_needed');
      if(!error){required=data===true;try{localStorage.setItem('lsc_selfie_req',required?'1':'0')}catch{}}
    }catch{}
  }
  if(!required){await beginMayorSession();selfieBusy=false;return;}
  const wasCam=camera.mode==='camera';
  await stopCamera();
  if(!document.getElementById('sgStyle')){
    const st=document.createElement('style');st.id='sgStyle';
    st.textContent=`
#selfieGate{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;font-family:Poppins,system-ui,sans-serif;color:#172a47;background:radial-gradient(900px 600px at 15% 0%,#cfe0ff 0,transparent 60%),radial-gradient(800px 600px at 100% 100%,#d9f3ec 0,transparent 55%),#e9f0fa}
#selfieGate .sg-card{width:min(100%,400px);background:rgba(255,255,255,.78);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.85);border-radius:28px;box-shadow:0 24px 70px rgba(36,66,117,.18);padding:22px 20px 20px;text-align:center}
#selfieGate .sg-brand{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:6px}
#selfieGate .sg-brand img{width:38px;height:38px;object-fit:contain}
#selfieGate .sg-brand b{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#315ec8}
#selfieGate h2{margin:6px 0 2px;font-size:22px;line-height:1.2}
#selfieGate .sg-who{display:inline-block;margin:6px 0 2px;padding:4px 12px;border-radius:99px;background:#e6edfb;color:#193a68;font-size:12.5px;font-weight:600}
#selfieGate .sg-sub{margin:8px 0 14px;font-size:13px;color:#62728f}
#selfieGate .sg-frame{position:relative;width:min(72vw,270px);aspect-ratio:1;margin:0 auto 14px;border-radius:50%;padding:6px;background:conic-gradient(from 200deg,#315ec8,#12a37f,#315ec8);box-shadow:0 10px 30px rgba(49,94,200,.28)}
#selfieGate .sg-frame>video,#selfieGate .sg-frame>img{width:100%;height:100%;object-fit:cover;border-radius:50%;background:#0d1b33;display:block}
#selfieGate video{transform:scaleX(-1)}
#selfieGate .sg-count{position:absolute;inset:6px;border-radius:50%;display:none;align-items:center;justify-content:center;font-size:84px;font-weight:700;color:#fff;background:rgba(13,27,51,.45)}
#selfieGate .sg-flash{position:absolute;inset:6px;border-radius:50%;background:#fff;opacity:0;pointer-events:none}
#selfieGate .sg-flash.on{animation:sgf .35s ease-out}
@keyframes sgf{0%{opacity:.95}100%{opacity:0}}
#selfieGate .sg-tips{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:0 0 14px;font-size:11.5px;color:#4a5b7a}
#selfieGate .sg-tips span{background:#f1f5fc;border-radius:99px;padding:3px 10px}
#selfieGate .sg-actions{display:flex;gap:10px}
#selfieGate .sg-actions button{flex:1;min-height:50px;border-radius:16px;border:1px solid #cfd9ee;background:#fff;color:#193a68;font:600 15px Poppins,system-ui,sans-serif;cursor:pointer}
#selfieGate .sg-actions button.sg-main{border:0;color:#fff;background:linear-gradient(135deg,#315ec8,#264aa3);box-shadow:0 8px 20px rgba(49,94,200,.32)}
#selfieGate .sg-actions button.sg-ok{background:linear-gradient(135deg,#12a37f,#087f63);box-shadow:0 8px 20px rgba(8,127,99,.3)}
#selfieGate .sg-actions button:disabled{opacity:.55}
#selfieGate [hidden]{display:none!important}
#selfieGate .sg-skip{margin-top:12px;background:none;border:0;color:#315ec8;font:500 12.5px Poppins,system-ui,sans-serif;text-decoration:underline;cursor:pointer}
#selfieGate .sg-skip:disabled{opacity:.48;cursor:not-allowed;text-decoration:none}
#selfieGate .sg-attempts{margin:6px 0 0;font-size:12px;color:#4a5b7a;font-weight:500}
#selfieGate .sg-attempts.sg-limit{color:#b42318}
#selfieGate .sg-priv{margin:12px 0 0;font-size:11px;color:#7a88a3}
#selfieGate .sg-reason{width:100%;min-height:70px;border:1px solid #cfd9ee;border-radius:14px;padding:10px;font:14px Poppins,system-ui,sans-serif;margin-top:4px}`;
    document.head.appendChild(st);
  }
  const ov=document.createElement('div');ov.id='selfieGate';
  const who=(state.operatorClass||'')+(state.operatorEmail?(state.operatorClass?' · ':'')+state.operatorEmail:'');
  const esc2=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  ov.innerHTML='<div class="sg-card"><div class="sg-brand"><img src="./assets/lsc-crest-transparent.png" alt=""><b>LSC Attendance</b></div>'+
   '<h2 id="sgTitle">Confirm it\'s you</h2>'+(who?'<div class="sg-who">'+esc2(who)+'</div>':'')+
   '<p class="sg-sub" id="sgMsg">Take a quick selfie before opening attendance.</p>'+
   '<div class="sg-frame"><video id="sgVid" autoplay playsinline muted></video><img id="sgImg" alt="Selfie preview" hidden><div class="sg-count" id="sgCount"></div><div class="sg-flash" id="sgFlash"></div></div>'+
   '<div class="sg-tips" id="sgTips"><span>Face the camera</span><span>Good lighting</span><span>No mask or cap</span></div>'+
   '<div id="sgReasonBox" hidden><textarea class="sg-reason" id="sgReason" maxlength="200" placeholder="Why can\'t you take a selfie?"></textarea></div>'+
   '<div class="sg-actions"><button id="sgSnap" class="sg-main" type="button">Take selfie</button><button id="sgRetake" type="button" hidden>Retake</button><button id="sgUse" class="sg-main sg-ok" type="button" hidden>Use this photo</button><button id="sgReasonGo" class="sg-main" type="button" hidden>Continue</button></div>'+
   '<button id="sgSkip" class="sg-skip" type="button" hidden>Camera not working? Continue with a reason</button>'+
   '<p class="sg-attempts" id="sgAttempts" role="status">Checking camera issue attempts…</p>'+
   '<button id="sgRetryStatus" class="sg-skip" type="button" hidden>Retry connection</button>'+
   '<button id="sgBackCamera" class="sg-skip" type="button" hidden>Return to camera</button>'+
   '<p class="sg-priv">Your photo is seen by LSC officials only and automatically deleted after 11:59 PM Philippine time each day.</p></div>';
  document.body.appendChild(ov);
  const q=id=>ov.querySelector(id),msg=q('#sgMsg'),vid=q('#sgVid'),img=q('#sgImg');
  let stream=null,jpeg=null,busy=false,autoMsg='';
  const stopStream=()=>{try{stream&&stream.getTracks().forEach(t=>t.stop())}catch{}stream=null;};
  let skipRemaining=null,skipReset=0,skipTask=null;
  const paintSkipStatus=()=>{
    const available=Number.isInteger(skipRemaining)&&skipRemaining>0;
    q('#sgSkip').disabled=!available||busy;
    q('#sgReasonGo').disabled=!available||busy;
    q('#sgAttempts').classList.toggle('sg-limit',skipRemaining===0);
    q('#sgAttempts').textContent=skipRemaining===null?'Connect to check your camera issue attempts.':skipRemaining===0?'0/3 attempts remaining. Resets at 12:00 AM PHT. Contact an LSC Official if your camera is unavailable.':skipRemaining+'/3 attempts remaining today · Resets at 12:00 AM PHT';
    q('#sgRetryStatus').hidden=skipRemaining!==null;
  };
  function refreshSkipStatus(){
    if(skipTask)return skipTask;
    skipTask=(async()=>{
      try{
        const {data,error}=await client.rpc('lsc_camera_skip_status');
        if(error||!Number.isInteger(data?.remaining))throw new Error('Status unavailable');
        skipRemaining=Math.max(0,Math.min(3,data.remaining));skipReset=Date.parse(data.reset_at)||0;
      }catch{skipRemaining=null;skipReset=0;}
      if(ov.isConnected)paintSkipStatus();
      return skipRemaining;
    })().finally(()=>{skipTask=null;});
    return skipTask;
  }
  const onSkipOnline=()=>{if(ov.isConnected)void refreshSkipStatus();};
  window.addEventListener('online',onSkipOnline);
  const skipTimer=setInterval(()=>{
    if(!ov.isConnected){clearInterval(skipTimer);window.removeEventListener('online',onSkipOnline);return;}
    if(skipReset&&Date.now()>=skipReset){skipReset=0;skipRemaining=null;paintSkipStatus();void refreshSkipStatus();}
  },1000);
  q('#sgRetryStatus').onclick=()=>void refreshSkipStatus();
  q('#sgBackCamera').onclick=()=>{if(busy)return;stopStream();ov.remove();selfieBusy=false;void selfieGate();};
  paintSkipStatus();void refreshSkipStatus();
  const finish=async(image,reason)=>{
    if(busy)return;
    if(image===null&&(!navigator.onLine||!Number.isInteger(skipRemaining)||skipRemaining<=0)){msg.textContent='Camera issue check-in unavailable. Connect to the internet or contact an LSC Official.';return;}
    busy=true;paintSkipStatus();
    q('#sgUse').disabled=true;q('#sgReasonGo').disabled=true;msg.textContent='Saving…';
    stopStream();
    try{
      const {data:sub,error}=await client.rpc('lsc_submit_selfie',{p_image:image,p_reason:reason,p_auto:false});
      if(!error&&sub?.attendance==='IN')autoMsg='Your Time IN was recorded at '+new Date(sub.at||Date.now()).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit'})+'.';
      else if(!error&&sub?.attendance==='ALREADY')autoMsg='Your attendance for today was already recorded.';
      if(error&&isNetworkError(error)&&image!==null)localStorage.setItem(SELFIE_Q_KEY,JSON.stringify({image,reason,day:phtDay(),email:state.operatorEmail}));
      else if(error){msg.textContent='Could not save: '+error.message;busy=false;q('#sgUse').disabled=false;paintSkipStatus();if(image===null)void refreshSkipStatus();return;}
    }catch{
      if(image===null){msg.textContent='Could not verify the camera issue check-in. Reconnect and try again.';busy=false;skipRemaining=null;paintSkipStatus();return;}
      try{localStorage.setItem(SELFIE_Q_KEY,JSON.stringify({image,reason,day:phtDay(),email:state.operatorEmail}))}catch{}
    }
    try{sessionStorage.setItem(SELFIE_DAY_KEY,phtDay()+':'+state.operatorEmail)}catch{}
    q('#sgTitle').textContent='Thank you!';msg.textContent='Check-in recorded. '+(autoMsg||'Opening attendance…');
    await new Promise(r=>setTimeout(r,autoMsg?2200:700));
    ov.remove();await beginMayorSession();selfieBusy=false;
    if(wasCam)startCamera();
  };
  const showReason=()=>{
    if(busy||q('#sgSnap').disabled||!Number.isInteger(skipRemaining)||skipRemaining<=0)return;
    q('#sgBackCamera').hidden=false;
    stopStream();q('#sgTitle').textContent='Continue without selfie';msg.textContent='Tell the LSC why. Officials will see this.';
    ov.querySelector('.sg-frame').hidden=true;q('#sgTips').hidden=true;q('#sgReasonBox').hidden=false;
    q('#sgSnap').hidden=true;q('#sgRetake').hidden=true;q('#sgUse').hidden=true;q('#sgSkip').hidden=true;q('#sgReasonGo').hidden=false;
  };
  q('#sgSkip').onclick=showReason;
  q('#sgReasonGo').onclick=()=>{const r=q('#sgReason').value.trim();if(r.length<3){msg.textContent='Please write a short reason.';return;}finish(null,r);};
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:720},height:{ideal:720}},audio:false});
    vid.srcObject=stream;
  }catch{
    msg.textContent='Camera is blocked or not available. Allow camera access and retry, or use an available camera issue attempt.';q('#sgSnap').hidden=true;q('#sgSkip').hidden=false;q('#sgBackCamera').textContent='Retry camera';q('#sgBackCamera').hidden=false;return;
  }
  q('#sgSkip').hidden=false;
  const shoot=()=>{
    const w=420,h=Math.round(w*vid.videoHeight/vid.videoWidth),c=document.createElement('canvas');c.width=w;c.height=h;
    const x=c.getContext('2d');x.translate(w,0);x.scale(-1,1);x.drawImage(vid,0,0,w,h);
    jpeg=c.toDataURL('image/jpeg',.6);img.src=jpeg;
    q('#sgFlash').classList.add('on');
    vid.hidden=true;img.hidden=false;q('#sgTips').hidden=true;q('#sgSnap').hidden=true;q('#sgSkip').hidden=true;
    q('#sgRetake').hidden=false;q('#sgUse').hidden=false;q('#sgTitle').textContent='Looks good?';msg.textContent='Make sure your face is clearly visible.';
  };
  q('#sgSnap').onclick=()=>{
    if(!vid.videoWidth){msg.textContent='Camera is still starting… try again.';return;}
    q('#sgSnap').disabled=true;const cd=q('#sgCount');cd.style.display='flex';let n=3;cd.textContent=n;
    const t=setInterval(()=>{n--;if(n>0)cd.textContent=n;else{clearInterval(t);cd.style.display='none';q('#sgSnap').disabled=false;shoot();}},700);
  };
  q('#sgRetake').onclick=()=>{jpeg=null;img.hidden=true;vid.hidden=false;q('#sgTips').hidden=false;q('#sgSnap').hidden=false;q('#sgSkip').hidden=false;q('#sgRetake').hidden=true;q('#sgUse').hidden=true;q('#sgTitle').textContent='Confirm it\'s you';msg.textContent='Take a quick selfie before opening attendance.';};
  q('#sgUse').onclick=()=>{if(jpeg)finish(jpeg,null);};
}
let kioskInfoTask=null;
function refreshKioskInfo(){
  if(kioskInfoTask)return kioskInfoTask;
  kioskInfoTask=refreshKioskInfoOnce().finally(()=>{kioskInfoTask=null;});
  return kioskInfoTask;
}
async function refreshKioskInfoOnce(){
  if(state.demo||!state.authorized||!navigator.onLine)return;
  try{const {data,error}=await client.rpc('lsc_kiosk_info');if(!error&&data){state.maintenance=Boolean(data.maintenance_mode);state.timeOutOpensAt=data.time_out_opens_at||null;state.timeOutClosesAt=data.time_out_closes_at||null;updateStation();resumeCameraIfNeeded();window.lscKiosk?.setInfo({...data,announcement:state.maintenance?'Maintenance Mode — attendance recording paused':data.announcement});}}catch(e){}
}
window.addEventListener('kiosk:enter',()=>{void refreshKioskInfo();camera.mode='manual';selectAttendanceMethod('camera');updateClock();});
window.addEventListener('kiosk:exit',()=>{selectAttendanceMethod('manual');});
window.addEventListener('kiosk:id',e=>{if(cameraAllowed())void onCameraScan(e.detail);});
// USB/Bluetooth scanners also work in camera mode outside the kiosk; manual mode keeps native input.
let hardwareBuffer='',hardwareLastKey=0;
document.addEventListener('keydown',e=>{
  if(window.lscKiosk?.isOn()||!cameraAllowed()||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target?.closest?.('input,textarea,select,[contenteditable]')){hardwareBuffer='';return;}
  const now=Date.now();if(now-hardwareLastKey>300)hardwareBuffer='';hardwareLastKey=now;
  if(/^[0-9]$/.test(e.key)){hardwareBuffer+=e.key;if(hardwareBuffer.length>12)hardwareBuffer='';}
  else if(e.key==='Enter'){const id=studentIdFromScan(hardwareBuffer);hardwareBuffer='';if(id){e.preventDefault();void onCameraScan(id);}}
  else hardwareBuffer='';
});
updateClock();setInterval(()=>{if(!document.hidden)updateClock();},1000);
// Expiring or revoked approval is always checked again by the database for every entry.
setInterval(()=>{if(!document.hidden&&!state.demo&&!state.busy)checkAuthorization()},120000);
updateStation();checkAuthorization().then(()=>{void refreshKioskInfo();studentInput.focus();});
setInterval(()=>{if(!document.hidden&&state.authorized&&!state.demo)void refreshKioskInfo();},15000);
window.addEventListener('online',()=>void refreshKioskInfo());
renderSyncBar();if(navigator.onLine)setTimeout(flushQueue,2500);
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
