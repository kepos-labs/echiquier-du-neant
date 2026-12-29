import {encodeCanonical,PRIVATE_ENGINE_VERSION} from './match-codec.mjs?v=21.0';

export function createCpuWorkerClient({createWorker=()=>new Worker(new URL('./cpu-worker.mjs?v=21.0',import.meta.url),{type:'module'}),timeoutMs=5000}={}){
 let active=null,sequence=0;
 function cancel(){active?.finish({cancelled:true});}
 function choose(game,difficulty){
  cancel();
  return new Promise(resolve=>{
   let snapshot,worker;
   try{snapshot=encodeCanonical(game);worker=createWorker();}catch{resolve({failed:true});return;}
   const id=++sequence,request={id,revision:PRIVATE_ENGINE_VERSION,snapshot,difficulty};
   let timeout;
   const task={finish(result){if(active!==task)return;active=null;clearTimeout(timeout);worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null;worker.terminate();resolve(result);}};
   active=task;
   worker.onmessage=({data})=>{
    if(active!==task)return;
    if(data?.id!==id||data.failed||data.revision!==PRIVATE_ENGINE_VERSION){task.finish({failed:true});return;}
    try{if(encodeCanonical(game)!==snapshot){task.finish({cancelled:true});return;}}catch{task.finish({failed:true});return;}
    task.finish({move:data.move});
   };
   worker.onerror=e=>{e.preventDefault?.();task.finish({failed:true});};
   worker.onmessageerror=()=>task.finish({failed:true});
   timeout=setTimeout(()=>task.finish({failed:true}),timeoutMs);
   try{worker.postMessage(request);}catch{task.finish({failed:true});}
  });
 }
 return {choose,cancel};
}
