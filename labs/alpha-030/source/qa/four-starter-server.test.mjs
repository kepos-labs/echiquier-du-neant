import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join as pathJoin,dirname,resolve,basename} from 'node:path';
import {startFourServer} from '../server/four-server.mjs';
import {FOUR_SEATS,FOUR_TOPOLOGIES} from '../public/echiquier/four-engine.mjs';
const PREFIX='/api/four',uuid=()=>randomUUID(),claim=()=>randomBytes(32).toString('base64url');
function api(app){
 const call=async(method,path,body=null,token=null)=>{
  const r=await fetch(app.url+PREFIX+path,{method,headers:{...(body===null?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===null?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};
 };
 const ok=x=>{assert.ok([200,201].includes(x.http),JSON.stringify(x));return x;};
 const create=(extra={})=>call('POST','/rooms',{mode:'teams',topology:'cross',...extra});
 const join=(r,extra={})=>call('POST','/rooms/'+r.roomCode+'/join',extra);
 const get=r=>call('GET','/rooms/'+r.roomCode,null,r.seatToken);
 const cmd=(r,s,type,extra={},id=uuid())=>call('POST','/rooms/'+r.roomCode+'/commands',{type,actionId:id,expectedVersion:s.roomVersion,...extra},r.seatToken);
 const lobby=async(extra={})=>{const host=ok(await create(extra)),players=[host];for(let i=0;i<3;i++)players.push(ok(await join(host)));return {host,players,state:players.at(-1).state};};
 const ready=async(players,state)=>{let s=state;for(const p of players)s=ok(await cmd(p,s,'SET_READY',{ready:true}));return s;};
 return {call,ok,create,join,get,cmd,lobby,ready};
}
test('starter gate defaults closed; classic wire behavior and map capability remain compatible',async t=>{
 const app=await startFourServer();t.after(()=>app.close());const f=api(app);
 const caps=f.ok(await f.call('GET','/capabilities'));assert.deepEqual(caps.rulesets,['classic']);assert.deepEqual(caps.topologies,FOUR_TOPOLOGIES);
 assert.equal((await f.create({ruleset:'starters'})).http,422);
 const c=claim(),{host,players,state}=await f.lobby({claim:c});assert.equal(f.ok(await f.create({claim:c,ruleset:'classic'})).seatToken,host.seatToken);assert.equal(state.ruleset,'classic');assert.ok(state.seats.every(s=>!Object.hasOwn(s,'kit')));
 assert.equal((await f.cmd(host,state,'SET_KIT',{kit:'mag'})).http,409);
 const s=await f.ready(players,state);assert.ok(!s.game.kits);assert.ok(!s.game.rapid);assert.ok(!s.powers);assert.ok(!s.legal.some(i=>i.kind==='spell'));
 const current=players.find(p=>p.seat===s.turn);assert.equal((await f.cmd(current,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'spell',spellId:'speed',from:'e2',to:'e4'}})).http,422);
});
test('four starter choices, ready consent, versioned authoritative spell, cooldown and rematch',async t=>{
 // Exhaustive rejected experimental commands are deliberately sent in one loopback minute.
 const app=await startFourServer({enableStarters:true,maxRequestsPerMinute:1000});t.after(()=>app.close());const f=api(app);
 assert.deepEqual(f.ok(await f.call('GET','/capabilities')).rulesets,['classic','starters']);
 assert.equal((await f.create({ruleset:'starters',rapid:true})).http,400);
 for(const ruleset of ['classic','starters'])for(const mode of ['ffa','teams'])assert.equal((await f.create({topology:'island_deployment_v2',ruleset,mode})).http,422);
 const c=claim(),{host,players,state}=await f.lobby({ruleset:'starters',claim:c});let s=state;
 assert.equal(s.ruleset,'starters');assert.ok(s.seats.every(x=>x.kit===null));
 assert.equal((await f.create({claim:c,ruleset:'classic'})).http,409);
 assert.equal(f.ok(await f.create({claim:c,ruleset:'starters'})).seatToken,host.seatToken);
 assert.equal((await f.cmd(host,s,'SET_READY',{ready:true})).error,'KIT_REQUIRED');
 assert.equal((await f.cmd(host,s,'SET_KIT',{kit:'classic'})).http,422);
 for(const kit of ['ember','nyx','ivara','loki','trinity','rhino','banshee','harrow','valkyr','gara','nezha','baruuk','chroma','styanax','cyte09','voruna','gyre','lavos','oberon','ash','sevagoth','garuda','revenant','saryn','hildryn','frost','nova','dante','inaros','hydroid','wisp','khora','citrine','qorvex','temple','protea','nokko','octavia','limbo','narin','dagath','mirage','gauss','wukong','atlas','xaku','equinox','mesa','jade','yareli','titania','siriusorion','vauban','oraxia','koumei','uriel','brysko','caliban','nekros','nidus','kullervo','follie','grendel','zephyr'])assert.equal((await f.cmd(host,s,'SET_KIT',{kit})).http,422);
 assert.equal((await f.cmd(host,s,'SET_KIT',{kit:'mag',seat:'e'})).http,400);
 const actor=players.find(p=>p.seat===s.firstSeat),others=players.filter(p=>p!==actor),choices=Object.fromEntries([[actor.seat,'volt'],[others[0].seat,'mag'],[others[1].seat,'excalibur'],[others[2].seat,'volt']]);
 const old=s,actionId=uuid();s=f.ok(await f.cmd(actor,s,'SET_KIT',{kit:'volt'},actionId));
 assert.equal(f.ok(await f.cmd(actor,old,'SET_KIT',{kit:'volt'},actionId)).duplicate,true);
 assert.equal((await f.cmd(actor,s,'SET_KIT',{kit:'mag'},actionId)).error,'ACTION_ID_CONFLICT');
 for(const p of others)s=f.ok(await f.cmd(p,s,'SET_KIT',{kit:choices[p.seat]}));
 const change=others[0];s=f.ok(await f.cmd(change,s,'SET_READY',{ready:true}));assert.equal(s.seats.find(x=>x.seat===change.seat).ready,true);
 s=f.ok(await f.cmd(change,s,'SET_KIT',{kit:'excalibur'}));assert.equal(s.seats.find(x=>x.seat===change.seat).ready,false);
 s=f.ok(await f.cmd(change,s,'SET_KIT',{kit:choices[change.seat]}));
 s=await f.ready(players,s);assert.equal(s.status,'playing');assert.deepEqual(s.game.kits,choices);assert.equal(s.game.rapid,false);
 for(const p of players){const v=f.ok(await f.get(p));assert.equal(v.powers[p.seat].length,3);if(p!==actor)assert.deepEqual(v.legal,[]);}
 s=f.ok(await f.get(actor));const spell=s.legal.find(i=>i.kind==='spell'&&i.spellId==='speed');assert.ok(spell);assert.equal(s.powers[actor.seat].find(p=>p.id==='speed').remaining,3);
 assert.equal((await f.cmd(actor,s,'SET_KIT',{kit:'mag'})).http,409);
 assert.equal((await f.cmd(others[0],s,'SUBMIT_ACTION',{expectedSeq:0,intent:spell})).http,403);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,remaining:99}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,mode:'rank'}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,sacrifice:spell.from}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'bonus',bonusId:'thornstep',from:spell.from,to:spell.to}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,bonusId:'thornstep'}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'bonus',bonusId:'fireball',from:spell.from,to:spell.to}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'bonus',bonusId:'anchorRecall',from:spell.from,to:spell.to}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,graveId:'other-seat-grave'}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,direction:spell.to}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,spellId:'shatter',direction:spell.to}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,target:spell.to}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,model:spell.to}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,spellId:'dash'}})).http,422);
 for(const spellId of ['sonar','sonicboom','silence','condemn','penance','pact','ripline','warcry','hysteria','splinter','vitrify','shatter','chakram','halo','firewalker','elude','lull','serenestorm','spectral','thorns','effigy','thornstep','axios','tharros','laststand','coil','cathode','rotor','smite','hallowed','reckoning','mirror','bloodletting','talons','thrall','reave','danse','spores','molt','miasma','balefire','pillage','aegis','freeze','globe','avalanche','fireball','immolate','inferno','wormhole','antimatter','molecular','lightverse','darkverse','finalverse','desiccate','devour','sandstorm','tempest','tidalsurge','tentacledeluge','fan','artillery','anchor','pyrotechnics','ripper','templeSolo','amanite','dawncap','sporesource','mallet','resonator','amp','banish','stasis','cataclysm','neote','naraemagi','hakchum','wyrd','doom','rakhali','sleight','eclipse','prism','sonic','kinetic','redline','cloud','defy','staff','landslide','tectonics','petrify','grasp','lost','vast','rest','rage','maim','mend','battery','gallery','peacemaker','well','symphony','ophanim','snares','aqualames','riptide','enchant','lantern','razorwing','ejection','sanctuary','clash','mine','photon','bastille','mercy','silky','web','kumihimo','omikuji','bunraku','infernalis','remedium','sulfur','deadhand','takedown','corebreaker','razorwhirl','progeny','fusionstrike','terror','soulpunch','shadows','virulence','larva','ravenous','wrath','recompense','curse','perspective','sketch','pleinair','feast','nourish','regurgitate','tailwind','airburst','tornado'])assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,spellId}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,dice:[6,6,6]}})).http,400);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{...spell,koumeiSeed:0}})).http,400);
 const unchanged=f.ok(await f.get(actor));assert.equal(unchanged.roomVersion,s.roomVersion);assert.equal(unchanged.seq,s.seq);assert.deepEqual(unchanged.game,s.game);
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:1,intent:spell})).http,409);
 const action=uuid(),previous=s;
 const race=await Promise.all([f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:spell},action),f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:spell},action),f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:spell})]);
 assert.deepEqual(race.map(r=>r.http).sort(),[200,200,409]);assert.equal(race.filter(r=>r.duplicate).length,1);
 s=f.ok(await f.get(host));assert.equal(s.seq,1);assert.equal(s.game.ply,1);assert.equal(s.powers[actor.seat].find(p=>p.id==='speed').remaining,2);assert.ok(s.lastEvent.events.some(e=>e.kind==='spell'));
 for(let i=0;i<3;i++){const p=players.find(p=>p.seat===s.turn);s=f.ok(await f.get(p));const m=s.legal.find(i=>i.kind==='move');assert.ok(m);s=f.ok(await f.cmd(p,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:m}));}
 s=f.ok(await f.get(actor));assert.equal(s.turn,actor.seat);assert.ok(s.powers[actor.seat].find(p=>p.id==='speed').wait>0);assert.ok(!s.legal.some(i=>i.spellId==='speed'));
 assert.equal((await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:spell})).http,422);
 s=f.ok(await f.cmd(others[0],s,'ABANDON',{expectedSeq:s.seq}));assert.equal(s.status,'finished');
 for(const p of players)s=f.ok(await f.cmd(p,s,'SET_REMATCH',{accept:true}));
 assert.equal(s.round,2);assert.equal(s.status,'lobby');assert.equal(s.ruleset,'starters');assert.equal(s.game,null);assert.deepEqual(Object.fromEntries(s.seats.map(x=>[x.seat,x.kit])),choices);
 assert.equal((await f.cmd(actor,previous,'SUBMIT_ACTION',{expectedSeq:0,intent:spell},action)).http,409);
 s=f.ok(await f.cmd(actor,s,'SET_KIT',{kit:'mag'}));choices[actor.seat]='mag';
 s=await f.ready(players,s);assert.equal(s.round,2);assert.deepEqual(s.game.kits,choices);assert.equal(s.game.rapid,false);assert.equal(s.powers[actor.seat].find(p=>p.id==='pull').remaining,3);
});
test('starter state persists authority across SQLite reopen, disabled gate fails closed',async t=>{
 const dir=await mkdtemp(pathJoin(tmpdir(),'four-starter-server-'));const dbPath=pathJoin(dir,'rooms.sqlite');let app=await startFourServer({dbPath,enableStarters:true});t.after(async()=>{await app.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('four-starter-server-'));await rm(dir,{recursive:true,force:true});});
 let f=api(app);const c=claim(),{host,players,state}=await f.lobby({ruleset:'starters',claim:c});let s=state;
 for(const p of players)s=f.ok(await f.cmd(p,s,'SET_KIT',{kit:'volt'}));s=await f.ready(players,s);
 const actor=players.find(p=>p.seat===s.turn);s=f.ok(await f.get(actor));const spell=s.legal.find(i=>i.kind==='spell'&&i.spellId==='speed'),before=s,actionId=uuid();
 const result=f.ok(await f.cmd(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:spell},actionId));assert.equal(result.seq,1);
 await app.close();app=await startFourServer({dbPath});f=api(app);
 assert.equal((await f.get(host)).error,'RULESET_UNAVAILABLE');assert.equal((await f.create({ruleset:'starters',claim:c})).error,'RULESET_UNAVAILABLE');
 const classic=f.ok(await f.create());assert.equal(classic.state.ruleset,'classic');
 await app.close();app=await startFourServer({dbPath,enableStarters:true});f=api(app);
 const resumed=f.ok(await f.get(host));assert.equal(resumed.seq,1);assert.deepEqual(resumed.game,result.game);assert.deepEqual(resumed.powers,result.powers);
 assert.equal(f.ok(await f.cmd(actor,before,'SUBMIT_ACTION',{expectedSeq:0,intent:spell},actionId)).duplicate,true);assert.equal(f.ok(await f.get(host)).seq,1);
});
test('every currently validated topology starts an authoritative starter match with four complete choices',async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());const f=api(app);
 for(const topology of FOUR_TOPOLOGIES){
  const {players,state}=await f.lobby({ruleset:'starters',topology});let s=state;
  for(let i=0;i<players.length;i++)s=f.ok(await f.cmd(players[i],s,'SET_KIT',{kit:['mag','volt','excalibur','volt'][i]}));
  s=await f.ready(players,s);assert.equal(s.status,'playing',topology);assert.equal(s.game.topology,topology);assert.equal(Object.keys(s.game.board).length,64);assert.equal(s.game.rapid,false);
  assert.deepEqual(s.game.active,FOUR_SEATS);assert.ok(FOUR_SEATS.every(c=>s.powers[c].length===3));
  const actor=players.find(p=>p.seat===s.turn);assert.ok(f.ok(await f.get(actor)).legal.length>0,topology);
 }
});
