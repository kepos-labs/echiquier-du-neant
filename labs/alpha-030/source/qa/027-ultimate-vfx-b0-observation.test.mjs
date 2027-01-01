import test from 'node:test';
import assert from 'node:assert/strict';
import {createVisualRegistry,observeDuelVisuals,pickVisualFields} from '../public/echiquier/ultimate-vfx-registry.mjs';
const signature={kitId:'frost',spellId:'avalanche',stages:['cast'],limits:{status:8},values:{status:['immobile']},appearance:{color:'#b8e4f0',motif:'ice',duration:360}};
const shape={turn:'integer',units:[{id:'id',square:'square',seat:'seat',immobile:'boolean',until:'integer',logical:{enum:['clone','pawn']}}]};
const base={frames:{w:'frost',b:'volt'}};
const registry=(observation,shapeOverride=shape)=>createVisualRegistry([{id:'b1',kitIds:['frost'],signatures:[signature],observation:shapeOverride,observeDuel:()=>observation,deriveDuel:()=>[],deriveFour:()=>[]}]);
const observe=(value,override)=>observeDuelVisuals({},base,registry(value,override),{kind:'spell',spellId:'avalanche'});
const json=value=>JSON.parse(JSON.stringify(value));
const SAFE={turn:2,units:[{id:'w:a1',square:'a1',seat:'w',immobile:true,until:3,logical:'clone'}]};
const forbidden=['token','accessToken','ACCESS_TOKEN','refresh-token','SeatToken','session','account','accountId','ACCOUNT_ID','email','eMail','credential','credentials','CredentialHash','passwordHash','Passkey','apiKey','API_KEY','privateRollsV1','PRIVATE_ROLLS_V2','futureRolls','rngSeed','RNG_SEED','seed','auth','cookie','uuid','account.email','__proto__','constructor','prototype'];
const mark='TEST_SENTINEL';

test('B0 observer rejects unlisted or sensitive keys at any depth, including casing and dotted path spellings',()=>{
 for(const field of forbidden){
  assert.deepEqual(observe({...SAFE,[field]:mark}),{},`root ${field}`);
  assert.deepEqual(observe({...SAFE,units:[{...SAFE.units[0],[field]:mark}]}),{},`nested ${field}`);
 }
 assert.deepEqual(observe({...SAFE,unexpected:1}),{});
 assert.deepEqual(observe({...SAFE,units:[{...SAFE.units[0],unexpected:1}]}),{});
});
test('sensitive observation fields cannot be declared, even recursively in a static manifest',()=>{
 for(const field of forbidden){
  assert.throws(()=>registry(SAFE,{[field]:'id'}),`root ${field}`);
  assert.throws(()=>registry(SAFE,{units:[{[field]:'id'}]}),`nested ${field}`);
 }
});
test('typed observations preserve actual state values, immutable shape and detached output',()=>{
 const mutable={turn:'integer',units:[{id:'id',square:'square',seat:'seat',logical:{enum:['clone']}}]};
 const value={turn:2,units:[{id:'w:a1',square:'a1',seat:'w',logical:'clone'}]};
 const r=registry(value,mutable);
 mutable.units[0].logical.enum.push('other');mutable.units[0].token='id';
 const extracted=observeDuelVisuals({},base,r);
 assert.deepEqual(json(extracted),{b1:value});
 value.units[0].id='w:a2';assert.equal(extracted.b1.units[0].id,'w:a1');
 assert.ok(Object.isFrozen(r.slices[0].observation.units[0].logical.enum));
 assert.deepEqual(observe({...SAFE,units:[{...SAFE.units[0],logical:'other'}]}),{});
 assert.deepEqual(observe({...SAFE,turn:'2'}),{});
 assert.deepEqual(observe({...SAFE,units:[{...SAFE.units[0],square:'z9'}]}),{});
 assert.deepEqual(observe({...SAFE,units:[{...SAFE.units[0],id:'test@example.invalid'}]}),{});
});
test('explicit field projection recursively copies only allowed fields and never returns raw nested data',()=>{
 const record={turn:2,token:mark,accessToken:mark,account:{email:'test@example.invalid'},units:[{...SAFE.units[0],credentials:mark,privateRollsV2:[1,2,3],token:mark}]};
 const projected=pickVisualFields(record,shape);
 assert.deepEqual(json(projected),SAFE);
 record.units[0].id='w:a2';assert.equal(projected.units[0].id,'w:a1');
 assert.equal(JSON.stringify(projected).includes(mark),false);
 for(const field of forbidden)assert.deepEqual(pickVisualFields({[field]:mark},{[field]:'id'}),{},`field ${field}`);
 assert.deepEqual(pickVisualFields(record,['units','token']),{},'legacy key-array cannot copy raw structures');
});
test('no explicit observation shape means no data; accessors are not executed',()=>{
 const slice={id:'b1',kitIds:['frost'],signatures:[signature],observeDuel:()=>({turn:2}),deriveDuel:()=>[],deriveFour:()=>[]};
 assert.deepEqual(observeDuelVisuals({},base,createVisualRegistry([slice])),{});
 let hits=0;const unsafe={...SAFE};Object.defineProperty(unsafe,'turn',{enumerable:true,get(){hits++;return 2;}});
 assert.deepEqual(observe(unsafe),{});assert.deepEqual(pickVisualFields(unsafe,shape),{});assert.equal(hits,0);
});

import {newGame} from '../public/echiquier/engine.mjs';
test('real spawned Mirage public logical token can be named without projecting an ambiguous raw token key',()=>{
 const g=newGame('mirage','frost',undefined,{rapid:true});
 const inputs=Object.entries(g.ids).filter(([,id])=>g.fx[id]?.token==='clone');assert.equal(inputs.length,2);
 const slice={id:'b1',kitIds:['frost'],signatures:[signature],observation:{units:[{id:'id',square:'square',logical:{enum:['clone']}}]},observeDuel:game=>({units:Object.entries(game.ids).filter(([,id])=>game.fx[id]?.token==='clone').map(([square,id])=>({square,id,logical:game.fx[id].token}))}),deriveDuel:()=>[],deriveFour:()=>[]};
 const actual=observeDuelVisuals(g,{frames:g.frames},createVisualRegistry([slice]));
 assert.deepEqual(json(actual),{b1:{units:inputs.map(([square,id])=>({square,id,logical:'clone'}))}});
 assert.equal(JSON.stringify(actual).includes('"token"'),false);
 assert.equal(JSON.stringify(actual).includes('rngSeed'),false);
});
