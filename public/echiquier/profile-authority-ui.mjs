import {PROFILE_KEY} from './progression.mjs?v=22.0';
import {MAX_PROFILE_BYTES,exportProfile} from './profile-transfer.mjs?v=22.0';
const $=id=>document.getElementById(id);
function download(text,name,type='application/json'){
 const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30_000);
}
const readLegacy=storage=>storage.getItem(PROFILE_KEY);
function backupRaw(raw,name){
 if(raw===null)return false;
 try{download(exportProfile({getItem:()=>raw}),name+'.json');}catch{download(raw,name+'-brut.txt','text/plain');}
 return true;
}
export function bindAuthorityTransfer({storage,getAuthority,getSnapshot,getFailure,migrate,refresh,importEnabled}){
 const section=$('profileExport').closest('section'),status=$('profileTransferStatus'),unavailable=$('profileImportUnavailable');
 const controls=document.createElement('div');controls.innerHTML='<p id="authorityLegacyNotice" role="status"></p><div class="profile-transfer-actions"><button id="authorityMigrate" type="button" hidden>Activer la sauvegarde locale</button><button id="authorityLegacyOriginal" type="button" hidden>Exporter la sauvegarde historique initiale</button><button id="authorityLegacyCurrent" type="button">Exporter l’ancienne sauvegarde actuelle</button></div><dialog id="authorityMigrationDialog" aria-labelledby="authorityMigrationTitle"><h2 id="authorityMigrationTitle">Activer la nouvelle sauvegarde locale ?</h2><p>Ferme les anciens onglets du jeu. Ton profil historique sera copié une fois, sans écrasement ni fusion. La nouvelle progression sera stockée uniquement dans ce navigateur.</p><button id="authorityMigrationBackup" type="button">Exporter la sauvegarde actuelle avant migration</button><p id="authorityMigrationNotice" role="status"></p><form method="dialog" class="profile-transfer-actions"><button type="submit" value="cancel" autofocus>Annuler</button><button type="submit" value="confirm">Activer</button></form></dialog>';
 section.append(controls);let migrationRaw=null,migrationPending=false,importPending=null,importBusy=false;
 const migrationDialog=$('authorityMigrationDialog'),legacyNotice=$('authorityLegacyNotice');
 function update(){
  const snap=getSnapshot(),failure=getFailure();
  $('authorityMigrate').hidden=!['PROFILE_MIGRATION_REQUIRED','PROFILE_LEGACY_CHANGED'].includes(failure);
  $('authorityMigrate').disabled=migrationPending;
  $('authorityLegacyOriginal').hidden=!snap||snap.legacyRaw===null;
  let legacy=null;try{legacy=readLegacy(storage);}catch{}
  $('authorityLegacyCurrent').hidden=legacy===null;
  legacyNotice.textContent=snap?.legacyChanged===true?'Une ancienne page a modifié la sauvegarde historique. Elle n’a pas été fusionnée avec ta progression actuelle.':snap?.legacyChanged===null?'Ancienne sauvegarde inaccessible ; le profil IndexedDB reste distinct.':'';
  if(importEnabled)$('profileImportFile').disabled=!getAuthority()||!!importPending||importBusy;
 }
 async function exportCurrent(target=status){
  const a=getAuthority();if(!a){target.textContent='Profil actuel indisponible. Exporte séparément la sauvegarde historique si présente.';return;}
  try{download(await a.exportProfile(),'echiquier-profil-v1.json');target.textContent='Export du profil actuel lancé.';}
  catch{try{const raw=await a.rawBackup();if(raw===null)throw Error();download(raw,'echiquier-profil-brut.txt','text/plain');target.textContent='Sauvegarde brute actuelle lancée. Ce fichier n’est pas importable tel quel.';}catch{target.textContent='Impossible de lire le profil actuel.';}}
 }
 $('profileExport').addEventListener('click',()=>void exportCurrent());
 $('authorityLegacyOriginal').addEventListener('click',()=>{if(backupRaw(getSnapshot()?.legacyRaw??null,'echiquier-profil-historique-initial'))status.textContent='Export historique initial lancé.';});
 $('authorityLegacyCurrent').addEventListener('click',()=>{try{if(backupRaw(readLegacy(storage),'echiquier-profil-historique-actuel'))status.textContent='Export de l’ancienne sauvegarde lancé.';}catch{status.textContent='Ancienne sauvegarde inaccessible.';}});
 $('authorityMigrate').addEventListener('click',()=>{try{migrationRaw=readLegacy(storage);if(migrationRaw===null){void refresh();return;}try{const p=JSON.parse(exportProfile({getItem:()=>migrationRaw})).profile;$('authorityMigrationNotice').textContent=p.balance+' Vestiges · '+Object.keys(p.kits).length+' châssis · '+p.ledger.length+' parties. Conserve une sauvegarde indépendante.';}catch{$('authorityMigrationNotice').textContent='Le profil historique est illisible. La copie brute restera intacte ; exporte-la avant de confirmer.';}migrationDialog.returnValue='';migrationDialog.showModal();}catch{status.textContent='Ancienne sauvegarde inaccessible.';}});
 $('authorityMigrationBackup').addEventListener('click',()=>{if(backupRaw(migrationRaw,'echiquier-profil-avant-migration'))$('authorityMigrationNotice').textContent='Export historique lancé.';});
 migrationDialog.addEventListener('close',async()=>{
  const confirmed=migrationDialog.returnValue==='confirm',raw=migrationRaw;migrationDialog.returnValue='';migrationRaw=null;
  if(!confirmed){status.textContent='Activation annulée. La sauvegarde historique reste intacte.';return;}
  migrationPending=true;update();status.textContent='Activation en cours…';
  try{await migrate(raw);status.textContent='Sauvegarde locale activée. L’ancienne copie reste intacte.';}
  catch(e){status.textContent=e.message;}finally{migrationPending=false;update();}
 });
 if(importEnabled){
  unavailable.remove();$('profileImportAvailability').textContent='Import disponible : le profil actuel est remplacé seulement après confirmation.';
  const group=document.createElement('div');group.innerHTML='<label for="profileImportFile">Importer un profil JSON<input id="profileImportFile" type="file" accept=".json,application/json"></label><dialog id="profileImportDialog" aria-labelledby="profileImportTitle"><h2 id="profileImportTitle">Remplacer le profil local ?</h2><p id="profileImportSummary"></p><button id="profileBackup" type="button">Exporter le profil actuel</button><p id="profileImportNotice" role="status"></p><form method="dialog" class="profile-transfer-actions"><button type="submit" value="cancel" autofocus>Annuler</button><button type="submit" value="replace">Remplacer le profil</button></form></dialog>';
  section.append(group);const input=$('profileImportFile'),dialog=$('profileImportDialog');
  input.addEventListener('change',async()=>{
   const file=input.files?.[0];input.value='';if(!file||importBusy||importPending)return;
   importBusy=true;input.disabled=true;status.textContent='';const a=getAuthority();
   try{
    if(!a||file.size>MAX_PROFILE_BYTES)throw Error('Fichier invalide ou profil indisponible.');
    let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}catch{throw Error('Fichier de profil invalide.');}
    importPending=await a.prepareImport(text);const p=importPending.profile;
    $('profileImportSummary').textContent=p.balance+' Vestiges · '+Object.keys(p.kits).length+' châssis · '+p.ledger.length+' parties. Le remplacement est intégral.';
    $('profileImportNotice').textContent='Tu peux exporter le profil actuel avant de confirmer.';dialog.returnValue='';dialog.showModal();
   }catch(e){importPending=null;status.textContent=e.message;}finally{importBusy=false;update();}
  });
  $('profileBackup').addEventListener('click',()=>void exportCurrent($('profileImportNotice')));
  dialog.addEventListener('close',async()=>{
   const accepted=dialog.returnValue==='replace',candidate=importPending;dialog.returnValue='';
   if(!accepted||!candidate){importPending=null;status.textContent='Import annulé. Profil inchangé.';update();return;}
   status.textContent='Import en cours…';importBusy=true;input.disabled=true;
   try{await getAuthority().commitImport(candidate);await refresh(true);status.textContent='Profil importé. Le solde et les kits ont été restaurés.';}
   catch(e){status.textContent=e.message;await refresh(false);}finally{importPending=null;importBusy=false;update();}
  });
 }
 update();return update;
}
