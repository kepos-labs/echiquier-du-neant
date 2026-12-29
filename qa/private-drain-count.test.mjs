import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,readFile,unlink,rmdir,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readPrivateDrainCount} from '../tools/private-drain-count.mjs';

const cli=fileURLToPath(new URL('../tools/private-drain-count.mjs',import.meta.url));
const zero={lobby:0,playing:0,finished:0,other:0,total:0};
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',windowsHide:true});
async function fixture(rows,fn){
 const dir=await mkdtemp(join(tmpdir(),'h24-drain-fixture-'));
 const file=join(dir,'private-marker.sqlite');
 try{
  const db=new DatabaseSync(file);
  try{
   db.exec('CREATE TABLE rooms(code TEXT PRIMARY KEY, version INTEGER NOT NULL, expires INTEGER NOT NULL, body TEXT NOT NULL)');
   const insert=db.prepare('INSERT INTO rooms VALUES(?,1,?,?)');
   rows.forEach(([expires,body],i)=>insert.run('private-code-'+i,expires,body));
  }finally{db.close();}
  const before=await readFile(file);
  await fn(file,dir);
  assert.deepEqual(await readFile(file),before,'counter must not change DB bytes');
 }finally{await unlink(file);await rmdir(dir);}
}
const json=status=>JSON.stringify({status,token:'never-print-this'});

test('counts only expires > now, all unknown or null statuses count as other',async()=>{
 const now=1000;
 await fixture([
  [now+1,json('lobby')],[now+2,json('playing')],[now+3,json('finished')],
  [now+4,json('unexpected')],[now+5,json(null)],[now+6,'{}'],[now+7,'[]'],
  [now,json('playing')],[now-1,json('finished')]
 ],async(file)=>{
  const result=readPrivateDrainCount(file,now);
  assert.deepEqual(result,{lobby:1,playing:1,finished:1,other:4,total:7});
  assert.equal(result.total,result.lobby+result.playing+result.finished+result.other);
  assert.deepEqual(readPrivateDrainCount(file,now+7),zero);
 });
});

test('CLI output is only aggregate JSON; zero exit only if all live counts are zero',async()=>{
 await fixture([[Date.now()+60000,json('finished')],[Date.now()+60000,json('unknown')]],async(file)=>{
  const r=run(file);assert.equal(r.status,1);
  assert.deepEqual(JSON.parse(r.stdout),{lobby:0,playing:0,finished:1,other:1,total:2});
  assert.doesNotMatch(r.stdout+r.stderr,/private-marker|private-code|never-print-this|unknown/);
 });
 await fixture([[0,json('finished')]],async(file)=>{
  const r=run(file);assert.equal(r.status,0);assert.deepEqual(JSON.parse(r.stdout),zero);
 });
 await fixture([],async(file)=>{
  assert.deepEqual(readPrivateDrainCount(file,0),zero);
  const r=run(file);assert.equal(r.status,0);assert.deepEqual(JSON.parse(r.stdout),zero);
 });
});

test('malformed JSON, invalid expiry, missing path and absent DB fail closed with no data or new file',async()=>{
 for(const rows of [[[Date.now()+60000,'{"private-marker":"bad"']],[[0,'broken-json']], [['not-an-expiry',json('lobby')]]]){
  await fixture(rows,async(file)=>{
   assert.throws(()=>readPrivateDrainCount(file,Date.now()));
   const r=run(file);assert.equal(r.status,2);assert.equal(r.stdout,'');
   assert.doesNotMatch(r.stderr,/private-marker|private-code|never-print-this|broken-json|not-an-expiry/);
  });
 }
 await fixture([],async(file,dir)=>{
  const missing=join(dir,'private-missing.sqlite');
  const r=run(missing);assert.equal(r.status,2);assert.equal(r.stdout,'');assert.doesNotMatch(r.stderr,/private-missing/);
  await assert.rejects(access(missing),{code:'ENOENT'});
 });
 for(const args of [[],[':memory:'],['extra','arguments']]){
  const r=run(...args);assert.equal(r.status,2);assert.equal(r.stdout,'');
 }
});

test('read-only count includes committed WAL rows without changing main DB or WAL bytes',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'h24-drain-wal-'));
 const file=join(dir,'wal-fixture.sqlite'),wal=file+'-wal';
 const writer=new DatabaseSync(file);
 try{
  writer.exec('PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE rooms(code TEXT PRIMARY KEY, version INTEGER NOT NULL, expires INTEGER NOT NULL, body TEXT NOT NULL)');
  writer.prepare('INSERT INTO rooms VALUES(?,1,?,?)').run('private-code-wal',2000,json('finished'));
  const before=await readFile(file),beforeWal=await readFile(wal);
  assert.deepEqual(readPrivateDrainCount(file,1000),{lobby:0,playing:0,finished:1,other:0,total:1});
  assert.deepEqual(await readFile(file),before);
  assert.deepEqual(await readFile(wal),beforeWal);
 }finally{
  writer.close();
  for(const p of [file,wal,file+'-shm'])try{await unlink(p);}catch(e){if(e.code!=='ENOENT')throw e;}
  await rmdir(dir);
 }
});
