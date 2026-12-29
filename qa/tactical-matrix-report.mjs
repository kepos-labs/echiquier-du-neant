import {sample} from './tactical-coverage.mjs';
import fs from 'node:fs';
const evidence=JSON.parse(fs.readFileSync(new URL('./tactical-test-evidence.json',import.meta.url),'utf8'));
const rows=sample();
const clean=s=>String(s??'').replaceAll('|','/').replaceAll('\n',' ');
const lines=['# H31 — Revue des 67 Warframes et 201 pouvoirs','',
 'Le passif et les descriptions viennent du registre du moteur. L’inspecteur affiche le passif de la pièce consultée. Les conséquences sont issues de la simulation locale. Les lignes ci-dessous indiquent une preuve par pouvoir. Les références qa indiquent une action acceptée dans un test de règles existant, observée avant son exécution. Les passifs sont décrits depuis le registre, leur déclenchement reste à vérifier dans chaque interaction. Elles couvrent un échantillon de cibles et ne certifient pas toutes les interactions.',
 '', 'Positions de référence dans qa/tactical-coverage.mjs, indices 0 (formation initiale), 1 et 2 (positions synthétiques). Mode laboratoire, graine 9. Relancer avec `node qa/tactical-matrix-report.mjs`. Pour renouveler les preuves des tests existants, exécuter `node qa/tactical-test-evidence.mjs` et enregistrer son JSON dans `qa/tactical-test-evidence.json`.',
 '', 'Statuts : aperçu observé, partiel si aucune note courte dédiée, hasard si seul un avertissement est affiché, à vérifier si aucune action utilisable dans ces positions. Le texte du pouvoir reste accessible dans sa fiche.',
 ''];
let seen=0,notes=0,random=0,regression=0,missing=0;
for(const r of rows){
 lines.push('## '+r.frame,'','Passif · '+clean(r.passive),'','| Pouvoir | Description | Preuve locale | État |','|---|---|---|---|');
 for(const p of r.powers){
  const e=evidence[r.frame+':'+p.id];
  if(p.seen)seen++;
  if(e)regression++;
  if(!p.seen&&!e)missing++;
  if(p.focus)notes++;
  if(p.random)random++;
  const proof=e?(e.test+':'+e.line+' · '+e.from+' → '+e.to+' · '+(e.focus||e.summary)):p.proof?('Position '+p.proof.position+' · '+p.proof.from+' → '+p.proof.to+' · '+p.proof.summary):'—';
  const status=(e?.random||p.random)?'Hasard masqué':e?(e.focus?'Preuve de test + note':'Preuve de test · aperçu partiel'):p.seen?(p.focus?'Note courte + aperçu':'Aperçu partiel · sans note courte'):'À vérifier · aucune action dans ces positions';
  lines.push('| '+clean(p.id)+' | '+clean(p.desc)+' | '+clean(proof)+' | '+status+' |');
 }
 lines.push('');
}
lines.splice(2,0,'Échantillon obtenu · '+rows.length+' Warframes, '+rows.reduce((n,r)=>n+r.powers.length,0)+' pouvoirs, '+seen+' aperçus observés, '+notes+' notes courtes, '+random+' avertissements de hasard, '+regression+' preuves par tests existants, '+missing+' pouvoirs sans preuve. Les compteurs décrivent ces seules positions.','');
process.stdout.write(lines.join('\n').trimEnd()+'\n');
