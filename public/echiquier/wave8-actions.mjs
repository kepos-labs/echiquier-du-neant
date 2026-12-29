import {SQ,other,delta,adjacent,man,at,royal,empty,blocks,fxAt,tokenAt,forceImmune,inRift,allowedLanding,pieceKind,cheb,noStop,cageAllows,protectionPurge,minorKind,enemyHalf,stoppingTile,sourceCanAct} from './terrain.mjs?v=22.0';
const DIR=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]],CENTER=['d4','e4','d5','e5'];
export const WAVE8_SINGLE=new Set(['omikuji','bunraku']);
const DECREES=['fortune','silk','aegis'],CHALLENGES=['pawn','minor','center','check'];
// Counter-based PRNG: querying a legal action never mutates the counter or seed.
export function randomAt(seed,index){let x=(Number(seed)+Math.imul(index+1,0x9e3779b9))>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return (x^(x>>>15))>>>0;}
function describeRoll({dice,challenge,rewardSeed}){const sum=dice.reduce((a,b)=>a+b,0);return {dice:[...dice],sum,blessed:sum>=14||dice.filter(d=>d===6).length>=2,bad:dice.filter(d=>d===1).length>=2,challenge,rewardSeed};}
export function rollFor(g){if(Object.hasOwn(g,'privateRollsV2')){const seat=g.chess.turn(),index=g.log.reduce((n,e)=>n+(e.color===seat&&Array.isArray(e.dice)?1:0),0),row=g.privateRollsV2[seat]?.[index];if(!row)throw Error('Private Koumei seat tape exhausted');return describeRoll(row);}if(Object.hasOwn(g,'privateRollsV1')){const row=g.privateRollsV1[g.rollIndex];if(!row)throw Error('Private Koumei tape exhausted');return describeRoll(row);}const base=(g.rollIndex||0)*8;return describeRoll({dice:[0,1,2].map(n=>1+Math.floor(randomAt(g.rngSeed,base+n)/4294967296*6)),challenge:CHALLENGES[randomAt(g.rngSeed,base+3)%4],rewardSeed:randomAt(g.rngSeed,base+4)});}
// All mechanically distinct pre-roll legality variants. Challenge ID is only
// used after royal validation on a later classical move; bad changes CD only.
export function blindRollCases(id){const make=(dice,rewardSeed=0)=>describeRoll({dice,challenge:'pawn',rewardSeed});const low=make([1,1,1]),medium=make([3,3,3]);const blessed=[0,1,2].map(n=>make([6,6,6],n));if(id==='kumihimo')return [low,medium,blessed[0]];if(id==='omikuji')return [low,...blessed];if(id==='bunraku')return [low,medium,...blessed];return [];}

