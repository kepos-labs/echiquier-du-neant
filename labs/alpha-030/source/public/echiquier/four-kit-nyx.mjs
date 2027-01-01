/** Native Nyx candidate. Geometry and royal legality are delegated to the
 * four-seat engine. No binary-seat engine imports; local lab only.
 */
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={
 name:'Nyx',
 passive:'Brouillage mental : chaque pièce hostile déplacée de force par ton pouvoir Contrôle mental ne peut pas capturer à son prochain tour personnel, sauf immunité.',
 spells:[
  spell('mindcontrol','Contrôle mental',3,3,2,'Déplace un pion hostile sur une case libre immédiatement devant lui selon son propre camp, ou sur l’un de ses côtés. Sans capture ni promotion. Le passif lui interdit de capturer à son prochain tour personnel.'),
  spell('bolts','Carreaux psychiques',2,4,5,'Choisis deux pièces hostiles non royales à portée terrain 3 d’une même pièce de ton camp, Roi compris ; reclique la même cible pour une seule. Les cibles peuvent appartenir à deux camps hostiles. Retire leurs protections et réduit leur portée glissante de 1 à leur prochain tour personnel (minimum 1, hors Cavaliers et immunités).'),
  spell('chaos','Chaos',1,0,12,'Activation globale : tous les ennemis non royaux orthogonalement voisins d’une pièce de leur propre camp ne peuvent pas capturer à leur prochain tour personnel. Les camps partenaires et les statues sont exclus.')
 ]
};
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
const hostiles=(g,seat,ctx)=>Object.entries(g.board).filter(([,p])=>ctx.enemy(g,seat,p.seat)&&p.type!=='k'&&!ctx.isInvocation(p));
const mindcontrol={operations:['forcedTransferNoCapture'],generate(g,seat,ctx){
 const targets=[];
 for(const [from,p] of hostiles(g,seat,ctx)){
  if(p.type!=='p'||!ctx.forceAllowed(g,p))continue;
  const [dx,dy]=ctx.FORWARD[p.seat];
  for(const [x,y] of [[dx,dy],[-dy,dx],[dy,-dx]]){
   const to=ctx.offset(from,x,y);
   if(ctx.available(g,to,p.seat,p)&&ctx.pawnLanding(p,to))targets.push(intent('mindcontrol',from,to,'forcedTransferNoCapture'));
  }
 }
 return targets;
}};
const bolts={operations:['stripRangePair'],generate(g,seat,ctx){
 const foes=hostiles(g,seat,ctx),anchors=Object.entries(g.board).filter(([,p])=>p.seat===seat&&!ctx.isInvocation(p));
 // Each anchor floods its local distance once. BigInt masks avoid truncating
 // future formations/invocations beyond 32 own pieces; no mask enters state.
 const near=foes.map(()=>0n),targetIndex=new Map(foes.map(([square],i)=>[square,i]));
 for(let k=0;k<anchors.length;k++){
  const bit=1n<<BigInt(k);
  for(const square of ctx.terrainReach(g,anchors[k][0],3)){
   const i=targetIndex.get(square);if(i!==undefined)near[i]|=bit;
  }
 }
 const pairs=[];
 for(let i=0;i<foes.length;i++)for(let j=0;j<foes.length;j++)if((near[i]&near[j])!==0n)pairs.push(intent('bolts',foes[i][0],foes[j][0],'stripRangePair'));
 return pairs;
}};
const chaos={operations:['globalAdjacentNoCapture'],generate(g,seat,ctx){
 const ownKing=Object.entries(g.board).find(([,p])=>p.seat===seat&&p.type==='k')?.[0];
 if(!ownKing||!hostiles(g,seat,ctx).some(([s,p])=>ctx.ORTH.some(([dx,dy])=>g.board[ctx.offset(s,dx,dy)]?.seat===p.seat&&!ctx.isInvocation(g.board[ctx.offset(s,dx,dy)]))))return [];
 return [intent('chaos',ownKing,ownKing,'globalAdjacentNoCapture')];
}};
export const NYX_FOUR_KIT=Object.freeze({meta,casts:{mindcontrol,bolts,chaos},features:['timed-status']});
