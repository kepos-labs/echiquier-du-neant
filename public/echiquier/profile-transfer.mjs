import {FRAMES,classifyFrame} from './engine.mjs?v=20.0';
import {PROFILE_KEY,freshProfile,validateProfile,CONTRACTS,priceFor} from './progression.mjs?v=20.0';
export const MAX_PROFILE_BYTES=8*1024*1024;
const FORMAT='echiquier-du-neant-profile',MAX_ENTRIES=50000;
const fail=()=>{throw Error('Fichier de profil invalide ou incompatible. Les données locales restent intactes.');};
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const check=(condition)=>{if(!condition)fail();};
const day=d=>{
 if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;
 const n=Date.parse(d+'T00:00:00.000Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===d;
};
function strictProfile(p){
 check(exact(p,Object.keys(freshProfile())));
 check(Array.isArray(p.ledger)&&p.ledger.length<=MAX_ENTRIES&&Array.isArray(p.purchases)&&p.purchases.length<=Object.keys(FRAMES).length*3);
 check(exact(p.contracts,CONTRACTS.map(c=>c.id))&&CONTRACTS.every(c=>exact(p.contracts[c.id],['progress','claimed'])));
 try{validateProfile(p);}catch{fail();}
 check([p.firstWinDay,p.renewedOn].every(d=>d===null||day(d)));
 const owned=freshProfile().kits;
 let balance=0n,lastWin=null,finished=0,directWins=0,contractClaims=0;
 for(const e of p.purchases){
  check(exact(e,['id','stage','price','bonus','day'])&&day(e.day)&&e.stage===(owned[e.id]||0)+1&&e.price===priceFor(e.id,e.stage));
  if(e.stage===1&&classifyFrame(e.id)===5)check(Object.values(owned).filter(n=>n===3).length>=3);
  owned[e.id]=e.stage;balance+=BigInt(e.bonus)-BigInt(e.price);
 }
 check(exact(p.kits,Object.keys(owned))&&Object.entries(owned).every(([id,n])=>p.kits[id]===n));
 for(const e of p.ledger){
  check(exact(e,['id','frame','result','day','total','breakdown','rounds'])&&e.id.length<=256&&day(e.day)&&Object.hasOwn(owned,e.frame));
  const b=e.breakdown,eligible=e.result!=='abandon'||e.rounds>=8;
  check(exact(b,['base','affinity','firstWin','contracts']));
  check(b.base===(eligible?{win:120,loss:65,draw:85,abandon:65}[e.result]:0));
  const direct=e.result==='win'&&classifyFrame(e.frame)===2;
  check((b.affinity===0||eligible&&b.affinity===20)&&(!eligible||owned[e.frame]===3||b.affinity===20));
  check([0,100,200,300].includes(b.contracts)&&b.contracts<=(e.result==='abandon'?0:direct?300:200));
  if(e.result!=='abandon')finished++;
  if(direct)directWins++;
  contractClaims+=b.contracts/100;
  check(b.firstWin===(e.result==='win'&&lastWin!==e.day?40:0));
  if(e.result==='win')lastWin=e.day;
  balance+=BigInt(e.total);
 }
 check(balance===BigInt(p.balance)&&lastWin===p.firstWinDay);
 check(p.contracts.finished.progress<=finished&&p.contracts.directWin.progress<=directWins&&(finished>0||p.contracts.powers.progress===0));
 check(CONTRACTS.filter(c=>p.contracts[c.id].claimed).length<=contractClaims&&(p.renewedOn===null||contractClaims>0));
 return p;
}
function bounded(text){
 check(typeof text==='string'&&text.length<=MAX_PROFILE_BYTES&&new TextEncoder().encode(text).length<=MAX_PROFILE_BYTES);
 return text;
}
function parse(text){try{return JSON.parse(bounded(text));}catch{fail();}}
function snapshot(storage){try{return storage.getItem(PROFILE_KEY);}catch{throw Error('Stockage local indisponible.');}}
export function exportProfile(storage){
 const raw=snapshot(storage);
 const profile=strictProfile(raw===null?freshProfile():parse(raw));
 return bounded(JSON.stringify({format:FORMAT,version:1,profile},null,2));
}
export function rawProfileBackup(storage){return snapshot(storage);}
export function prepareImport(storage,text){
 const envelope=parse(text);
 check(exact(envelope,['format','version','profile'])&&envelope.format===FORMAT&&envelope.version===1);
 const profile=strictProfile(envelope.profile);
 return {profile,previous:snapshot(storage)};
}
export function commitImport(storage,pending){
 const text=bounded(JSON.stringify(strictProfile(pending.profile)));
 if(snapshot(storage)!==pending.previous)throw Error('Le profil local a changé. Relance l’import pour éviter de perdre une progression récente.');
 try{storage.setItem(PROFILE_KEY,text);}catch{throw Error('Sauvegarde impossible. Aucune modification confirmée.');}
}
export function bindProfileTransfer({storage}){
 const $=id=>document.getElementById(id);
 const status=$('profileTransferStatus');
 function download(text,filename,mime='application/json'){
  const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30_000);
 }
 function exportCurrent(target){
  try{
   download(exportProfile(storage),'echiquier-profil-v1.json');
   target.textContent='Export du profil lancé. Conserve ce fichier en lieu sûr.';
  }catch(e){
   try{
    const raw=rawProfileBackup(storage);
    if(raw===null)throw e;
    download(raw,'echiquier-profil-brut.txt','text/plain');
    target.textContent='Profil incompatible : sauvegarde brute lancée. Ce fichier ne peut pas être importé tel quel.';
   }catch{target.textContent='Impossible de lire ou d’exporter le profil local.';}
  }
 }
 $('profileExport').addEventListener('click',()=>exportCurrent(status));
 // 0.17: deliberately no import control or event binding. Chrome lock ordering does not guarantee
 // fresh localStorage across renderers; pure validation/commit helpers remain for isolated QA.
}
