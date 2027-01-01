import {pathToFileURL} from 'node:url';
import {startPrivateServer} from './private-server.mjs';

export function startUnrankedLab({queueOptions={},...arbiterOptions}={}){
 return startPrivateServer({...arbiterOptions,unrankedLab:{queueOptions}});
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const port=Number(process.env.UNRANKED_LAB_PORT??0);
 const app=await startUnrankedLab({port,dbPath:process.env.UNRANKED_LAB_DB||':memory:'});
 console.log('File locale 1v1 : '+app.url+'/lab/unranked/');
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));
}