export function grantDecree(team,seed){const have=[...(team.decrees||[])],pool=DECREES.filter(x=>!have.includes(x));if(!pool.length)return null;const item=pool[(Number(seed)>>>0)%pool.length];team.decrees=[...have,item];return item;}
export function challengeSatisfied(id,moves,c,captures,checked){const m=moves[0];if(!m||m.from===m.final)return false;if(id==='pawn')return m.p.type==='p'&&enemyHalf(m.final,c);if(id==='minor')return ['n','b'].includes(m.p.type)&&captures.some(x=>!x.saved&&!x.token&&!x.shadow&&!x.golem&&!x.venari);if(id==='center')return m.p.type!=='p'&&CENTER.includes(m.final);if(id==='check')return checked;return false;}
export function wave8Actions(g,id,from,pos,make,rollOverride){
 const c=g.chess.turn(),enemy=other(c),out=[],own=s=>pos[s]?.color===c&&!tokenAt(g,s),foe=s=>pos[s]?.color===enemy&&!royal(pos[s])&&!tokenAt(g,s),nonQueen=s=>!['k','q'].includes(pieceKind(g,s,pos[s])),open=(s,color=c,board=pos)=>empty(board,s)&&!blocks(g,s,color)&&!noStop(g,s,color),free=s=>open(s)&&!g.terrain[s],patch=(s,data)=>({id:g.ids[s],...data}),freeze=(s,n=1)=>({id:g.ids[s],color:pos[s].color,until:g.turns[pos[s].color]+n}),add=(a,b,d)=>{if(from&&from!==a)return;const x=make(g,{kind:id,from:a,to:b,power:true,...d});if(x)out.push(x);};
 const belly=Object.values(g.offboard||{}).filter(x=>x.type==='belly'&&x.owner===c);if(id==='feast'){
  if(belly.length>=2)return out;for(const a of from?[from]:SQ)if(own(a)&&sourceCanAct(g,a,pos[a]))for(const b of SQ)if(foe(b)&&man(a,b)===1&&minorKind(pieceKind(g,b,pos[b]))&&!inRift(g,b)&&!(fxAt(g,b).petrified>g.turns[enemy]))add(a,b,{bellyTargets:[b],directTargets:[b]});return out;
 }
 if(id==='nourish'){if(!belly.length)return out;for(const a of from?[from]:SQ)if(own(a)&&nonQueen(a))for(const b of SQ)if(own(b)&&nonQueen(b))add(a,b,{nourish:true,fx:[...new Set([a,b])].map(s=>patch(s,{riposte:g.ply+2}))});return out;}
 if(id==='regurgitate'){
  for(const entry of belly)for(const a of SQ)if(own(a)&&sourceCanAct(g,a,pos[a])){const key='belly:'+encodeURIComponent(entry.id)+':'+a;if(from&&from!==key)continue;for(const [dx,dy] of DIR){const b=at(a,dx,dy);if(!b)continue;let last=null,impact=null;for(let i=1;i<=4;i++){const t=at(a,dx*i,dy*i);if(!t||!open(t,entry.p.color)||!allowedLanding(entry.p,t)){if(t&&foe(t))impact=t;break;}last=t;if(stoppingTile(g.terrain,t,entry.p.color))break;}if(!last)continue;
   if(impact&&entry.p.type==='p'){const r=protectionPurge(g,pos,impact,c);add(key,b,{bellyDestroy:entry.id,clearFx:[{id:g.ids[impact],keys:r.keys}],fx:[patch(impact,r.extras)],freeze:[freeze(impact,2)],directTargets:[impact]});continue;}
   const d={bellyRelease:{id:entry.id,to:last},freeze:[{id:entry.id,color:entry.p.color,until:g.turns[entry.p.color]+1}]};if(impact){const p=pos[impact],t=at(impact,dx,dy);if(!forceImmune(g,p,impact,c)&&open(t,p.color)&&allowedLanding(p,t)&&cageAllows(g,impact,t,p.color))d.transfers=[{from:impact,to:t,force:true}];else d.freeze.push(freeze(impact,2));d.directTargets=[impact];}add(key,b,d);
  }}return out;
 }
 const roll=rollOverride??rollFor(g),wrap=d=>({...d,koumeiRoll:roll});
 if(id==='kumihimo'){
  for(const a of from?[from]:SQ)if(free(a))for(const b of SQ)if(free(b)&&cheb(a,b)===2){const [dx,dy]=delta(a,b);if(!(dx===0||dy===0||Math.abs(dx)===Math.abs(dy)))continue;const mid=at(a,Math.sign(dx),Math.sign(dy));if(!free(mid))continue;const cells=[a,mid,b],mode=roll.blessed?'barrage':roll.sum<=8?'slow':'stasis',group='thread:'+c+':'+g.ply;add(a,b,wrap({removeTerrain:SQ.filter(t=>g.terrain[t]?.kind==='thread'&&g.terrain[t].owner===c&&!cells.includes(t)),terrain:Object.fromEntries(cells.map(t=>[t,{kind:'thread',owner:c,mode,group,until:g.ply+4}]))}));}return out;
 }
 if(id==='omikuji'){
  for(const s of from?[from]:SQ)if(own(s)&&nonQueen(s))add(s,s,wrap({fx:[patch(s,{omamori:g.ply+4})],challenge:{id:roll.challenge,until:g.turns[c]+5,rewardSeed:roll.rewardSeed},grantNow:roll.blessed}));return out;
 }
 if(id==='bunraku'){
  for(const s of from?[from]:SQ){if(!SQ.includes(s)||!SQ.some(t=>own(t)&&cheb(s,t)<=3))continue;const cells=SQ.filter(t=>cheb(s,t)<=1);if(cells.length!==9||cells.some(t=>royal(pos[t])))continue;const targets=cells.filter(foe),board={...pos},trs=[];if(roll.sum>=9||roll.blessed)for(const t of targets.filter(t=>pos[t].type==='p').sort((a,b)=>(Number(b[1])-Number(a[1]))*(enemy==='w'?-1:1))){const p=pos[t],dest=at(t,0,enemy==='w'?-1:1);if(!forceImmune(g,p,t,c)&&open(dest,p.color,board)&&allowedLanding(p,dest)&&cageAllows(g,t,dest,p.color)){delete board[t];board[dest]=p;trs.push({from:t,to:dest,force:true});}}
   if(targets.length||roll.blessed)add(s,s,wrap({transfers:trs,freeze:targets.map(t=>freeze(t)),grantNow:roll.blessed}));
  }return out;
 }
 return out;
}
