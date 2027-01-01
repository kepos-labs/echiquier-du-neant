import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {FRAMES,FRAME_TIERS} from '../public/echiquier/engine.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
// The independently reviewed post-candidate bug fixes are a separate exact
// reversible delta. Preserve both older guard hashes and the immutable L20 fixture.
const audit020Scope=JSON.parse(readFileSync(new URL('./fixtures/audit-020-mechanics-scope.json',import.meta.url),'utf8'));
assert.equal(audit020Scope.baseline,'e276296e44198bee63871b0bd3767284b10f3b85');
const audit020Round2Scope=JSON.parse(readFileSync(new URL('./fixtures/audit-020-round2-mechanics-scope.json',import.meta.url),'utf8'));
assert.equal(audit020Round2Scope.baseline,'34d9ef5ba6aaf89a3d83ab42ccaedeb81c03ee04');
const audit020Round3Scope=JSON.parse(readFileSync(new URL('./fixtures/audit-020-round3-mechanics-scope.json',import.meta.url),'utf8'));
assert.equal(audit020Round3Scope.baseline,'170b2d93b8dd59c17e448d2534fafd4e3791afed');
const audit020Round4Scope=JSON.parse(readFileSync(new URL('./fixtures/audit-020-round4-mechanics-scope.json',import.meta.url),'utf8'));
assert.equal(audit020Round4Scope.baseline,'374c484247fde269a14c9403d2ef3641c8b17d58');
const academyUiScope=JSON.parse(readFileSync(new URL('./fixtures/alpha-021-ui-scope.json',import.meta.url),'utf8'));
assert.equal(academyUiScope.baseline,'f48fe77a633cb67c92c69da2389deba1b262a1cd');
assert.equal(academyUiScope.file,'public/echiquier/game.mjs');
const setupUiScope=JSON.parse(readFileSync(new URL('./fixtures/alpha-0211-ui-scope.json',import.meta.url),'utf8'));
assert.equal(setupUiScope.baseline,'900d2374b7fed4c590b280bf5414435650ee5f7c');
assert.equal(setupUiScope.file,academyUiScope.file);
const guidedUiScope=JSON.parse(readFileSync(new URL('./fixtures/alpha-0212-ui-scope.json',import.meta.url),'utf8'));
assert.equal(guidedUiScope.baseline,'9e61ef4ef5c7fac24c26dcd2e0d6142aa42a0d5b');
assert.equal(guidedUiScope.file,academyUiScope.file);
const alpha022Scope=JSON.parse(readFileSync(new URL('./fixtures/alpha-022-ui-scope.json',import.meta.url),'utf8'));
assert.equal(alpha022Scope.baseline,'dba04b4f5d51b30117225a4dd88b9df9442df370');
assert.deepEqual(Object.keys(alpha022Scope.files).sort(),['public/echiquier/game.mjs','public/echiquier/hud.mjs']);
function reverseAcademyUI(path,text){
 const upgrade=alpha022Scope.files[path];
 if(upgrade){
  assert.equal(sha(text),upgrade.currentSHA256,'Reviewed 0.22 UI digest '+path);
  for(const [current,previous] of upgrade.hunks){assert.equal(text.split(current).length,2,'Exact 0.22 UI delta '+path);text=text.replace(current,previous);}
  assert.equal(sha(text),upgrade.baselineSHA256,'Exact pre-0.22 UI restored '+path);
 }
 if(path!==academyUiScope.file)return text;
 assert.equal(sha(text),guidedUiScope.currentSHA256,'Reviewed guided Academy UI digest');
 for(const [current,previous] of guidedUiScope.hunks){assert.equal(text.split(current).length,2,'Exact guided Academy delta');text=text.replace(current,previous);}
 assert.equal(sha(text),guidedUiScope.baselineSHA256,'Exact pre-guide setup UI restored');
 assert.equal(sha(text),setupUiScope.currentSHA256,'Reviewed streamlined setup UI digest');
 for(const [current,previous] of setupUiScope.hunks){assert.equal(text.split(current).length,2,'Exact streamlined setup delta');text=text.replace(current,previous);}
 assert.equal(sha(text),setupUiScope.baselineSHA256,'Exact pre-setup UI restored');
 assert.equal(sha(text),academyUiScope.currentSHA256,'Reviewed Academy UI digest');
 for(const [current,previous] of academyUiScope.hunks){assert.equal(text.split(current).length,2,'Exact Academy UI delta');text=text.replace(current,previous);}
 assert.equal(sha(text),academyUiScope.baselineSHA256,'Exact pre-Academy UI restored');
 return text;
}
const alpha023Scope=JSON.parse(readFileSync(new URL('./fixtures/alpha-023-conclave-scope.json',import.meta.url),'utf8'));
assert.equal(alpha023Scope.baseline,'dba04b4f5d51b30117225a4dd88b9df9442df370');
assert.deepEqual(Object.keys(alpha023Scope.files),['server/ui/private-client.mjs']);
// Preserve the historical 0.22/0.23 digests: exact reversible approved UI
// changes only, applied newest first. 24/26/27 version stamps are NOT masked.
const alpha027UiScope=JSON.parse(readFileSync(new URL('./fixtures/alpha-027-ui-scope.json',import.meta.url),'utf8'));
const [post022UiScope,vfxUiScope]=alpha027UiScope.stages;
assert.equal(alpha027UiScope.stages.length,2);
assert.equal(post022UiScope.baseline,'d5e035c34b1a3574568f766ba5b0346eba93358f');
assert.equal(post022UiScope.current,'9e1869578676fd3cbbc9c8cdae8d6a70c6376229');
assert.equal(vfxUiScope.baseline,post022UiScope.current);
assert.equal(vfxUiScope.current,'eca7761565e07430295f8db7d97d08633250a799');
assert.deepEqual(Object.keys(post022UiScope.files),['public/echiquier/game.mjs']);
assert.deepEqual(Object.keys(vfxUiScope.files),['public/echiquier/game.mjs','server/ui/private-client.mjs']);
assert.equal(post022UiScope.files[academyUiScope.file].baselineSHA256,alpha022Scope.files[academyUiScope.file].currentSHA256);
assert.equal(vfxUiScope.files[academyUiScope.file].baselineSHA256,post022UiScope.files[academyUiScope.file].currentSHA256);
assert.equal(vfxUiScope.files['server/ui/private-client.mjs'].baselineSHA256,alpha023Scope.files['server/ui/private-client.mjs'].currentSHA256);
function reverseReviewedUIStage(stage,path,text){
 const entry=stage.files[path];if(!entry)return text;
 assert.equal(sha(text),entry.currentSHA256,'Reviewed '+stage.name+' UI digest '+path);
 assert.ok(entry.hunks.length,'Missing exact '+stage.name+' UI hunks '+path);
 for(const [current,previous] of entry.hunks){assert.ok(current&&previous&&current!==previous,'Empty or ineffective UI hunk '+path);assert.equal(text.split(current).length,2,'Exact '+stage.name+' unique UI delta '+path);text=text.replace(current,previous);}
 assert.equal(sha(text),entry.baselineSHA256,'Exact '+stage.name+' prior UI restored '+path);
 return text;
}
function normalizeR4Source(text){return text.replace(/\r\n/g,'\n').replace(/(\.mjs\?v=)(?:19\.0|20\.0|21\.[012]|22\.0)(?=['"])/g,(_,p)=>p+'17.0');}
function reverseAudit020Round4Source(path,text){
 text=reverseReviewedUIStage(vfxUiScope,path,text);
 text=reverseReviewedUIStage(post022UiScope,path,text);
 const upgrade=alpha023Scope.files[path];
 if(upgrade){
  assert.equal(sha(text),upgrade.currentSHA256,'Reviewed Conclave 0.23 UI digest '+path);
  for(const [current,previous] of upgrade.hunks){assert.equal(text.split(current).length,2,'Exact Conclave 0.23 UI delta '+path);text=text.replace(current,previous);}
  assert.equal(sha(text),upgrade.baselineSHA256,'Exact pre-0.23 UI restored '+path);
 }
 text=reverseAcademyUI(path,text);
 const entry=audit020Round4Scope.files[path];assert.ok(entry,'Missing frozen 0.14.6 rule/codec source '+path);
 for(const [current,previous] of entry.hunks){assert.equal(text.split(current).length,2,'Exact round-four decision in '+path);text=text.replace(current,previous);}
 assert.equal(sha(text),entry.baselineSHA256,'Third audit source restored for '+path);return text;
}
const currentToHistoricalDescription=new Map();
for(const {frame,id,previous,current} of audit020Round4Scope.descriptions){
 const f=FRAMES[frame],actual=id==='passive'?f?.desc:f?.spells.find(p=>p.id===id)?.desc;
 assert.equal(actual,current,'Approved exact R4 wording '+frame+':'+id);
 assert.ok(previous!==current);assert.ok(!currentToHistoricalDescription.has(current));
 currentToHistoricalDescription.set(current,previous);
}
test('R4 exact source reversals include engine, presentation and canonical schema',()=>{
 const root=new URL('../',import.meta.url);
 for(const path of Object.keys(audit020Round4Scope.files)){
  const text=normalizeR4Source(readFileSync(new URL(path,root),'utf8'));
  reverseAudit020Round4Source(path,text);
 }
});
test('R4 approved UI deltas reject unexpected bytes and duplicated inverse hunks',()=>{
 const root=new URL('../',import.meta.url);
 for(const path of Object.keys(vfxUiScope.files)){
  const actual=normalizeR4Source(readFileSync(new URL(path,root),'utf8'));
  const entry=vfxUiScope.files[path],first=entry.hunks[0][0];
  assert.throws(()=>reverseAudit020Round4Source(path,actual+'\n// unreviewed mutation'),/Reviewed approved-pilot-and-lots-bcd UI digest/);
  assert.throws(()=>reverseAudit020Round4Source(path,actual.replace(first,first+first)),/Reviewed approved-pilot-and-lots-bcd UI digest/);
  const counterfeit={...vfxUiScope,files:{...vfxUiScope.files,[path]:{...entry,hunks:[entry.hunks[0],...entry.hunks]}}};
  assert.throws(()=>reverseReviewedUIStage(counterfeit,path,actual),/unique UI delta/);
  const restored=reverseReviewedUIStage(vfxUiScope,path,actual);
  if(post022UiScope.files[path])assert.throws(()=>reverseReviewedUIStage(post022UiScope,path,restored+'\n// unreviewed mutation'),/Reviewed approved-post-022-to-pre-vfx UI digest/);
 }
});
function reverseAudit020Round3Source(file,text){
 text=reverseAudit020Round4Source('public/echiquier/'+file,text);
 const entry=audit020Round3Scope.files[file];assert.ok(entry,'Missing frozen 0.14.5 rule source '+file);
 for(const [current,previous] of entry.hunks){assert.equal(text.split(current).length,2,'Exact round-three fix in '+file);text=text.replace(current,previous);}
 assert.equal(sha(text),entry.baselineSHA256,'Second audit source restored for '+file);return text;
}
function reverseAudit020Round2Source(file,text){
 text=reverseAudit020Round3Source(file,text);
 const entry=audit020Round2Scope.files[file];if(!entry)return text;
 for(const [current,previous] of entry.hunks){assert.equal(text.split(current).length,2,'Exact round-two fix in '+file);text=text.replace(current,previous);}
 assert.equal(sha(text),entry.baselineSHA256,'First audit source restored for '+file);return text;
}
function reverseAudit020Source(file,text){
 text=reverseAudit020Round2Source(file,text);
 const entry=audit020Scope.files[file];if(!entry)return text;
 for(const [current,previous] of entry.hunks){assert.equal(text.split(current).length,2,'Exact audited fix in '+file);text=text.replace(current,previous);}
 assert.equal(sha(text),entry.baselineSHA256,'Pre-audit source restored for '+file);return text;
}
// L19 Nidus balance exception: reverse only the exact authorized default and
// historical-default initialization literals. Every other engine byte remains
// under the original digest. Missing/duplicated or further edits fail closed.
const approvedNidusFormationChanges=Object.freeze([
 ["engine.mjs", "export function startFen(w,b,legacyNidusFormation=false){const row=c=>legacyNidusFormation===true&&c==='nidus'?'RNBRKBNR':FORMATIONS[c]||FORMATIONS.mag;", "export function startFen(w,b){const row=c=>FORMATIONS[c]||FORMATIONS.mag;"],
 ["engine.mjs", "f==='nidus'?(legacyNidusFormation===true?'1P1PP1P1':'PP1PP1PP'):", "f==='nidus'?'1P1PP1P1':"],
 ["engine.mjs", "export function newGame(w='mag',b='volt',fen,{rapid=false,seed,kitLevels,privateRollsV1,privateRollsV2,legacyNidusFormation=false}={}){", "export function newGame(w='mag',b='volt',fen,{rapid=false,seed,kitLevels,privateRollsV1,privateRollsV2}={}){"],
 ["engine.mjs", "const chess=new Chess(fen||startFen(w,b,legacyNidusFormation)),pos=map(chess);", "const chess=new Chess(fen||startFen(w,b)),pos=map(chess);"],
 ["wave2-frames.mjs", "nidus:'RNBNKBNR'", "nidus:'RNBRKBNR'"],
]);
// L19 Ash balance exception: only this exact helper and the two sampling calls.
const approvedAshThreatChanges=Object.freeze([
 ["engine.mjs", "// Hémorragie uses the existing base piece type (special geometry is still checked by attacked).\nconst ASH_CATEGORY=Object.freeze({p:0,n:1,b:1,r:2,q:2,k:3});\nfunction ashThreatens(g,pos,target,ash,terrain=g.terrain){\n const tier=ASH_CATEGORY[pos[target].type];\n return Object.entries(pos).some(([source,p])=>p.color===ash&&ASH_CATEGORY[p.type]>=tier&&attacked(g,pos,target,ash,terrain,source));\n}\n", ""],
 ["engine.mjs", "p.color===start&&!royal(p)&&ashThreatens(g,pos,s,enemy)", "p.color===start&&!royal(p)&&attacked(g,pos,s,enemy)"],
 ["engine.mjs", "if(ashThreatens(vv,pos,s,c,next))f.ashThreatTurn", "if(attacked(vv,pos,s,c,next))f.ashThreatTurn"],
]);
// Authorized Fireball lifetime only; restore this exact shared branch literal for the historical digest.
const approvedFireballLifetime=Object.freeze(["if(!clear(s))return null;desc.terrain={[s]:{kind:id==='fireball'?'fire':'ice',owner:c,until:g.ply+4}};","if(!clear(s))return null;desc.terrain={[s]:{kind:id==='fireball'?'fire':'ice',owner:c,until:g.ply+(id==='fireball'?2:4)}};"]);
// Authorized Ember economy exceptions only; exact hunks restored for the historical digest.
const approvedEmberEconomyChanges=Object.freeze([
  [
    "import {SQ,other,xy,delta,man,adjacent,at,boardMap as map,royal,allowedLanding,empty,activeTerrain,blocks,slippery,rayClear,attacked,kingInCheck,terrainPseudoMoves,fxAt,inRift,tokenAt,captureAllowed,pawnStop,pinnedPawn,forceImmune,day,cageAllows,pieceKind,noStop,cheb,wrapAt,moveAt,moveDelta,trinityLinked,material,lanternAllows,enemyHalf,blessedAt,sonarBypass,stoppingTile,heavyImmune,reserved,captureBypass,unitBlocks,webStops,minorKind,protectionPurge,immolationActive} from './terrain.mjs?v=20.0';\n".replace('terrain.mjs?v=20.0','terrain.mjs?v='+'17.0'),
    "import {SQ,other,xy,delta,man,adjacent,at,boardMap as map,royal,allowedLanding,empty,activeTerrain,blocks,slippery,rayClear,attacked,kingInCheck,terrainPseudoMoves,fxAt,inRift,tokenAt,captureAllowed,pawnStop,pinnedPawn,forceImmune,day,cageAllows,pieceKind,noStop,cheb,wrapAt,moveAt,moveDelta,trinityLinked,material,lanternAllows,enemyHalf,blessedAt,sonarBypass,stoppingTile,heavyImmune,reserved,captureBypass,unitBlocks,webStops,minorKind,protectionPurge} from './terrain.mjs?v=20.0';\n".replace('terrain.mjs?v=20.0','terrain.mjs?v='+'17.0')
  ],
  [
    "{id:'immolate',name:'Immolation',en:'Immolation',cd:0,uses:3,unlock:8,",
    "{id:'immolate',name:'Immolation',en:'Immolation',cd:0,uses:8,unlock:1,"
  ],
  [
    "export function frozenAt(g,s){const id=g.ids[s],p=g.chess.get(s),f=g.frozen[id];return Boolean(p&&(immolationActive(g,s,p)?fxAt(g,s).petrified>g.turns[p.color]:f&&f.until>g.turns[p.color]&&!(g.frames[p.color]==='equinox'&&day(s))&&!trinityLinked(g,p,s)&&!blessedAt(g,s,p.color)&&!(fxAt(g,s).furyUntil>g.ply||fxAt(g,s).chromaEffigy>g.ply)));}\nexport function burnedAt(g,s){return immolationActive(g,s);}\nexport const stunnedAt=(g,s)=>frozenAt(g,s)||!immolationActive(g,s)&&(fxAt(g,s).aegisUntil>g.ply||g.stun?.square===s&&!(g.frames[g.chess.get(s)?.color]==='equinox'&&day(s))&&!trinityLinked(g,g.chess.get(s),s)&&!blessedAt(g,s,g.chess.get(s)?.color)&&!(fxAt(g,s).furyUntil>g.ply||fxAt(g,s).chromaEffigy>g.ply))||!!tokenAt(g,s)&&tokenAt(g,s)!=='clone';\n",
    "export function frozenAt(g,s){const id=g.ids[s],p=g.chess.get(s),f=g.frozen[id];return Boolean(p&&f&&f.until>g.turns[p.color]&&!(g.frames[p.color]==='equinox'&&day(s))&&!trinityLinked(g,p,s)&&!blessedAt(g,s,p.color)&&!(fxAt(g,s).furyUntil>g.ply||fxAt(g,s).chromaEffigy>g.ply));}\nexport function burnedAt(g,s){const id=g.ids[s];return !!id&&(g.burned.w.includes(id)||g.burned.b.includes(id));}\nexport const stunnedAt=(g,s)=>frozenAt(g,s)||fxAt(g,s).aegisUntil>g.ply||g.stun?.square===s&&!(g.frames[g.chess.get(s)?.color]==='equinox'&&day(s))&&!trinityLinked(g,g.chess.get(s),s)&&!blessedAt(g,s,g.chess.get(s)?.color)&&!(fxAt(g,s).furyUntil>g.ply||fxAt(g,s).chromaEffigy>g.ply)||!!tokenAt(g,s)&&tokenAt(g,s)!=='clone';\n"
  ],
  [
    " if(!desc.castle&&(!desc.teleport||desc.springRebound))for(const m of moving)if(!m.revive&&!['n','venari','shadow','laika','merulina'].includes(pieceKind(g,m.from,m.p))&&!(desc.kind==='normal'&&desc.jumpPath)&&slippery(g,m.final,m.p.color,terrain)&&!forceImmune(g,m.p,m.final,terrain[m.final].owner,m.id)){\n",
    " if(!desc.castle&&(!desc.teleport||desc.springRebound))for(const m of moving)if(!m.revive&&!['n','venari','shadow','laika','merulina'].includes(pieceKind(g,m.from,m.p))&&!(desc.kind==='normal'&&desc.jumpPath)&&slippery(g,m.final,m.p.color,terrain)&&!forceImmune(g,m.p,m.final,terrain[m.final].owner)){\n"
  ],
  [
    "   if(empty(pos,exit)&&allowedLanding(m.p,exit)&&!unitBlocks(g,exit,m.p,m.from,terrain)&&cageAllows(g,m.final,exit,m.p.color,terrain)&&!forceImmune(g,m.p,m.final,t.owner,m.id)){\n",
    "   if(empty(pos,exit)&&allowedLanding(m.p,exit)&&!unitBlocks(g,exit,m.p,m.from,terrain)&&cageAllows(g,m.final,exit,m.p.color,terrain)&&!forceImmune(g,m.p,m.final,t.owner)){\n"
  ],
  [
    " // A lost/stored piece never regains Immolation on return or resurrection. Gains use committed occupancy, not traversed squares.\n for(const side of ['w','b'])if(team[side].immolationId&&!Object.entries(pos).some(([s,p])=>p.color===side&&!royal(p)&&ids[s]===team[side].immolationId))delete team[side].immolationId;\n const flameGain=!bonus&&g.frames[c]==='ember'?Object.entries(pos).filter(([s])=>next[s]?.kind==='fire'&&next[s].owner===c).length+(team[c].immolationId?1:0):0;\n",
    ""
  ],
  [
    " try{const ch=new Chess(fenFor(g,pos,affected,reset,ep,bonus));return {...desc,ch,ids,captures,terrain,next,land,moves:moving,fx,team,corrosion,freeze,profane,shieldHit,captureResolution,energyRefund,kullervoCD,dantePages,sonarCD,lavosCD,garudaCD,inkRefund,cyteCD,cathodeRefund,chromaReset,bryskoReset,sulfurCD,recalledIds,wave11State,offboard,storedIds,decreeAward,flameGain};}catch{return null;}\n",
    " try{const ch=new Chess(fenFor(g,pos,affected,reset,ep,bonus));return {...desc,ch,ids,captures,terrain,next,land,moves:moving,fx,team,corrosion,freeze,profane,shieldHit,captureResolution,energyRefund,kullervoCD,dantePages,sonarCD,lavosCD,garudaCD,inkRefund,cyteCD,cathodeRefund,chromaReset,bryskoReset,sulfurCD,recalledIds,wave11State,offboard,storedIds,decreeAward};}catch{return null;}\n"
  ],
  [
    "    if(!p||p.color!==c||royal(p)||immolationActive(g,s,p))return null;desc.team=[{color:c,immolationId:g.ids[s]}];\n",
    "    if(!p||royal(p)||g.burned[c].includes(g.ids[s]))return null;desc.burn=g.ids[s];\n"
  ],
  [
    " const teams=['w','b'].map(c=>Object.fromEntries(Object.entries(g.team[c]).flatMap(([k,v])=>typeof v==='boolean'||['cadenceCount','peaceId','solarFile','souls','pages','lastVerse','restraint','stars','activeBrother','decrees','challenge','jadeSong','sulfur','ice','adaptKind','laikaId','shards','lizzie','ampliCenter','immolationId','flameRemainder'].includes(k)?[[k,v]]:['venariPending','laikaPending'].includes(k)?[[k,Math.max(0,v-g.turns[c])]]:v>(['nightShield','blessing','adaptUntil','ampliUntil'].includes(k)?g.ply:g.turns[c])?[[k,v-(['nightShield','blessing','adaptUntil','ampliUntil'].includes(k)?g.ply:g.turns[c])]]:[])));\n",
    " const teams=['w','b'].map(c=>Object.fromEntries(Object.entries(g.team[c]).flatMap(([k,v])=>typeof v==='boolean'||['cadenceCount','peaceId','solarFile','souls','pages','lastVerse','restraint','stars','activeBrother','decrees','challenge','jadeSong','sulfur','ice','adaptKind','laikaId','shards','lizzie','ampliCenter'].includes(k)?[[k,v]]:['venariPending','laikaPending'].includes(k)?[[k,Math.max(0,v-g.turns[c])]]:v>(['nightShield','blessing','adaptUntil','ampliUntil'].includes(k)?g.ply:g.turns[c])?[[k,v-(['nightShield','blessing','adaptUntil','ampliUntil'].includes(k)?g.ply:g.turns[c])]]:[])));\n"
  ],
  [
    " if(a.flameGain){g.flames[c]+=a.flameGain;const total=(g.team[c].flameRemainder||0)+a.flameGain;g.bonus[c]+=Math.floor(total/3);if(total%3)g.team[c].flameRemainder=total%3;else delete g.team[c].flameRemainder;}\n",
    " if(a.burn){g.burned[c].push(a.burn);g.flames[c]++;if(g.burned[c].length%3===0)g.bonus[c]++;}\n"
  ]
]);
// Authorized Destin loss-only correction; preserve every existing eligibility exclusion.
const approvedDoomLoss=Object.freeze(["f.markOwner===c&&f.mark>g.ply&&id!==cap.id&&!cap.saved&&!cap.token&&!cap.golem","f.markOwner===c&&f.mark>g.ply&&id!==cap.id&&!cap.token&&!cap.golem"]);
// Authorized Wukong Defy schedule: restore only these exact source hunks for the historical digest.
const approvedWukongDefyChanges=Object.freeze([
  [
    " function thaw(entry,phase,move=false){const f={...entry.fx};if(entry.type==='belly'){const p=entry.p,dp=phase.ply-entry.storedPly,dt=phase.turns[p.color]-entry.storedTurns[p.color],de=phase.turns[other(p.color)]-entry.storedTurns[other(p.color)];for(const k of ['silence','slow','petrified','stoneStripped','darkVerse','noAdvanceUntil','ashThreatTurn','nyxRange','anchorUntil','willoAt','hasteAt','thornAt','specialistAt','floodSlow'])if(Number.isFinite(f[k]))f[k]+=dt;if(Number.isFinite(f.parade))f.parade+=de;for(const k of ['mark','rift','shadow','expires','trap','eclipse','shieldUntil','defy','defySilenceAt','kinetic','smoke','wellGuard','furyUntil','vampire','gloom','guard','triumph','lantern','razor','curseUntil','sonar','splinter','elude','frontGuard','pillageHeavy','aegisUntil','thrall','stripBlessing','stripNight','ink','talons','omamori','riposte','cyteMark','ammoUntil','dynarGuard','cathodeUntil','chromaEffigy','aqualames','sulfurMark','givre','laikaLinkUntil','stripAdapt','radiationUntil','crystalUntil','crystallizedUntil'])if(Number.isFinite(f[k]))f[k]+=dp;if(entry.frozen&&entry.frozen.until>entry.storedTurns[p.color])freeze.push({id:entry.id,color:p.color,until:entry.frozen.until+dt});}expireShield(f,phase.ply);if(move&&['p','r','k'].includes(entry.p.type))f.hasMoved=true;return f;}\n",
    " function thaw(entry,phase,move=false){const f={...entry.fx};if(entry.type==='belly'){const p=entry.p,dp=phase.ply-entry.storedPly,dt=phase.turns[p.color]-entry.storedTurns[p.color],de=phase.turns[other(p.color)]-entry.storedTurns[other(p.color)];for(const k of ['silence','slow','petrified','stoneStripped','darkVerse','noAdvanceUntil','ashThreatTurn','nyxRange','anchorUntil','willoAt','hasteAt','thornAt','specialistAt','floodSlow'])if(Number.isFinite(f[k]))f[k]+=dt;if(Number.isFinite(f.parade))f.parade+=de;for(const k of ['mark','rift','shadow','expires','trap','eclipse','shieldUntil','defy','kinetic','smoke','wellGuard','furyUntil','vampire','gloom','guard','triumph','lantern','razor','curseUntil','sonar','splinter','elude','frontGuard','pillageHeavy','aegisUntil','thrall','stripBlessing','stripNight','ink','talons','omamori','riposte','cyteMark','ammoUntil','dynarGuard','cathodeUntil','chromaEffigy','aqualames','sulfurMark','givre','laikaLinkUntil','stripAdapt','radiationUntil','crystalUntil','crystallizedUntil'])if(Number.isFinite(f[k]))f[k]+=dp;if(entry.frozen&&entry.frozen.until>entry.storedTurns[p.color])freeze.push({id:entry.id,color:p.color,until:entry.frozen.until+dt});}expireShield(f,phase.ply);if(move&&['p','r','k'].includes(entry.p.type))f.hasMoved=true;return f;}\n"
  ],
  [
    " if(desc.kind==='normal'&&g.frames[c]==='oberon')for(const m of moving){const s=Object.keys(ids).find(s=>ids[s]===m.id);if(!s||!blessedAt(g,s,c,terrain))continue;const f=fx[m.id]||{};for(const k of ['silence','defySilenceAt','slow','darkVerse','noAdvanceUntil','spores','sporeOwner','idle','mark','markOwner','ashThreatTurn','vampire','vampireOwner','curseId','curseOwner','curseUntil','rift','riftOwner','riftGroup','petrified'])delete f[k];fx[m.id]=f;desc.purgeIds=[...(desc.purgeIds||[]),m.id];}\n",
    " if(desc.kind==='normal'&&g.frames[c]==='oberon')for(const m of moving){const s=Object.keys(ids).find(s=>ids[s]===m.id);if(!s||!blessedAt(g,s,c,terrain))continue;const f=fx[m.id]||{};for(const k of ['silence','slow','darkVerse','noAdvanceUntil','spores','sporeOwner','idle','mark','markOwner','ashThreatTurn','vampire','vampireOwner','curseId','curseOwner','curseUntil','rift','riftOwner','riftGroup','petrified'])delete f[k];fx[m.id]=f;desc.purgeIds=[...(desc.purgeIds||[]),m.id];}\n"
  ],
  [
    "  for(const f of Object.values(fx)){expireShield(f,nextPly);if(Number.isFinite(f.defySilenceAt)&&f.defySilenceAt<nextPly)delete f.defySilenceAt;}\n",
    "  for(const f of Object.values(fx))expireShield(f,nextPly);\n"
  ],
  [
    " const timers=['silence','slow','parade','rift','mark','shadow','expires','trap','eclipse','petrified','shieldUntil','defy','defySilenceAt','kinetic','omamori','riposte','ink','nyxRange','talons','frontGuard','pillageHeavy','aegisUntil','thrall','stripBlessing','stripNight','stoneStripped','sonar','splinter','elude','smoke','wellGuard','furyUntil','noAdvanceUntil','ashThreatTurn','vampire','gloom','guard','triumph','darkVerse','lantern','razor','curseUntil','anchorUntil','willoAt','hasteAt','thornAt','cyteMark','ammoUntil','dynarGuard','cathodeUntil','chromaEffigy','aqualames','sulfurMark','givre','laikaLinkUntil','stripAdapt','radiationUntil','crystalUntil','crystallizedUntil','specialistAt','floodSlow'];\n const effects=Object.entries(g.ids).sort().flatMap(([s,id])=>{const f=g.fx[id];if(!f)return [];const p=g.chess.get(s),out={};for(const [k,v] of Object.entries(f).sort()){if(timers.includes(k)){const now=['silence','slow','petrified','stoneStripped','nyxRange','noAdvanceUntil','ashThreatTurn','darkVerse','anchorUntil','willoAt','hasteAt','thornAt','specialistAt','floodSlow'].includes(k)?g.turns[p.color]:k==='parade'?g.turns[other(p.color)]:g.ply;if(v>now||['hasteAt','willoAt','ashThreatTurn','thornAt','specialistAt','defySilenceAt'].includes(k)&&v===now)out[k]=v-now;}else out[k]=v;}return Object.keys(out).length?[[s,out]]:[];});\n",
    " const timers=['silence','slow','parade','rift','mark','shadow','expires','trap','eclipse','petrified','shieldUntil','defy','kinetic','omamori','riposte','ink','nyxRange','talons','frontGuard','pillageHeavy','aegisUntil','thrall','stripBlessing','stripNight','stoneStripped','sonar','splinter','elude','smoke','wellGuard','furyUntil','noAdvanceUntil','ashThreatTurn','vampire','gloom','guard','triumph','darkVerse','lantern','razor','curseUntil','anchorUntil','willoAt','hasteAt','thornAt','cyteMark','ammoUntil','dynarGuard','cathodeUntil','chromaEffigy','aqualames','sulfurMark','givre','laikaLinkUntil','stripAdapt','radiationUntil','crystalUntil','crystallizedUntil','specialistAt','floodSlow'];\n const effects=Object.entries(g.ids).sort().flatMap(([s,id])=>{const f=g.fx[id];if(!f)return [];const p=g.chess.get(s),out={};for(const [k,v] of Object.entries(f).sort()){if(timers.includes(k)){const now=['silence','slow','petrified','stoneStripped','nyxRange','noAdvanceUntil','ashThreatTurn','darkVerse','anchorUntil','willoAt','hasteAt','thornAt','specialistAt','floodSlow'].includes(k)?g.turns[p.color]:k==='parade'?g.turns[other(p.color)]:g.ply;if(v>now||['hasteAt','willoAt','ashThreatTurn','thornAt','specialistAt'].includes(k)&&v===now)out[k]=v-now;}else out[k]=v;}return Object.keys(out).length?[[s,out]]:[];});\n"
  ]
]);
// L20 Yareli: only her mirrored starting placement changes (base type and castle rights remain unchanged).
const approvedYareliFormationChanges=Object.freeze([
 ["wave10-frames.mjs", "yareli:'QNBQKBNR'", "yareli:'1NBQKBNR'"],
 ["engine.mjs", "f==='oraxia'?'P6P':f==='jade'", "f==='oraxia'?'P6P':f==='yareli'?'P7':f==='jade'"],
 ["engine.mjs", "f==='zephyr'?'1PPPPPP1':f==='jade'", "f==='zephyr'?'1PPPPPP1':f==='yareli'?'QPPPPPPP':f==='jade'"],
 ["engine.mjs", "yareli:[['a1','merulina']]", "yareli:[['a2','merulina']]"],
]);
function originalFormationSource(file,text){
 if(file==='engine.mjs')for(const [current,original] of approvedWukongDefyChanges){assert.equal(text.split(current).length,2,'Exact authorized Wukong Defy change: '+current);text=text.replace(current,original);}
 if(file==='engine.mjs'){const [current,original]=approvedDoomLoss;assert.equal(text.split(current).length,2,'Exact authorized Destin loss-only change');text=text.replace(current,original);}
 if(file==='engine.mjs')for(const [current,original] of approvedEmberEconomyChanges){assert.equal(text.split(current).length,2,'Exact authorized Ember economy change: '+current);text=text.replace(current,original);}
 if(file==='engine.mjs'){const [current,original]=approvedFireballLifetime;assert.equal(text.split(current).length,2,'Exact authorized Fireball lifetime change');text=text.replace(current,original);}
 for(const [name,current,original] of [...approvedNidusFormationChanges,...approvedAshThreatChanges,...approvedYareliFormationChanges])if(name===file){assert.equal(text.split(current).length,2,'Exact authorized balance change: '+current);text=text.replace(current,original);}
 return text;
}
// Digest from 8d8a5ab: mask ONLY exact registered description literals. Every other source character is preserved, except checkout CRLF and the audited 20.0 import cache stamp.
test('all 268 descriptions, tiers and earlier mechanics digest preserved outside exact approved changes and audited fixes',()=>{
 const dir=new URL('../public/echiquier/',import.meta.url),files=readdirSync(dir).filter(x=>x==='engine.mjs'||/^wave\d+-frames\.mjs$/.test(x)).sort();
 const texts=Object.values(FRAMES).flatMap(f=>[f.desc,...f.spells.map(p=>p.desc)]).map(t=>currentToHistoricalDescription.get(t)??t);
 assert.deepEqual(FRAME_TIERS.map(t=>t.keys.length),[3,14,24,21,5]);assert.equal(texts.length,268);assert.equal(new Set(texts).size,268);
 const found=new Set();let data='';
 for(const file of files){let t=readFileSync(new URL(file,dir),'utf8').replace(/\r\n/g,'\n').replace(/(\.mjs\?v=)(?:20\.0|21\.[012]|22\.0)(?=['"])/g,(_,prefix)=>prefix+'17.0');t=originalFormationSource(file,reverseAudit020Source(file,t));for(const desc of texts){for(const q of ['"',"'"]){const lit=q+desc.replaceAll('\\','\\\\').replaceAll(q,'\\'+q)+q;if(t.includes(lit)){assert.equal(t.split(lit).length,2,desc);t=t.replace(lit,'<DESC>');found.add(desc);}}}data+=file+'\0'+t+'\0';}
 assert.equal(found.size,268);assert.equal(sha(data),'6bf384b59a2888540df35f3adb5eee6933f325c62b5e0f4738721685647f22df');
 const projection=Object.entries(FRAMES).map(([id,f])=>[id,{...f,desc:undefined,spells:f.spells.map(p=>({...p,desc:undefined}))}]);const immolate=projection.find(([id])=>id==='ember')[1].spells.find(p=>p.id==='immolate');assert.equal(immolate.uses,3);assert.equal(immolate.unlock,8);immolate.uses=8;immolate.unlock=1;assert.equal(sha(JSON.stringify(projection)),'10207d6111dd6eaec3353b12aa0accbb6d3e93e221c817f6e530e7062e90fed9');
});
test('canonical language distinguishes four different restrictions and absorbable/absolute guards',()=>{
 const s=(f,id)=>FRAMES[f].spells.find(p=>p.id===id).desc;
 for(const [f,id] of [['citrine','prismgem'],['nokko','sporesource'],['brysko','corebreaker']])assert.match(s(f,id),/ne peu(?:t|vent) pas capturer|interdit (?:de capturer|la capture)/i);
 assert.match(s('banshee','silence'),/ne peut lancer aucun pouvoir/);assert.match(s('loki','disarm'),/limite la portée/i);
 for(const [f,id] of [['rhino','ironskin'],['kullervo','recompense'],['narin','naraemagi']])assert.match(s(f,id),/bouclier absorbant/i);
 assert.match(s('nezha','halo'),/immobilise l’attaquant autre que le Roi/);assert.match(s('harrow','pact'),/incapturables/i);assert.match(s('wukong','defy'),/incapturable/i);
 assert.match(s('atlas','petrify'),/cesse d’attaquer/);assert.match(s('nezha','halo'),/bouclier absorbant/i);assert.match(s('loki','decoy'),/Invoque un Leurre/);assert.match(s('grendel','feast'),/Ventre.*case.*libérée/);assert.match(s('follie','pleinair'),/Ballons.*hors plateau/);assert.match(s('titania','enchant'),/ne peut pas capturer à son prochain tour/);
 assert.match(s('frost','avalanche'),/à leur prochain tour/);assert.match(s('protea','fan'),/consomme le tour et déclenche le CD/);
});

// L20 all action files: exact reviewed line replacements only. The baseline
// hashes are the 0.19 product, normalized solely by the cache stamp as above.
const l20ActionScope=JSON.parse(readFileSync(new URL('./fixtures/l20-action-scope.json',import.meta.url),'utf8'));
test('all wave action sources preserve the historical L20 digest after exact audited fixes',()=>{
 const dir=new URL('../public/echiquier/',import.meta.url);
 assert.deepEqual(Object.keys(l20ActionScope.hashes).sort(),readdirSync(dir).filter(x=>/^wave\d+-actions\.mjs$/.test(x)).sort());
 for(const [file,expected] of Object.entries(l20ActionScope.hashes)){let text=readFileSync(new URL(file,dir),'utf8').replace(/\r\n/g,'\n').replace(/(\.mjs\?v=)(?:19\.0|20\.0|21\.[012]|22\.0)(?=['"])/g,(_,p)=>p+'17.0');text=reverseAudit020Source(file,text);for(const [name,current,original] of l20ActionScope.approved)if(name===file){assert.equal(text.split(current).length,2,'Exact authorized duration: '+current);text=text.replace(current,original);}assert.equal(sha(text),expected,file);}
});

// Terrain was unchanged in round one, and has exactly the audited protection-purge edits in round two.
test('terrain source restores exact first audit digest after approved purge fixes',()=>{
 const t=readFileSync(new URL('../public/echiquier/terrain.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n').replace(/(\.mjs\?v=)(?:19\.0|20\.0|21\.[012]|22\.0)(?=['"])/g,(_,p)=>p+'17.0');
 reverseAudit020Round2Source('terrain.mjs',t);
});
