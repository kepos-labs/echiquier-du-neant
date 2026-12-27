// Variant geometry: ordinary chess attacks and pseudo-moves, with temporary terrain.
export const SQ=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)));
export const other=c=>c==='w'?'b':'w';
export const xy=s=>[s.charCodeAt(0)-97,Number(s[1])];
export const delta=(a,b)=>{let [x,y]=xy(a),[u,v]=xy(b);return [u-x,v-y]};
export const man=(a,b)=>delta(a,b).reduce((n,x)=>n+Math.abs(x),0);
export const adjacent=(a,b)=>Math.max(...delta(a,b).map(Math.abs))===1;
export const at=(s,dx,dy)=>{if(!s)return null;let [x,y]=xy(s);x+=dx;y+=dy;return x>=0&&x<8&&y>=1&&y<=8?'abcdefgh'[x]+y:null};
export const boardMap=ch=>Object.fromEntries(ch.board().flat().filter(Boolean).map(p=>[p.square,{type:p.type,color:p.color}]));
export const royal=p=>p?.type==='k';
export const allowedLanding=(p,s)=>p?.type!=='p'||(s[1]!=='1'&&s[1]!=='8');
export const empty=(pos,s)=>Boolean(s&&!pos[s]);
const ORTH=[[0,1],[0,-1],[1,0],[-1,0]],DIAG=[[1,1],[1,-1],[-1,1],[-1,-1]],KING=[...ORTH,...DIAG],KNIGHT=[[1,2],[-1,2],[1,-2],[-1,-2],[2,1],[-2,1],[2,-1],[-2,-1]];
export const activeTerrain=(terrain,ply)=>Object.fromEntries(Object.entries(terrain).filter(([,v])=>v.until>ply));
export function blocks(g,s,c,terrain=g.terrain){const t=terrain[s];return !!t&&(t.kind==='wall'||(t.kind==='fire'&&g.frames[c]!=='ember'));}
export function slippery(g,s,c,terrain=g.terrain){return terrain[s]?.kind==='ice'&&g.frames[c]!=='frost';}
export function rayClear(g,pos,from,to,color,terrain=g.terrain){const [dx,dy]=delta(from,to),n=Math.max(Math.abs(dx),Math.abs(dy));if(!(dx===0||dy===0||Math.abs(dx)===Math.abs(dy)))return false;for(let i=1;i<n;i++){const s=at(from,i*Math.sign(dx),i*Math.sign(dy));if(pos[s]||blocks(g,s,color,terrain))return false;}return !blocks(g,to,color,terrain);}
export function attacked(g,pos,target,by,terrain=g.terrain){
 if(!target)return false;
 // Kings always respect adjacency even if a temporary field shields the target.
 if(royal(pos[target])&&Object.entries(pos).some(([s,p])=>p.color===by&&royal(p)&&adjacent(s,target)))return true;
 if(blocks(g,target,by,terrain))return false;
 for(const [from,p] of Object.entries(pos)){
  if(p.color!==by||from===target)continue;
  const [dx,dy]=delta(from,target),x=Math.abs(dx),y=Math.abs(dy);
  if(p.type==='p'&&x===1&&dy===(by==='w'?1:-1))return true;
  if(p.type==='n'&&x*y===2)return true;
  if(p.type==='k'&&Math.max(x,y)===1)return true;
  if((p.type==='q'&&(x===y||x*y===0)||p.type==='r'&&x*y===0||p.type==='b'&&x===y)&&rayClear(g,pos,from,target,by,terrain))return true;
 }
 return false;
}
export function kingInCheck(g,pos,c,terrain=g.terrain){const k=Object.keys(pos).find(s=>pos[s].color===c&&royal(pos[s]));return !k||attacked(g,pos,k,other(c),terrain);}
export function terrainPseudoMoves(g,fromOnly,immobile){
 const pos=boardMap(g.chess),c=g.chess.turn(),enemy=other(c),fen=g.chess.fen({forceEnpassantSquare:true}).split(' '),out=[];
 const push=(from,to,flags='n',captured,extra={})=>{if(to&&!blocks(g,to,c)&&!royal(pos[to]))out.push({from,to,flags,captured,...extra});};
 for(const [from,p] of Object.entries(pos)){
  if(p.color!==c||(fromOnly&&from!==fromOnly)||immobile(from))continue;
  if(p.type==='p'){
    const d=c==='w'?1:-1,step=at(from,0,d),double=at(from,0,2*d);
    if(empty(pos,step)&&!blocks(g,step,c)){
      push(from,step,'n');
      if(from[1]===(c==='w'?'2':'7')&&empty(pos,double)&&!blocks(g,double,c))push(from,double,'b');
    }
    for(const x of [-1,1]){const to=at(from,x,d);if(!to)continue;if(pos[to]?.color===enemy)push(from,to,'c',pos[to].type);else if(to===fen[3]&&empty(pos,to)&&pos[at(to,0,-d)]?.color===enemy&&pos[at(to,0,-d)]?.type==='p')push(from,to,'e','p');}
  }else if(p.type==='k'||p.type==='n'){
    for(const [dx,dy] of p.type==='k'?KING:KNIGHT){let to=at(from,dx,dy);if(to&&pos[to]?.color!==c)push(from,to,pos[to]?'c':'n',pos[to]?.type);}
    if(p.type==='k'&&from===(c==='w'?'e1':'e8')&&!kingInCheck(g,pos,c)){
      const rank=from[1];
      for(const east of [true,false]){
        const right=c==='w'?(east?'K':'Q'):(east?'k':'q'),rook=(east?'h':'a')+rank,to=(east?'g':'c')+rank,rookTo=(east?'f':'d')+rank;
        const path=(east?['f','g']:['d','c','b']).map(x=>x+rank);
        if(!fen[2].includes(right)||pos[rook]?.type!=='r'||pos[rook]?.color!==c||immobile(rook)||path.some(s=>pos[s]||blocks(g,s,c))||slippery(g,to,c)||slippery(g,rookTo,c))continue;
        // A king crossing an attacked square cannot castle; test after removing the king from origin.
        const cross={...pos};delete cross[from];cross[rookTo]=p;
        if(!attacked(g,cross,rookTo,enemy))push(from,to,east?'k':'q');
      }
    }
  }else{
    const dirs=p.type==='b'?DIAG:p.type==='r'?ORTH:KING;
    for(const [dx,dy] of dirs)for(let i=1;i<8;i++){const to=at(from,dx*i,dy*i);if(!to||blocks(g,to,c)||pos[to]?.color===c)break;push(from,to,pos[to]?'c':'n',pos[to]?.type);if(pos[to])break;}
  }
 }
 return out;
}
