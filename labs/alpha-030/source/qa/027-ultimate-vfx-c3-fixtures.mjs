import * as D from '../public/echiquier/engine.mjs';import * as F from '../public/echiquier/four-engine.mjs';import {putStatus} from '../public/echiquier/four-status.mjs';import assert from 'node:assert/strict';
export const kits={gyre:'rotor',citrine:'crystallize',qorvex:'crucible',nokko:'sporesource'};
const fenBase='7k/8/5p2/4p3/3Np3/8/8/K7';
const flip=fen=>fen.replace(/[a-zA-Z]/g,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
export const duelIntent=(kit,branch='normal')=>({kind:'spell',spellId:kits[kit],from:kit==='gyre'?'e4':kit==='qorvex'?'creuset:d4:d5':kit==='citrine'&&branch==='prism'?'c4':'d4',to:kit==='qorvex'?(branch==='destroy'?'e6':'d5'):'e4'});
export function duelFixture(kit,seat,branch='normal'){
 let fen=kit==='qorvex'?(branch==='destroy'?'7k/8/4p3/8/3R4/8/8/K7':'7k/8/3p4/8/3R4/8/8/K7'):kit==='nokko'&&branch==='destroy'?'7k/8/4p3/4p3/3Np3/8/8/K7':fenBase;
 const g=D.newGame(seat==='w'?kit:'volt',seat==='b'?kit:'volt',(seat==='b'?flip(fen):fen)+' '+seat+' - - 0 1',{rapid:true});
 if(kit==='citrine'&&branch==='boost')g.team[seat].shards=3;
 if(kit==='citrine'&&branch==='prism'){assert.ok(D.playSpell(g,'prismgem','c4'));assert.ok(D.playMove(g,'h8','h7'));}
 if(kit==='qorvex'&&branch==='destroy'){assert.ok(D.playSpell(g,'chyrinka','d6'));assert.ok(D.playMove(g,seat==='w'?'h8':'h8','h7'));}
 if(kit==='nokko'&&branch==='destroy'){const target=g.ids.e5;g.frozen[target]={color:seat==='w'?'b':'w',until:3};}
 return {g,intent:duelIntent(kit,branch)};
}
const unit=(seat,type)=>({seat,type,moved:true}),kings={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
export const rotate=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
export const seatAt=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
export function fourFixture(kit,i,mode,branch='normal'){
 const R=s=>rotate(s,i),actor=seatAt('s',i),S=s=>seatAt(s,i),pieces={...kings,e5:unit('s','n'),f5:unit('e','p'),g5:unit('e','p'),h5:unit('w','p')};
 if(kit==='gyre'&&branch==='partner')pieces.f4=unit('n','b');
 let from=kit==='gyre'?'f5':'e5',to='f5',direction=kit==='qorvex'?'f5':null;
 if(kit==='qorvex'&&branch==='destroy'){delete pieces.f5;pieces.f6=unit('e','p');}
 if(kit==='citrine'&&branch==='prism')from='e4';
 if(kit==='nokko'&&branch==='refresh'){delete pieces.g5;pieces.g6=unit('e','p');}
 let g=F.createFourPosition({board:Object.fromEntries(Object.entries(pieces).map(([s,p])=>[R(s),{...p,seat:S(p.seat)}])),topology:'cross',turn:actor,mode,kits:{[actor]:kit,[S('e')]:kit==='gyre'&&branch==='immune'?'valkyr':'volt',[S('n')]:'volt',[S('w')]:'volt'},experimentalKits:true,heldKits:true,rapid:true});
 if(kit==='citrine'&&branch!=='normal')g.shards[actor]=3;
 if(kit==='citrine'&&branch==='prism'){const summon=F.applyFourAction(g,{kind:'spell',spellId:'prismgem',from:R('e4'),to:R('e4')});assert.ok(summon.ok);g=summon.state;for(const [f,t] of [['n8','n9'],['g14','h14'],['a7','a8']]){const move=F.applyFourAction(g,{kind:'move',from:R(f),to:R(t)});assert.ok(move.ok);g=move.state;}}
 const grant=(sq,kind)=>{const p=g.board[R(sq)];g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:actor,kind,clock:'source-start',duration:3,value:true});};
 if(kit==='gyre'&&branch==='immune')grant('f5','fury');
 if(kit==='qorvex'&&branch==='destroy'){g.pillars.push({owner:actor,square:R('f5'),expiresAt:3});grant('f6','radiation');to='f6';}
 if(kit==='nokko'&&branch==='destroy')grant('g5','immobile');
 if(kit==='nokko'&&branch==='refresh')g.board[R('g5')]={id:'mushroom_amanite:'+actor+':0:'+R('g5'),seat:actor,type:'n',moved:true,token:'mushroom_amanite',expiresAt:2,amaniteUsed:true};
 const intent={kind:'spell',spellId:kits[kit],from:R(from),to:R(to),...(direction?{direction:R(direction)}:{})};return {g,intent,actor};
}
