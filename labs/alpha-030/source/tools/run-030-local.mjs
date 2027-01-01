import {startUnrankedLab} from '../server/unranked-queue-lab.mjs';
import {startFourServer} from '../server/four-server.mjs';

const duel=await startUnrankedLab();
let four;
try{
 // Desktop tabs share one loopback IP and reload the development asset graph.
 // The shipped gateway and admission defaults are independent of this launcher.
 four=await startFourServer({
  serveGame:true,enableStarters:true,maxRequestsPerMinute:1200,maxGlobalRequestsPerMinute:2400
 });
}catch(error){
 await duel.close();
 throw error;
}

console.log('1v1 non classé : '+duel.url+'/lab/unranked/');
console.log('Conclave IV : '+four.url+'/echiquier/four/');
async function shutdown(){
 await Promise.all([duel.close(),four.close()]);
}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>void shutdown());
