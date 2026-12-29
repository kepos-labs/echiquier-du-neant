import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import * as Current from '../public/echiquier/engine.mjs';
import {SQ} from '../public/echiquier/terrain.mjs';
// Optional absolute engine.mjs path for pre-change A/B. No network or storage.
const engines=[['candidate',Current]];if(process.argv[2])engines.unshift(['baseline',await import(pathToFileURL(resolve(process.argv[2])).href)]);
const scenarios=[
 {name:'sparse-nearest-pair',fen:'7k/8/8/r7/1n6/8/7P/1K6 w - - 0 1',sketch:'b5',first:'a5',second:'b4',from:'b1',to:'a1'},
 {name:'obstructed-cross-no-pair',fen:'7k/8/8/3r4/4r3/3K4/7P/8 w - - 0 1',sketch:'d4',first:'d5',second:'e4',from:'d3',to:'d4',cross:true},
];
function setup(E,s){const g=E.newGame('follie','volt',s.fen,{rapid:true});assert.ok(E.playSpell(g,'sketch','mode:effigy',s.sketch));assert.ok(E.playMove(g,'h8','g8'));assert.ok(E.playSpell(g,'pleinair',s.first,s.second));assert.ok(E.playMove(g,'g8','f8'));for(const e of Object.values(g.offboard))e.until=g.ply+1;if(s.cross)for(const t of SQ)if(!g.chess.get(t)&&t[0]!=='d'&&t[1]!=='4')g.terrain[t]={kind:'wall',owner:'w',until:null};return g;}
for(const s of scenarios){const states=engines.map(([name,E])=>({name,E,g:setup(E,s),times:[]}));for(let n=0;n<30;n++)for(const st of states)assert.ok(st.E.normalMoves(st.g,s.from).some(m=>m.to===s.to));for(let n=0;n<250;n++)for(const st of n%2?states:[...states].reverse()){const t=performance.now(),actions=st.E.normalMoves(st.g,s.from);st.times.push(performance.now()-t);assert.ok(actions.some(m=>m.to===s.to));}
 for(const st of states){const t=st.times.sort((a,b)=>a-b),a=st.E.normalMoves(st.g,s.from).find(x=>x.to===s.to).action;console.log(JSON.stringify({scenario:s.name,engine:st.name,n:t.length,medianMs:+t[Math.floor(t.length/2)].toFixed(3),p95Ms:+t[Math.floor(t.length*.95)].toFixed(3),maxMs:+t.at(-1).toFixed(3),returned:2-Object.keys(a.offboard).length}));}
}
