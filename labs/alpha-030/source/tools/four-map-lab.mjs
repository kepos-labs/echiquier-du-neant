// Geometry-only, deterministic lab. These scores are not playtest or balance results.
import {pathToFileURL} from 'node:url';
const key=([x,y])=>`${x},${y}`,parse=k=>k.split(',').map(Number);
export const rotate=([x,y],size)=>[size-1-y,x];
const orbit=(p,n)=>{const a=[];for(let i=0;i<4;i++){a.push(p);p=rotate(p,n);}return a;};
const board=n=>Array.from({length:n*n},(_,i)=>[i%n,Math.floor(i/n)]);
const cross=(p,n)=>{let o=(n-8)/2;return p.some(v=>v>=o&&v<n-o);};
const center=(p,n,w)=>p.every(v=>v>=(n-w)/2&&v<(n+w)/2);
const cornerIsland=(p,n)=>p.every(v=>v<2||v>=n-2);
const coord=p=>String.fromCharCode(97+p[0])+(p[1]+1);
function define(id,name,n,allowed,blocked=()=>false,portals=[]){return {id,name,n,cells:board(n).filter(allowed),blocked:board(n).filter(blocked),portals};}
const gates=[...orbit([4,2],14).map((from,i)=>[from,orbit([1,0],14)[i]]),...orbit([2,4],14).map((from,i)=>[from,orbit([0,1],14)[i]])];
export const maps=[
 define('croix','Croix de référence',14,p=>cross(p,14)),
 define('remparts','Remparts Orokin',14,()=>true,p=>!cross(p,14)),
 define('anneau','Anneau du Néant',14,p=>cross(p,14)&&!center(p,14,4)),
 define('archipel','Archipel des relais',14,p=>cross(p,14)||cornerIsland(p,14),()=>false,gates),
 define('citadelle','Citadelle fissurée',14,p=>cross(p,14),p=>center(p,14,2)),
 define('compact','Croix compacte',12,p=>cross(p,12)),
 define('grande','Grande croisade',16,p=>cross(p,16)),
 define('fortified','Remparts renforcés',14,()=>true,p=>!cross(p,14)||[...orbit([3,2],14),...orbit([2,3],14)].some(x=>key(x)===key(p)))
];
const dirs=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const knights=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
function steps(p,walkable,portals=[],orth=false){const a=dirs.filter(([x,y])=>!orth||!x||!y).map(([x,y])=>key([p[0]+x,p[1]+y])).filter(k=>walkable.has(k));const pk=key(p);for(const [x,y] of portals){if(key(x)===pk&&walkable.has(key(y)))a.push(key(y));if(key(y)===pk&&walkable.has(key(x)))a.push(key(x));}return a;}
function bfs(from,cells,portals,orth=false){const q=[key(from)],d=new Map([[q[0],0]]);while(q.length){const k=q.shift();for(const t of steps(parse(k),cells,portals,orth))if(!d.has(t)){d.set(t,d.get(k)+1);q.push(t);}}return d;}
function components(cells,portals){const left=new Set(cells);let n=0;while(left.size){const k=left.values().next().value;for(const s of bfs(parse(k),cells,portals).keys())left.delete(s);n++;}return n;}
function formations(n){const o=(n-8)/2,types='rnbqkbnr';return Array.from({length:4},(_,i)=>Array.from({length:16},(_,j)=>({seat:i,type:j<8?types[j]:'p',p:orbit([o+j%8,Math.floor(j/8)],n)[i]}))).flat();}
function currentThreats(n,walkable,units){const occ=new Map(units.map(u=>[key(u.p),u]));let threats=0;for(const u of units){const [x,y]=u.p;const attacked=[];if(u.type==='p')for(const v of [-1,1]){const to=orbit([((n-8)/2)+0+v,1],n)[u.seat],base=orbit([(n-8)/2,0],n)[u.seat];attacked.push(key([x+to[0]-base[0],y+to[1]-base[1]]));}
 else if(u.type==='n')for(const [dx,dy] of knights)attacked.push(key([x+dx,y+dy]));else {for(const [dx,dy] of dirs){if(u.type==='r'&&dx&&dy||u.type==='b'&&(!dx||!dy))continue;for(let d=1;d<=(u.type==='k'?1:n);d++){const p=key([x+dx*d,y+dy*d]);if(!walkable.has(p))break;attacked.push(p);if(occ.has(p))break;}}}for(const t of attacked){const v=occ.get(t);if(v?.type==='k'&&v.seat!==u.seat)threats++;}}return threats;}
export function evaluate(m){const all=new Set(m.cells.map(key)),block=new Set(m.blocked.map(key)),open=new Set([...all].filter(k=>!block.has(k))),units=formations(m.n),spawn=new Set(units.map(u=>key(u.p)));const front=orbit([Math.floor(m.n/2)-1,(m.n-8)/2-1],m.n),d=bfs(front[0],open,m.portals),dOpen=bfs(front[0],all,m.portals),orth=bfs(front[0],open,m.portals,true),pawnFront=orbit([Math.floor(m.n/2)-1,2],m.n),pawnD=bfs(pawnFront[0],open,m.portals);const symmetric=[all,block].every(s=>[...s].every(k=>s.has(key(rotate(parse(k),m.n)))))&&m.portals.every(([a,b])=>m.portals.some(([c,d])=>key(rotate(a,m.n))===key(c)&&key(rotate(b,m.n))===key(d)));assertFormation();function assertFormation(){if(spawn.size!==64||[...spawn].some(k=>!open.has(k)))throw Error('invalid spawn '+m.id);}
 return {id:m.id,name:m.name,size:`${m.n}×${m.n}`,initial:open.size,open:all.size,spawnSquares:spawn.size,occupancy:Number((64/open.size*100).toFixed(1)),symmetric,componentsWalking:components(open,[]),componentsWithPortals:components(open,m.portals),portals:m.portals.length,portalEndpointInSpawn:m.portals.some(edge=>edge.some(p=>spawn.has(key(p)))),initialGeometricKingThreats:currentThreats(m.n,open,units),adjacentFront:d.get(key(front[1])),oppositeFront:d.get(key(front[2])),openAdjacentFront:dOpen.get(key(front[1])),openOppositeFront:dOpen.get(key(front[2])),orthAdjacentFront:orth.get(key(front[1])),walkOrthAdjacentFront:bfs(front[0],open,[],true).get(key(front[1])),orthOppositeFront:orth.get(key(front[2])),pawnFrontOpposite:pawnD.get(key(pawnFront[2])),fronts:front.map(coord)};}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.table(maps.map(evaluate));
