import {FRAMES,FORMATIONS,FRAME_TIERS,anomalyFlags,SQ,newGame,info,normalMoves,spellActions,playMove,playSpell,outcome,cpuChoice,isCheck,stunnedAt,burnedAt,RES_COST,isSingleSpell,availableSpells,GLOBAL,MODES} from './engine.mjs?v=10';
const $=id=>document.getElementById(id);
const pieces={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const titles={p:'pion',n:'cavalier',b:'fou',r:'tour',q:'dame',k:'roi'};
const colors={w:'Blancs',b:'Noirs'};
let game=null,mode='cpu',spell=null,source=null,flipped=false,focusSquare='e2',boardButtons=new Map(),pendingPromo=null,timer=null,lastResult=null,available=new Map();
function make(tag,cls='',txt=''){let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e;}
function formation(container,id){const squares=[];for(const p of FORMATIONS[id].toLowerCase())if(/[1-8]/.test(p))for(let i=0;i<Number(p);i++)squares.push(make('span','empty-slot','·'));else squares.push(make('span','',id==='wukong'&&p==='q'?'◈':id==='siriusorion'&&p==='q'?'☀':pieces[p]));container.replaceChildren(...squares);}
function powerMeta(sp){return sp.uses+' charge'+(sp.uses>1?'s':'')+(sp.unlock?' · T'+sp.unlock:'')+(sp.cd?' · CD '+sp.cd:sp.uses===1?' · Ultime':' · Sans CD');}
function preview(id,idOut){
 const frame=FRAMES[id],out=$(idOut);out.replaceChildren();out.className='frame-preview';out.style.setProperty('--frame',frame.color);
 const ident=make('div','frame-identity'),symbol=make('span','sigil',frame.sigil);symbol.setAttribute('aria-hidden','true');
 const title=make('div');title.append(make('h3','',frame.name),make('small','',frame.role));ident.append(symbol,title);
 const formationEl=make('div','formation');formationEl.setAttribute('aria-label','Formation de départ');formation(formationEl,id);
 const spells=make('div','preview-spells');for(const sp of frame.spells){let row=make('div','preview-spell');row.append(make('span','',sp.name),make('span','',powerMeta(sp)));spells.append(row);}
 if(!frame.spells.length)spells.append(make('p','','Pouvoirs non définis, formation jouable.'));out.append(ident,make('p','',frame.desc),formationEl);if(id==='rhino')out.append(make('p','','+ pion f3/f6 · 3 tours · 0 fou'));if(id==='nekros')out.append(make('p','','+ pions avancés c3/f3 (c6/f6)'));if(id==='vauban')out.append(make('p','','Tours b/g · cavaliers a/h · sans roque'));if(id==='nidus')out.append(make('p','','12 pions · 3 tours · aucune Dame'));if(id==='equinox')out.append(make('p','','Aile Jour a–d / Nuit e–h · sans roque'));if(id==='mirage')out.append(make('p','','2 clones en c3/f3 (c6/f6)'));if(id==='khora')out.append(make('p','','Venari en d3/d6 · trou en g1/g8'));if(id==='atlas')out.append(make('p','','2 Golems c3/f3 (c6/f6) · pas de cavalier'));if(id==='mesa')out.append(make('p','','4 Fous, aucun Cavalier'));if(id==='gauss')out.append(make('p','','Pions d/e avancés en rangée 3 (6 pour les noirs)'));if(id==='wukong')out.append(make('p','','Jumeaux d1/d3 (d8/d6 pour les noirs), aucune Dame'));if(id==='titania')out.append(make('p','','Fous a/h, Tours c/f, sans roque'));if(id==='kullervo')out.append(make('p','','4 Fous, 3 Cavaliers, aucune Dame'));if(id==='siriusorion')out.append(make('p','','Sirius d1/d8, Orion d3/d6 · aucune Dame · frère actif + étoiles'));if(anomalyFlags(id).length)out.append(make('small','anomaly-tag','ANOMALIE · '+anomalyFlags(id).map(f=>({topology:'topologie',offboard:'hors-jeu',autonomy:'autonomie','double-kit':'double-kit',wheel:'roue',kit:'kit'})[f]||f).join(' / ')));if(id==='zephyr')out.append(make('p','','Pions a/h avancés ; couture a/h active'));if(id==='xaku')out.append(make('p','','Aucune tour · unités avancées en a3/d3/e3/h3 (rang 6 pour les noirs)'));out.append(spells);
}
function refreshDraft(){preview($('whiteFrame').value,'previewW');preview($('blackFrame').value,'previewB');$('seedField').hidden=![$('whiteFrame').value,$('blackFrame').value].includes('koumei');}
for(const id of ['whiteFrame','blackFrame'])$(id).addEventListener('change',refreshDraft);
function populateRoster(){const allow=$('allowAnomalies').checked;
 for(const id of ['whiteFrame','blackFrame']){const element=$(id),selected=element.value,groups=[];
  for(const tier of FRAME_TIERS){const group=make('optgroup');group.label=tier.label;for(const key of tier.keys){if(!allow&&anomalyFlags(key).length)continue;const f=FRAMES[key],o=make('option','',f.name+' · '+f.role);o.value=key;group.append(o);}if(group.children.length)groups.push(group);}
  element.replaceChildren(...groups);element.value=FRAMES[selected]&&(allow||!anomalyFlags(selected).length)?selected:(id==='whiteFrame'?'mag':'volt');
 }refreshDraft();
}
$('allowAnomalies').addEventListener('change',populateRoster);populateRoster();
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
 board.setAttribute('aria-label','Échiquier, '+(flipped?'noirs':'blancs')+' en bas'+(Object.values(game.frames).includes('zephyr')?' · couture a/h pour Zephyr':''));
}
$('board').addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.matches('button.square'))return;
 const order=flipped?[...SQ].reverse():SQ,i=order.indexOf(e.target.dataset.square),x=i%8,y=Math.floor(i/8),d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;
 const nx=x+d[0],ny=y+d[1];if(nx<0||nx>7||ny<0||ny>7)return;e.preventDefault();focusOn(order[ny*8+nx]);});
