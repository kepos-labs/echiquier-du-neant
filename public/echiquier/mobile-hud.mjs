// Move the existing semantic camp decks into native disclosures only when
// the desktop three-column HUD no longer fits. No duplicate game controls.
export function mountMobileHud(doc=document, media=matchMedia('(max-width: 1050px)')){
 const boardZone=doc.querySelector('.board-zone'), arsenalStrip=doc.createElement('section');
 arsenalStrip.id='mobileArsenals';arsenalStrip.className='mobile-arsenals';arsenalStrip.hidden=true;
 arsenalStrip.setAttribute('aria-label','Arsenaux et pièces capturées');
 const entries=['W','B'].map((camp,index)=>{
  const arsenal=doc.getElementById('arsenal'+camp),captures=doc.getElementById('railContent'+camp);
  const aside=arsenal.parentElement,heading=aside.querySelector('.camp-heading');
  const drawer=doc.createElement('details');drawer.id='mobileArsenal'+camp;drawer.dataset.camp=camp.toLowerCase();drawer.setAttribute('name','mobile-camp-decks');
  const summary=doc.createElement('summary');summary.id=drawer.id+'Title';
  const dot=doc.createElement('span');dot.className='side-dot '+(index?'black-dot':'white-dot');dot.setAttribute('aria-hidden','true');
  const label=doc.createElement('span');label.textContent=index?'Noirs · arsenal et prises':'Blancs · arsenal et prises';
  summary.append(dot,label);const body=doc.createElement('div');body.className='mobile-camp-body';
  drawer.append(summary,body);arsenalStrip.append(drawer);
  // Only one camp's full details are needed at once. The folded content
  // is natively excluded from navigation and screen-reader access.
  if(!('name' in drawer))drawer.addEventListener('toggle',()=>{if(drawer.open)for(const other of arsenalStrip.querySelectorAll('details'))if(other!==drawer)other.open=false;});
  return {arsenal,captures,aside,heading,drawer,summary,body};
 });
 boardZone.querySelector('.board-tools').after(arsenalStrip);
 function sync(){
  const focused=doc.activeElement;
  let restoreFocus=null;
  for(const entry of entries){
   const {arsenal,captures,heading,drawer,summary,body}=entry;
   const inCamp=arsenal.contains(focused)||captures.contains(focused);
   if(media.matches){
    if(inCamp){drawer.open=true;restoreFocus=focused;}
    body.append(arsenal,captures);
   }else{
    heading.after(arsenal,captures);
    drawer.open=false;
    if(inCamp)restoreFocus=focused;
    else if(focused===summary)restoreFocus=doc.querySelector('#board .square[tabindex="0"]');
   }
  }
  arsenalStrip.hidden=!media.matches;boardZone.closest('.arena').classList.toggle('mobile-decks',media.matches);
  restoreFocus?.focus({preventScroll:true});
 }
 media.addEventListener('change',sync);sync();
}
