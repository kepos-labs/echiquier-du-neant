import assert from 'node:assert/strict';
import {FRAMES,newGame,normalMoves,spellActions,snapshot,playSpell,playMove,simulateLegalOption} from '../public/echiquier/engine.mjs';
import {refusalHint,actionPreview,zoneEdges,checkPaths,terrainToken,terrainTokens,geometryInfo,pieceStatuses} from '../public/echiquier/presentation.mjs';
const g=newGame('mag','frost',undefined,{rapid:true}); const before=snapshot(g);
const m=normalMoves(g,'e2').find(a=>a.to==='e4');
const preview=actionPreview(g,m);
assert.equal(preview.trigger,'e4');assert.ok(preview.markers.some(x=>x.square==='e4'&&x.kind==='arrival'));
assert.equal(preview.segments[0].from,'e2');assert.equal(preview.segments[0].to,'e4');
assert.deepEqual(snapshot(g),before);
const a=spellActions(g,'pull','e7').find(a=>a.to==='e5');assert.ok(actionPreview(g,{action:a,spellId:'pull'}).segments.some(x=>x.kind==='push'));
assert.deepEqual(snapshot(g),before);
assert.equal(zoneEdges(['d4','e4','d5','e5']).length,8);
assert.equal(actionPreview(g,null),null);
console.log('Preview: pure, exact arrival, forced movement and perimeter');

const frost=newGame('frost','mag','4k3/4p3/8/8/8/8/8/4K2R w - - 0 1',{rapid:true});assert.ok(playSpell(frost,'freeze','e6','e6'));const cold=normalMoves(frost,'e7').find(a=>a.to==='e6');const ice=actionPreview(frost,cold);assert.equal(ice.trigger,'e6');assert.ok(ice.markers.some(x=>x.square==='e5'&&x.kind==='arrival'));assert.ok(ice.segments.some(x=>x.kind==='slide'&&x.to==='e5'));
const rhino=newGame('rhino','mag','4k3/8/8/8/4r3/8/4P3/4K3 w - - 0 1',{rapid:true});assert.ok(playSpell(rhino,'ironskin','e2','e2'));const hit=normalMoves(rhino,'e4').find(a=>a.to==='e2');const shield=actionPreview(rhino,hit);assert.ok(shield.markers.some(x=>x.kind==='shield'));assert.ok(!shield.markers.some(x=>x.kind==='removed'));assert.ok(shield.segments.some(x=>x.kind==='bounce'&&x.to==='e4'));
const zephyr=newGame('mag','zephyr','4k3/8/8/8/r2P3K/8/8/8 w - - 0 1',{rapid:true});assert.ok(checkPaths(zephyr).some(x=>x.kind==='wrap'&&x.from==='a4'&&x.to==='h4'));
console.log('Preview: ice landing, shield return, cylindrical check');

const tokenModes=['slow','stasis','barrage'].map(mode=>terrainToken({kind:'thread',mode,owner:'w',until:4},0));assert.equal(new Set(tokenModes.map(t=>t.kind)).size,3);assert.equal(new Set(tokenModes.map(t=>t.icon)).size,3);assert.ok(!tokenModes[0].rule.includes('STOP')&&!tokenModes[1].rule.includes('STOP')&&tokenModes[2].rule.includes('STOP'));
const corrode=newGame('saryn','mag');corrode.corrosion.e4={owner:'w',until:4};assert.match(terrainTokens(corrode,'e4')[0].rule,/pions adverses/);
const jade=newGame('jade','mag');assert.match(geometryInfo(jade,'d2'),/orthogonale : 4.*diagonale : 4/);
const caliban=newGame('caliban','mag');assert.match(geometryInfo(caliban,'c1'),/orthogonale : 1.*diagonale : 3/);
const immunity=newGame('excalibur','equinox','4k3/8/8/3n4/3P4/8/8/4K3 w - - 0 1',{rapid:true});const immBefore=snapshot(immunity),blind=spellActions(immunity,'blind').find(a=>a.to==='d5');assert.ok(blind?.freeze?.length);const option={action:blind,spellId:'blind'};const immPreview=actionPreview(immunity,option);assert.ok(!immPreview.markers.some(x=>x.kind==='root'&&x.square==='d5'));const simulated=simulateLegalOption(immunity,option);assert.deepEqual(snapshot(immunity),immBefore);assert.ok(playSpell(immunity,'blind',blind.from,blind.to));const sanitise=g=>{const state=snapshot(g);state.log=state.log.map(({text,...m})=>m);return JSON.parse(JSON.stringify(state));};assert.deepEqual(sanitise(simulated),sanitise(immunity));
// Use a real formation (the logical Méruline identity lives in fx), then fixture an attacking rook on a3.
const mer=newGame('yareli','mag','4k3/8/8/8/8/r7/N7/4K3 b - - 0 1',{rapid:true});mer.fx[mer.ids.a2]={special:'merulina'};const target=normalMoves(mer,'a3').find(a=>a.to==='a2');assert.ok(target?.action.captureResolution==='merulina');const trans=actionPreview(mer,target);assert.ok(trans.markers.some(x=>x.kind==='transform'&&x.square==='a2'&&x.piece.type==='n'));assert.ok(!trans.markers.some(x=>x.kind==='arrival'&&x.square==='a2'));
console.log('Preview: committed immunity, real transformation, terrain modes and special geometry');

