import {DatabaseSync,backup} from 'node:sqlite';
import {closeSync,openSync,statSync,lstatSync,realpathSync,copyFileSync,constants} from 'node:fs';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export const BACKUP_RETENTION_MS=7*24*60*60*1000;
const SCHEMA=1,UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validTime=n=>Number.isSafeInteger(n)&&n>=0;
const table=(db,name)=>!!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(name);
function transaction(db,fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){try{db.exec('ROLLBACK');}catch{}throw e;}}
function setup(db){db.exec(`PRAGMA journal_mode=DELETE; PRAGMA synchronous=EXTRA; PRAGMA secure_delete=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE journal_meta(singleton INTEGER PRIMARY KEY CHECK(singleton=1),journalId TEXT NOT NULL,prunedThrough INTEGER NOT NULL);
 CREATE TABLE tombstones(accountId TEXT PRIMARY KEY,deletedAt INTEGER NOT NULL CHECK(deletedAt>=0));
 CREATE INDEX tombstones_time ON tombstones(deletedAt); PRAGMA user_version=1;`);
 db.prepare('INSERT INTO journal_meta VALUES(1,?,0)').run(randomUUID());}
// Explicit, exclusive provisioning. A missing journal at startup is never created.
export function initializeDeletionJournal(file){
 if(typeof file!=='string'||!path.isAbsolute(file))throw Error('Absolute deletion journal path required');
 closeSync(openSync(file,'wx',0o600));const db=new DatabaseSync(file);try{setup(db);}finally{db.close();}
}
export function openDeletionJournal(file,{accountPath,allowMemory=false,now=Date.now}={}){
 const memory=file===':memory:';let journalIdentity=null;
 if(memory&&!allowMemory||!memory&&(typeof file!=='string'||!path.isAbsolute(file)))throw Error('Independent deletion journal required');
 if(!memory){const j=lstatSync(file);if(!j.isFile()||j.isSymbolicLink())throw Error('Deletion journal must be an existing regular file');journalIdentity={dev:j.dev,ino:j.ino};
  if(accountPath&&accountPath!==':memory:'){const jp=realpathSync(file);if(path.resolve(accountPath)===jp)throw Error('Deletion journal must be separate');try{const a=statSync(accountPath);if(a.dev===j.dev&&a.ino===j.ino||realpathSync(accountPath)===jp)throw Error('Deletion journal must be separate');}catch(e){if(e.code!=='ENOENT')throw e;}}
 }
 const db=new DatabaseSync(file);
 try{
  if(memory)setup(db);
  db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=EXTRA; PRAGMA secure_delete=ON; PRAGMA busy_timeout=5000;');
  if(db.prepare('PRAGMA user_version').get().user_version!==SCHEMA||db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid deletion journal');
  const meta=()=>{if(journalIdentity){const live=lstatSync(file);if(!live.isFile()||live.dev!==journalIdentity.dev||live.ino!==journalIdentity.ino)throw Error('Deletion journal file was replaced');}const m=db.prepare('SELECT journalId,prunedThrough FROM journal_meta WHERE singleton=1').get();if(!m||!UUID.test(m.journalId)||!validTime(m.prunedThrough))throw Error('Invalid deletion journal metadata');return m;};
  const journalId=meta().journalId;
  const clock=()=>{const t=now();if(!validTime(t)||t<meta().prunedThrough)throw Error('Deletion journal clock moved before retention watermark');return t;};
  function record(accountId){if(typeof accountId!=='string'||!UUID.test(accountId))throw Error('Invalid deletion identity');const deletedAt=clock();transaction(db,()=>db.prepare('INSERT INTO tombstones(accountId,deletedAt) VALUES(?,?) ON CONFLICT(accountId) DO UPDATE SET deletedAt=max(deletedAt,excluded.deletedAt)').run(accountId,deletedAt));}
  function prune(){const cutoff=Math.max(meta().prunedThrough,clock()-BACKUP_RETENTION_MS,0);transaction(db,()=>{db.prepare('DELETE FROM tombstones WHERE deletedAt<=?').run(cutoff);db.prepare('UPDATE journal_meta SET prunedThrough=? WHERE singleton=1').run(cutoff);});}
  function backupMarker(accounts){const marked=table(accounts,'account_backup_meta'),marker=marked?accounts.prepare('SELECT journalId,capturedAt FROM account_backup_meta WHERE singleton=1').get():null;if(marked&&!marker)throw Error('Invalid account backup marker');return marker;}
  function assertRestoreSource(accounts){const marker=backupMarker(accounts);if(!marker)throw Error('Restore requires a validated dated account backup');const t=clock();if(marker.journalId!==journalId||!validTime(marker.capturedAt)||marker.capturedAt>t||marker.capturedAt<=meta().prunedThrough||marker.capturedAt<=t-BACKUP_RETENTION_MS)throw Error('Account backup expired or wrong deletion journal');return marker;}
  function reconcile(accounts,{restore=false}={}){
   if(accounts.prepare('PRAGMA foreign_keys').get().foreign_keys!==1)throw Error('Deletion reconciliation requires foreign keys');
   const marker=restore?assertRestoreSource(accounts):backupMarker(accounts);
   if(marker&&!restore)throw Error('Explicit restore flag required for account backup');
   const bound=table(accounts,'account_deletion_meta'),existing=bound?accounts.prepare('SELECT journalId FROM account_deletion_meta WHERE singleton=1').get():null;
   if(bound&&!existing)throw Error('Invalid account deletion binding');
   if(existing&&existing.journalId!==journalId)throw Error('Wrong deletion journal for account database');
   // A pre-journal database can be adopted only if it never held any accounts.
   if(!existing&&accounts.prepare('SELECT count(*) n FROM auth_accounts').get().n>0)throw Error('Unbound nonempty account database; deletion history cannot be proved');
   const marks=db.prepare('SELECT accountId,deletedAt FROM tombstones').all();if(marks.some(m=>!UUID.test(m.accountId)||!validTime(m.deletedAt)))throw Error('Invalid deletion record');
   transaction(accounts,()=>{
    accounts.exec('CREATE TABLE IF NOT EXISTS account_deletion_meta(singleton INTEGER PRIMARY KEY CHECK(singleton=1),journalId TEXT NOT NULL)');
    accounts.prepare('INSERT OR IGNORE INTO account_deletion_meta VALUES(1,?)').run(journalId);
    for(const {accountId} of marks){accounts.prepare('DELETE FROM auth_challenges WHERE accountId=?').run(accountId);accounts.prepare('DELETE FROM auth_accounts WHERE accountId=?').run(accountId);}
    if(marker){accounts.exec('DELETE FROM auth_sessions; DELETE FROM auth_challenges; DROP TABLE account_backup_meta;');}
    if(accounts.prepare('PRAGMA foreign_key_check').get())throw Error('Account restore has broken foreign keys');
   });
   prune();
  }
  function markBackup(accounts,capturedAt){if(!validTime(capturedAt)||capturedAt>clock()||capturedAt<=meta().prunedThrough)throw Error('Invalid account backup timestamp');transaction(accounts,()=>{accounts.exec('CREATE TABLE account_backup_meta(singleton INTEGER PRIMARY KEY CHECK(singleton=1),journalId TEXT NOT NULL,capturedAt INTEGER NOT NULL)');accounts.prepare('INSERT INTO account_backup_meta VALUES(1,?,?)').run(journalId,capturedAt);});}
  return {record,reconcile,prune,markBackup,assertRestoreSource,clock,close:()=>db.close()};
 }catch(e){db.close();throw e;}
}
// Backup metadata is written only after SQLite's native snapshot is complete and verified.
// A failed/partial snapshot has no valid marker and is never eligible for restoration.
export async function writeAccountBackup(accounts,target,journal,check=()=>{}){
 if(typeof target!=='string'||!path.isAbsolute(target))throw Error('Absolute account backup path required');
 const capturedAt=journal.clock();closeSync(openSync(target,'wx',0o600));await backup(accounts,target);check();
 const copy=new DatabaseSync(target);try{copy.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL;');if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid account backup');journal.markBackup(copy,capturedAt);}finally{copy.close();}
}
function openOfflineAccounts(file){if(!path.isAbsolute(file)||!lstatSync(file).isFile())throw Error('Existing absolute account database required');const accounts=new DatabaseSync(file);try{accounts.exec('PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;');if(accounts.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid account database');return accounts;}catch(e){accounts.close();throw e;}}
// Operator commands are offline, against an explicitly stopped account service.
export async function backupOffline(journalFile,source,target){const journal=openDeletionJournal(journalFile,{accountPath:source});let accounts;try{accounts=openOfflineAccounts(source);journal.reconcile(accounts);await writeAccountBackup(accounts,target,journal);}finally{accounts?.close();journal.close();}}
export function restoreOffline(journalFile,source,target){if(!path.isAbsolute(source)||!path.isAbsolute(target)||!lstatSync(source).isFile())throw Error('Existing absolute snapshot and new absolute destination required');const journal=openDeletionJournal(journalFile,{accountPath:source});let accounts;try{
 // NEVER overwrite the live file. The snapshot is untouched and the candidate must pass before activation.
 const snapshot=new DatabaseSync(source,{readOnly:true});try{if(snapshot.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid account snapshot');journal.assertRestoreSource(snapshot);}finally{snapshot.close();}
 copyFileSync(source,target,constants.COPYFILE_EXCL);accounts=openOfflineAccounts(target);journal.reconcile(accounts,{restore:true});
 }finally{accounts?.close();journal.close();}}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 process.umask(0o077);const [, ,command,...args]=process.argv;
 if(command==='init'&&args.length===1){initializeDeletionJournal(args[0]);console.log('Deletion journal initialized');}
 else if(command==='backup'&&args.length===3){await backupOffline(...args);console.log('Account snapshot verified');}
 else if(command==='restore'&&args.length===3){restoreOffline(...args);console.log('Account restore reconciled to new file');}
 else throw Error('Usage: deletion-journal.mjs init JOURNAL | backup JOURNAL LIVE_DB NEW_BACKUP | restore JOURNAL BACKUP NEW_DB (absolute paths)');
}
