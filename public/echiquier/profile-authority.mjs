/**
 * A24a candidate: IndexedDB is the only mutable authority after initial migration.
 * Not connected to the release 0.17 UI. No network, localStorage writes or mirrored state.
 */
import {PROFILE_KEY,freshProfile} from './progression.mjs?v=20.0';
import {exportProfile as exportTransfer,prepareImport as parseImport,commitImport as validateImport} from './profile-transfer.mjs?v=20.0';

export const PROFILE_DATABASE='echiquier-du-neant-profile-authority-v1';
export const PROFILE_OBJECT_STORE='profile';
export const PROFILE_RECORD_KEY='current';
const SCHEMA=1;
const fault=(code,message)=>Object.assign(Error(message),{code});
const storageFault=()=>fault('PROFILE_STORAGE','Stockage du profil indisponible ou transaction non confirmée. Aucune modification confirmée.');
const conflict=()=>fault('PROFILE_CHANGED','Le profil local a changé. Reprends depuis sa version actuelle.');
const adapter=raw=>({getItem:()=>raw});
const isRaw=value=>value===null||typeof value==='string';
function readLegacy(storage){
 try{const raw=(storage===undefined?globalThis.localStorage:storage).getItem(PROFILE_KEY);if(!isRaw(raw))throw Error();return raw;}
 catch{throw storageFault();}
}
function assertRecord(record){
 if(!record||Object.keys(record).sort().join(',')!=='counter,epoch,legacyRaw,raw,schema'||record.schema!==SCHEMA||typeof record.epoch!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(record.epoch)||!Number.isSafeInteger(record.counter)||record.counter<0||!isRaw(record.raw)||!isRaw(record.legacyRaw))throw storageFault();
 return record;
}
const version=record=>record.epoch+':'+record.counter;
function assertRevision(record,expected){if(expected!==version(record))throw conflict();}
function nextRecord(record,raw){
 if(record.counter===Number.MAX_SAFE_INTEGER)throw storageFault();
 return {...record,counter:record.counter+1,raw};
}
function decode(raw){
 // Reuse the complete v1 import/export validator, including bounds. Never normalize legacy bytes.
 exportTransfer(adapter(raw));
 return raw===null?freshProfile():JSON.parse(raw);
}
function freezeTree(value){
 if(value&&typeof value==='object'){for(const child of Object.values(value))freezeTree(child);Object.freeze(value);}
 return value;
}

function openDatabase(factory,name,legacyStorage,migration,expectedLegacyRaw){
 return new Promise((resolve,reject)=>{
  let request,migrationFailure=null,abandoned=false;
  try{request=factory.open(name,SCHEMA);}catch{reject(storageFault());return;}
  request.onupgradeneeded=event=>{
   try{
    if(abandoned||event.oldVersion!==0)throw storageFault();
    // One atomic upgrade: schema AND migrated record. If the read/add fails, no migrated DB exists.
    const raw=readLegacy(legacyStorage);
    if(migration==='probe'&&raw!==null)throw fault('PROFILE_MIGRATION_REQUIRED','Ouvre la boutique pour activer la nouvelle sauvegarde locale.');
    if(migration==='confirm'&&raw!==expectedLegacyRaw)throw fault('PROFILE_LEGACY_CHANGED','Le profil historique a changé. Vérifie la sauvegarde et confirme à nouveau.');
    const store=request.result.createObjectStore(PROFILE_OBJECT_STORE);
    store.add({schema:SCHEMA,epoch:crypto.randomUUID(),counter:0,raw,legacyRaw:raw},PROFILE_RECORD_KEY);
   }catch(e){migrationFailure=['PROFILE_STORAGE','PROFILE_MIGRATION_REQUIRED','PROFILE_LEGACY_CHANGED'].includes(e?.code)?e:storageFault();try{request.transaction.abort();}catch{}}
  };
  request.onblocked=()=>{abandoned=true;reject(storageFault());};
  request.onerror=()=>reject(migrationFailure||storageFault());
  request.onsuccess=()=>{if(abandoned){request.result.close();return;}resolve(request.result);};
 });
}

/**
 * Each get/check/put lives in one native readwrite transaction, serialized by IDB itself.
 * Revision is an opaque incarnation+counter token, never exported or used as identity.
 */
