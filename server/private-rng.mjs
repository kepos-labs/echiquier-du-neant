// Server-only entropy. No client seed, no secret shared across matches, no
// new entropy on validation/retry/normal move. Fixed independent seats, each
// Koumei has exactly 3+2+1 charges; no cross-seat peek at the other active roll.
import {randomBytes,randomInt} from 'node:crypto';
import {newGame} from '../public/echiquier/engine.mjs';
import {decodeCanonical} from '../public/echiquier/match-codec.mjs';
import {CHALLENGES} from '../public/echiquier/match-schema.mjs';
export function newPrivateGame(w,b){
 const koumei=w==='koumei'||b==='koumei';
 const tape=frame=>frame==='koumei'?Array.from({length:6},()=>({dice:[randomInt(1,7),randomInt(1,7),randomInt(1,7)],challenge:CHALLENGES[randomInt(CHALLENGES.length)],rewardSeed:randomBytes(4).readUInt32LE(0)})):[];
 const privateRollsV2=koumei?{w:tape(w),b:tape(b)}:undefined;
 return newGame(w,b,undefined,{seed:randomBytes(4).readUInt32LE(0),kitLevels:{w:3,b:3},privateRollsV2});
}
export function decodePrivateNetwork(text){const g=decodeCanonical(text);if(Object.values(g.frames).includes('koumei')&&!Object.hasOwn(g,'privateRollsV2'))throw Error('Legacy Koumei is not an engaged network match');return g;}
