// Living offboard pieces are not captures, graves, or an invitation to duplicate an ID.
export const storedPieces=g=>[...(g.grendel?.entries??[]),...(g.follieBalloons??[])].map(e=>e.piece).filter(p=>p.seat!==null);
export const livePieces=(g,board=g.board)=>[...Object.values(board).filter(p=>p.seat!==null),...storedPieces(g)];
// Lantern is attached to one identity, never to the empty reserved cell.
export function takeLanterns(view,id,stock){if(!view.titaniaState)return;const rows=view.titaniaState.lanterns.filter(r=>r.pieceId===id);if(rows.length){stock.titaniaLanterns=structuredClone(rows);view.titaniaState.lanterns=view.titaniaState.lanterns.filter(r=>r.pieceId!==id);}}
export function restoreLanterns(view,entry,p,pause=false){if(!view.titaniaState||!entry.stock.titaniaLanterns)return;for(const old of entry.stock.titaniaLanterns){if(!view.active.includes(old.owner)||old.targetSeat!==p.seat)continue;const row={...old,expiresAt:old.expiresAt+(pause?view.turns[old.owner]-entry.storedTurns[old.owner]:0)};view.titaniaState.lanterns=view.titaniaState.lanterns.filter(r=>r.owner!==row.owner||r.pieceId!==row.pieceId);view.titaniaState.lanterns.push(row);}}
// Native four-seat pair endpoint clocks. The source of a capture reads only
// the captured endpoint; its surviving mate must be physically present.
const endpoints=row=>row.ids??[row.a,row.b];
const deadline=(row,id)=>row.deadlines?.[id]??row.expiresAt;
export const linkEndpointActive=(row,id,turn)=>!!row&&endpoints(row).includes(id)&&!Object.hasOwn(row.paused??{},id)&&deadline(row,id)>turn;
export const linkHasTime=(row,turn)=>endpoints(row).some(id=>Object.hasOwn(row.paused??{},id)?row.paused[id]>0:deadline(row,id)>turn);
export const linkClockKey=(row,turn)=>row.paused||row.deadlines?[...endpoints(row)].sort().map(id=>[id,Object.hasOwn(row.paused??{},id)?row.paused[id]:Math.max(0,deadline(row,id)-turn),Object.hasOwn(row.paused??{},id)]):null;
function eachLink(view,fn){for(const [owner,row] of Object.entries(view.cursePairs??{}))fn(row,owner);for(const row of view.bryskoState?.links??[])fn(row,row.owner);}
export function pauseLinks(view,id){eachLink(view,(row,owner)=>{if(!linkEndpointActive(row,id,view.turns[owner]))return;(row.paused??={})[id]=deadline(row,id)-view.turns[owner];});}
export function resumeLinks(view,id){eachLink(view,(row,owner)=>{if(!Object.hasOwn(row.paused??{},id))return;(row.deadlines??={})[id]=view.turns[owner]+row.paused[id];delete row.paused[id];if(!Object.keys(row.paused).length)delete row.paused;});}

// Dynamic purge signatures belong to an identity; the underlying team aura
// and its generation keep advancing while either type of stock is occupied.
const dynamicMaps=['grendel','brotherState','jade','oraxia','koumei'];
export function takeDynamicStrips(view,p,stock){const id=p.id,rows={};for(const name of dynamicMaps){const map=view[name]?.stripped;if(map&&Object.hasOwn(map,id)){rows[name]=map[id];delete map[id];}}if(Object.keys(rows).length)stock.dynamicStrips=rows;const data=view.calibanState?.[p.seat];if(data?.stripped.includes(id)){stock.adaptGeneration=data.generation??0;data.stripped=data.stripped.filter(x=>x!==id);}}
export function restoreDynamicStrips(view,entry,p,square,explicit=false){const st=entry.stock,id=p.id;if(!explicit){const rows=st.dynamicStrips??{};for(const name of dynamicMaps){const sig=rows[name]??(name==='grendel'?st.bellyStrip:undefined);if(sig===undefined||!view[name]?.stripped)continue;let valid=sig===square;if(name==='grendel')valid=!!sig&&sig===view.grendel.entries.filter(e=>e.owner===p.seat&&view.active.includes(e.piece.seat)).map(e=>e.piece.id).sort().join('|');if(name==='brotherState')valid=view.brotherState.lights.some(w=>view.active.includes(w.owner)&&`${w.owner}:${w.square}:${w.expiresAt}`===sig);if(valid)view[name].stripped[id]=sig;}}
 const data=view.calibanState?.[p.seat];if(st.adaptGeneration!==undefined&&data?.adaptKind&&Object.entries(data.windows).some(([seat,until])=>view.active.includes(seat)&&until>view.turns[seat])&&st.adaptGeneration===(data.generation??0)&&!data.stripped.includes(id))data.stripped.push(id);}

// Generations are identities, not material repetition counters.
export function relativeStockGeneration(g,e,st){if(st.adaptGeneration===undefined)return st;const data=g.calibanState?.[e.piece.seat];return {...st,adaptGeneration:!!data?.adaptKind&&st.adaptGeneration===(data.generation??0)};}
