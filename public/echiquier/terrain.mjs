// Variant geometry: ordinary chess attacks and pseudo-moves, with temporary terrain.
export const SQ=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)));
export const other=c=>c==='w'?'b':'w';
export const xy=s=>[s.charCodeAt(0)-97,Number(s[1])];
export const delta=(a,b)=>{let [x,y]=xy(a),[u,v]=xy(b);return [u-x,v-y]};
export const man=(a,b)=>delta(a,b).reduce((n,x)=>n+Math.abs(x),0);
export const adjacent=(a,b)=>Math.max(...delta(a,b).map(Math.abs))===1;
export const at=(s,dx,dy)=>{if(!s)return null;let [x,y]=xy(s);x+=dx;y+=dy;return x>=0&&x<8&&y>=1&&y<=8?'abcdefgh'[x]+y:null};
export const wrapAt=(s,dx,dy)=>{if(!s)return null;const [x,y]=xy(s),r=y+dy;return r>=1&&r<=8?'abcdefgh'[((x+dx)%8+8)%8]+r:null;};
export const moveAt=(g,s,dx,dy,c)=>g.frames[c]==='zephyr'?wrapAt(s,dx,dy):at(s,dx,dy);
export const moveDelta=(g,a,b,c)=>{const [x,y]=delta(a,b);return [g.frames[c]==='zephyr'&&Math.abs(x)>4?x-Math.sign(x)*8:x,y];};
export const boardMap=ch=>Object.fromEntries(ch.board().flat().filter(Boolean).map(p=>[p.square,{type:p.type,color:p.color}]));
export const royal=p=>p?.type==='k';
export const allowedLanding=(p,s)=>p?.type!=='p'||(s[1]!=='1'&&s[1]!=='8');
export const empty=(pos,s)=>Boolean(s&&!pos[s]);
const ORTH=[[0,1],[0,-1],[1,0],[-1,0]],DIAG=[[1,1],[1,-1],[-1,1],[-1,-1]],KING=[...ORTH,...DIAG],KNIGHT=[[1,2],[-1,2],[1,-2],[-1,-2],[2,1],[-2,1],[2,-1],[-2,-1]];
export const activeTerrain=(terrain,ply)=>Object.fromEntries(Object.entries(terrain).filter(([,v])=>v.until===null||v.until>ply));
export function blocks(g,s,c,terrain=g.terrain){const t=terrain[s];return !!t&&((t.kind==='wall'||t.kind==='glass'||t.kind==='anvil'||t.kind==='pillar')||(t.kind==='bastille'&&t.owner!==c)||(t.kind==='fire'&&!['ember','nezha','temple'].includes(g.frames[c])&&!(g.frames[c]==='uriel'&&t.owner===c)));}
export function unitBlocks(g,s,p,from,terrain=g.terrain){return blocks(g,s,p.color,terrain)&&!(terrain[s]?.kind==='fire'&&pieceKind(g,from,p)==='demon');}
export function slippery(g,s,c,terrain=g.terrain){return terrain[s]?.kind==='ice'&&g.frames[c]!=='frost';}
export const fxAt=(g,s)=>g.fx?.[g.ids?.[s]]||{};
export const inRift=(g,s)=>!!(fxAt(g,s).rift>g.ply);
export const day=s=>['a','b','c','d'].includes(s?.[0]);
export const trinityLinked=(g,p,s,pos=boardMap(g.chess))=>p?.type==='p'&&g.frames[p.color]==='trinity'&&Object.entries(pos).some(([t,q])=>q.color===p.color&&royal(q)&&adjacent(s,t));
export const blessedAt=(g,s,c,terrain=g.terrain)=>terrain[s]?.kind==='blessed'&&terrain[s].owner===c;
export const phalanx=(g,p,s,pos=boardMap(g.chess))=>p?.type==='p'&&g.frames[p.color]==='styanax'&&Object.entries(pos).some(([t,q])=>q.color===p.color&&q.type==='p'&&man(s,t)===1);
export const silkImmune=(g,p)=>p&&g.frames[p.color]==='koumei'&&g.team[p.color]?.decrees?.includes('silk')&&['n','b'].includes(p.type);
export const immolationActive=(g,s,p=g.chess?.get(s),id=g.ids[s])=>!!p&&!royal(p)&&g.frames[p.color]==='ember'&&!!id&&g.team[p.color]?.immolationId===id;
export const forceImmune=(g,p,s,owner,id=g.ids[s],pos)=>p.color!==owner&&immolationActive(g,s,p,id)||g.fx?.[id]?.petrified>g.turns[p.color]||g.frames[p.color]==='vauban'&&p.color!==owner||g.frames[p.color]==='equinox'&&!day(s)||p.color!==owner&&(trinityLinked(g,p,s,pos)||blessedAt(g,s,p.color)||phalanx(g,p,s,pos)||silkImmune(g,p));
export const tokenAt=(g,s)=>fxAt(g,s).token;
// Physical source (not a passive range anchor or recipient): must be capable of acting.
export function sourceCanAct(g,s,p){if(!p||royal(p)||tokenAt(g,s)||inRift(g,s))return false;const immune=fxAt(g,s).chromaEffigy>g.ply||g.frames[p.color]==='equinox'&&day(s)||trinityLinked(g,p,s)||blessedAt(g,s,p.color)||fxAt(g,s).furyUntil>g.ply;return !(immolationActive(g,s,p)?fxAt(g,s).petrified>g.turns[p.color]:fxAt(g,s).aegisUntil>g.ply||!immune&&(g.frozen[g.ids[s]]?.until>g.turns[p.color]||g.stun?.square===s));}

