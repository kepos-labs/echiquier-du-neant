/** Minimal child-list mutation delivery for protocol VM tests; layout remains browser-tested. */
export function createMutationObserverHarness(){
 const observed=new Set();
 class MutationObserver {
  constructor(callback){this.callback=callback;this.records=[];this.pending=false;}
  observe(target,options){this.target=target;this.options=options;observed.add(this);}
  disconnect(){observed.delete(this);this.records=[];}
 }
 function notify(target,addedNodes=[],removedNodes=[]){
  for(const observer of observed){
   if(!observer.options.childList||!(target===observer.target||observer.options.subtree&&observer.target.contains(target)))continue;
   observer.records.push({type:'childList',target,addedNodes,removedNodes});
   if(observer.pending)continue;
   observer.pending=true;
   queueMicrotask(()=>{observer.pending=false;const records=observer.records.splice(0);if(records.length)observer.callback(records,observer);});
  }
 }
 return {MutationObserver,notify};
}
