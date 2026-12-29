// Presentation only. Sort already-evaluated presentation tokens; never decide legality or inspect a clock.
const STATUS_PRIORITY=Object.freeze({stone:1,root:2,rift:3,absolute:4,absorb:5,disarm:6,expose:7,range:8,smoke:9,conditional:10,mark:11});
const OVERLAY_KINDS=new Set(['root','absorb','absolute','rift','stone','range','smoke']);
const priority=kind=>Object.hasOwn(STATUS_PRIORITY,kind)?STATUS_PRIORITY[kind]:99;

// This is an editorial display ordering, not a game-rule priority.
export function prioritizeStatuses(statuses){return [...statuses].sort((a,b)=>priority(a.kind)-priority(b.kind));}
const compactStatus=fx=>fx.icon+(fx.count!=null?'×'+fx.count:fx.turns!=null?' '+fx.turns:'');
export function selectStatusChips(statuses){
 const ordered=prioritizeStatuses(statuses);
 if(ordered.length<=2)return ordered.map(f=>({kind:f.kind,text:compactStatus(f)}));
 return [{kind:ordered[0].kind,text:compactStatus(ordered[0])},{kind:'overflow',text:'+'+(ordered.length-1)}];
}
export function selectStatusOverlays(statuses){
 return [...new Set(prioritizeStatuses(statuses).map(f=>f.kind).filter(kind=>OVERLAY_KINDS.has(kind)))].slice(0,2);
}
export function formatDurationLong(turns){return turns===1?'1 tour':turns+' tours';}
export function formatCompactTerrain(tokens){
 const first=tokens[0];if(!first)return '';
 return first.icon+(first.turns==null?'∞':first.turns)+(tokens.length>1?' +'+(tokens.length-1):'');
}
