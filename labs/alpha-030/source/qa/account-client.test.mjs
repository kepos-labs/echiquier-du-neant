import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAccountApi,AccountError,parseCredentialOptions,serializeCredential} from '../public/echiquier/account-client.mjs';

const b=value=>new Uint8Array(value).buffer;
test('browser API uses same-origin cookie, CSRF header only for mutations and exact route payload',async()=>{
 const calls=[];const api=createAccountApi({fetcher:async(path,init)=>{calls.push({path,init});return new Response(JSON.stringify({ok:true}),{headers:{'content-type':'application/json'}})}});
 await api.session();
 await api.auth('register/options',{pseudo:'Tenno'});
 const intent={kind:'spell',spellId:'pull',from:'e6',to:'e4'};
 await api.progress('submit',{actionId:'same-id',matchId:'m',expectedSeq:3,intent},undefined,'expected-account');
 assert.equal(calls[2].init.headers['x-echiquier-account'],'expected-account');
 assert.deepEqual(calls.map(x=>x.path),['/echiquier/api/auth/session','/echiquier/api/auth/register/options','/echiquier/api/progression/submit']);
 assert.ok(calls.every(x=>x.init.credentials==='same-origin'&&x.init.cache==='no-store'&&x.init.redirect==='error'));
 assert.equal(calls[0].init.method,'GET');assert.equal(calls[0].init.headers['x-echiquier-csrf'],undefined);
 assert.ok(calls.slice(1).every(x=>x.init.method==='POST'&&x.init.headers['x-echiquier-csrf']==='1'&&x.init.headers['content-type']==='application/json'));
 assert.deepEqual(JSON.parse(calls[2].init.body),{actionId:'same-id',matchId:'m',expectedSeq:3,intent});
 await assert.rejects(api.auth('../private',{}));
});
test('network and malformed server replies fail closed with typed errors',async()=>{
 for(const r of [new Response('<html>',{headers:{'content-type':'text/html'}}),new Response('null',{headers:{'content-type':'application/json'}})]){
  const api=createAccountApi({fetcher:async()=>r});await assert.rejects(api.session(),e=>e instanceof AccountError&&e.code==='BAD_RESPONSE');
 }
 const api=createAccountApi({fetcher:async()=>new Response('{"error":"UNAUTHENTICATED"}',{status:401,headers:{'content-type':'application/json'}})});
 await assert.rejects(api.profile(),e=>e instanceof AccountError&&e.status===401&&e.code==='UNAUTHENTICATED');
 const offline=createAccountApi({fetcher:async()=>{throw TypeError('network')}});
 await assert.rejects(offline.profile(),e=>e instanceof AccountError&&e.code==='NETWORK');
});
test('WebAuthn fallback decodes Base64URL binary fields without altering original JSON',()=>{
 const original={challenge:'AAEC',user:{id:'_wA',name:'tenno'},excludeCredentials:[{type:'public-key',id:'AQID'}]};
 const parsed=parseCredentialOptions('create',original,{});
 assert.deepEqual([...new Uint8Array(parsed.challenge)],[0,1,2]);assert.deepEqual([...new Uint8Array(parsed.user.id)],[255,0]);
 assert.deepEqual([...new Uint8Array(parsed.excludeCredentials[0].id)],[1,2,3]);assert.equal(original.challenge,'AAEC');
 const get=parseCredentialOptions('get',{challenge:'AAEC',allowCredentials:[{type:'public-key',id:'_wA'}]},{});
 assert.deepEqual([...new Uint8Array(get.allowCredentials[0].id)],[255,0]);
 assert.throws(()=>parseCredentialOptions('get',{challenge:'evil+/=='},{}));
 const expected={a:123};assert.equal(parseCredentialOptions('get',{challenge:'AAEC'},{parseRequestOptionsFromJSON:()=>expected}),expected);
});
test('credentials encode standard WebAuthn response including null discoverable userHandle',()=>{
 const credential={id:'a',rawId:b([255,0]),type:'public-key',authenticatorAttachment:'platform',getClientExtensionResults:()=>({}),response:{clientDataJSON:b([1,2]),authenticatorData:b([3]),signature:b([4]),userHandle:null}};
 const got=serializeCredential(credential);assert.deepEqual(got,{id:'a',rawId:'_wA',type:'public-key',authenticatorAttachment:'platform',clientExtensionResults:{},response:{clientDataJSON:'AQI',authenticatorData:'Aw',signature:'BA',userHandle:null}});
 const created=serializeCredential({...credential,response:{clientDataJSON:b([1]),attestationObject:b([2]),getTransports:()=>['internal']}});
 assert.equal(created.response.attestationObject,'Ag');assert.deepEqual(created.response.transports,['internal']);
});
test('passkey ceremonies consume server options; page never stores credentials or recovery code',async()=>{
 const sent=[];const nav={credentials:{create:async({publicKey})=>{assert.ok(publicKey.challenge instanceof ArrayBuffer);return {id:'x',rawId:b([1]),type:'public-key',getClientExtensionResults:()=>({}),response:{clientDataJSON:b([1]),attestationObject:b([2])}}}}};
 const api=createAccountApi({navigatorObject:nav,credentialClass:{},fetcher:async(path,init)=>{sent.push({path,body:JSON.parse(init.body)});return new Response(JSON.stringify(path.endsWith('/options')?{challengeId:'challenge',options:{challenge:'AQ',user:{id:'AQ'}}}:{account:{accountId:'private',pseudo:'Tenno'},recoveryCode:'secret'}),{headers:{'content-type':'application/json'}})}});
 const result=await api.register('Tenno');
 assert.equal(result.recoveryCode,'secret');assert.deepEqual(sent[0].body,{pseudo:'Tenno'});assert.equal(sent[1].body.challengeId,'challenge');assert.equal(sent[1].body.response.response.attestationObject,'Ag');
});