export async function openProfileAuthority({factory=globalThis.indexedDB,legacyStorage,name=PROFILE_DATABASE,migration='auto',expectedLegacyRaw}={}){
 if(!factory||typeof factory.open!=='function')throw storageFault();
 if(!['auto','probe','confirm'].includes(migration))throw storageFault();
 const db=await openDatabase(factory,name,legacyStorage,migration,expectedLegacyRaw);
 let closed=false;
 const close=()=>{closed=true;db.close();};
 db.onversionchange=close;
 const candidates=new WeakMap();
 function view(record){
  let profile=null,error=null,legacyChanged=null;
  try{profile=decode(record.raw);}catch{error='Profil illisible ou incompatible. Les données brutes restent intactes.';}
  try{legacyChanged=readLegacy(legacyStorage)!==record.legacyRaw;}catch{}
  return {revision:version(record),counter:record.counter,profile,raw:record.raw,legacyRaw:record.legacyRaw,legacyChanged,error};
 }
 function run(mode,fn){
  return new Promise((resolve,reject)=>{
   if(closed){reject(storageFault());return;}
   let tx,store,request,result,failure;
   try{
    // Strict durability where supported; no promise of recovery from browser/site-data removal.
    tx=mode==='readwrite'?db.transaction(PROFILE_OBJECT_STORE,mode,{durability:'strict'}):db.transaction(PROFILE_OBJECT_STORE,mode);
    store=tx.objectStore(PROFILE_OBJECT_STORE);request=store.get(PROFILE_RECORD_KEY);
   }catch{reject(storageFault());return;}
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(failure||storageFault());
   const abort=error=>{failure=error;try{tx.abort();}catch{reject(error);}};
   request.onsuccess=()=>{
    let action;
    try{
     const record=assertRecord(request.result);
     action=fn(record); // synchronous by design while transaction is active
     result=action.result;
    }catch(e){
     // Domain errors remain actionable; native storage errors never expose DOMException codes.
     abort(typeof DOMException==='function'&&e instanceof DOMException?storageFault():e);return;
    }
    try{if(action.next)store.put(action.next,PROFILE_RECORD_KEY);}
    catch{abort(storageFault());}
   };
  });
 }
 const read=()=>run('readonly',record=>({result:view(record)}));
 async function transact(expectedRevision,fn){
  if(typeof fn!=='function')throw storageFault();
  return run('readwrite',record=>{
   assertRevision(record,expectedRevision);
   let current;try{current=decode(record.raw);}catch{throw storageFault();}
   const next=fn(current);
   if(next&&typeof next.then==='function'){Promise.resolve(next).catch(()=>{});throw fault('PROFILE_STORAGE','La mutation du profil doit être synchrone.');}
   if(next===current)return {result:view(record)};
   // New data must still be a valid exportable v1 profile, not just structurally plausible.
   const raw=JSON.stringify(next);
   decode(raw);
   const updated=nextRecord(record,raw);
   return {next:updated,result:view(updated)};
  });
 }
 async function prepareImport(text){
  const current=await read();
  const {profile}=parseImport(adapter(current.raw),text);
  const preview=freezeTree({revision:current.revision,profile:structuredClone(profile)});
  candidates.set(preview,{revision:current.revision,profile});
  return preview;
 }
 async function commitImport(preview){
  const candidate=candidates.get(preview);if(!candidate)throw conflict();
  const result=await run('readwrite',record=>{
   assertRevision(record,candidate.revision);
   let raw;
   // Revalidate the exact private candidate; the adapter never touches real localStorage.
   validateImport({getItem:()=>record.raw,setItem:(_key,value)=>{raw=value;}},{profile:candidate.profile,previous:record.raw});
   const updated=nextRecord(record,raw);
   return {next:updated,result:view(updated)};
  });
  candidates.delete(preview);
  return result;
 }
 // Validate the record exists without silently re-migrating a damaged existing database.
 try{await read();}catch(e){close();throw e;}
 return {read,transact,prepareImport,commitImport,async exportProfile(){return exportTransfer(adapter((await read()).raw));},
  async rawBackup(){return (await read()).raw;},legacyBackup(){return readLegacy(legacyStorage);},close};
}
