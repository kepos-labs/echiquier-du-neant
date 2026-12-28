export function cpuAcceptsDraw(game){
 if(Math.min(game.turns.w,game.turns.b)<8)return false;
 const values={p:1,n:3,b:3,r:5,q:9,k:0};let score=0;
 for(const row of game.chess.board())for(const p of row)if(p)score+=(p.color==='b'?1:-1)*values[p.type];
 return score<=0;
}