let count=0;for(const id of Object.keys(FRAMES)){const g=newGame(id,'mag',undefined,{rapid:true}),before=snapshot(g);for(const sp of FRAMES[id].spells){const a=spellActions(g,sp.id)[0];if(a){assert.ok(actionPreview(g,{action:a,spellId:sp.id}));count++;}}assert.deepEqual(snapshot(g),before);}
assert.ok(count>=121);console.log('Preview smoke: '+count+' available powers across 67 Warframes, pure');

function previewSpell(state,spellId,from,to=from){
 const action=spellActions(state,spellId,from).find(a=>a.to===to);
 assert.ok(action,spellId);
 const saved=snapshot(state);
 const result=actionPreview(state,{action,spellId,to});
 assert.deepEqual(snapshot(state),saved);
 return result;
}
{
 const state=newGame('hydroid','rhino','7k/8/8/8/1R2r3/8/6N1/K7 w - - 0 1',{rapid:true});
 assert.ok(playSpell(state,'tempest','f4','f5'));
 assert.ok(playSpell(state,'ironskin','e4','e4'));
 const {summary}=previewSpell(state,'tidalsurge','b4','d4');
 assert.match(summary,/b4 → d4/);assert.match(summary,/e4 → f4/);
 assert.match(summary,/Bouclier absorbant.*f4/);
 assert.ok(playSpell(state,'tidalsurge','b4','d4'));
 assert.equal(state.ids.f4,'b:e4');assert.ok(!state.fx[state.ids.f4].shield);
}
{
 const state=newGame('grendel','volt','4k3/8/8/3n4/3R4/8/8/K7 w - - 0 1',{rapid:true});
 assert.match(previewSpell(state,'feast','d4','d5').summary,/Ventre.*d5/);
 assert.match(refusalHint(state,'d5'),/adverse/);
 assert.match(refusalHint(state,'b2'),/vide/);
 assert.match(refusalHint(state,'b2','d4'),/d4.*b2/);
 assert.match(refusalHint(state,'b2','d4','feast'),/cible/i);
 state.frozen[state.ids.d4]={color:'w',until:1};
 assert.match(refusalHint(state,'d4'),/immobilis/);
}
{
 const previews=[7,9].map(seed=>previewSpell(newGame('koumei','volt',undefined,{rapid:true,seed}),'kumihimo','a3','c3'));
 assert.deepEqual(previews[0],previews[1]);assert.match(previews[0].summary,/dés/);
 assert.deepEqual(previews[0].zones,[]);assert.deepEqual(previews[0].markers,[]);
}
console.log('PASS tactical previews: forced arrival, shield, storage, uncertain roll, known and unknown refusals');

{
 const state=newGame('banshee','volt',undefined,{rapid:true});
 const preview=previewSpell(state,'silence','global');
 assert.match(preview.summary,/Noirs : Pouvoirs bloqués/);
 assert.equal(state.team.b.abilitiesDisabled,undefined);
}

{
 const lab=(w,fen)=>newGame(w,'volt',fen,{rapid:true,seed:9});
 const mag=lab('mag','7k/3p4/8/2R1R3/8/8/8/K7 w - - 0 1');
 assert.match(previewSpell(mag,'pull','d7','d5').focus,/d7 → d5.*avance bloquée/);
 const frost=lab('frost','7k/8/8/3n4/3RP3/8/8/K7 w - - 0 1');
 const ice=previewSpell(frost,'avalanche','d4');
 assert.match(ice.focus,/allié.*e4/i);assert.match(ice.focus,/adverse.*d5/i);
 const follie=lab('follie','7k/8/3n4/8/8/8/8/K7 w - - 0 1');
 follie.fx[follie.ids.d6]={ink:10,inkOwner:'w'};
 assert.match(previewSpell(follie,'pleinair','d6').focus,/réservée.*d6/);
 assert.ok(playSpell(follie,'pleinair','d6','d6'));assert.ok(playMove(follie,'h8','g8'));
 assert.match(previewSpell(follie,'balloonPop','global').focus,/d6.*gratuit/);
 const grendel=lab('grendel','7k/8/8/3n4/3R1R2/8/8/K7 w - - 0 1');
 assert.match(previewSpell(grendel,'feast','d4','d5').focus,/Ventre 1\/2.*d5.*libre/);
 assert.ok(playSpell(grendel,'feast','d4','d5'));assert.ok(playMove(grendel,'h8','g8'));
 assert.match(previewSpell(grendel,'nourish','d4','f4').focus,/Riposte.*d4.*f4.*Festin/);
 assert.match(previewSpell(grendel,'regurgitate','belly:'+encodeURIComponent(Object.keys(grendel.offboard)[0])+':d4','d5').focus,/d8/);
 const hydro=lab('hydroid','7k/8/8/3p4/3R4/8/8/K7 w - - 0 1');
 hydro.terrain.d5={kind:'flood',owner:'w',until:6};
 assert.match(previewSpell(hydro,'tentacledeluge','d5').focus,/d5/);
 const twins=newGame('siriusorion','volt',undefined,{rapid:true});
 assert.match(previewSpell(twins,'sanctuary','mode:blackhole','e5').focus,/Orion.*1\/4/);
 console.log('PASS H30 six tactical kits, real landing, reserved vs free, root by side, stars');
}
