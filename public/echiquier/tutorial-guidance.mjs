// A guide is an exact learner intention, never a simulation or a substitute
// for the lesson's post-commit verifier. Other legal engine actions stay legal
// in ordinary games; only the exercise's affordances are filtered.
const reverse=new Set([
 'mag-polarize','mag-crush','harrow-pact','nyx-bolts',
 'follie-pleinair','grendel-nourish','koumei-kumihimo','koumei-stasis','koumei-challenge-barrage',
]);
const destinations={
 'saryn-defi':['h7','g7'],'ash-passif':['h7','g7'],
 'ash-defi':['a6','b6','c6','f6','g6','h6'],'gara-passif':['a2','b2'],
 'lavos-probe':['d1','d2','d3','d5','d6','d7','d8'],
 'lavos-defi':['a4','b4','c4','e4','f4','g4','h4'],
 'zephyr-tornado':['b4','c4','d4','e4','f4','g4','h4'],
 'zephyr-challenge-aegis':['b4','c4','d4','e4','f4','g4','h4'],
};
const fundamentals={
 'mag-unlock':{from:'d2',to:['d3','d4']},
 'mag-pull':{from:'d7',to:['d5']},
 'volt-speed':{from:'d2',to:['e3','e4']},
 'volt-surcharge':{from:'a1',to:['a3','a4','a5','a6']},
 'excalibur-blind':{from:'d4',to:['d6']},
 'excalibur-blade':{from:'d4',to:['d6']},
};
const matches=(action,from,to,promotion)=>action.from===from&&action.to===to&&action.promotion===promotion;

export function filterGuidedActions(step,mode,kind,id,actions){
 if(!step||step.expectedMode!==kind||(kind==='spell'?step.expectedSpell!==id:id!==null))return [];
 if(mode==='fundamentals'){
  const guide=fundamentals[step.id];
  return guide?actions.filter(a=>guide.to.some(to=>matches(a,guide.from,to,undefined))):[];
 }
 const sol=step.solution;
 // Metadata-only test fixtures without a solution have no guided action.
 // They retain the existing independent post-commit verifier.
 if(mode!=='academy'||!sol||sol.kind!==kind||(kind==='spell'&&sol.spellId!==id))return [];
 return actions.filter(a=>
  matches(a,sol.from,sol.to,sol.promotion)||
  (reverse.has(step.id)&&matches(a,sol.to,sol.from,sol.promotion))||
  (step.id==='styanax-laststand'&&/^d[1-8]$/.test(a.from)&&matches(a,a.from,a.from,sol.promotion))||
  (destinations[step.id]?.includes(a.to)&&matches(a,sol.from,a.to,sol.promotion))
 );
}