function player(label,c){let e=$(label),f=FRAMES[game.frames[c]];e.style.setProperty('--frame',f.color);e.classList.toggle('active',game.chess.turn()===c&&!lastResult);e.replaceChildren();
 const icon=make('span','sigil',f.sigil);icon.setAttribute('aria-hidden','true');
 const ident=make('div');ident.append(make('strong','',f.name+' · '+colors[c]),make('small','',c==='b'&&mode==='cpu'?'Céphalon · IA simple':f.role));
 if(game.frames[c]==='ember')ident.append(make('small','ember-resource','Flammes '+game.flames[c]+' · Bonus feu '+game.bonus[c]));if(game.frames[c]==='protea')ident.append(make('small','protea-resource','Cadence '+(game.team[c].cadenceReady?'charge gratuite prête':(game.team[c].cadenceCount||0)+'/3')));if(game.frames[c]==='siriusorion')ident.append(make('small','protea-resource','Actif : '+(game.team[c].activeBrother==='orion'?'Orion':'Sirius')+' · Étoiles '+(game.team[c].stars||[]).map(x=>x==='sirius'?'☀':'☾').join(' ')+(game.team[c].stars?.length?'':'0')));if(game.frames[c]==='grendel'){const belly=Object.values(game.offboard||{}).filter(x=>x.type==='belly'&&x.owner===c);ident.append(make('small','protea-resource','Ventre '+belly.length+'/2 '+belly.map(x=>pieces[x.p.type]).join(' ')));}if(game.frames[c]==='koumei'){const t=game.team[c],last=[...game.log].reverse().find(x=>x.color===c&&x.dice);ident.append(make('small','protea-resource','Décrets '+(t.decrees||[]).map(x=>({fortune:'Fortune',silk:'Soie',aegis:'Égide'})[x]).join(' · ')+' · Graine '+game.rngSeed));if(last)ident.append(make('small','protea-resource','Dés '+last.dice.join(' / ')+' · '+last.dice.reduce((a,b)=>a+b,0)));if(t.challenge)ident.append(make('small','protea-resource','Défi : '+({pawn:'Pion en 5e rangée',minor:'Capture par Cavalier/Fou',center:'Non-pion au centre',check:'Donner échec'})[t.challenge.id]+' ('+(t.challenge.until-game.turns[c])+' tours)'));}if(game.frames[c]==='follie')ident.append(make('small','protea-resource','Ballons '+Object.values(game.offboard||{}).filter(x=>x.owner===c).length));if(game.frames[c]==='baruuk')ident.append(make('small','protea-resource','Retenue '+(game.team[c].restraint??4)+'/4'));if(game.frames[c]==='sevagoth')ident.append(make('small','protea-resource','Âmes '+(game.team[c].souls||0)+'/4'));if(game.frames[c]==='dante')ident.append(make('small','protea-resource','Pages '+(game.team[c].pages||0)+'/2 · '+(game.team[c].lastVerse==='light'?'Triomphe':game.team[c].lastVerse==='dark'?'Tragédie':'Aucun verset')));if(game.frames[c]==='citrine')ident.append(make('small','protea-resource','Éclats '+(game.team[c].shards||0)+'/3'));if(game.frames[c]==='octavia')ident.append(make('small','protea-resource',(game.turns[c]+1)%2?'Temps fort':'Temps faible'));if(game.frames[c]==='temple')ident.append(make('small','protea-resource','Lizzie '+(game.team[c].lizzie||0)+'/3 · '+(game.team[c].lastActionWasMove?'Contre-Temps':'Hors Sync')));if(game.frames[c]==='nokko')ident.append(make('small','protea-resource','Décomposition '+(game.team[c].decompositionUsed?'utilisée':'disponible')));e.append(icon,ident,make('span','turns','Tours '+game.turns[c]));}
