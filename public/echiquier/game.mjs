import {FRAMES,FORMATIONS,SQ,newGame,info,normalMoves,spellActions,playMove,playSpell,outcome,cpuChoice} from './engine.mjs';
const $=id=>document.getElementById(id);
const pieces={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const titles={p:'pion',n:'cavalier',b:'fou',r:'tour',q:'dame',k:'roi'};
const colors={w:'Blancs',b:'Noirs'};
let game=null,mode='cpu',spell=null,source=null,flipped=false,focusSquare='e2',boardButtons=new Map(),pendingPromo=null,timer=null,lastResult=null,available=new Map();
function make(tag,cls='',txt=''){let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e;}
function formation(container,id){container.replaceChildren(...FORMATIONS[id].toLowerCase().split('').map(p=>make('span','',pieces[p])));}
function powerMeta(sp){return sp.uses+' charge'+(sp.uses>1?'s':'')+(sp.cd?' · CD '+sp.cd:' · Ultime');}
function preview(id,idOut){
 const frame=FRAMES[id],out=$(idOut);out.replaceChildren();out.className='frame-preview';out.style.setProperty('--frame',frame.color);
 const ident=make('div','frame-identity'),symbol=make('span','sigil',frame.sigil);symbol.setAttribute('aria-hidden','true');
 const title=make('div');title.append(make('h3','',frame.name),make('small','',frame.role));ident.append(symbol,title);
 const formationEl=make('div','formation');formationEl.setAttribute('aria-label','Formation de départ : classique');formation(formationEl,id);
 const spells=make('div','preview-spells');for(const sp of frame.spells){let row=make('div','preview-spell');row.append(make('span','',sp.name),make('span','',powerMeta(sp)));spells.append(row);}
 out.append(ident,make('p','',frame.desc),formationEl,spells);
}
function refreshDraft(){preview($('whiteFrame').value,'previewW');preview($('blackFrame').value,'previewB');}
for(const id of ['whiteFrame','blackFrame'])$(id).addEventListener('change',refreshDraft);
refreshDraft();formation($('dagathFormation'),'dagath');
const isCpu=()=>game&&mode==='cpu'&&game.chess.turn()==='b';
function focusOn(s){const prev=boardButtons.get(focusSquare);if(prev)prev.tabIndex=-1;focusSquare=s;const button=boardButtons.get(s);if(button){button.tabIndex=0;button.focus({preventScroll:true});button.scrollIntoView({block:'nearest',inline:'nearest'});}}
function drawBoard(){
 const board=$('board'),order=flipped?[...SQ].reverse():SQ;board.replaceChildren();boardButtons=new Map();
 for(let rank=0;rank<8;rank++){const row=make('div','board-row');row.setAttribute('role','row');
 for(let file=0;file<8;file++){const s=order[rank*8+file],cell=make('div','cell');cell.setAttribute('role','gridcell');cell.setAttribute('aria-selected','false');
 const b=make('button','square');b.type='button';b.dataset.square=s;b.tabIndex=s===focusSquare?0:-1;
 b.dataset.dark=((s.charCodeAt(0)-97+Number(s[1]))%2===1)?'1':'0';
 if(b.dataset.dark==='1')b.classList.add('dark');
 b.append(make('span','piece'));b.firstChild.setAttribute('aria-hidden','true');
 if(file===0){const coord=make('span','coordinate rank',s[1]);coord.setAttribute('aria-hidden','true');b.append(coord);}
 if(rank===7){const coord=make('span','coordinate file',s[0]);coord.setAttribute('aria-hidden','true');b.append(coord);}
 b.addEventListener('click',()=>{focusOn(s);squareClick(s);});b.addEventListener('focus',()=>{if(focusSquare!==s){boardButtons.get(focusSquare)?.setAttribute('tabindex','-1');focusSquare=s;b.tabIndex=0;}});
 boardButtons.set(s,b);cell.append(b);row.append(cell);
 }board.append(row);}
 board.setAttribute('aria-label','Échiquier, '+(flipped?'noirs':'blancs')+' en bas');
}
$('board').addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.matches('button.square'))return;
 const order=flipped?[...SQ].reverse():SQ,i=order.indexOf(e.target.dataset.square),x=i%8,y=Math.floor(i/8),d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;
 const nx=x+d[0],ny=y+d[1];if(nx<0||nx>7||ny<0||ny>7)return;e.preventDefault();focusOn(order[ny*8+nx]);});
