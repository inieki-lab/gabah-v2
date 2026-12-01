import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { Pool } from 'pg';
const R=[];const rec=(n,e,a,p)=>R.push({n,e,a,p});
const serverSource=fs.readFileSync('server.ts','utf8');
rec('room queues require explicit Dynamic RBAC permission metadata and fail closed in file-store mode','permission keys only',
  String(serverSource.includes("hasRbacPermission(String(actor.id), 'room_reservations.it_facilities.read')")
    && serverSource.includes("hasRbacPermission(String(actor.id), 'room_reservations.documentation.read')")
    && serverSource.includes(" : false;")),
  serverSource.includes("hasRbacPermission(String(actor.id), 'room_reservations.it_facilities.read')")
    && serverSource.includes("hasRbacPermission(String(actor.id), 'room_reservations.documentation.read')")
    && serverSource.includes(" : false;")
    && !/hasApplicationRole\(actor, ['"](?:ga|it)['"]\)/.test(serverSource));
const req=async(b,m,p,o={})=>{const r=await fetch(b+p,{method:m,headers:{'Content-Type':'application/json',...(o.token?{Cookie:o.token}:{}),Origin:b},body:o.body===undefined?undefined:JSON.stringify(o.body)});let j={};try{j=await r.json()}catch{}return{status:r.status,json:j,setCookie:r.headers.get('set-cookie')||''}};
const day=()=>new Date(Date.now()+10*86400000).toISOString().slice(0,10);
async function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (!address || typeof address === 'string') {
        probe.close(() => reject(new Error('Unable to allocate a local TCP port')));
        return;
      }
      probe.close(error => error ? reject(error) : resolve(address.port));
    });
  });
}

