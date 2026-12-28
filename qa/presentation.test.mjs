import assert from 'node:assert/strict';
import {FRAMES,newGame,normalMoves,spellActions,snapshot,playSpell,playMove,simulateLegalOption} from '../public/echiquier/engine.mjs';
import {actionPreview,zoneEdges,checkPaths,terrainToken,terrainTokens,geometryInfo,pieceStatuses} from '../public/echiquier/presentation.mjs';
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