function player(label,c){let e=$(label),f=FRAMES[game.frames[c]];e.style.setProperty('--frame',f.color);e.classList.toggle('active',game.chess.turn()===c&&!lastResult);e.replaceChildren();
 const icon=make('span','sigil',f.sigil);icon.setAttribute('aria-hidden','true');
 const ident=make('div');ident.append(make('strong','',f.name+' · '+colors[c]),make('small','',c==='b'&&mode==='cpu'?'Céphalon · IA simple':f.role));
 e.append(icon,ident,make('span','turns','Tours '+game.turns[c]));}
function spellOptions(id){return available.get(id)||[]}
function setMode(id){if(lastResult||isCpu())return;spell=id;source=null;render(false);if(id){const first=spellOptions(id)[0]?.from;if(first)focusOn(first);}}
function createPower(sp){
 const s=info(game,sp),opts=spellOptions(sp.id),btn=make('button','power');btn.type='button';btn.dataset.spell=sp.id;
 btn.style.setProperty('--frame',FRAMES[game.frames[game.chess.turn()]].color);
 btn.setAttribute('aria-pressed',String(spell===sp.id));btn.disabled=Boolean(lastResult||isCpu()||!s.remaining||s.wait||!opts.length);
 const num=make('span','number',String(FRAMES[game.frames[game.chess.turn()]].spells.indexOf(sp)+1).padStart(2,'0'));num.setAttribute('aria-hidden','true');
 const text=make('span');text.append(make('strong','',sp.name),make('small','',sp.en),make('span','details',sp.desc));
 const charge=make('span','charges');charge.append(make('span','charge-line',s.remaining+'/'+sp.uses+' charge'+(sp.uses>1?'s':'')),make('span','',!s.remaining?'Épuisé':s.wait?'CD '+s.wait:opts.length?'Prêt':'Sans cible'));
 btn.append(num,text,charge);btn.addEventListener('click',()=>setMode(spell===sp.id?null:sp.id));return btn;
}
function drawPowers(){
 const c=game.chess.turn(),frame=FRAMES[game.frames[c]];
 $('frameLabel').textContent=frame.name+' // '+frame.role;
 const quick=$('quickbar');quick.replaceChildren(...frame.spells.map(sp=>{const s=info(game,sp),b=make('button','quick-power');b.type='button';b.style.setProperty('--frame',frame.color);b.setAttribute('aria-pressed',String(spell===sp.id));b.disabled=Boolean(lastResult||isCpu()||!s.remaining||s.wait||!spellOptions(sp.id).length);b.append(make('strong','',sp.name),make('small','',!s.remaining?'Épuisé':s.wait?'CD '+s.wait:'Prêt · '+s.remaining+'/'+sp.uses));b.addEventListener('click',()=>setMode(spell===sp.id?null:sp.id));return b;}));

 const active=document.activeElement?.dataset?.spell;
 $('powers').replaceChildren(...frame.spells.map(createPower));
 if(active){const b=[...$('powers').children].find(x=>x.dataset.spell===active&&!x.disabled);if(b)b.focus({preventScroll:true});}
 $('normal').disabled=Boolean(lastResult||isCpu());$('normal').setAttribute('aria-pressed',String(!spell));$('normal').textContent=spell?'Annuler le pouvoir':'Coup classique';
}
function drawHistory(){
 const list=$('history');list.replaceChildren();$('moveCount').textContent=game.log.length+' action'+(game.log.length===1?'':'s');
 if(!game.log.length){list.append(make('li','empty','Aucun coup joué.'));return;}
 game.log.forEach((m,i)=>{const li=make('li');li.append(make('span','',Math.floor(i/2+1)+'. '+(m.color==='w'?'B':'N')),make('span',m.type==='spell'?'spell-log':'',m.text));list.append(li)});list.scrollTop=list.scrollHeight;
}
function drawSquares(){
 const g=game,c=g.chess.turn(),check=g.chess.isCheck();
 let actions=spell?spellOptions(spell):(source?normalMoves(g,source):normalMoves(g));
 const targets=new Set(source?actions.filter(m=>m.from===source).map(m=>m.to):[]);
 const sources=new Set(spell?actions.map(m=>m.from):[]);
 for(const [s,b] of boardButtons){const p=g.chess.get(s);
  b.classList.toggle('last',g.last?.from===s||g.last?.to===s);b.classList.toggle('selected',s===source);
  b.classList.toggle('target',targets.has(s));b.classList.toggle('spell-target',Boolean(spell&&targets.has(s)));b.classList.toggle('occupied',Boolean(p));b.classList.toggle('source',Boolean(spell&&!source&&sources.has(s)));
  b.classList.toggle('check',Boolean(check&&p?.type==='k'&&p.color===c));b.classList.toggle('stunned',g.stun?.square===s);
  b.parentElement.setAttribute('aria-selected',String(s===source));
  let label=s+' : '+(p?titles[p.type]+(p.color==='w'?' blanc':' noir'):'vide');
  if(s===source)label+=' · choisie';if(targets.has(s))label+=' · cible légale';if(g.stun?.square===s)label+=' · immobilisée';b.setAttribute('aria-label',label);
  const piece=b.firstChild;piece.className='piece '+(p?.color||'');piece.textContent=p?pieces[p.type]:'';
 }
}
function drawStatus(){
 const c=game.chess.turn(),check=game.chess.isCheck(),out=lastResult;let status,help;
 if(out){status=out.type==='win'?colors[out.winner]+' victorieux · '+out.reason:'Partie nulle · '+out.reason;help='Relance un duel pour essayer une autre combinaison.';}
 else{status=colors[c]+' · '+FRAMES[game.frames[c]].name+(check?' · Échec !':'');const sp=FRAMES[game.frames[c]].spells.find(x=>x.id===spell);
 help=isCpu()?'Le Céphalon calcule son coup…':sp?(source?'Choisis une cible violette. Le pouvoir consomme ton tour.':'Sélectionne la pièce source encadrée en violet.'):(source?'Choisis une case légale éclairée.':'Choisis une pièce ou active un pouvoir.');
 if(game.stun?.color===c)help+=' '+game.stun.square+' est immobilisée ce tour.';}
 if($('status').textContent!==status)$('status').textContent=status;$('instruction').textContent=help;$('boardHint').textContent=help;
 $('boardBanner').hidden=!out;$('boardBanner').textContent=out?status:'';
}
function render(changed=true){
 if(changed){
  available=new Map();const f=FRAMES[game.frames[game.chess.turn()]];for(const sp of f.spells)available.set(sp.id,spellActions(game,sp.id));
  lastResult=outcome(game);player('playerB','b');player('playerW','w');drawHistory();
 }
 drawSquares();drawPowers();drawStatus();
 if(changed&&!lastResult&&isCpu()){
  clearTimeout(timer);const current=game;timer=setTimeout(()=>{if(game!==current||!isCpu()||lastResult)return;
   const move=cpuChoice(game);if(!move)return;
   if(move.type==='spell')playSpell(game,move.id,move.from,move.to);else playMove(game,move.from,move.to,move.promotion);
   afterAction();},380);
 }
}
function afterAction(){source=null;spell=null;render(true);}
function squareClick(s){
 if(!game||lastResult||isCpu())return;
 const p=game.chess.get(s),c=game.chess.turn(),moves=spell?spellOptions(spell):normalMoves(game);
 if(source===s){source=null;render(false);return;}
 if(source){const options=moves.filter(m=>m.from===source&&m.to===s);if(options.length){
   if(spell){if(playSpell(game,spell,source,s))afterAction();}
   else if(options.some(m=>m.promotion)){pendingPromo={from:source,to:s};$('promotion').showModal();}
   else if(playMove(game,source,s))afterAction();return;
 }}
 if(moves.some(m=>m.from===s)){source=s;render(false);return;}
 if(!spell&&p?.color===c){source=null;render(false);}
}
$('normal').addEventListener('click',()=>setMode(null));
$('flip').addEventListener('click',()=>{flipped=!flipped;document.querySelector('.board-zone').classList.toggle('flipped',flipped);drawBoard();drawSquares();});
$('game').addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('promotion').open&&!$('resetDialog').open&&!isCpu()){source=null;spell=null;render(false);}});
$('promoChoices').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!pendingPromo)return;
 const p=pendingPromo;pendingPromo=null;$('promotion').close();if(playMove(game,p.from,p.to,b.value))afterAction();focusOn(p.to);
});
$('promoCancel').addEventListener('click',()=>{$('promotion').close();pendingPromo=null;});
$('promotion').addEventListener('cancel',()=>{pendingPromo=null;});
function back(){clearTimeout(timer);game=null;source=null;spell=null;document.body.classList.remove('playing');$('game').hidden=true;$('setup').hidden=false;$('start').focus();}
$('restart').addEventListener('click',()=>{if(!game?.log.length||lastResult)back();else $('resetDialog').showModal();});
$('noReset').addEventListener('click',()=>$('resetDialog').close());
$('yesReset').addEventListener('click',()=>{$('resetDialog').close();back();});
$('start').addEventListener('click',()=>{clearTimeout(timer);document.body.classList.add('playing');game=newGame($('whiteFrame').value,$('blackFrame').value);mode=$('mode').value;flipped=false;source=null;spell=null;lastResult=null;focusSquare='e2';document.querySelector('.board-zone').classList.remove('flipped');$('setup').hidden=true;$('game').hidden=false;drawBoard();render(true);focusOn('e2');});