export const reserved=(g,s)=>Object.values(g.offboard||{}).some(p=>p.type!=='belly'&&p.square===s);
export const noStop=(g,s,color,terrain=g.terrain)=>reserved(g,s)||terrain[s]?.kind==='noStop'&&terrain[s].owner!==color;
export const cheb=(a,b)=>Math.max(...delta(a,b).map(Math.abs));
export const enemyHalf=(s,c)=>c==='w'?Number(s[1])>=5:Number(s[1])<=4;
// Chess.js stores special pieces as FEN knights; rules use this logical type.
export const pieceKind=(g,s,p)=>tokenAt(g,s)==='mue'?'molt':tokenAt(g,s)||fxAt(g,s).special|| (fxAt(g,s).golem?'golem':fxAt(g,s).venari?'venari':fxAt(g,s).twin?'twin':fxAt(g,s).brother?fxAt(g,s).brother:fxAt(g,s).sevaShadow?'shadow':p?.type);
export function cageAllows(g,from,to,color,terrain=g.terrain){const a=terrain[from],b=terrain[to];const inside=t=>t?.kind==='cage'&&t.owner!==color?t.group:null;return inside(a)===inside(b)||g.frames[color]==='wisp'&&g.chess?.get(from)?.type==='n'&&!inside(b);}
export const minorKind=k=>['p','n','b','golem','venari','shadow','sentient','demon','laika'].includes(k);
export const material=k=>({p:1,n:3,b:3,golem:3,venari:3,shadow:3,r:5,twin:5,sirius:5,orion:5,sentient:3,merulina:5,seraph:9,weaver:5,demon:3,laika:3,q:9,k:1000})[k]||0;
export function lanternAllows(g,pos,from,to,c){if(royal(pos[from])||g.frames[other(c)]!=='titania')return true;return !Object.entries(pos).some(([s,p])=>p.color===c&&fxAt(g,s).lantern>g.ply&&s!==from&&cheb(s,from)===1&&cheb(s,to)>1);}
export const sonarBypass=(g,s,c)=>g.frames[c]==='banshee'&&fxAt(g,s).sonar>g.ply&&fxAt(g,s).sonarOwner===c;
export const stoppingTile=(terrain,s,c,p)=>{const t=terrain[s];return !!t&&t.owner!==c&&(['mine','alchemical'].includes(t.kind)||t.kind==='thread'&&t.mode==='barrage'&&!royal(p));};
export const jadeNeighbor=(g,pos,s,c)=>Object.entries(pos).find(([t,p])=>p.color===c&&pieceKind(g,t,p)==='seraph'&&man(s,t)===1)?.[0];
export const specialLimit=(kind,dx,dy)=>{const orth=!dx||!dy,diag=Math.abs(dx)===Math.abs(dy);return kind==='sentient'?(diag?3:orth?1:0):kind==='demon'?(diag?2:orth?1:0):kind==='merulina'?(orth||diag?3:0):kind==='seraph'?(orth||diag?4:0):kind==='weaver'?(orth?4:diag?1:0):0;};
export const webStops=(g,terrain,s,p,from)=>terrain[s]?.kind==='web'&&terrain[s].owner!==p.color&&!royal(p)&&pieceKind(g,from,p)!=='weaver';
export function prismGuard(g,pos,s,c){if(g.frames[c]!=='citrine'||(g.team[c]?.shards||0)<2||tokenAt(g,s))return null;const t=Object.keys(pos).find(t=>pos[t].color===c&&tokenAt(g,t)==='prism'&&cheb(s,t)<=1);return t?s+':'+g.ids[t]:null;}
export function protectionPurge(g,pos,s,c){const p=pos[s],f=fxAt(g,s),keys=[],extras={};if(!p)return {active:false,keys,extras};
 for(const k of ['eclipse','defy','kinetic','smoke','wellGuard','guard','triumph','splinter','elude','frontGuard','pillageHeavy','omamori','dynarGuard','razorGuardUntil'])if(f[k]>g.ply)keys.push(k);
 if(f.shield)keys.push('shield','shieldUntil','halo');if(f.parade>g.turns[c])keys.push('parade');
 if(f.petrified>g.turns[p.color]&&f.stoneStripped!==f.petrified)extras.stoneStripped=f.petrified;
 if(g.team[p.color]?.blessing>g.ply&&!enemyHalf(s,p.color)&&f.stripBlessing!==g.team[p.color].blessing)extras.stripBlessing=g.team[p.color].blessing;
 if(g.team[p.color]?.nightShield>g.ply&&!day(s)&&f.stripNight!==g.team[p.color].nightShield)extras.stripNight=g.team[p.color].nightShield;
 const stock=Object.values(g.offboard||{}).filter(x=>x.type==='belly'&&x.owner===p.color).map(x=>x.id).sort().join('|');if(stock&&!royal(p)&&!enemyHalf(s,p.color)&&f.stripBelly!==stock)extras.stripBelly=stock;
 if(g.team[p.color]?.decrees?.includes('aegis')&&['d4','e4','d5','e5'].includes(s)&&f.stripDecree!==s)extras.stripDecree=s;
 const light=Object.entries(g.terrain).find(([t,v])=>v.kind==='lightwell'&&v.owner===p.color&&(t===s||g.ply>=v.born+2&&man(t,s)===1)&&f.stripLight!==t+':'+v.until);if(light)extras.stripLight=light[0]+':'+light[1].until;
 if(g.frames[p.color]==='loki'&&['a','h'].includes(s[0])&&f.stripLoki!==s)extras.stripLoki=s;
 if(g.terrain[s]?.kind==='reservoir'&&g.terrain[s].owner===p.color&&g.terrain[s].mode==='vitality'&&f.stripVitality!==s)extras.stripVitality=s;
 const prism=prismGuard(g,pos,s,p.color);if(prism&&f.stripPrism!==prism)extras.stripPrism=prism;
 if(g.frames[p.color]==='caliban'&&pieceKind(g,s,p)==='sentient'&&g.team[p.color].adaptUntil>g.ply&&f.stripAdapt!==g.team[p.color].adaptUntil)extras.stripAdapt=g.team[p.color].adaptUntil;
 if(g.frames[p.color]==='jade'&&p.type==='p'&&g.team[p.color].jadeSong==='grace'&&jadeNeighbor(g,pos,s,p.color)&&f.stripJade!==s)extras.stripJade=s;
 if(g.frames[p.color]==='oraxia'&&pieceKind(g,s,p)==='weaver'&&['a','h'].includes(s[0])&&f.stripWeaver!==s)extras.stripWeaver=s;
 return {active:keys.length>0||Object.keys(extras).length>0,keys,extras};}