async function main(){
 const sp=path.resolve('dist/server.cjs');if(!fs.existsSync(sp)){console.error('run npm run build first');process.exit(1)}
 const sf=path.resolve('server/data/gabah_state.json');let old=null;if(fs.existsSync(sf)){old=fs.readFileSync(sf,'utf8');fs.rmSync(sf)}
 let c=null,log='',b='',ap='',up='',adminPool=null,testDbName='';
 let cleanupRbacFixture=async()=>{};
 let cleanupDatabase=async()=>{};
 try{
  if (!process.env.DATABASE_URL) throw Error('DATABASE_URL is required for the Dynamic RBAC meeting-room regression.');
  adminPool=new Pool({connectionString:process.env.DATABASE_URL});
  testDbName=`gabah_room_stage3_${process.pid}_${Date.now()}`;
  await adminPool.query(`CREATE DATABASE "${testDbName}"`);
  const testDbUrl=new URL(process.env.DATABASE_URL);testDbUrl.pathname=`/${testDbName}`;
  const port=await getAvailablePort();b=`http://127.0.0.1:${port}`;ap=crypto.randomBytes(12).toString('base64url');up=crypto.randomBytes(12).toString('base64url');
  c=spawn(process.execPath,[sp],{env:{...process.env,PORT:String(port),NODE_ENV:'development',GABAH_APP_MODE:'uat',DATABASE_URL:testDbUrl.toString(),GABAH_INITIAL_ADMIN_PASSWORD:ap,GABAH_INITIAL_USER_PASSWORD:up,GABAH_TEST_PASSWORD:''},stdio:['ignore','pipe','pipe']});
  c.stdout.on('data',x=>log+=x);c.stderr.on('data',x=>log+=x);
  const clean=()=>{try{c?.kill('SIGKILL')}catch{}if(old!==null)fs.writeFileSync(sf,old)};process.on('exit',clean);
  cleanupDatabase=async()=>{clean();try{await adminPool.query(`DROP DATABASE IF EXISTS "${testDbName}" WITH (FORCE)`)}catch{}try{await adminPool.end()}catch{}};
  let ok=false;for(let i=0;i<120;i++){try{const health=await fetch(b+'/api/health');if(health.ok){const state=await health.json();if(state.persistence==='postgresql'){ok=true;break}}}catch{}await new Promise(r=>setTimeout(r,500))}
  rec('boot','200',ok?'200':'down',ok);if(!ok)throw Error(log.slice(-1500));
  const login=async(e)=>{const r=await req(b,'POST','/api/auth/login',{body:{email:e,password:e.startsWith('admin@')?ap:up}});return r.setCookie.split(';',1)[0]||''};
  let adminToken='',testUserIds=[],testRoleIds=[],originalAssignments=[];
  cleanupRbacFixture=async()=>{
    if (!adminToken) return;
    for (const assignment of originalAssignments) await req(b,'PUT',`/api/admin/rbac/users/${assignment.user_id}/roles`,{token:adminToken,body:{role_ids:assignment.role_ids}});
    for (const roleId of testRoleIds) await req(b,'DELETE',`/api/admin/rbac/roles/${roleId}`,{token:adminToken});
    testRoleIds=[];
  };
  const [admin,ga]=await Promise.all(['admin@foodstation.co.id','ga@foodstation.co.id'].map(login));
  adminToken=admin;
  const userDirectory=(await req(b,'GET','/api/users',{token:admin})).json?.data||[];
  const docUserId=String(userDirectory.find(u=>u.email==='hendra.w@foodstation.co.id')?.id||'');
  const overrideUserId=String(userDirectory.find(u=>u.email==='it.support@foodstation.co.id')?.id||'');
  const assignments=(await req(b,'GET','/api/admin/rbac/user-assignments',{token:admin})).json?.data||[];
  const docsOriginal=assignments.find(u=>u.user_id===docUserId)?.role_ids||[];
  const overrideOriginal=assignments.find(u=>u.user_id===overrideUserId)?.role_ids||[];
  originalAssignments=[{user_id:docUserId,role_ids:docsOriginal},{user_id:overrideUserId,role_ids:overrideOriginal}];
  const docsRole=await req(b,'POST','/api/admin/rbac/roles',{token:admin,body:{
    name:'QA Room Organizer and Documentation Access',
    role_key:`qa_room_docs_${Date.now()}`,
    description:'Temporary CI role for an explicitly granted documentation queue.',
    permission_keys:['room_reservations.read','room_reservations.create','room_reservations.documentation.read','room_reservations.checkin','room_reservations.checkout']
  }});
  const overrideRole=await req(b,'POST','/api/admin/rbac/roles',{token:admin,body:{
    name:'QA Room Priority Override',
    role_key:`qa_room_override_${Date.now()}`,
    description:'Temporary CI role for explicit high-priority room override.',
    permission_keys:['room_reservations.read','room_reservations.create','room_reservations.override_priority']
  }});
  const docsRoleId=Number(docsRole.json?.data?.id)||null;
  const overrideRoleId=Number(overrideRole.json?.data?.id)||null;
  testRoleIds=[docsRoleId,overrideRoleId].filter(Boolean);
  testUserIds=[docUserId,overrideUserId].filter(Boolean);
  const docsAssigned=docUserId&&docsRoleId
    ? await req(b,'PUT',`/api/admin/rbac/users/${docUserId}/roles`,{token:admin,body:{role_ids:[...new Set([...docsOriginal,docsRoleId])]}})
    : {status:0};
  const overrideAssigned=overrideUserId&&overrideRoleId
    ? await req(b,'PUT',`/api/admin/rbac/users/${overrideUserId}/roles`,{token:admin,body:{role_ids:[...new Set([...overrideOriginal,overrideRoleId])]}})
    : {status:0};
  const [karyawan,it]=await Promise.all([login('hendra.w@foodstation.co.id'),login('it.support@foodstation.co.id')]);
  console.log(`[RBAC FIXTURE] admin=${Boolean(admin)} ga=${Boolean(ga)} directory=${userDirectory.length} docsUser=${docUserId||'missing'} docsRole=${docsRole.status}/${docsRoleId||'missing'} docsAssignment=${docsAssigned.status} overrideUser=${overrideUserId||'missing'} overrideRole=${overrideRole.status}/${overrideRoleId||'missing'} overrideAssignment=${overrideAssigned.status} karyawan=${Boolean(karyawan)} it=${Boolean(it)}`);
  rec('dynamic role fixtures','documentation + priority roles assigned',`docs ${docsAssigned.status}, override ${overrideAssigned.status}`,Boolean(admin&&ga&&docUserId&&overrideUserId&&docsRole.status===201&&overrideRole.status===201&&docsAssigned.status===200&&overrideAssigned.status===200&&karyawan&&it));
  if (!admin||!ga||!karyawan||!it||!docsRoleId||!overrideRoleId||docsAssigned.status!==200||overrideAssigned.status!==200) throw Error('Unable to provision temporary Dynamic RBAC room capability fixtures.');
  const me=await req(b,'GET','/api/auth/me',{token:karyawan});
  const meIt=await req(b,'GET','/api/auth/me',{token:it});
  console.log(`[RBAC DIAG] documentation user roles=${JSON.stringify(me.json?.data?.role_keys||[])} permissions=${JSON.stringify((me.json?.data?.permission_keys||[]).filter(k=>k.startsWith('room_reservations.')))}`);
  console.log(`[RBAC DIAG] override user roles=${JSON.stringify(meIt.json?.data?.role_keys||[])} permissions=${JSON.stringify((meIt.json?.data?.permission_keys||[]).filter(k=>k.startsWith('room_reservations.')))}`);
  const rooms=(await req(b,'GET','/api/meeting-rooms',{token:admin})).json?.data||[],room=rooms.find(x=>x.id==='ROOM-01')||rooms[0],alt=rooms.find(x=>x.id!==room?.id&&x.status!=='maintenance');
  const types=(await req(b,'GET','/api/meeting-types',{token:admin})).json?.data||[],high=types.find(x=>x.priority_level==='high')||{code:'direksi'};
  rec('room fixtures','ROOM-01 + alt',`${room?.id}+${alt?.id}`,Boolean(room&&alt));
  const make=(token,title,x={})=>req(b,'POST','/api/room-reservations',{token,body:{room_id:room.id,title,attendees_count:5,meeting_type:'internal',date:day(),start_time:'10:00',end_time:'11:00',facilities_requested:[],consumption_requested:false,documentation_requested:false,...x}});
  const stringConsumptionFlag=await make(karyawan,'Invalid string consumption flag',{consumption_requested:'false'});
  rec('string consumption flag rejected','400',stringConsumptionFlag.status,stringConsumptionFlag.status===400);
  const stringDocumentationFlag=await make(karyawan,'Invalid string documentation flag',{documentation_requested:'false'});
  rec('string documentation flag rejected','400',stringDocumentationFlag.status,stringDocumentationFlag.status===400);
  const stringOverrideFlag=await make(it,'Invalid string override flag',{priority:'high',override_conflict:'false'});
  rec('string override flag rejected','400',stringOverrideFlag.status,stringOverrideFlag.status===400);
  const invalidPriority=await make(karyawan,'Invalid priority enum',{priority:'urgent'});
  rec('invalid priority rejected','400',invalidPriority.status,invalidPriority.status===400);
  const invalidConsumptionType=await make(karyawan,'Invalid consumption enum',{consumption_type:'unlisted'});
  rec('invalid consumption type rejected','400',invalidConsumptionType.status,invalidConsumptionType.status===400);
  const invalidDocumentationType=await make(karyawan,'Invalid documentation enum',{documentation_type:'unlisted'});
  rec('invalid documentation type rejected','400',invalidDocumentationType.status,invalidDocumentationType.status===400);
  const countBeforeMalformedFacilities=((await req(b,'GET','/api/room-reservations',{token:admin})).json?.data||[]).length;
  const malformedFacilities=await make(karyawan,'Malformed facility list',{facilities_requested:[42]});
  const countAfterMalformedFacilities=((await req(b,'GET','/api/room-reservations',{token:admin})).json?.data||[]).length;
  rec('malformed facilities rejected without creating reservation','400 + unchanged count',`HTTP ${malformedFacilities.status}, ${countBeforeMalformedFacilities}->${countAfterMalformedFacilities}`,malformedFacilities.status===400&&countBeforeMalformedFacilities===countAfterMalformedFacilities);
  const invalidAttendees=await make(karyawan,'Invalid negative attendees',{attendees_count:-2});
  rec('negative attendee count rejected','400',invalidAttendees.status,invalidAttendees.status===400);
  const fractionalAttendees=await make(karyawan,'Invalid fractional attendees',{attendees_count:1.5});
  rec('fractional attendee count rejected','400',fractionalAttendees.status,fractionalAttendees.status===400);
  const invalidClock=await make(karyawan,'Invalid time format',{start_time:'9:00',end_time:'10:00'});
  rec('non-canonical time rejected','400',invalidClock.status,invalidClock.status===400);
  const invalidCalendarDate=await make(karyawan,'Invalid calendar date',{date:'2026-02-31'});
  rec('impossible calendar date rejected','400',invalidCalendarDate.status,invalidCalendarDate.status===400);
  const invalidConsumptionPax=await make(karyawan,'Invalid consumption pax',{consumption_requested:true,consumption_pax:1.5});
  rec('fractional consumption pax rejected','400',invalidConsumptionPax.status,invalidConsumptionPax.status===400);
  const invalidServingTime=await make(karyawan,'Invalid serving time',{consumption_serving_time:'9:00'});
  rec('invalid serving time rejected','400',invalidServingTime.status,invalidServingTime.status===400);
  const base=await make(karyawan,'Stage3 existing');rec('ordinary booking','201 pending',`${base.status} ${base.json?.data?.status}`,base.status===201&&base.json?.data?.status==='pending_approval');
  const docBooking=await make(admin,'Stage3 documentation brief',{start_time:'15:00',end_time:'16:00',documentation_requested:true,documentation_type:'foto',documentation_notes:'Public documentation brief',attendees_list:'PRIVATE attendee list',consumption_requested:true,consumption_type:'lunch_box',consumption_pax:10,consumption_notes:'PRIVATE consumption note',notes:'PRIVATE internal note'});
  const documentationQueue=(await req(b,'GET','/api/room-reservations',{token:karyawan})).json?.data||[];
  const documentationItem=documentationQueue.find(x=>x.id===docBooking.json?.data?.id);
  rec('Dynamic permission documentation queue','requested item visible',documentationItem?'visible':'missing',Boolean(docBooking.status===201&&documentationItem));
  rec('Documentation permission queue redacts attendee/contact/consumption/internal notes','private fields absent',JSON.stringify({phone:documentationItem?.organizer_phone,attendees:documentationItem?.attendees_list,consumption:documentationItem?.consumption_notes,notes:documentationItem?.notes,facilities:documentationItem?.facilities_requested}),Boolean(documentationItem&&documentationItem.organizer_phone===''&&documentationItem.attendees_list===undefined&&documentationItem.consumption_notes===undefined&&documentationItem.notes===undefined&&(documentationItem.facilities_requested||[]).length===0));
  rec('Documentation permission queue retains documentation brief','foto + brief',`${documentationItem?.documentation_type} ${documentationItem?.documentation_notes}`,Boolean(documentationItem?.documentation_type==='foto'&&documentationItem?.documentation_notes==='Public documentation brief'));
  const col=await make(karyawan,'Stage3 collision');rec('collision','400',col.status,col.status===400);
  const gaO=await make(ga,'Stage3 GA override',{meeting_type:high.code,priority:'high',override_conflict:true});rec('GA no interrupt','403',gaO.status,gaO.status===403);
  const low=await make(it,'Stage3 low priority',{priority:'low',override_conflict:true});rec('Low priority cannot interrupt','403',low.status,low.status===403);
  const vip=await make(it,'Stage3 urgent Direksi',{meeting_type:high.code,priority:'high',attendees_count:5,override_conflict:true,interruption_reason:'Urgent Direksi'});rec('Explicit high-priority grant can interrupt','201 approved',`${vip.status} ${vip.json?.data?.status}`,vip.status===201&&vip.json?.data?.status==='approved');
  const list=(await req(b,'GET','/api/room-reservations',{token:admin})).json?.data||[],moved=list.find(x=>x.id===base.json?.data?.id);rec('moved to alternative',`${alt.id}+interrupted`,`${moved?.room_id}+${Boolean(moved?.is_interrupted)}`,Boolean(moved&&moved.room_id===alt.id&&moved.is_interrupted));
  // FIXTURE (bukan assertion): slot 13:00-14:00 bebas bentrok dengan booking
  // VIP Direksi (ROOM-01 10:00-11:00 approved) agar skenario in_use protection
  // (running meeting) dapat dicapai tanpa melanggar aturan anti-collision.
  const run=await make(karyawan,'Stage3 running',{start_time:'13:00',end_time:'14:00'}),rid=run.json?.data?.id,app=await req(b,'POST',`/api/room-reservations/${rid}/approve`,{token:ga}),ci=await req(b,'POST',`/api/room-reservations/${rid}/checkin`,{token:karyawan});rec('checkin','200 in_use',`${ci.status} ${ci.json?.data?.status}`,ci.status===200&&ci.json?.data?.status==='in_use');
  rec('GA approval','200 approved',`${app.status} ${app.json?.data?.status}`,app.status===200&&app.json?.data?.status==='approved');
  const ri=await make(it,'Stage3 running interrupt',{meeting_type:high.code,priority:'high',override_conflict:true,start_time:'13:00',end_time:'14:00'});rec('running protected','409',ri.status,ri.status===409);
  const anon=await req(b,'POST',`/api/room-reservations/${rid}/checkin`);rec('anonymous checkin','401',anon.status,anon.status===401);
  const badout=await req(b,'POST',`/api/room-reservations/${rid}/checkout`,{token:it});rec('unrelated checkout','403',badout.status,badout.status===403);
  const out=await req(b,'POST',`/api/room-reservations/${rid}/checkout`,{token:karyawan});rec('organizer checkout','200 completed',`${out.status} ${out.json?.data?.status}`,out.status===200&&out.json?.data?.status==='completed');
  const out2=await req(b,'POST',`/api/room-reservations/${rid}/checkout`,{token:karyawan});rec('double checkout','409',out2.status,out2.status===409);
  const logs=(await req(b,'GET','/api/audit-logs',{token:admin})).json?.data||[],has=(a,id)=>logs.some(x=>x.action===a&&(!id||x.entity_id===id));
  rec('interruption audit','found',has('ROOM_RESERVATION_INTERRUPTED',base.json?.data?.id)?'found':'missing',has('ROOM_RESERVATION_INTERRUPTED',base.json?.data?.id));
  rec('denied override audit','found',has('ROOM_RESERVATION_OVERRIDE_DENIED')?'found':'missing',has('ROOM_RESERVATION_OVERRIDE_DENIED'));
  await cleanupRbacFixture();
  await cleanupDatabase();
  const p=R.filter(x=>x.p).length;console.log('\n=== MEETING ROOM STAGE 3 VERIFY ===');R.forEach(x=>console.log(`${x.p?'PASS':'FAIL'} | ${x.n} | expected: ${x.e} | actual: ${x.a}`));console.log(`TOTAL: ${R.length} | PASS: ${p} | FAIL: ${R.length-p}`);process.exit(p===R.length?0:1);
 }catch(e){console.error('Verification error:',e.message);console.error(log.slice(-2000));try{await cleanupRbacFixture()}catch{}try{await cleanupDatabase()}catch{}process.exit(1)}
}
main();