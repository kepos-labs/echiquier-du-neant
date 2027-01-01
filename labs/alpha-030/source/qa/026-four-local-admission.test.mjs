import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {newFourLabGame,localOpeningGate,FOUR_LOCAL_ADMISSIONS} from '../public/echiquier/four-local-admission.mjs';
import {newFourGame,createFourPosition,fourLegalActions,applyFourAction,FOUR_STARTER_KITS} from '../public/echiquier/four-engine.mjs';
const kits={s:'mag',e:'volt',n:'excalibur',w:'mag'};
const args={kits,topology:'cross',mode:'ffa',firstSeat:'s'};
test('local constructor explicitly opts in, requires exactly four valid seats and refuses unapproved maps/kit',()=>{
 for(const a of [args,{...args,localExperimental:1},{...args,localExperimental:true,kits:{s:'mag'}},{...args,localExperimental:true,kits:{...kits,z:'mag'}},{...args,localExperimental:true,kits:{...kits,s:'unknown-kit'}},{...args,localExperimental:true,kits:{...kits,s:'nidus'},topology:'expedition'},{...args,topology:'island_deployment_v2'}])assert.throws(()=>newFourLabGame(a));
 assert.deepEqual(Object.keys(FOUR_STARTER_KITS),['mag','volt','excalibur']);
});
test('real initial game and replay, no implicit fixture flag or mutation',()=>{
 const g=newFourLabGame({...args,localExperimental:true});assert.equal(g.ready,true);assert.equal(g.heldKits,undefined);assert.equal(Object.keys(g.board).length,64);const move=fourLegalActions(g).find(a=>a.kind==='move');const before=structuredClone(g);const a=applyFourAction(g,move),b=applyFourAction(g,move);assert.ok(a.ok);assert.deepEqual(a,b);assert.deepEqual(g,before);
});
test('opening gate rejects first free capture instead of banning individual voluntary risks',()=>{
 const board={h1:{seat:'s',type:'k'},n8:{seat:'e',type:'k'},g14:{seat:'n',type:'k'},a7:{seat:'w',type:'k'},e5:{seat:'s',type:'n'},f7:{seat:'e',type:'p'}};const g=createFourPosition({board,topology:'cross'});assert.throws(()=>localOpeningGate(g),{code:'LOCAL_INITIAL_CAPTURE'});
});

test('all twelve native fixtures have explicit map proof, immutable tables and no global promotion',()=>{
 const expected={atlas:8,caliban:8,nekros:8,nidus:6,jade:8,titania:7,siriusorion:8,oraxia:2,koumei:7,grendel:8,kullervo:9,zephyr:9};assert.deepEqual(Object.fromEntries(Object.entries(FOUR_LOCAL_ADMISSIONS).map(([k,v])=>[k,v.length])),expected);assert.ok(Object.isFrozen(FOUR_LOCAL_ADMISSIONS));
 for(const [id,maps] of Object.entries(FOUR_LOCAL_ADMISSIONS)){assert.ok(Object.isFrozen(maps));assert.throws(()=>newFourGame({...args,kits:{...kits,s:id},experimentalKits:true,heldKits:true}));}
 for(const [id,topology] of [['jade','island_deployment'],['titania','expedition'],['oraxia','cross'],['koumei','ring'],['nidus','island_deployment'],['grendel','island_deployment_v2'],['gauss','island_deployment_v2'],['wukong','island_deployment_v2'],['wukong','island_deployment']])assert.throws(()=>newFourLabGame({...args,kits:{...kits,s:id},topology,localExperimental:true}));
 assert.throws(()=>newFourLabGame({...args,kits:{...kits,s:'koumei'},localExperimental:true}),{code:'LOCAL_SEED_REQUIRED'});
 assert.throws(()=>newFourLabGame({...args,kits:{s:'gauss',e:'jade',n:'volt',w:'mag'},localExperimental:true}),{code:'FORMATION_KNOWN_COMBO_HOLD'});
});
test('combined native sources compose without losing logical identity',()=>{
 const g=newFourLabGame({...args,kits:{s:'atlas',e:'caliban',n:'siriusorion',w:'oraxia'},topology:'fortified',localExperimental:true});
 const count=(s,k)=>Object.values(g.board).filter(p=>p.seat===s&&p.logical===k).length;assert.equal(count('s','golem'),2);assert.equal(count('e','sentient'),2);assert.equal(count('n','sirius'),1);assert.equal(count('n','orion'),1);assert.equal(count('w','weaver'),2);assert.equal(new Set(Object.values(g.board).map(p=>p.id)).size,Object.keys(g.board).length);
});
test('approved Kullervo 18 IDs and Jade on Insertion Rochers only, no fallback on canon',()=>{
 const setup={...args,kits:{s:'jade',e:'kullervo',n:'mag',w:'volt'},topology:'island_deployment_v2',localExperimental:true};const g=newFourLabGame(setup);assert.equal(g.topology,setup.topology);assert.deepEqual(Object.values(g.obstacles),[2,2,2,2]);const body=Object.values(g.board).filter(p=>p.seat==='e');assert.equal(body.length,18);assert.equal(body.filter(p=>p.type==='q').length,0);assert.equal(body.filter(p=>p.type==='b').length,4);assert.ok(Object.values(g.board).some(p=>p.seat==='s'&&p.logical==='seraph'));assert.throws(()=>newFourLabGame({...setup,topology:'island_deployment'}),{code:'LOCAL_KIT_MAP_HOLD'});
});

