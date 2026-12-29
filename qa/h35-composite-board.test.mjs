import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';
import {startPrivateServer} from '../server/private-server.mjs';
import * as E from '../public/echiquier/engine.mjs';
import {privateIntents,projectPublic} from '../public/echiquier/match-codec.mjs';
const app=await startPrivateServer({dbPath:':memory:',port:0});
async function api(method,path,body,token){const r=await fetch(app.url+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});assert.ok(r.ok);return r.json();}
try{
 const room=await api('POST','/rooms',{version:1,preset:'all-safe'}),path='/rooms/'+room.roomCode,wt=room.seatToken,joined=await api('POST',path+'/join',{version:1}),bt=joined.seatToken;let st=joined.state;
 const cmd=async(seat,type,payload={})=>st=await api('POST',path+'/commands',{version:1,actionId:randomUUID(),expectedVersion:st.roomVersion,type,...payload},seat);
 await cmd(wt,'SELECT_FRAME',{frame:'mag'});await cmd(bt,'SELECT_FRAME',{frame:'volt'});await cmd(wt,'SET_READY',{ready:true});await cmd(bt,'SET_READY',{ready:true});await cmd(wt,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});await cmd(bt,'SUBMIT_ACTION',{expectedSeq:1,intent:{kind:'move',from:'e7',to:'e5'}});
 const synthetic=(frame,id,from,to,otherFrom='a2:b2',otherTo='c3')=>({frame,id,game:E.newGame(frame,'volt',undefined,{rapid:true,seed:9}),intents:[{kind:'spell',spellId:id,from,to},{kind:'spell',spellId:id,from:from.split(':')[0]+':'+otherFrom,to:otherTo}],index:0});
 const cases=[];
 for(const [frame,id,fen,to] of [['gara','shatter','7k/8/2n5/4p3/3R4/8/8/K7','e5'],['voruna','raksh','7k/8/8/4p3/3N1p2/8/8/K7','e4'],['voruna','ulfrun','7k/8/8/4p3/3N1p2/8/8/K7','e4']]){const game=E.newGame(frame,'volt',fen+' w - - 0 1',{rapid:true,seed:9}),intents=privateIntents(game).filter(i=>i.spellId===id),pair=intents.filter(i=>i.to===to);assert.equal(pair.length,2);for(const intent of pair)cases.push({frame,id,game,intents,index:intents.indexOf(intent)});}
 cases.push(synthetic('garuda','bloodletting','blood:d4:e5','f6'),synthetic('xaku','grasp','copy:d4:e5','f6'),synthetic('nezha','chakram','chakra:d4:e5','f6'),synthetic('narin','hakchum','frost:d4:e5','f6'),synthetic('qorvex','crucible','creuset:d4:e4','e4'),synthetic('caliban','razorwhirl','whirl:d4:e6','e6'),synthetic('oraxia','mercy','mercy:d4:e5','f5'),synthetic('brysko','takedown','summon:d2:d2','d2'));
 // Additional no-victim vs victim variations and a linked recall.
 cases.push(synthetic('narin','hakchum','frost:d4:e5','e5'),synthetic('caliban','razorwhirl','whirl:d4:e6','e7'),synthetic('brysko','takedown','summon:d2:e3','f3'));
 for(const c of cases){const sent=[],projection={...st,localSeat:'w',turn:'w',game:{...projectPublic(c.game),seq:st.seq},legal:c.intents};
  const host=createDeterministicClientEnv({origin:app.url,initialSession:{code:room.roomCode,seat:'w',token:wt},fetchHook:async(url,options,run)=>{if(url===path&&options.method==='GET')return new Response(JSON.stringify(projection),{status:200,headers:{'content-type':'application/json','x-private-arbiter':'1'}});if(url===path+'/commands'&&options.method==='POST'){sent.push(JSON.parse(options.body));return new Response(JSON.stringify(projection),{status:200,headers:{'content-type':'application/json','x-private-arbiter':'1'}});}return run();}});
  await host.runClient();const get=host.getEl,power=()=>get('powers').children.map(w=>w.children[0]).find(card=>card?.dataset.spell===c.id),sq=s=>get('board').querySelectorAll('.square').find(b=>b.dataset.square===s),intent=c.intents[c.index],[[prefix,a,b],t]=[intent.from.split(':'),intent.to];
  assert.ok(power()&&!power().disabled,c.id);power().onclick();assert.ok(sq(a).classList.contains('source'),c.id+' initial source');assert.equal(get('submitIntent').disabled,true);
  sq(a).onclick();assert.ok(sq(b).classList.contains('target'),c.id+' second selection');assert.equal(get('submitIntent').disabled,true);assert.equal(sent.length,0);
  get('normal').onclick();assert.equal(get('submitIntent').disabled,true);assert.equal(sent.length,0);power().onclick();sq(a).onclick();sq(b).onclick();
  assert.equal(sent.length,0,c.id+' did not submit after second');
  if(get('submitIntent').disabled){assert.ok(sq(t).classList.contains('target'),c.id+' final selection');sq(t).onclick();}
  assert.equal(get('submitIntent').disabled,false,c.id+' confirm enabled');assert.equal(get('intents').value,JSON.stringify(intent));assert.equal(sent.length,0,c.id+' did not submit after selection');assert.match(get('hint').textContent,/Prêt à confirmer/);assert.doesNotMatch(get('hint').textContent,new RegExp(prefix+':'));
  if(c===cases[0]){
   await host.waitForIdle();const row=get('eventLog').children.find(li=>li.children[0]?.dataset.historySeq==='1')?.children[0];assert.ok(row,'real history row');row.focus=()=>{};row.onclick();await host.advanceBy(0);await host.waitForIdle();assert.equal(get('historyBoard').children.length,64);assert.ok(get('historyBoard').children.every(b=>!['source','target','selected'].some(k=>b.classList.contains(k))));assert.equal(get('submitIntent').disabled,true);get('historyBoard').children[0].onclick();get('submitIntent').onclick();assert.equal(sent.length,0);get('historyReturn').onclick();assert.equal(get('historyBoard').hidden,true);assert.equal(get('intents').value,JSON.stringify(intent));assert.equal(get('submitIntent').disabled,false);
   await host.emitWindow('offline');assert.equal(get('submitIntent').disabled,true);get('submitIntent').onclick();assert.equal(sent.length,0);await host.emitWindow('online');await host.advanceBy(host.activePollDelay());await host.waitForIdle();assert.equal(sent.length,0);assert.match(get('connection').textContent,/Arbitre connect/);}
  // Alternative list remains available and can choose the exact same opaque intent.
  assert.equal(get('intents').children.filter(o=>o.value).length,c.intents.length);get('intents').value=JSON.stringify(intent);get('intents').onchange();assert.equal(sent.length,0);
  get('submitIntent').onclick();await host.waitForIdle();assert.equal(sent.length,1);assert.deepEqual(sent[0].intent,intent);assert.equal(sent[0].expectedSeq,projection.seq);
  if(c===cases[0]){projection.roomVersion++;projection.legal=[];await host.advanceBy(host.activePollDelay());assert.equal(get('submitIntent').disabled,true);assert.equal(get('intents').value,'');get('submitIntent').onclick();assert.equal(sent.length,1);}
  console.log('PASS',c.frame,c.id,prefix,a,b,t);
 }
 console.log('PASS H35-B all eleven powers and no-victim/linked variants, exact confirmation only');
}finally{await app.close();}