export const heavyImmune=(g,p)=>p&&g.frames[p.color]==='inaros'&&['r','q'].includes(p.type);
export const isolated=(pos,s)=>!Object.entries(pos).some(([t,p])=>t!==s&&p.color===pos[s]?.color&&cheb(s,t)===1);
export const specialistImmune=(g,s,p)=>!royal(p)&&fxAt(g,s).specialistAt===g.turns[p.color];
export function captureBypass(g,pos,from,to){const p=pos[from],q=pos[to];if(!p||!q||royal(q)||inRift(g,from)||inRift(g,to))return false;return fxAt(g,to).radiationUntil>g.ply||fxAt(g,to).crystalUntil>g.ply||(g.frames[p.color]==='jade'&&g.team[p.color].jadeSong==='fury'&&minorKind(pieceKind(g,from,p))&&pieceKind(g,from,p)!=='p'&&jadeNeighbor(g,pos,from,p.color))||(fxAt(g,to).givre>g.ply&&fxAt(g,to).givreOwner===p.color)||(g.frames[p.color]==='cyte09'&&fxAt(g,from).ammoUntil>g.ply)||(g.frames[p.color]==='voruna'&&pieceKind(g,from,p)==='n'&&isolated(pos,to));}
// Wukong Défi: the drawback begins only after the two-round protection, on one exact ply.
export const defyCaptureBlocked=(g,s)=>Number.isFinite(fxAt(g,s).defySilenceAt)&&fxAt(g,s).defySilenceAt===g.ply;
export function captureAllowed(g,pos,from,to,classic=false){const p=pos[from],q=pos[to];if(!p||!q)return true;
 if(tokenAt(g,from)||(fxAt(g,from).silence>g.turns[p.color]||defyCaptureBlocked(g,from))&&!heavyImmune(g,p)&&!specialistImmune(g,from,p)&&!immolationActive(g,from,p)||inRift(g,from)!==inRift(g,to))return false;
 if(sonarBypass(g,to,p.color))return true;
 if(fxAt(g,to).petrified>g.turns[q.color]&&fxAt(g,to).stoneStripped!==fxAt(g,to).petrified||fxAt(g,to).eclipse>g.ply||fxAt(g,to).defy>g.ply)return false;
 if(tokenAt(g,to)==='mallet'&&g.team[q.color]?.ampliUntil>g.ply)return false;
 if((classic||fxAt(g,to).radiationUntil>g.ply||fxAt(g,to).crystalUntil>g.ply)&&captureBypass(g,pos,from,to))return true;
 const f=fxAt(g,to),kind=pieceKind(g,from,p),targetKind=pieceKind(g,to,q),dist=Math.max(...moveDelta(g,from,to,p.color).map(Math.abs));
 const prism=prismGuard(g,pos,to,q.color);if(!royal(q)&&p.type==='p'&&prism&&f.stripPrism!==prism)return false;
 if(!royal(q)&&g.frames[q.color]==='caliban'&&targetKind==='sentient'&&g.team[q.color].adaptUntil>g.ply&&g.team[q.color].adaptKind===kind&&f.stripAdapt!==g.team[q.color].adaptUntil)return false;
 if(!royal(q)&&g.frames[q.color]==='jade'&&q.type==='p'&&p.type==='p'&&g.team[q.color].jadeSong==='grace'&&jadeNeighbor(g,pos,to,q.color)&&f.stripJade!==to)return false;
 if(!royal(q)&&g.frames[q.color]==='oraxia'&&targetKind==='weaver'&&['a','h'].includes(to[0])&&dist>2&&f.stripWeaver!==to)return false;
 if(!royal(q)&&((f.dynarGuard>g.ply&&['r','q'].includes(kind))|| (f.wellGuard>g.ply||f.splinter>g.ply||f.omamori>g.ply)&&p.type==='p'||f.elude>g.ply&&dist<=2&&!royal(p)||f.frontGuard>g.ply&&(q.color==='w'?Number(from[1])>Number(to[1]):Number(from[1])<Number(to[1]))||f.pillageHeavy>g.ply&&p.type==='r'||f.smoke>g.ply&&dist!==1||f.razorGuardUntil>g.ply&&p.type==='p'||f.guard>g.ply&&material(kind)<=material(targetKind)||f.triumph>g.ply&&minorKind(kind)||g.team[q.color]?.blessing>g.ply&&f.stripBlessing!==g.team[q.color].blessing&&!enemyHalf(to,q.color)&&minorKind(kind)))return false;
 if(!royal(q)&&fxAt(g,to).kinetic>g.ply&&!['n','venari'].includes(pieceKind(g,from,p))&&dist>2)return false;
 if(!royal(q)&&p.type==='p'&&!enemyHalf(to,q.color)){const stock=Object.values(g.offboard||{}).filter(x=>x.type==='belly'&&x.owner===q.color).map(x=>x.id).sort().join('|');if(stock&&f.stripBelly!==stock)return false;}
 if(!royal(q)&&p.type==='p'&&g.team[q.color]?.decrees?.includes('aegis')&&['d4','e4','d5','e5'].includes(to)&&f.stripDecree!==to)return false;
 if(!royal(q)&&p.type==='p'&&(Object.entries(g.terrain).some(([s,t])=>t.kind==='lightwell'&&t.owner===q.color&&f.stripLight!==s+':'+t.until&&(s===to||g.ply>=t.born+2&&man(s,to)===1))||g.terrain[to]?.kind==='reservoir'&&g.terrain[to].owner===q.color&&g.terrain[to].mode==='vitality'&&f.stripVitality!==to||g.frames[q.color]==='loki'&&['a','h'].includes(to[0])&&f.stripLoki!==to||fxAt(g,to).parade>g.turns[p.color]))return false;
 if(!royal(q)&&minorKind(pieceKind(g,from,p))&&g.frames[q.color]==='equinox'&&!day(to)&&g.team?.[q.color]?.nightShield>g.ply&&f.stripNight!==g.team[q.color].nightShield)return false;
 return true;
}
export function reach(g,s,p,base=7){if(heavyImmune(g,p)||specialistImmune(g,s,p)||immolationActive(g,s,p))return base;let n=base;const team=g.team?.[p.color]||{};if(team.xakuSlow>g.turns[p.color]&&!['p','k'].includes(p.type)&&!(fxAt(g,s).razor>g.ply))n=Math.max(1,n-1);if(team.slow>g.turns[p.color]&&!['n','k'].includes(p.type))n=Math.max(1,n-1);if(team.disarm>g.turns[p.color]&&['q','r','b'].includes(p.type))n=Math.min(n,2);if(fxAt(g,s).nyxRange>g.turns[p.color]&&p.type!=='n')n=Math.max(1,n-1);if(fxAt(g,s).floodSlow>g.turns[p.color]&&!['n','venari','laika','shadow'].includes(pieceKind(g,s,p)))n=Math.max(1,n-1);if(fxAt(g,s).slow>g.turns[p.color])n=Math.min(n,1);if(fxAt(g,s).darkVerse>g.turns[p.color]&&p.type!=='n')n=Math.min(n,2);if(!royal(p)&&g.frames[other(p.color)]==='sevagoth'&&Object.entries(g.ids).some(([t,id])=>g.fx[id]?.gloom>g.ply&&g.fx[id]?.gloomOwner!==p.color&&cheb(s,t)===1))n=Math.min(n,2);return n;}
export function pinnedPawn(g,pos,s){const p=pos[s];return p?.type==='p'&&g.frames[other(p.color)]==='mag'&&Object.entries(pos).filter(([t,q])=>q.color!==p.color&&!tokenAt(g,t)&&man(s,t)===1).length>=2;}
export function pawnStop(g,s,p){return p.type==='p'&&!blessedAt(g,s,p.color)&&g.corrosion?.[s]?.owner!==p.color&&g.corrosion?.[s]?.until>g.ply;}
// Traversal for marked targets only: ordinary terrain/attack rays remain unchanged.
export function piercePath(g,pos,from,to,color,max=1){if(!from||!to||from===to||!cageAllows(g,from,to,color)||blocks(g,to,color)||inRift(g,from)!==inRift(g,to))return null;const [dx,dy]=delta(from,to),n=Math.max(Math.abs(dx),Math.abs(dy));if(!(dx===0||dy===0||Math.abs(dx)===Math.abs(dy)))return null;let pierced=0;const path=[];for(let i=1;i<=n;i++){const s=at(from,i*Math.sign(dx),i*Math.sign(dy));if(!s||!cageAllows(g,from,s,color))return null;path.push(s);if(i===n)break;const p=pos[s],wall=blocks(g,s,color);if(royal(p)||stoppingTile(g.terrain,s,color)||wall&&!['wall','glass','anvil','pillar'].includes(g.terrain[s]?.kind))return null;if((p&&inRift(g,s)===inRift(g,from)||wall)&&++pierced>max)return null;}return {path,pierced};}
export function rayClear(g,pos,from,to,color,terrain=g.terrain){if(!cageAllows(g,from,to,color,terrain))return false;const [dx,dy]=delta(from,to),n=Math.max(Math.abs(dx),Math.abs(dy));if(!(dx===0||dy===0||Math.abs(dx)===Math.abs(dy)))return false;for(let i=1;i<n;i++){const s=at(from,i*Math.sign(dx),i*Math.sign(dy));if(pos[s]&&inRift(g,s)===inRift(g,from)||unitBlocks(g,s,pos[from]||{color},from,terrain)||!cageAllows(g,from,s,color,terrain)||stoppingTile(terrain,s,color))return false;}return !unitBlocks(g,to,pos[from]||{color},from,terrain);}
export function attacked(g,pos,target,by,terrain=g.terrain,only=null,trace=null){
 if(!target)return false;
 const adjacentRoyal=royal(pos[target])&&Object.entries(pos).find(([s,p])=>(!only||s===only)&&p.color===by&&royal(p)&&KING.some(([x,y])=>moveAt(g,s,x,y,by)===target));if(adjacentRoyal){if(trace)trace.push(adjacentRoyal[0],target);return true;}
 for(const [from,p] of Object.entries(pos)){
  if(p.color!==by||from===target||unitBlocks(g,target,p,from,terrain)||(only&&from!==only)||!cageAllows(g,from,target,by,terrain)||!lanternAllows(g,pos,from,target,by)||inRift(g,from)!==inRift(g,target)||tokenAt(g,from)||fxAt(g,from).petrified>g.turns[by])continue;
  const success=(path=[target])=>{if(trace)trace.push(from,...path);return true;};
  const f=fxAt(g,from),step=(dx,dy)=>moveAt(g,from,dx,dy,by),hit=dirs=>dirs.some(([dx,dy])=>step(dx,dy)===target);
  if(f.special&&f.special!=='laika'){const [dx,dy]=delta(from,target),n=cheb(from,target),max=specialLimit(f.special,dx,dy);if(!max||n>reach(g,from,p,max))continue;let clear=true;for(let i=1;i<n;i++){const t=at(from,Math.sign(dx)*i,Math.sign(dy)*i);if(!t||unitBlocks(g,t,p,from,terrain)||!cageAllows(g,from,t,by,terrain)||stoppingTile(terrain,t,by,p)||webStops(g,terrain,t,p,from)||pos[t]&&inRift(g,t)===inRift(g,from)){clear=false;break;}}if(clear)return success();continue;}
  if(f.brother){const [x,y]=delta(from,target),n=Math.max(Math.abs(x),Math.abs(y)),orth=x===0||y===0,diag=Math.abs(x)===Math.abs(y),cap=f.brother==='sirius'?(diag?7:orth?1:0):(orth?4:diag?1:0);if(cap&&n<=reach(g,from,p,cap)&&rayClear(g,pos,from,target,by,terrain))return success();continue;}
  if(f.golem){if(hit(KING))return success();continue;}
  if(f.razor>g.ply){if(hit(reach(g,from,p,2)>=2?[...KING,...KNIGHT]:KING))return success();continue;}
  if(p.type==='b'&&g.frames[by]==='mesa'&&!f.mesaMoved&&hit(ORTH))return success();
  if(p.type==='p'){const d=by==='w'?1:-1;if(hit([[-1,d],[1,d]])||terrain[from]?.kind==='infested'&&terrain[from].owner===by&&step(0,d)===target||g.frames[by]==='ivara'&&enemyHalf(from,by)&&hit([[-1,-d],[1,-d]]))return success();continue;}
  if(p.type==='n'){if(reach(g,from,p,2)>=2&&hit(KNIGHT))return success();continue;}
  if(p.type==='k'){if(hit(KING))return success();continue;}
  // Only test rays that can reach the target. Cylindrical files may provide two distinct arcs.
  const [dx,dy]=delta(from,target),xs=by&&g.frames[by]==='zephyr'?[dx,dx-8,dx+8]:[dx];
  for(const x of xs){const n=Math.max(Math.abs(x),Math.abs(dy)),orth=x===0||dy===0,diag=Math.abs(x)===Math.abs(dy);if(!n||n>7||!(p.type==='q'&&(orth||diag)||p.type==='r'&&orth||p.type==='b'&&diag)||n>reach(g,from,p,f.twin?(diag?2:3):7))continue;
   let clear=true;for(let i=1;i<n;i++){const t=step(Math.sign(x)*i,Math.sign(dy)*i);if(!t||t===from||blocks(g,t,by,terrain)||!cageAllows(g,from,t,by,terrain)||stoppingTile(terrain,t,by)||webStops(g,terrain,t,p,from)||pos[t]&&inRift(g,t)===inRift(g,from)){clear=false;break;}}if(clear)return success(trace?Array.from({length:n},(_,i)=>step(Math.sign(x)*(i+1),Math.sign(dy)*(i+1))):undefined);
  }
 }
 return false;
}
export function kingInCheck(g,pos,c,terrain=g.terrain){const k=Object.keys(pos).find(s=>pos[s].color===c&&royal(pos[s]));return !k||attacked(g,pos,k,other(c),terrain);}
export function terrainPseudoMoves(g,fromOnly,immobile){
 const pos=boardMap(g.chess),c=g.chess.turn(),enemy=other(c),fen=g.chess.fen({forceEnpassantSquare:true}).split(' '),out=[];
 const push=(from,to,flags='n',captured,extra={})=>{if(to&&to!==from&&lanternAllows(g,pos,from,to,c)&&cageAllows(g,from,to,c)&&!unitBlocks(g,to,pos[from],from)&&!royal(pos[to])&&!pawnStop(g,to,pos[from])&&(!pos[to]||captureAllowed(g,pos,from,to,true)))out.push({from,to,flags,captured,...extra});};
 for(const [from,p] of Object.entries(pos)){
  if(p.color!==c||(fromOnly&&from!==fromOnly)||immobile(from)||fxAt(g,from).brother&&g.team[c].activeBrother!==fxAt(g,from).brother||tokenAt(g,from)&&tokenAt(g,from)!=='clone')continue;
  const special=fxAt(g,from).special;if(special&&special!=='laika'){for(const [dx,dy] of KING){const max=reach(g,from,p,specialLimit(special,dx,dy)||0),path=[];let jumped=false;if(!specialLimit(special,dx,dy))continue;for(let i=1;i<=max;i++){const t=at(from,dx*i,dy*i);if(!t||unitBlocks(g,t,p,from)||!cageAllows(g,from,t,c))break;path.push(t);if(pos[t]&&inRift(g,t)!==inRift(g,from))continue;if(pos[t]?.color===c){if(special==='seraph'&&!jumped){jumped=true;continue;}break;}if(pos[t]&&jumped)break;push(from,t,pos[t]?'c':'n',pos[t]?.type,{path:[...path]});if(pos[t])break;}}continue;}
  if(fxAt(g,from).golem){for(const [dx,dy] of KING){const t=moveAt(g,from,dx,dy,c);if(t&&pos[t]?.color!==c)push(from,t,pos[t]?'c':'n',pos[t]?.type,{path:[t]});}continue;}
  if(tokenAt(g,from)==='clone'){const to=at(from,0,c==='w'?1:-1);if(empty(pos,to)&&!blocks(g,to,c))push(from,to);continue;}
  if(p.type==='p'){
    const d=c==='w'?1:-1,step=at(from,0,d),double=at(from,0,2*d),f=fxAt(g,from),home=from[1]===(c==='w'?'2':'7')&&!f.hasMoved,haste=f.hasteAt===g.turns[c],over=g.team?.[c]?.gaussOver>g.turns[c],speed=g.team?.[c]?.speed>g.turns[c];
    if(!pinnedPawn(g,pos,from)&&!(f.noAdvanceUntil>g.turns[c])&&!blocks(g,step,c)&&cageAllows(g,from,step,c)){
      if(empty(pos,step))push(from,step,'n');
      const cross=empty(pos,step)||f.ballistic&&pos[step]?.color===c;
      if(cross&&(home||speed||over||haste)&&reach(g,from,p,2)+(haste?1:0)>=2&&empty(pos,double)&&!blocks(g,double,c)&&(!(over||haste)||allowedLanding(p,double)))push(from,double,home&&empty(pos,step)&&!over&&!haste?'b':'h');
    }
    const zip=g.terrain[from];if(zip?.kind==='zipline'&&zip.owner===c&&empty(pos,zip.exit)&&allowedLanding(p,zip.exit))push(from,zip.exit,'z',undefined,{teleport:true});
    if(g.terrain[from]?.kind==='infested'&&g.terrain[from].owner===c&&step&&pos[step]?.color===enemy)push(from,step,'c',pos[step].type);
    if(g.frames[c]==='ivara'&&enemyHalf(from,c))for(const x of [-1,1]){const to=at(from,x,-d);if(pos[to]?.color===enemy)push(from,to,'c',pos[to].type);}
    for(const x of [-1,1]){const to=moveAt(g,from,x,d,c);if(!to)continue;if(pos[to]?.color===enemy)push(from,to,'c',pos[to].type,{path:[to]});else if(to===fen[3]&&empty(pos,to)&&pos[at(to,0,-d)]?.color===enemy&&pos[at(to,0,-d)]?.type==='p'&&captureAllowed(g,pos,from,at(to,0,-d),true))push(from,to,'e','p',{path:[to]});}
  }else if(p.type==='k'||p.type==='n'||fxAt(g,from).razor>g.ply){
    if(p.type==='n'&&reach(g,from,p,2)<2)continue;
    for(const [dx,dy] of p.type==='k'?KING:fxAt(g,from).razor>g.ply?(reach(g,from,p,2)>=2?[...KING,...KNIGHT]:KING):KNIGHT){let to=moveAt(g,from,dx,dy,c);if(to&&pos[to]?.color!==c)push(from,to,pos[to]?'c':'n',pos[to]?.type,{path:[to],jumpPath:Math.abs(dx*dy)===2});}
    if(p.type==='k'&&from===(c==='w'?'e1':'e8')&&!kingInCheck(g,pos,c)){
      const rank=from[1];
      for(const east of [true,false]){
        const right=c==='w'?(east?'K':'Q'):(east?'k':'q'),rook=(east?'h':'a')+rank,to=(east?'g':'c')+rank,rookTo=(east?'f':'d')+rank;
        const path=(east?['f','g']:['d','c','b']).map(x=>x+rank);
        if(!fen[2].includes(right)||pos[rook]?.type!=='r'||pos[rook]?.color!==c||immobile(rook)||fxAt(g,from).hasMoved||fxAt(g,rook).hasMoved||path.some(s=>pos[s]||blocks(g,s,c)||!cageAllows(g,from,s,c)||stoppingTile(g.terrain,s,c)||webStops(g,g.terrain,s,pos[rook],rook))||slippery(g,to,c)||slippery(g,rookTo,c)||[to,rookTo].some(s=>g.terrain[s]?.kind==='portal'))continue;
        // A king crossing an attacked square cannot castle; test after removing the king from origin.
        const cross={...pos};delete cross[from];cross[rookTo]=p;
        if(!attacked(g,cross,rookTo,enemy))push(from,to,east?'k':'q');
      }
    }
  }else{
    const f=fxAt(g,from),dirs=p.type==='b'?DIAG:p.type==='r'?ORTH:KING;
    if(g.frames[c]==='cyte09'&&!inRift(g,from))for(const to of SQ){const q=pos[to],f2=fxAt(g,to);if(!q||q.color===c||royal(q)||f2.cyteMark<=g.ply||!f2.cyteMark||f2.cyteOwner!==c)continue;const [dx,dy]=delta(from,to),orth=dx===0||dy===0,diag=Math.abs(dx)===Math.abs(dy);if(!(p.type==='q'&&(orth||diag)||p.type==='r'&&orth||p.type==='b'&&diag)||cheb(from,to)>reach(g,from,p))continue;const ray=piercePath(g,pos,from,to,c);if(ray?.pierced===1)push(from,to,'c',q.type,{path:ray.path,piercing:true});}
    if(p.type==='b'&&g.frames[c]==='mesa'&&!f.mesaMoved)for(const [dx,dy] of ORTH){const t=at(from,dx,dy);if(pos[t]?.color===enemy)push(from,t,'c',pos[t].type);}
    for(const [dx,dy] of dirs){let jumped=false;const attackMax=reach(g,from,p,f.brother==='sirius'?(dx&&dy?7:1):f.brother==='orion'?(dx&&dy?1:4):f.twin?(dx&&dy?2:3):7),moveMax=attackMax+(f.hasteAt===g.turns[c]?1:0),path=[];
      for(let i=1;i<=moveMax;i++){const to=moveAt(g,from,dx*i,dy*i,c);if(!to||to===from||blocks(g,to,c)||!cageAllows(g,from,to,c))break;path.push(to);if(pos[to]&&inRift(g,to)!==inRift(g,from))continue;if(pos[to]?.color===c){if(!jumped&&(f.chromaEffigy>g.ply||f.ballistic||(p.type==='r'&&g.frames[c]==='volt'||p.type==='b'&&g.frames[c]==='titania')&&pos[to].type==='p')){jumped=true;continue;}break;}
       if(pos[to]&&pos[to].color!==c&&!jumped&&g.frames[c]==='revenant'&&pos[to].type==='p'&&fxAt(g,to).thrall>g.ply&&fxAt(g,to).thrallOwner===c){push(from,to,'c',pos[to].type,{path:[...path]});jumped=true;continue;}if(pos[to]&&(jumped||i>attackMax))break;push(from,to,pos[to]?'c':'n',pos[to]?.type,{path:[...path]});if(pos[to])break;
       if(p.type==='r'&&g.team?.[c]?.gaussOver>g.turns[c])for(const [a,b] of DIAG){const t=at(to,a,b);if(t!==from&&empty(pos,t)&&!blocks(g,t,c)&&cageAllows(g,from,t,c))push(from,t,'d',undefined,{path:[...path,t]});}
      }
    }
  }
 }
 return out;
}
