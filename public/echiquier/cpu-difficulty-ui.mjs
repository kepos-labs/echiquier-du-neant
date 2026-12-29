import {createCpuWorkerClient} from './cpu-worker-client.mjs?v=22.0';
const names={easy:'Facile',normal:'Normal',hard:'Difficile'};
export function bindCpuDifficulty({field,track,mode,status}){
 const client=createCpuWorkerClient();
 let selection='normal',fallback=false;
 const sync=()=>{const visible=track.value==='discovery'&&mode.value==='cpu';field.hidden=!visible;field.disabled=!visible;};
 mode.addEventListener('change',sync);track.addEventListener('change',sync);sync();
 const show=text=>{status.hidden=!text;status.textContent=text;};
 function begin({progress,solo}){
  const value=field.querySelector('[name=cpuDifficulty]:checked')?.value;
  selection=!progress&&solo&&Object.hasOwn(names,value)?value:'normal';fallback=false;
  show(selection==='normal'?'':`Céphalon · ${names[selection]}`);
 }
 return {sync,begin,alternate:()=>selection!=='normal',choose:game=>{show(`Céphalon · ${names[selection]} — calcul local…`);return client.choose(game,selection);},cancel:()=>client.cancel(),finished:failed=>{fallback=!!failed;show(selection==='normal'?'':`Céphalon · ${names[selection]}${fallback?' — IA indisponible : coup de secours.':''}`);},clear:()=>{client.cancel();show('');}};
}
