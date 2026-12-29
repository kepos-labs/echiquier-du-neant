// Progression locale : une transaction pure + sauvegarde atomique d'un document JSON.
// Aucun compte ni garantie anti-triche : ce registre est une commodité du navigateur.
import {FRAMES,classifyFrame,outcome} from './engine.mjs?v=22.0';
export const PROFILE_KEY='echiquier-du-neant.profile.v1';
export const PRICE=Object.freeze({1:[0,60,120],2:[200,80,150],3:[350,120,200],4:[550,160,280],5:[900,200,350]});
export const CONTRACTS=Object.freeze([{id:'finished',name:'Tenir la ligne',desc:'Terminer 2 parties de progression',goal:2},{id:'powers',name:'Maîtriser le Néant',desc:'Lancer 6 pouvoirs consommant le tour en parties terminées',goal:6},{id:'directWin',name:'Assaut direct',desc:'Gagner une partie avec une Directe (P2)',goal:1}]);
const starters=['mag','volt','excalibur'];
const freshContracts=()=>Object.fromEntries(CONTRACTS.map(c=>[c.id,{progress:0,claimed:false}]));
export function freshProfile(){return {version:1,balance:0,kits:Object.fromEntries(starters.map(id=>[id,1])),ledger:[],purchases:[],contracts:freshContracts(),firstWinDay:null,renewedOn:null};}
const integer=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const dateKey=d=>d===null||typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
export function localDay(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
export function validateProfile(p){if(!p||p.version!==1||!integer(p.balance)||!p.kits||typeof p.kits!=='object'||Array.isArray(p.kits)||!starters.every(id=>integer(p.kits[id],1,3))||Object.entries(p.kits).some(([id,l])=>!Object.hasOwn(FRAMES,id)||!integer(l,1,3))||!Array.isArray(p.ledger)||!Array.isArray(p.purchases)||!dateKey(p.firstWinDay)||!dateKey(p.renewedOn)||!p.contracts||!CONTRACTS.every(c=>p.contracts[c.id]&&integer(p.contracts[c.id].progress,0,c.goal)&&typeof p.contracts[c.id].claimed==='boolean'&&p.contracts[c.id].claimed===(p.contracts[c.id].progress===c.goal)))throw Error('Profil illisible ou version non prise en charge.');const seen=new Set();for(const e of p.ledger){if(!e||typeof e.id!=='string'||!e.id||seen.has(e.id)||!integer(e.total)||!integer(e.rounds)||!e.breakdown||!['base','affinity','firstWin','contracts'].every(k=>integer(e.breakdown[k]))||Object.values(e.breakdown).reduce((a,b)=>a+b,0)!==e.total||!Object.hasOwn(FRAMES,e.frame)||!dateKey(e.day)||!['win','loss','draw','abandon'].includes(e.result))throw Error('Profil illisible : registre de parties invalide.');seen.add(e.id);}for(const e of p.purchases)if(!e||!Object.hasOwn(FRAMES,e.id)||!integer(e.stage,1,3)||e.price!==priceFor(e.id,e.stage)||e.bonus!==(e.stage===3?50:0)||!dateKey(e.day))throw Error('Profil illisible : historique d’achats invalide.');return p;}
const storageFailure=message=>Object.assign(Error(message),{code:'PROFILE_STORAGE'});
export const PROFILE_MATCH_CHANGED='Le profil local a changé depuis le début de la partie. Aucun gain ni contrat ajouté ; commence un nouveau duel de progression.';
const changedProfile=(message=PROFILE_MATCH_CHANGED)=>Object.assign(Error(message),{code:'PROFILE_CHANGED'});
function rawProfile(storage){try{return storage.getItem(PROFILE_KEY);}catch{throw storageFailure('Stockage local indisponible.');}}
function decodeProfile(text){if(text===null)return freshProfile();try{return validateProfile(JSON.parse(text));}catch{throw storageFailure('Profil illisible : données laissées intactes.');}}
export function createStore(storage){return {read(){return decodeProfile(rawProfile(storage));},transact(fn){const raw=rawProfile(storage),current=decodeProfile(raw),next=fn(current);if(next!==current)validateProfile(next);const text=next===current?null:JSON.stringify(next);if(rawProfile(storage)!==raw)throw changedProfile('Le profil local a changé pendant l’opération. Aucune modification enregistrée.');if(next===current)return current;try{storage.setItem(PROFILE_KEY,text);}catch{throw storageFailure('Sauvegarde impossible : aucune modification confirmée.');}return next;}};}
// All app writes cooperate on one origin-scoped lock. The raw reread is also useful where Web Locks are unavailable.
export function withProfileLock(fn){const locks=globalThis.navigator?.locks;return locks?.request?locks.request(PROFILE_KEY,{mode:'exclusive'},fn):Promise.resolve().then(fn);}
// Snapshot is memory-only, never added to persisted profile or replay.
const activeSnapshots=new WeakMap();
export function invalidateProfileMatch(match){const snapshot=activeSnapshots.get(match);if(snapshot)snapshot.changed=true;}
export function noteProfileStorageChange(match,newValue,oldValue,cleared=false){
 const snapshot=activeSnapshots.get(match);if(!snapshot)return;
 // Ignore a queued older notification that ended at the profile used for the match.
 try{
  const current=JSON.stringify(decodeProfile(newValue));
  if(current!==snapshot.start&&(cleared||oldValue===undefined||JSON.stringify(decodeProfile(oldValue))===snapshot.start))snapshot.changed=true;
 }catch{snapshot.changed=true;}
}
export const kitLevel=(p,id)=>p.kits[id]||0;
export const mastery=p=>Object.values(p.kits).filter(n=>n===3).length;
export function priceFor(id,stage){if(!Object.hasOwn(FRAMES,id)||!integer(stage,1,3))throw Error('Achat inconnu.');return PRICE[classifyFrame(id)][stage-1];}
export function purchase(p,id,stage,day=localDay()){const price=priceFor(id,stage),current=kitLevel(p,id);if(stage!==current+1)throw Error('Respecte l’ordre : châssis, intermédiaire, majeure.');if(classifyFrame(id)===5&&stage===1&&mastery(p)<3)throw Error('Maîtrise 3 requise : compléter trois kits.');if(p.balance<price)throw Error('Vestiges insuffisants.');const next=structuredClone(p);next.kits[id]=stage;const bonus=stage===3?50:0;next.balance=next.balance-price+bonus;next.purchases.push({id,stage,price,bonus,day});return next;}
export function beginMatch(p,frame,{id,opponent='volt',mode='progression',rapid=false}={}){if(mode!=='progression'||rapid)return null;const kit=kitLevel(p,frame);if(!kit||!Object.hasOwn(FRAMES,opponent)||typeof id!=='string'||!id)throw Error('Warframe non débloquée ou duel invalide.');if((classifyFrame(frame)===5||classifyFrame(opponent)===5)&&mastery(p)<3)throw Error('Maîtrise 3 requise pour jouer une Anomalie en Progression.');const match={id,mode,rapid:false,frame,opponent,kit,difficulty:'normal'};activeSnapshots.set(match,{start:JSON.stringify(p),changed:false});return match;}
export function settleMatch(p,match,g,kind='finished',day=localDay()){
 if(!match||match.mode!=='progression'||match.rapid||!g||g.rapid||!Object.hasOwn(FRAMES,match.frame)||g.frames.w!==match.frame||g.frames.b!==match.opponent||g.kitLevels?.w!==match.kit||g.kitLevels?.b!==match.kit||!['finished','abandon'].includes(kind)||p.ledger.some(e=>e.id===match.id))return p;
 const result=kind==='finished'?outcome(g):null;if(kind==='finished'&&!result)return p;
 const snapshot=activeSnapshots.get(match);if(!snapshot||snapshot.changed||kitLevel(p,match.frame)!==match.kit||snapshot.start!==JSON.stringify(p)){if(snapshot)snapshot.changed=true;throw changedProfile();}
 const issue=kind==='abandon'?'abandon':result.type==='draw'?'draw':result.winner==='w'?'win':'loss';
 const fullRounds=Math.min(g.turns.w,g.turns.b),eligible=issue!=='abandon'||fullRounds>=8;
 const next=structuredClone(p),breakdown={base:eligible?{win:120,draw:85,loss:65,abandon:65}[issue]:0,affinity:eligible&&match.kit<3?20:0,firstWin:0,contracts:0};
 if(issue==='win'&&next.firstWinDay!==day){next.firstWinDay=day;breakdown.firstWin=40;}
 if(kind==='finished'){
  const increments={finished:1,powers:g.log.filter(e=>e.color==='w'&&e.type==='spell'&&!e.bonus).length,directWin:issue==='win'&&classifyFrame(match.frame)===2?1:0};
  for(const contract of CONTRACTS){const c=next.contracts[contract.id];if(c.claimed)continue;c.progress=Math.min(contract.goal,c.progress+(increments[contract.id]||0));if(c.progress===contract.goal){c.claimed=true;breakdown.contracts+=100;}}
 }
 const total=Object.values(breakdown).reduce((a,b)=>a+b,0);next.balance+=total;next.ledger.push({id:match.id,frame:match.frame,result:issue,day,total,breakdown,rounds:fullRounds});return next;
}
export function renewContracts(p,day=localDay()){if(p.renewedOn===day||!CONTRACTS.some(c=>p.contracts[c.id].claimed))return p;const next=structuredClone(p);for(const c of CONTRACTS)if(next.contracts[c.id].claimed)next.contracts[c.id]={progress:0,claimed:false};next.renewedOn=day;return next;}