test('local facade exact dev-only assets and public HTTP denial',async t=>{
 const {startFourServer}=await import('../server/four-server.mjs');const dev=await startFourServer({serveGame:true,enableStarters:true}),prod=await startFourServer({serveGame:false,enableStarters:true});t.after(async()=>{await dev.close();await prod.close();});
 for(const a of ["four-local-admission.mjs","four-local-admission-b.mjs","four-local-admission-c.mjs","four-local-admission-d.mjs","four-jts-native-shapes.mjs","four-oraxia-native-shapes.mjs","four-zephyr-approved-shapes.mjs","four-kit-zephyr.mjs"]){assert.equal((await fetch(dev.url+'/echiquier/'+a)).status,200,a);assert.equal((await fetch(prod.url+'/echiquier/'+a)).status,404,a);}
 const html=await (await fetch(dev.url+'/echiquier/four/')).text();assert.doesNotMatch(html,/fixtureState|fixtureCommit|fixtureResult/);assert.match(html,/four-page\.mjs/);assert.equal((await fetch(prod.url+'/echiquier/four/')).status,404);for(const server of [dev,prod]){const r=await fetch(server.url+'/echiquier/four/?fixture=zephyr');assert.equal(r.status,400);assert.equal((await r.json()).error,'UNEXPECTED_QUERY');}
});

test('Titania chosen risk is not a forced initial loss; retain safe ordinary options',()=>{
 const g=newFourLabGame({kits:{s:'titania',e:'mag',n:'volt',w:'excalibur'},topology:'cross',mode:'ffa',firstSeat:'s',localExperimental:true});const proof=localOpeningGate(g);assert.ok(proof.safeOrdinary>0);assert.ok(proof.riskyOrdinary>0);assert.equal(proof.paidCaptures.length,0);
});

test('approved Zephyr variant keeps all 16 source IDs, 2 canon maps and 7 explicit local alternatives',()=>{
 execFileSync(process.execPath,[fileURLToPath(new URL('../tools/generate-four-zephyr-approved-shapes.mjs',import.meta.url)),'--check']);
 for(const [topology,h3] of [['cross','k4'],['island_deployment','j4'],['island_deployment_v2','j4'],['fortified','j3'],['expedition','d3']]){
  const g=newFourLabGame({kits:{s:'zephyr',e:'mag',n:'volt',w:'excalibur'},topology,mode:'ffa',firstSeat:'s',localExperimental:true});const units=Object.values(g.board).filter(p=>p.seat==='s');assert.equal(units.length,16);assert.equal(units.filter(p=>p.type==='p').length,8);assert.equal(g.board[h3]?.id,'s:w:h3');assert.equal(g.board[h3].moved,true);assert.ok(g.ready);const a=fourLegalActions(g).find(a=>a.kind==='move'),result=applyFourAction(g,a);assert.ok(result.ok);assert.deepEqual(result,applyFourAction(g,a));
 }
 const cfg={kits:{s:'zephyr',e:'mag',n:'volt',w:'excalibur'},topology:'cross',experimentalKits:true};assert.throws(()=>newFourGame(cfg));
});
