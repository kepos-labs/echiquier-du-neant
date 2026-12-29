import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FRAMES,newGame,normalMoves,spellActions} from '../public/echiquier/engine.mjs';
import {pieceKind} from '../public/echiquier/terrain.mjs';
import {actionPreview,terrainToken} from '../public/echiquier/presentation.mjs';
import {pieceArt,terrainArt,resourceArt,statusArt,detachedKind} from '../public/echiquier/art.mjs';
const special=['golem','venari','laika','sentient','merulina','seraph','weaver','demon','twin','sirius','orion','shadow','decoy','clone','molt','turret','effigy','oversphere','prism','mallet','mushroom_amanite','mushroom_dawn'];
const seen=new Set();
const checkAsset=async a=>{assert.ok(a);for(const n of [96,192]){const data=await readFile(new URL('../public/echiquier/art/'+a+'-'+n+'.webp',import.meta.url));assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length<120000);}};
for(const k of special){const a=pieceArt(k);assert.equal(a,'unit/'+k);await checkAsset(a);}
for(const [k,name] of Object.entries({p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'})){assert.equal(pieceArt(k),'unit/'+name);await checkAsset(pieceArt(k));}
for(const k of ['unknown',null])assert.equal(pieceArt(k),null);
for(const id of Object.keys(FRAMES))for(const g of [newGame(id,'mag'),newGame('mag',id)])for(const s of Object.keys(g.ids)){const p=g.chess.get(s),k=pieceKind(g,s,p);if(special.includes(k)){seen.add(k);assert.equal(pieceArt(k),'unit/'+k);}}
assert.ok(seen.size>=11);
assert.equal(detachedKind({p:{type:'n'},fx:{venari:true}}),'venari');assert.equal(detachedKind({p:{type:'q'},fx:{special:'seraph'}}),'seraph');assert.equal(detachedKind({p:{type:'p'},fx:{token:'mue'}}),'molt');
const atlas=newGame('atlas','mag');const move=normalMoves(atlas,'c3').find(a=>a.to==='c4');assert.ok(move);assert.equal(actionPreview(atlas,move).markers.find(m=>m.square==='c4'&&m.kind==='arrival').logicalKind,'golem');
const frost=newGame('frost','mag',undefined,{rapid:true}); const cast=spellActions(frost,'freeze')[0];assert.ok(cast);assert.equal(terrainArt({kind:'ice'}),'ground/ice');
for(const [kind,ids] of [['thread',['slow','stasis','barrage']],['reservoir',['haste','vitality']]])for(const mode of ids)await checkAsset(terrainArt({kind,mode}));
assert.equal(terrainArt({kind:'thread',mode:'unknown'}),null);assert.equal(terrainArt({kind:'unknown'}),null);
for(const k of ['fire','ice','spring','noStop','flood','corrosion','mine','web','alchemical','blessed','infested','wall','glass','anvil','pillar','portal','zipline','orb','photon','blackhole','bastille','cage','reap','lightwell','jadeWell'])await checkAsset(terrainArt({kind:k}));
for(const key of ['Flammes','Cadence','Soufre','Glace','Retenue','Âmes','Pages','Éclats','Lizzie'])await checkAsset(resourceArt(key));
for(const k of ['absorb','absolute','conditional','root','range','rift','stone','smoke','expose'])await checkAsset(statusArt(k));
assert.equal(statusArt('disarm'),null);
console.log('VFX: 22 logical types, '+seen.size+' initial formation types, simulated identities, terrain, resource assets');
