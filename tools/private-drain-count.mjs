// Private maintenance only: one SQLite snapshot, counts only, never writes.
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function readPrivateDrainCount(filename,now=Date.now()){
 let db;
 try{
  if(typeof filename!=='string'||!filename.trim()||filename===':memory:'||
    /^file:/i.test(filename)||/^[/\\]{2}/.test(filename)||!Number.isSafeInteger(now)||now<0)throw Error();
  const localPath=resolve(filename);
  if(/^[/\\]{2}/.test(localPath))throw Error();
  db=new DatabaseSync(localPath,{readOnly:true});
  // Classify text statuses exactly; null/missing/unknown status stays "other".
  // Validate every stored body and expiry, including expired rows, before GO.
  const row=db.prepare(`
   WITH classified AS (
    SELECT expires,json_valid(body) AS valid,
      CASE WHEN json_valid(body) THEN
        CASE WHEN json_type(body,'$.status')='text' THEN json_extract(body,'$.status') END
      END AS status FROM rooms
   )
   SELECT
    count(*) FILTER(WHERE coalesce(valid,0)<>1 OR typeof(expires)<>'integer') AS invalid,
    count(*) FILTER(WHERE expires>$now AND status='lobby') AS lobby,
    count(*) FILTER(WHERE expires>$now AND status='playing') AS playing,
    count(*) FILTER(WHERE expires>$now AND status='finished') AS finished,
    count(*) FILTER(WHERE expires>$now AND (status IS NULL OR status NOT IN ('lobby','playing','finished'))) AS other,
    count(*) FILTER(WHERE expires>$now) AS total
   FROM classified
  `).get({$now:now});
  const result={lobby:row.lobby,playing:row.playing,finished:row.finished,other:row.other,total:row.total};
  if(row.invalid!==0||Object.values(result).some(n=>!Number.isSafeInteger(n)||n<0)||
    result.total!==result.lobby+result.playing+result.finished+result.other)throw Error();
  return result;
 }catch{
  throw Error('Drain count unavailable.');
 }finally{db?.close();}
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  if(process.argv.length!==3)throw Error();
  const result=readPrivateDrainCount(process.argv[2]);
  process.stdout.write(JSON.stringify(result)+'\n');
  process.exitCode=result.total===0?0:1;
 }catch{
  process.stderr.write('Drain count unavailable; maintenance HOLD.\n');
  process.exitCode=2;
 }
}
