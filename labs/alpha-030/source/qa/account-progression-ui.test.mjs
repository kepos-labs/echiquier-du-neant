import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../public/echiquier/engine.mjs';
import {projectPublic,privateIntents} from '../public/echiquier/match-codec.mjs';
import {freshProfile} from '../public/echiquier/progression.mjs';
import {validateProgressionSnapshot,actionModes,choiceSources,choiceTargets} from '../public/echiquier/account-progression-ui.mjs';
const match=()=>{const g=newGame('mag','volt',undefined,{kitLevels:{w:1,b:1}});return {id:'m',status:'playing',frame:'mag',opponent:'volt',kit:1,seq:0,turn:'w',result:null,game:projectPublic(g),legal:privateIntents(g),reward:null};};
test('real server-shaped snapshot accepted; malformed profile, duplicate board or stale sequence refused',()=>{
 const s={profile:freshProfile(),match:match()};
 assert.equal(validateProgressionSnapshot(s),s);
 for(const malformed of [{...s,profile:null},{...s,profile:{...s.profile,balance:-1}},{...s,match:{...s.match,seq:1}},{...s,match:{...s.match,game:{...s.match.game,board:[...s.match.game.board,s.match.game.board[0]]}}},{...s,match:{...s.match,legal:[{kind:'move',from:'e2',to:'bad'}]}},{...s,match:{...s.match,status:'finished'}}]){
  assert.throws(()=>validateProgressionSnapshot(malformed));
 }
 assert.doesNotThrow(()=>validateProgressionSnapshot({profile:freshProfile(),match:null}));
});
test('action filters expose only server-supplied legal anchors, retain promotion/compound intents by identity',()=>{
 const intents=[{kind:'move',from:'a7',to:'a8',promotion:'r'},{kind:'move',from:'a7',to:'a8',promotion:'n'},{kind:'spell',spellId:'sketch',from:'mode:effigy',to:'d4'},{kind:'spell',spellId:'sketch',from:'mode:spring',to:'d4'}];
 assert.deepEqual(actionModes(intents),['move','spell:sketch']);
 assert.deepEqual(choiceSources(intents,'spell:sketch'),['mode:effigy','mode:spring']);
 assert.deepEqual(choiceTargets(intents,'move','a7'),intents.slice(0,2));
 assert.strictEqual(choiceTargets(intents,'spell:sketch','mode:spring')[0],intents[3]);
 assert.deepEqual(choiceTargets(intents,'move','d2'),[]);
});