function spellOptions(id){return available.get(id)||[]}
function multiPrefix(id,actions=spellOptions(id)){return id==='crucible'?'creuset':id==='regurgitate'?'belly': id==='grasp'?'copy':id==='chakram'?'chakra':id==='bloodletting'?'blood':['raksh','ulfrun'].includes(id)?'hunt':id==='shatter'&&actions.some(a=>a.from.startsWith('cut:'))?'cut':null;}
function setMode(id){if(lastResult||isCpu())return;if(GLOBAL.has(id)||spellOptions(id).some(a=>a.from==='global'&&a.to==='global')){if(playSpell(game,id,'global','global'))afterAction();return;}spell=id;source=null;render(false);if(id){const first=spellOptions(id)[0]?.from;if(first&&SQ.includes(first))focusOn(first);else if(id==='regurgitate')$('graveChoices').querySelector('button:not(:disabled)')?.focus();else if(multiPrefix(id)&&first)focusOn(first.split(':')[1]);else if(id==='inferno'||id==='shadows'||MODES[id])$('graveChoices').querySelector('button:not(:disabled)')?.focus();}}
function powerState(s,opts,compact=false){return s.disabled?'Silence':s.restraintBlocked?'Retenue requise : 0':s.bonus?'Action gratuite':s.unlockWait?(compact?'T':'Disponible T')+(game.turns[game.chess.turn()]+s.unlockWait+1):s.wait?'CD '+s.wait:!s.remaining&&!s.free?'Épuisé':s.free?'Charge gratuite':opts.length?(compact?'Prêt · '+s.remaining:'Prêt'):'Sans cible';}
function powerDisabled(s,opts){return Boolean(lastResult||isCpu()||s.disabled||s.restraintBlocked||(!s.bonus&&(s.wait||(!s.remaining&&!s.free)))||!opts.length);}
function createPower(sp){
 const s=info(game,sp),opts=spellOptions(sp.id),btn=make('button','power');btn.type='button';btn.dataset.spell=sp.id;
 btn.style.setProperty('--frame',FRAMES[game.frames[game.chess.turn()]].color);
 btn.setAttribute('aria-pressed',String(spell===sp.id));btn.disabled=powerDisabled(s,opts);
 const num=make('span','number',s.bonus?'↺':String(FRAMES[game.frames[game.chess.turn()]].spells.indexOf(sp)+1).padStart(2,'0'));num.setAttribute('aria-hidden','true');
 const text=make('span');text.append(make('strong','',sp.name),make('small','',sp.en),make('span','details',sp.desc));
 const charge=make('span','charges');charge.append(make('span','charge-line',s.remaining+'/'+sp.uses+' charge'+(sp.uses>1?'s':'')),make('span','',sp.id==='fireball'&&s.bonus?'Bonus gratuit':powerState(s,opts)));
 btn.append(num,text,charge);btn.addEventListener('click',()=>setMode(spell===sp.id?null:sp.id));return btn;
}
function drawPowers(){
 const c=game.chess.turn(),frame=FRAMES[game.frames[c]];
 $('frameLabel').textContent=frame.name+' // '+frame.role;$('passiveInfo').textContent=frame.desc;
 const quick=$('quickbar');quick.replaceChildren(...availableSpells(game).map(sp=>{const s=info(game,sp),b=make('button','quick-power');b.type='button';b.style.setProperty('--frame',frame.color);b.setAttribute('aria-pressed',String(spell===sp.id));b.disabled=powerDisabled(s,spellOptions(sp.id));b.append(make('strong','',sp.name),make('small','',sp.id==='fireball'&&s.bonus?'Bonus gratuit':powerState(s,spellOptions(sp.id),true)));b.addEventListener('click',()=>setMode(spell===sp.id?null:sp.id));return b;}));

 const active=document.activeElement?.dataset?.spell;
 $('powers').replaceChildren(...availableSpells(game).map(createPower));
 if(active){const b=[...$('powers').children].find(x=>x.dataset.spell===active&&!x.disabled);if(b)b.focus({preventScroll:true});}
 $('normal').disabled=Boolean(lastResult||isCpu());$('normal').setAttribute('aria-pressed',String(!spell));$('normal').textContent=spell?'Annuler le pouvoir':'Coup classique';
}
function drawHistory(){
 const list=$('history');list.replaceChildren();$('moveCount').textContent=game.log.length+' action'+(game.log.length===1?'':'s');
 if(!game.log.length){list.append(make('li','empty','Aucun coup joué.'));return;}
 game.log.forEach((m,i)=>{const li=make('li');li.append(make('span','',Math.floor((m.bonus?m.ply:m.ply-1)/2+1)+'. '+(m.color==='w'?'B':'N')+(m.bonus?' +':'')),make('span',m.type==='spell'?'spell-log':'',m.text));list.append(li)});list.scrollTop=list.scrollHeight;
}
function drawSquares(){
 const g=game,c=g.chess.turn(),check=isCheck(g);
 let actions=spell?spellOptions(spell):(source?normalMoves(g,source):normalMoves(g));
 const wraps=new Set();if(source)for(const m of actions.filter(m=>m.from===source)){const paths=m.moves?.map(x=>[x.from,...(x.path||[x.to])])||[[m.from,...(m.path||[m.to])]];if(paths.some(path=>path.some((s,i)=>i&&SQ.includes(s)&&SQ.includes(path[i-1])&&Math.abs(s.charCodeAt(0)-path[i-1].charCodeAt(0))>5)))wraps.add(m.to);}
 const targets=new Set(source?actions.filter(m=>m.from===source).map(m=>m.to):[]);
 const prefix=spell?multiPrefix(spell,actions):null;
 const sources=new Set(prefix?(!source?actions.map(m=>m.from.split(':')[1]):source.split(':').length===2?actions.filter(m=>m.from.startsWith(source+':')).map(m=>m.from.split(':')[2]):[]):spell?actions.map(m=>m.from):[]);
 for(const [s,b] of boardButtons){const p=g.chess.get(s);
  const cylinder=Object.values(g.frames).includes('zephyr');b.classList.toggle('seam-edge',cylinder&&['a','h'].includes(s[0]));b.classList.toggle('wrap-target',wraps.has(s));let arrow=b.querySelector('.wrap-marker');if(wraps.has(s)){if(!arrow){arrow=make('span','wrap-marker','↔');arrow.setAttribute('aria-hidden','true');b.append(arrow);}}else arrow?.remove();
  b.classList.toggle('last',g.last?.from===s||g.last?.to===s);b.classList.toggle('selected',s===source||!!(prefix&&source?.split(':').slice(1).includes(s)));
  b.classList.toggle('target',targets.has(s));b.classList.toggle('spell-target',Boolean(spell&&targets.has(s)));b.classList.toggle('occupied',Boolean(p));b.classList.toggle('source',Boolean(spell&&(!source||prefix&&source.split(':').length===2)&&sources.has(s)));
  b.classList.toggle('check',Boolean(check&&p?.type==='k'&&p.color===c));b.classList.toggle('stunned',Boolean(stunnedAt(g,s)));b.classList.toggle('burned',burnedAt(g,s));const terrain=g.terrain[s];for(const k of ['fire','ice','wall','portal','mine','photon','orb','bastille','infested','cage','noStop','zipline','reservoir','reap','blessed','glass','alchemical','spring','anvil','lightwell','blackhole','thread','flood','pillar'])b.classList.toggle('terrain-'+k,terrain?.kind===k);let field=b.querySelector('.terrain-badge');if(terrain){if(!field){field=make('span','terrain-badge');field.setAttribute('aria-hidden','true');b.append(field);}field.textContent=({fire:'♨',ice:'❄',wall:'▰',portal:'◎',mine:'✴',photon:'✦',orb:'◉',bastille:'▧',infested:'✿',cage:'▦',noStop:'⊘',zipline:'↔',reap:'✦',blessed:'✿',glass:'◇',alchemical:'⚗',spring:'↟',anvil:'▣',lightwell:'☀',blackhole:'◉',flood:'≈',pillar:'▣',thread:terrain.mode==='barrage'?'║':terrain.mode==='stasis'?'≋':'∿',reservoir:terrain.mode==='haste'?'⚡':'♥'})[terrain.kind]+(terrain.until===null?'':Math.ceil((terrain.until-g.ply)/2));}else field?.remove();
  b.parentElement.setAttribute('aria-selected',String(s===source));
  let label=s+' : '+(p?titles[p.type]+(p.color==='w'?' blanc':' noir'):'vide');
  if(s===source)label+=' · choisie';if(targets.has(s))label+=' · cible légale';if(stunnedAt(g,s))label+=' · immobilisée';if(burnedAt(g,s))label+=' · embrasée';if(terrain)label+=' · '+({fire:'feu',ice:'glace',wall:'mur',portal:'portail',mine:'mine',photon:'frappe programmée',orb:'orbe',bastille:'Bastille',infested:'Infestation',cage:'Cage',noStop:'champ arrêt interdit',zipline:'tyrolienne',reap:'Moisson',blessed:'Sol béni',glass:'Mur de verre',alchemical:'Case alchimique',spring:'Tremplin d’encre',anvil:'Enclume de papier',lightwell:'Sanctuaire de lumière',blackhole:'Ergosphère',flood:'Case Inondée',pillar:'Pilier Chyrinka',thread:({'barrage':'Fil de Barrage','stasis':'Fil de Stase','slow':'Fil d’Entrave'})[terrain.mode],reservoir:'réservoir '+terrain.mode})[terrain.kind]+(terrain.until===null?'':(' · '+(terrain.until-g.ply)+' demi-tours restants'));const fx=g.fx?.[g.ids?.[s]]||{};for(const [cl,val] of [['rift',fx.rift>g.ply],['shield',fx.shield||fx.dynarGuard>g.ply||fx.chromaEffigy>g.ply||fx.frontGuard>g.ply||fx.pillageHeavy>g.ply||fx.omamori>g.ply||fx.riposte>g.ply||fx.smoke>g.ply||fx.splinter>g.ply||fx.elude>g.ply||fx.wellGuard>g.ply||fx.furyUntil>g.ply||fx.guard>g.ply||fx.triumph>g.ply||fx.wellUntil>g.ply||fx.eclipse>g.ply||fx.kinetic>g.ply||fx.defy>g.ply||p&&fx.petrified>g.turns[p.color]],['trapped',fx.trap>g.ply],['shadow',fx.shadow>g.ply||fx.sevaShadow],['marked',fx.radiationUntil>g.ply||fx.crystalUntil>g.ply||fx.cyteMark>g.ply||fx.ammoUntil>g.ply||fx.cathodeUntil>g.ply||fx.mark>g.ply||fx.thrall>g.ply||fx.talons>g.ply||fx.vampire>g.ply||fx.sonar>g.ply||fx.curseUntil>g.ply],['spore',fx.spores],['no-capture',p&&fx.silence>g.turns[p.color]],['parade',p&&fx.parade>g.turns[p.color==='w'?'b':'w']],['corroded',g.corrosion?.[s]]]){b.classList.toggle(cl,Boolean(val));if(val)label+=' · '+({rift:'dans la Faille',shield:'protégée',shadow:'ombre',marked:'marquée',trapped:'piégée',spore:'infectée', 'no-capture':'capture interdite',parade:'Parade',corroded:'corrodée'})[cl];}const balloon=Object.values(g.offboard||{}).find(x=>x.type!=='belly'&&x.square===s);b.classList.toggle('balloon-reserved',!!balloon);const light=Object.entries(g.terrain).some(([t,v])=>v.kind==='lightwell'&&(t===s||g.ply>=v.born+2&&Math.abs(t.charCodeAt(0)-s.charCodeAt(0))+Math.abs(Number(t[1])-Number(s[1]))===1));b.classList.toggle('light-aura',light);if(balloon)label+=' · Ballon, case réservée';if(light)label+=' · Puits de lumière';if(fx.ink>g.ply)label+=' · Encrée';if(fx.brother)label=s+' : '+(fx.brother==='sirius'?'Sirius':'Orion')+(g.team[p.color].activeBrother===fx.brother?' actif':' inactif');if(fx.thrall>g.ply)label+=' · Servitude';if(fx.talons>g.ply)label+=' · Serres chercheuses';if(fx.frontGuard>g.ply)label+=' · Miroir frontal';if(fx.pillageHeavy>g.ply)label+=' · Pillage amélioré';if(fx.aegisUntil>g.ply)label+=' · Égide';if(fx.nyxRange>g.turns[p?.color])label+=' · Portée réduite';if(fx.sonar>g.ply)label+=' · Sonar';if(fx.halo&&fx.shield)label+=' · Halo';if(fx.elude>g.ply)label+=' · Esquive';if(fx.sevaShadow)label+=' · Ombre de Sevagoth';if(fx.gloom>g.ply)label+=' · Linceul';if(fx.lantern>g.ply)label+=' · Lanterne';if(fx.razor>g.ply)label+=' · Ailes rasoirs';if(fx.darkVerse>g.turns[p?.color])label+=' · Verset sombre';if(fx.ashThreatTurn===g.turns[p?.color])label+=' · Hémorragie';if(fx.noAdvanceUntil>g.turns[p?.color])label+=' · Avance interdite';if(fx.furyUntil>g.ply)label+=' · Furie';if(wraps.has(s))label+=' · traverse la couture';if(fx.golem)label+=' · Golem';if(fx.venari)label+=' · Venari';if(fx.twin)label=s+' : Jumeau '+(p.color==='w'?'blanc':'noir');if(fx.token)label=s+' : '+(fx.token==='mue'?'Mue':fx.token==='clone'?'Clone':fx.token==='turret'?'Tourelle':fx.token==='effigy'?'Autoportrait':({prism:'Prisme',mallet:'Maillet',mushroom_amanite:'Amanite',mushroom_dawn:'Bonnet de l’Aube'})[fx.token]||'Leurre');
  const markers=Object.values(g.fx).flatMap(f=>[f.anchor===s?'◴':null,f.willoDest===s?'✧':null]).filter(Boolean);let marker=b.querySelector('.marker-badge');if(markers.length){if(!marker){marker=make('span','marker-badge');marker.setAttribute('aria-hidden','true');b.append(marker);}marker.textContent=markers.join('');label+=' · '+(markers.includes('◴')?'Ancre ':'')+(markers.includes('✧')?'Feu follet':'');}else marker?.remove();const solar=['w','b'].some(k=>g.team[k].solarFile===s[0]);b.classList.toggle('solar-column',solar);if(solar)label+=' · Porte solaire';if(fx.cyteMark>g.ply)label+=' · Repérage';if(fx.ammoUntil>g.ply)label+=' · Ravitaillement';if(fx.cathodeUntil>g.ply)label+=' · Grâce cathodique';if(fx.chromaEffigy>g.ply)label+=' · Effigie';if(fx.dynarGuard>g.ply)label+=' · Voile de Dynar';if(fx.radiationUntil>g.ply)label+=' · Radiation';if(fx.crystalUntil>g.ply)label+=' · Cristal';if(fx.floodSlow>g.turns[p?.color])label+=' · Portée réduite par l’eau';if(p&&fx.specialistAt===g.turns[p.color])label+=' · Immunité aux malus de portée et de capture';const amp=Object.values(g.team).some(t=>t.ampliUntil>g.ply&&t.ampliCenter&&Math.max(Math.abs(s.charCodeAt(0)-t.ampliCenter.charCodeAt(0)),Math.abs(Number(s[1])-Number(t.ampliCenter[1])))<=1);b.classList.toggle('amp-zone',amp);if(amp)label+=' · Ampli';if(fx.ballistic)label+=' · Batterie balistique';b.setAttribute('aria-label',label);
  const piece=b.firstChild;piece.className='piece '+(p?.color||'');piece.textContent=balloon?'◌':p?(fx.brother==='sirius'?'☀':fx.brother==='orion'?'☾':fx.token==='effigy'?'◈':fx.sevaShadow?'◐':fx.razor>g.ply?'❋':fx.twin?'◈':fx.token==='turret'?'▣':fx.golem?'⬢':fx.venari?'♞':fx.token==='decoy'?'◈':fx.token==='mue'?'♧':fx.token==='clone'?'♙':({prism:'◇',mallet:'♪',mushroom_amanite:'♣',mushroom_dawn:'♧'})[fx.token]||pieces[p.type]):'';
 }
}
function drawStatus(){
 const c=game.chess.turn(),check=isCheck(game),out=lastResult;let status,help;
 if(out){status=out.type==='win'?colors[out.winner]+' victorieux · '+out.reason:'Partie nulle · '+out.reason;help='Relance un duel pour essayer une autre combinaison.';}
 else{status=colors[c]+' · '+FRAMES[game.frames[c]].name+(check?' · Échec !':'');const sp=availableSpells(game).find(x=>x.id===spell);
 help=isCpu()?'Le Céphalon calcule son coup…':sp?(sp.id==='grasp'?(!source?'Choisis un pion allié.':source.split(':').length===2?'Choisis la pièce adverse à imiter.':'Choisis la case cible du mouvement copié.'):isSingleSpell(sp.id)?(sp.id==='fireball'&&info(game,sp).bonus?'Choisis une case encadrée : lancer gratuit.':'Choisis une case ou pièce encadrée en violet.'):source?('Choisis une cible violette. '+(info(game,sp)?.bonus?'Action gratuite.':'Le pouvoir consomme ton tour.')):(sp.id==='inferno'||sp.id==='shadows')?'Choisis une pièce capturée dans le panneau de résurrection.':MODES[sp.id]?'Choisis le mode à activer.':'Sélectionne la pièce source encadrée en violet.'):(source?'Choisis une case légale éclairée.':'Choisis une pièce ou active un pouvoir.');
 if(spell==='coil')help=source?'Choisis un ennemi orthogonalement voisin.':'Choisis la case vide à portée de ton allié.';if(spell==='nourish'||spell==='pleinair'||spell==='pact'||spell==='bolts'||spell==='talons'||spell==='finalverse'&&game.team[c].lastVerse==='light')help=source?'Sélectionne la seconde cible, ou reclique la première pour une seule.':'Sélectionne la première cible.';if(spell&&multiPrefix(spell)){const prefix=multiPrefix(spell);help=!source?(prefix==='belly'?'Choisis la proie dans le Ventre.':prefix==='blood'?'Choisis le pion à sacrifier.':'Sélectionne la pièce alliée.'):source.split(':').length===2?prefix==='belly'?'Choisis la pièce alliée source.':prefix==='cut'?'Choisis la direction de la coupe.':prefix==='blood'?'Choisis la pièce alliée à déplacer.':'Choisis la pièce adverse.':prefix==='cut'?'Choisis le pion à éliminer (ou la case violette si aucun).':prefix==='belly'?'Choisis la direction du tir.':'Choisis la case libre de destination.';}if(spell==='crucible')help=!source?'Choisis un allié source.':source.split(':').length===2?'Choisis la direction du faisceau.':'Choisis le pion irradié à éliminer, ou la case violette si aucun.';if(game.team[c].abilitiesDisabled>game.turns[c])help='Silence de Banshee : seuls les coups classiques sont autorisés.';if(Object.values(game.frames).includes('zephyr'))help+=' Les bords a/h sont reliés pour Zephyr.';if(game.stun?.color===c)help+=' '+game.stun.square+' est immobilisée ce tour.';}
 if($('status').textContent!==status)$('status').textContent=status;$('instruction').textContent=help;$('boardHint').textContent=help;
 $('boardBanner').hidden=!out;$('boardBanner').textContent=out?status:'';
}
function drawGrave(){
 const tray=$('graveTray'),list=$('graveChoices');
 const show=(spell==='inferno'||spell==='shadows'||spell==='regurgitate'||MODES[spell])&&!lastResult&&!isCpu();tray.hidden=!show;list.replaceChildren();
 if(!show)return;const c=game.chess.turn(),items=game.grave[c];
 if(spell==='regurgitate'){$('trayTitle').textContent='Choisir une proie du Ventre';for(const x of Object.values(game.offboard||{}).filter(x=>x.owner===c&&x.type==='belly')){const key='belly:'+encodeURIComponent(x.id),b=make('button','grave-choice',pieces[x.p.type]+' '+titles[x.p.type]+' · '+x.square);b.type='button';b.disabled=!spellOptions(spell).some(a=>a.from.startsWith(key+':'));b.setAttribute('aria-pressed',String(source?.startsWith(key)));b.addEventListener('click',()=>{source=key;render(false);const first=spellOptions(spell).find(a=>a.from.startsWith(key+':'));if(first)focusOn(first.from.split(':')[2]);});list.append(b);}return;}
 if(MODES[spell]){$('trayTitle').textContent='Choisir le mode';for(const mode of MODES[spell]){const key='mode:'+mode,b=make('button','grave-choice',({left:'Gauche ↶',right:'Droite ↷',haste:'Hâte',vitality:'Vitalité',file:'Colonne',rank:'Rangée',effigy:'Autoportrait',spring:'Tremplin',anvil:'Enclume',sirius:'Sirius',orion:'Orion',light:'Sanctuaire',blackhole:'Ergosphère'})[mode]||mode[0].toUpperCase()+mode.slice(1));b.type='button';b.disabled=!spellOptions(spell).some(a=>a.from===key);b.setAttribute('aria-pressed',String(source===key));b.addEventListener('click',()=>{if(spellOptions(spell).some(a=>a.from===key&&a.to===key)){if(playSpell(game,spell,key,key))afterAction();}else{source=key;render(false);const first=spellOptions(spell).find(a=>a.from===key)?.to;if(first)focusOn(first);}});list.append(b);}return;}
 $('trayTitle').textContent=spell==='shadows'?'Ombres des morts · ressusciter':'Inferno · choisir une pièce capturée';
 for(const p of items){const key='grave:'+p.id,b=make('button','grave-choice',pieces[p.type]+' '+titles[p.type]+(spell==='inferno'?' · '+RES_COST[p.type]+'🔥':''));b.type='button';b.disabled=!spellOptions(spell).some(a=>a.from===key);b.setAttribute('aria-pressed',String(source===key));b.addEventListener('click',()=>{source=key;render(false);const first=spellOptions(spell).find(a=>a.from===key)?.to;if(first)focusOn(first);});list.append(b);}
 if(!items.length)list.append(make('span','','Aucune pièce capturée.'));

}
function render(changed=true){
 if(changed){
  available=new Map();for(const sp of availableSpells(game))available.set(sp.id,spellActions(game,sp.id));
  lastResult=outcome(game);player('playerB','b');player('playerW','w');drawHistory();
 }
 drawSquares();drawPowers();drawStatus();drawGrave();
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
 const p=game.chess.get(s),c=game.chess.turn(),moves=spell?spellOptions(spell):normalMoves(game);const prefix=spell?multiPrefix(spell,moves):null;if(prefix){if(!source){if(moves.some(a=>a.from.split(':')[1]===s)){source=prefix+':'+s;render(false);}return;}if(source.split(':').length===2){if(moves.some(a=>a.from===source+':'+s)){source+=':'+s;render(false);}return;}}if(spell&&(isSingleSpell(spell)||spell==='clash'||spell==='shatter'&&!prefix)){if(moves.some(a=>a.from===s&&a.to===s)&&playSpell(game,spell,s,s))afterAction();return;}
 if(source===s){if(spell&&moves.some(a=>a.from===s&&a.to===s)){if(playSpell(game,spell,s,s))afterAction();return;}source=null;render(false);return;}
 if(source){const options=moves.filter(m=>m.from===source&&m.to===s);if(options.length){
   if(spell){if(playSpell(game,spell,source,s))afterAction();}
   else if(options.some(m=>m.promotion)){pendingPromo={from:source,to:s};for(const b of $('promoChoices').querySelectorAll('button'))b.hidden=!options.some(m=>m.promotion===b.value);$('promotion').showModal();}
   else if(playMove(game,source,s))afterAction();return;
 }}
 if(spell==='inferno'||spell==='shadows'||MODES[spell])return;if(moves.some(m=>m.from===s)){source=s;render(false);return;}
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
$('start').addEventListener('click',()=>{clearTimeout(timer);document.body.classList.add('playing');game=newGame($('whiteFrame').value,$('blackFrame').value,undefined,{rapid:$('labUnlock').checked,seed:$('gameSeed').value===''?undefined:Number($('gameSeed').value)});mode=$('mode').value;flipped=false;source=null;spell=null;lastResult=null;focusSquare='e2';document.querySelector('.board-zone').classList.remove('flipped');$('setup').hidden=true;$('game').hidden=false;drawBoard();render(true);focusOn('e2');});
