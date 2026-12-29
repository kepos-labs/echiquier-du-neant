import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,decodeCanonical,replayJournal} from '../public/echiquier/match-codec.mjs';
const mirror=b=>b.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const s=(c,x)=>x.replace('grave:lost','grave:'+c+':b2').replace(/[a-h][1-8]/g,p=>c==='w'?p:p[0]+(9-Number(p[1])));
const fx=(g,c,x)=>g.fx[g.ids[s(c,x)]]||{};
const pos=(g,c,x)=>g.chess.get(s(c,x));
const yes=(g,c,id,a,b=a)=>E.spellActions(g,id,s(c,a)).some(x=>x.to===s(c,b));
const no=(g,c,id,a,b=a)=>assert.equal(yes(g,c,id,a,b),false,`${id}: ${a}-${b} forbidden`);
const cases=[
 ['dagath','wyrd','7k/8/8/3r4/3P4/2N5/8/K7','d5','d5','h8','h8',null,(g,c)=>{assert.equal(fx(g,c,'d5').silence,1);}],
 ['dagath','doom','7k/8/4r3/3p4/3P4/2N5/8/K7','e6','e6','h8','h8',null,(g,c)=>{assert.equal(fx(g,c,'e6').mark,6);assert.equal(fx(g,c,'e6').markOwner,c);}],
 ['dagath','rakhali','7k/8/8/1b6/Npn5/8/8/K7','a4','c4','a4','c5',null,(g,c)=>{assert.equal(pos(g,c,'c5').type,'n');assert.ok(E.frozenAt(g,s(c,'b4')));}],
 ['rhino','rhinocharge','7k/8/8/8/3n4/8/3P4/K7','d2','d4','d2','e4',null,(g,c)=>{assert.equal(pos(g,c,'d4').type,'p');assert.equal(pos(g,c,'d5').type,'n');}],
 ['rhino','ironskin','7k/8/8/3r4/3P4/8/8/K7','d4','d4','a1','a1',null,(g,c)=>{assert.equal(fx(g,c,'d4').shieldUntil,6);}],
 ['rhino','stomp','7k/8/8/8/8/2n5/4P3/K7','e2','e2','h8','h8',null,(g,c)=>assert.ok(E.frozenAt(g,s(c,'c3')))],
 ['nekros','terror','7k/8/8/3n4/3P4/8/8/K7','d4','d5','a1','d5',null,(g,c)=>assert.equal(pos(g,c,'d6').type,'n')],
 ['nekros','soulpunch','7k/8/8/3n4/3P4/8/8/K7','d4','d5','d4','h8',null,(g,c)=>{assert.equal(pos(g,c,'d4'),undefined);assert.equal(pos(g,c,'d7').type,'n');}],
 ['nekros','shadows','7k/8/8/8/8/8/8/K3R3','grave:lost','d2','grave:lost','d4',(g,c)=>g.grave[c].push({id:c+':'+s(c,'b2'),type:'p',color:c}),(g,c)=>{assert.equal(g.grave[c].length,0);assert.equal(fx(g,c,'d2').shadow,8);assert.equal(pos(g,c,'d2').type,'p');}],
 ['vauban','mine','7k/8/8/3r4/8/8/8/K3R3','d3','d3','h8','h8',null,(g,c)=>assert.equal(g.terrain[s(c,'d3')].kind,'mine')],
 ['vauban','photon','7k/4p3/8/8/8/8/8/K3R3','e7','e7','d3','d3',(g,c)=>g.terrain[s(c,'d3')]={kind:'mine',owner:c,until:null},(g,c)=>assert.equal(g.terrain[s(c,'e7')].until,2)],
 ['vauban','bastille','7k/8/8/r7/8/8/8/1R2K3','mode:bastille','d4','mode:bastille','a4',null,(g,c)=>assert.equal(Object.values(g.terrain).filter(t=>t.kind==='bastille').length,9)],
 ['nidus','virulence','7k/8/8/P7/8/P7/8/K7','a3','a5','a3','h8',null,(g,c)=>{assert.equal(pos(g,c,'a4').type,'p');assert.equal(pos(g,c,'a6').type,'p');}],
 ['nidus','larva','7k/8/8/8/3p4/2P5/8/K7','d3','d3','h8','h8',null,(g,c)=>{assert.equal(pos(g,c,'d3').color,c);assert.notEqual(pos(g,c,'d4').color,c);}],
 ['nidus','ravenous','7k/8/8/8/3p4/3P4/8/K7','d4','d4','a1','a1',null,(g,c)=>assert.equal(Object.values(g.terrain).filter(t=>t.kind==='infested').length,9)],
 ['equinox','rest','7k/8/8/4n3/8/P7/8/K3R3','e5','e5','h8','h8',null,(g,c)=>assert.ok(E.frozenAt(g,s(c,'e5')))],
 ['equinox','pacify','7k/8/8/8/8/8/P6N/K7','a2','h2','a2','a1',null,(g,c)=>{assert.equal(pos(g,c,'a2').type,'n');assert.equal(pos(g,c,'h2').type,'p');}],
 ['equinox','mend','7k/8/8/8/3p4/8/2N5/KR6','d4','d4','global','global',null,(g,c)=>assert.equal(pos(g,c,'d4'),undefined)],
 ['mirage','sleight','7k/8/8/3r4/3N4/8/8/K3R3','d4','d4','e1','e1',(g,c)=>g.fx[g.ids[s(c,'d4')]]={token:'clone'},(g,c)=>assert.equal(fx(g,c,'d4').trap,4)],
 ['mirage','eclipse','7k/8/8/3r4/3N4/8/8/K3R3','d4','d4','e1','e1',(g,c)=>g.fx[g.ids[s(c,'d4')]]={token:'clone'},(g,c)=>assert.equal(fx(g,c,'d4').eclipse,4)],
 ['mirage','prism','7k/8/8/8/3r4/2N5/8/K2Q4','d1','c3','c3','d1',(g,c)=>g.fx[g.ids[s(c,'c3')]]={token:'clone'},(g,c)=>{assert.equal(pos(g,c,'c3').type,'q');assert.equal(fx(g,c,'d1').token,'clone');}],
 ['khora','whip','6k1/8/8/3p4/3Q4/8/8/K7','d4','d5','a1','d5',null,(g,c)=>assert.notEqual(pos(g,c,'d6').color,c)],
 ['khora','ensnare','7k/8/8/3pn3/8/8/8/K3R3','d5','d5','h8','h8',null,(g,c)=>{assert.ok(E.frozenAt(g,s(c,'d5')));assert.ok(E.frozenAt(g,s(c,'e5')));}],
 ['khora','strangledome','7k/8/8/3r4/8/8/8/K3R3','d4','d4','h8','h8',null,(g,c)=>assert.equal(Object.values(g.terrain).filter(t=>t.kind==='cage').length,4)],
 ['atlas','landslide','7k/3p4/8/8/3N4/8/8/K7','d4','d6','d4','d5',(g,c)=>g.fx[g.ids[s(c,'d4')]]={golem:true},(g,c)=>{assert.equal(pos(g,c,'d6').type,'n');assert.ok(E.frozenAt(g,s(c,'d7')));}],
 ['atlas','tectonics','7k/8/8/3r4/8/8/8/K3R3','d3','e3','d3','e4',null,(g,c)=>{assert.equal(g.terrain[s(c,'e3')].kind,'wall');assert.equal(g.terrain[s(c,'d3')].kind,'wall');}],
 ['atlas','petrify','7k/8/8/3r4/2P5/8/8/K7','d5','d5','h8','h8',null,(g,c)=>{assert.equal(fx(g,c,'d5').petrified,2);assert.ok(E.frozenAt(g,s(c,'d5')));}],
 ['xaku','grasp','7k/8/8/8/3n4/3P4/8/K7','copy:d3:d4','f4','copy:d3:d4','d5',null,(g,c)=>assert.equal(pos(g,c,'f4').type,'p')],
 ['xaku','lost','7k/8/8/3r4/3P4/8/8/K7','mode:silence','d5','mode:silence','h8',null,(g,c)=>assert.equal(fx(g,c,'d5').silence,1)],
 ['xaku','vast','7k/8/8/3n4/8/8/8/K3R3','global','global','a1','a1',null,(g,c)=>{assert.equal(g.team[c==='w'?'b':'w'].xakuSlow,2);assert.equal(E.normalMoves(g,s(c,'d5')).length,0);}],
 ['mesa','ballistic','7k/8/8/8/8/8/P7/R3K3','a1','a1','e1','e1',null,(g,c)=>assert.equal(fx(g,c,'a1').ballistic,true)],
 ['mesa','gallery','7k/8/5r2/8/3B4/8/8/K7','d4','f6','d4','h8',null,(g,c)=>assert.equal(fx(g,c,'f6').silence,1)],
 ['mesa','peacemaker','7k/8/5n2/8/8/3B4/8/K7','d3','d3','a1','a1',null,(g,c)=>{assert.equal(g.team[c].peaceId,g.ids[s(c,'d3')]);assert.equal(g.team[c].peaceUntil,1);}],
];
for(const c of ['w','b'])for(const [frame,id,board,a,b,na,nb,setup,verify] of cases)test(`${c} ${frame}/${id}: target, spend, cooldown and replay`,async()=>{
 let g=E.newGame(c==='w'?frame:'volt',c==='w'?'volt':frame,`${c==='w'?board:mirror(board)} ${c} - - 0 1`,{rapid:true,seed:123});
 setup?.(g,c); assert.equal(E.isCheck(g,c==='w'?'b':'w'),false,'initial opposite king safe'); g.seen=new Map([[E.privateRepetitionKey(g),1]]);
 const slot=g.slots[c][id],sp=E.FRAMES[frame].spells.find(p=>p.id===id);
 assert.ok(yes(g,c,id,a,b),'target offered');no(g,c,id,na,nb);
 const original=encodeCanonical(g);
 slot.remaining=0;assert.equal(E.spellActions(g,id).length,0,'exhausted');slot.remaining=sp.uses;
 slot.readyAt=1;assert.equal(E.spellActions(g,id).length,0,'cooldown');slot.readyAt=0;
 g.kitLevels[c]=Math.max(1,E.FRAMES[frame].spells.indexOf(sp));if(E.FRAMES[frame].spells.indexOf(sp)>0)assert.equal(E.spellActions(g,id).length,0,'kit gate');g.kitLevels[c]=3;
 g.team[c].abilitiesDisabled=1;assert.equal(E.spellActions(g,id).length,0,'Silence');delete g.team[c].abilitiesDisabled;
 assert.equal(encodeCanonical(g),original,'gate probes restore state');
 const bad=await applyIntent(g,{seat:c,expectedSeq:0,actionId:'bad',intent:{kind:'spell',spellId:id,from:s(c,na),to:s(c,nb)}});assert.equal(bad.ok,false);assert.equal(encodeCanonical(g),original,'refusal does not spend');
 const result=await applyIntent(g,{seat:c,expectedSeq:0,actionId:'ok',intent:{kind:'spell',spellId:id,from:s(c,a),to:s(c,b)}});assert.ok(result.ok,result.code);g=result.state;
 assert.equal(g.slots[c][id].remaining,sp.uses-1);assert.equal(g.slots[c][id].readyAt,1+sp.cd);assert.equal(g.ply,1);assert.equal(g.turns[c],1);assert.equal(E.isCheck(g,c),false);
 verify(g,c);const final=encodeCanonical(g);assert.equal(encodeCanonical(decodeCanonical(final)),final);assert.equal(encodeCanonical(await replayJournal(original,[result.entry])),final);
});
assert.equal(cases.length,33);

