import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {newGame,FRAMES,info,spellActions,playSpell,playMove,normalMoves,availableSpells,snapshot} from '../public/echiquier/engine.mjs';
import {projectPublic,privateIntents} from '../public/echiquier/match-codec.mjs';
// Execute the actual single-line UI formatters in a minimal context. No copy of their logic.
function formatter(path,name,scope={}){const line=readFileSync(new URL('../'+path,import.meta.url),'utf8').split(/\r?\n/).find(l=>l.startsWith('function '+name+'('));assert.ok(line,name);return vm.runInNewContext('('+line+')',scope);}
const opponent=formatter('public/echiquier/hud.mjs','opponentState');
const privateState=formatter('server/ui/private-client.mjs','spellState');
const own=(g,s,opts=[])=>formatter('public/echiquier/game.mjs','powerState',{game:g,displayCamp:()=>g.chess.turn(),tutorialLocked:()=>false})(s,opts);
const spell=(g,id,c=g.chess.turn())=>FRAMES[g.frames[c]].spells.find(x=>x.id===id);
const status=(g,id,c=g.chess.turn())=>info({...g,chess:{turn:()=>c}},spell(g,id,c));
const projected=(g,id,c=g.chess.turn())=>projectPublic(g).players[c].spells.find(x=>x.id===id);
const labels=(g,id,c=g.chess.turn())=>{const before=snapshot(g),s=status(g,id,c),opts=spellActions(g,id),view=projected(g,id,c),result=[own(g,s,opts),opponent(g,c,spell(g,id,c),s),privateState(view,true,opts.length>0)];assert.deepEqual(snapshot(g),before);return result;};
const bonus=/Action bonus : ne consomme pas le tour/;const free=/Sans charge.*tour consommé.*CD appliqué/;
const g=newGame('protea','volt',undefined,{rapid:true});g.team.w.cadenceReady=true;g.slots.w.fan.remaining=0;
assert.equal(status(g,'fan').free,true);assert.equal(status(g,'fan').bonus,false);for(const l of labels(g,'fan'))assert.match(l,free);
const blocked=structuredClone(projected(g,'fan'));g.slots.w.fan.readyAt=2;assert.equal(spellActions(g,'fan').length,0);for(const l of labels(g,'fan'))assert.match(l,/^CD /);assert.equal(blocked.free,true);g.slots.w.fan.readyAt=0;
const p=spellActions(g,'fan')[0];assert.ok(p);const old=g.ply;assert.ok(playSpell(g,'fan',p.from,p.to));assert.equal(g.ply,old+1);assert.equal(g.chess.turn(),'b');assert.equal(g.slots.w.fan.remaining,0);assert.ok(g.slots.w.fan.readyAt>g.turns.w);
const e=newGame('ember','volt',undefined,{rapid:true});e.bonus.w=1;e.bonusAt.w=-1;e.slots.w.fireball.remaining=0;e.slots.w.fireball.readyAt=4;
assert.ok(status(e,'fireball').bonus);for(const l of labels(e,'fireball'))assert.match(l,bonus);const fire=spellActions(e,'fireball')[0];assert.ok(fire);const ep=e.ply,cd=e.slots.w.fireball.readyAt;assert.ok(playSpell(e,'fireball',fire.from,fire.to));assert.equal(e.ply,ep);assert.equal(e.chess.turn(),'w');assert.equal(e.slots.w.fireball.remaining,0);assert.equal(e.slots.w.fireball.readyAt,cd);
const n=newGame('nova','volt',undefined,{rapid:true});const antimatter=spellActions(n,'antimatter')[0];assert.ok(playSpell(n,'antimatter',antimatter.from,antimatter.to));const move=normalMoves(n)[0];assert.ok(playMove(n,move.from,move.to,move.promotion));const orb=availableSpells(n).find(s=>s.id==='orbmove');assert.ok(orb);const si=info(n,orb),extra=projectPublic(n).freeActions.find(v=>v.id==='orbmove');assert.equal(si.bonus,true);assert.equal(extra.bonus,true);assert.ok(privateIntents(n).some(i=>i.spellId==='orbmove'));assert.match(own(n,si,spellActions(n,'orbmove')),bonus);assert.match(privateState(undefined,true,true,extra),bonus);
const b=newGame('banshee','volt',undefined,{rapid:true});const silence=spellActions(b,'silence')[0];assert.ok(playSpell(b,'silence',silence.from,silence.to));assert.equal(status(b,'speed').disabled,true);for(const l of labels(b,'speed'))assert.match(l,/Pouvoirs bloqués/);
const kit=newGame('mag','volt',undefined,{rapid:true});kit.kitLevels.w=1;assert.match(opponent(kit,'w',spell(kit,'polarize'),status(kit,'polarize')), /Kit.*verrouillé/i);assert.doesNotMatch(opponent(kit,'w',spell(kit,'polarize'),status(kit,'polarize')), /Boutique/);assert.match(privateState(projected(kit,'polarize'),true,false),/Kit.*verrouillé/i);
console.log('PASS L18 state labels: Protea Cadence, Ember bonus under CD, Nova extra, Banshee block, kit lock; actual solo and private projection');
