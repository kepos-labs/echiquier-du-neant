// Synthetic current-engine baseline. Never read or relabel the old 0.14.1 fixture.
import {newGame,privateRepetitionKey} from '../../public/echiquier/engine.mjs?v=20.0';
export function newAqualamesBaseline(){
 const g=newGame('yareli','volt','7k/8/3r4/8/8/3Q4/8/K7 w - - 0 1',{rapid:true,seed:123});
 g.fx[g.ids.d3]={special:'merulina'};
 g.seen=new Map([[privateRepetitionKey(g),1]]);
 return g;
}