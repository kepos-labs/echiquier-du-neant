import {computeDiscoveryChoice} from './cpu-worker-protocol.mjs?v=20.0';
self.onmessage=({data})=>{
 try{self.postMessage(computeDiscoveryChoice(data));}
 catch{self.postMessage({id:data?.id,failed:true});}
};