for(const c of ['w','b'])test(`${c} Vortex skips first occupant unable to leave Khora cage`,async()=>{
 const enemy=c==='w'?'b':'w';const board=c==='w'?'7k/8/8/4P3/8/4p3/8/K7':'7k/8/8/4p3/8/4P3/8/K7';
 let g=E.newGame(c==='w'?'vauban':'khora',c==='w'?'khora':'vauban',`${board} ${enemy} - - 0 1`,{rapid:true,seed:3});const initial=encodeCanonical(g),entries=[];
 const apply=async(intent)=>{const r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'vortex-'+entries.length,intent});assert.ok(r.ok,r.code);entries.push(r.entry);g=r.state;};
 const first=g.ids.e5,next=g.ids.e3;await apply({kind:'spell',spellId:'strangledome',from:'d5',to:'d5'});assert.equal(g.terrain.e5.group,'d5');
 assert.ok(E.spellActions(g,'bastille','mode:vortex').some(a=>a.to==='e4'),'eligible southern occupant must be considered');
 await apply({kind:'spell',spellId:'bastille',from:'mode:vortex',to:'e4'});assert.equal(g.ids.e5,first);assert.equal(g.ids.e4,next);assert.equal(g.chess.get('e3'),undefined);assert.equal(encodeCanonical(await replayJournal(initial,entries)),encodeCanonical(g));
});
const lab=(frame,board,enemy='volt',turn='w')=>E.newGame(frame,enemy,`${board} ${turn} - - 0 1`,{rapid:true,seed:6});
const cast=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+' '+b);
const move=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+'-'+b);
const can=(g,a,b)=>E.normalMoves(g,a).some(x=>x.to===b);
test('Rhino charge cannot push Vauban, can advance before the obstacle; Iron Skin breaks only on actual classical capture attempt',()=>{
 let g=lab('rhino','7k/8/8/8/3n4/8/3P4/K7','vauban');no(g,'w','rhinocharge','d2','d4');assert.ok(yes(g,'w','rhinocharge','d2','d3'));
 g=lab('rhino','7k/8/8/3r4/3P4/8/8/K7');cast(g,'ironskin','d4');assert.ok(can(g,'d5','d4'));move(g,'d5','d4');assert.equal(g.chess.get('d4').color,'w');assert.equal(g.chess.get('d5').color,'b');assert.equal(fx(g,'w','d4').shield,undefined);assert.equal(g.grave.w.length,0);
});
test('Dagath Rakhali against Ancrage: no displacement, but immobilisation retained',()=>{
 const g=lab('dagath','7k/8/8/8/N1n5/8/8/K7','vauban');const id=g.ids.c4;cast(g,'rakhali','a4','c4');assert.equal(g.ids.c4,id);assert.ok(E.frozenAt(g,'c4'));
});
test('Nidus Virulence single target is not an en-passant double or mutation',()=>{
 const g=lab('nidus','7k/8/8/P7/8/8/8/K7');cast(g,'virulence','a5');assert.equal(g.chess.get('a6').type,'p');assert.equal(g.chess.fen().split(' ')[3],'-');
});
test('Equinox Day Rage and Night Mend are separate authorised branches',()=>{
 let g=lab('equinox','7k/8/8/3p4/8/8/P6N/K7');cast(g,'rest','d5');assert.equal(g.chess.get('d4').color,'b');
 g=lab('equinox','7k/8/8/4p3/5R2/8/8/7K');cast(g,'mend','global');assert.equal(can(g,'e5','f4'),false);move(g,'h8','g8');move(g,'h1','g1');move(g,'g8','h8');assert.equal(g.team.w.nightShield,2);assert.ok(g.team.w.nightShield<=g.ply);
});
test('Khora Ensnare cannot immobilise Day Equinox but still immobilises Night neighbour',()=>{
 const g=lab('khora','7k/8/8/3pn3/8/8/8/K6R','equinox');cast(g,'ensnare','d5');assert.equal(E.frozenAt(g,'d5'),false);assert.equal(E.frozenAt(g,'e5'),true);
});
test('Xaku Retraite respects Vauban, Silence remains legal; Grasp models a typed Golem, not support knight',()=>{
 let g=lab('xaku','7k/8/8/3r4/3P4/8/8/K7','vauban');no(g,'w','lost','mode:retreat','d5');assert.ok(yes(g,'w','lost','mode:silence','d5'));
 g=lab('xaku','7k/8/8/8/3n4/3P4/8/K7','atlas');g.fx[g.ids.d4]={golem:true};no(g,'w','grasp','copy:d3:d4','f4');cast(g,'grasp','copy:d3:d4','e4');assert.equal(g.chess.get('e4').type,'p');
});
test('Mesa Battery never crosses two allies and consumes on its first non-capture regardless of leap',()=>{
 const g=lab('mesa','7k/8/8/8/8/P7/P7/R3K3');cast(g,'ballistic','a1');move(g,'h8','g8');assert.equal(can(g,'a1','a4'),false);move(g,'a1','b1');assert.equal(fx(g,'w','b1').ballistic,undefined);
});
test('Nekros Shadow expires after 4 personal turns and captured shadow never returns to cemetery',()=>{
 let g=lab('nekros','7k/8/8/8/8/8/8/K3R3');g.grave.w.push({id:'w:b2',type:'p',color:'w'});cast(g,'shadows','grave:w:b2','d2');for(const [a,b] of [['h8','g8'],['a1','a2'],['g8','h8'],['a2','b2'],['h8','g8'],['b2','a2'],['g8','h8']])move(g,a,b);assert.equal(g.chess.get('d2'),undefined);assert.equal(g.grave.w.length,0);
 g=lab('nekros','7k/8/8/3r4/8/8/8/K7');g.grave.w.push({id:'w:b2',type:'p',color:'w'});cast(g,'shadows','grave:w:b2','d2');move(g,'d5','d2');assert.equal(g.grave.w.length,0);
});



