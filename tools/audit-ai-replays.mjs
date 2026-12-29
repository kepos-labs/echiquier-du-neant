#!/usr/bin/env node
// Pure offline batch auditor CLI for explicitly exported local AI match replay JSON files.
// Never scans browser profiles, browser storage, or user directories. Zero network calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  AUDIT_CATEGORIES,
  DEFAULT_AUDIT_LIMITS,
  DEFAULT_SYNTHETIC_LIMITS,
  auditAiReplayBatch,
  auditJsonInputs,
  generateSyntheticAiReplayBundle
} from './ai-replay-audit-lib.mjs';

function printUsage(){
  console.error([
    'Usage:',
    '  node tools/audit-ai-replays.mjs <fichier-ou-dossier.json> [autres...] [--json] [--out <rapport.json>] [--max-files N] [--max-matches N]',
    '  node tools/audit-ai-replays.mjs --synthetic [--seed N] [--matches N] [--max-actions N] [--cpu-policy hybrid|full] [--export-bundle <bundle.json>] [--json] [--out <rapport.json>]',
    '',
    'Notes:',
    '  - Entrees JSON locales explicites uniquement (aucun scan de profil/stockage navigateur, aucun reseau).',
    '  - Sorties exclusives : ne remplace jamais un fichier existant ; rapports anonymises et sans positions.',
    '  - Exit 0: aucune anomalie detectee ; Exit 1: divergence/defaut/corrompu/incompatible ; Exit 2: erreur d usage.'
  ].join('\n'));
}

function parseIntArg(flag,val){
  if(val===undefined||!/^\d+$/.test(val)){
    throw new Error(`Argument numerique invalide pour ${flag}: ${val}`);
  }
  const n=Number(val);
  if(!Number.isSafeInteger(n))throw new Error(`Entier hors limites pour ${flag}: ${val}`);
  return n;
}

function parseArgs(argv){
  const opts={
    inputs:[],
    synthetic:false,
    seed:DEFAULT_SYNTHETIC_LIMITS.defaultSeed,
    matches:DEFAULT_SYNTHETIC_LIMITS.defaultMatches,
    maxActions:DEFAULT_SYNTHETIC_LIMITS.defaultMaxActions,
    cpuPolicy:'hybrid',
    exportBundle:null,
    json:false,
    out:null,
    maxFiles:DEFAULT_AUDIT_LIMITS.maxFiles,
    maxMatches:DEFAULT_AUDIT_LIMITS.maxMatches
  };

  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(arg==='--help'||arg==='-h'){
      opts.help=true;
    }else if(arg==='--synthetic'){
      opts.synthetic=true;
    }else if(arg==='--json'){
      opts.json=true;
    }else if(arg==='--seed'){
      opts.seed=parseIntArg(arg,argv[++i]);
    }else if(arg==='--matches'){
      opts.matches=parseIntArg(arg,argv[++i]);
    }else if(arg==='--max-actions'){
      opts.maxActions=parseIntArg(arg,argv[++i]);
    }else if(arg==='--cpu-policy'){
      opts.cpuPolicy=argv[++i];
      if(!['hybrid','full'].includes(opts.cpuPolicy)){
        throw new Error(`Politique CPU invalide pour --cpu-policy : ${opts.cpuPolicy} (hybrid ou full attendu)`);
      }
    }else if(arg==='--max-files'){
      opts.maxFiles=parseIntArg(arg,argv[++i]);
    }else if(arg==='--max-matches'){
      opts.maxMatches=parseIntArg(arg,argv[++i]);
    }else if(arg==='--export-bundle'){
      opts.exportBundle=argv[++i];
      if(!opts.exportBundle)throw new Error('Chemin manquant pour --export-bundle');
    }else if(arg==='--out'){
      opts.out=argv[++i];
      if(!opts.out)throw new Error('Chemin manquant pour --out');
    }else if(arg.startsWith('--')){
      throw new Error(`Option inconnue : ${arg}`);
    }else{
      opts.inputs.push(arg);
    }
  }
  return opts;
}

function formatTextReport(report,modeLabel){
  const c=report.summary.byCategory;
  const cc=report.summary.classicChecks;
  const lines=[
    `=== Audit lots rejeux IA (${modeLabel}) ===`,
    `Portee         : ${report.scope} (moteur ${report.engineVersion})`,
    `Statut global  : ${report.ok?'AUCUNE ANOMALIE DETECTEE':'ANOMALIE(S) DETECTEE(S)'}`,
    `Entrees evaluees : ${report.summary.entriesEvaluated} | Matchs verifies meme-moteur : ${report.summary.sameEngineVerifiedMatches} | Actions auditees : ${report.summary.totalActionsAudited}`,
    `  - OK sans anomalie       : ${c[AUDIT_CATEGORIES.OK_NO_FINDING]}`,
    `  - Divergence verificateur: ${c[AUDIT_CATEGORIES.VERIFIER_DIVERGENCE]}`,
    `  - Defaut regle/invariant : ${c[AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT]}`,
    `  - Lot/entree corrompu(e) : ${c[AUDIT_CATEGORIES.CORRUPT_INPUT]}`,
    `  - Version incompatible   : ${c[AUDIT_CATEGORIES.UNSUPPORTED_VERSION]}`,
    `Controles classiques stricts : applicables=${cc.applicable} (ok=${cc.passed}, echec=${cc.failed}), inconclusifs=${cc.inconclusive}`
  ];

  const codes=Object.entries(report.aggregations.byAnomalyCode);
  if(codes.length>0){
    lines.push('Categorie primaire par code :');
    for(const [code,count] of codes.sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))){
      lines.push(`  - ${code}: ${count}`);
    }
  }

  if(report.minimizedExamples.length>0){
    lines.push(`Reperes de diagnostic anonymises (${report.minimizedExamples.length}) :`);
    for(const ex of report.minimizedExamples){
      lines.push(
        `  - [${ex.category}] ${ex.code} | ref=${ex.sourceFile} | wf=${ex.activeWarframe??(ex.warframes?`${ex.warframes.w}/${ex.warframes.b}`:'n/a')} | action=${ex.spellId??'n/a'} @idx=${ex.actionIndex??'null'} (seq=${ex.seq??'null'}) -> ${ex.message}`
      );
    }
  }

  lines.push(`Avertissement : ${report.epistemicDisclaimer}`);
  return lines.join('\n');
}

async function main(){
  let opts;
  try{
    opts=parseArgs(process.argv.slice(2));
  }catch(e){
    console.error('ERREUR:',e.message);
    printUsage();
    process.exit(2);
  }

  if(opts.help){
    printUsage();
    process.exit(0);
  }

  if(opts.synthetic&&opts.inputs.length>0){
    console.error('ERREUR: Choisir soit --synthetic soit des chemins JSON explicites.');
    printUsage();
    process.exit(2);
  }
  if(!opts.synthetic&&opts.inputs.length===0){
    console.error('ERREUR: Aucun chemin JSON explicite ni --synthetic fourni.');
    printUsage();
    process.exit(2);
  }

  if((opts.exportBundle&&!opts.synthetic)||opts.maxFiles<1||opts.maxFiles>DEFAULT_AUDIT_LIMITS.maxFiles||opts.maxMatches<1||opts.maxMatches>DEFAULT_AUDIT_LIMITS.maxMatches){
    console.error('ERREUR: Options ou limites hors bornes.');process.exit(2);
  }
  if(opts.out&&opts.exportBundle&&path.resolve(opts.out).toLowerCase()===path.resolve(opts.exportBundle).toLowerCase()){
    console.error('ERREUR: Les sorties doivent etre distinctes.');process.exit(2);
  }
  let report;
  let modeLabel;
  try{
    if(opts.synthetic){
      modeLabel=`synthetique seed=${opts.seed} matchs=${opts.matches} maxActions=${opts.maxActions} cpuPolicy=${opts.cpuPolicy}`;
      const bundle=generateSyntheticAiReplayBundle({
        seed:opts.seed,
        matchCount:opts.matches,
        maxActions:opts.maxActions,
        cpuPolicy:opts.cpuPolicy
      });
      report=auditAiReplayBatch(
        bundle.matches.map((match,i)=>({sourceFile:`synthetic:seed=${opts.seed}#match[${i}]`,match})),
        {limits:{maxFiles:opts.maxFiles,maxMatches:opts.maxMatches}}
      );
      if(opts.exportBundle){await fs.writeFile(opts.exportBundle,JSON.stringify(bundle,null,2),{encoding:'utf8',flag:'wx'});}
    }else{
      modeLabel=`lot explicite (${opts.inputs.length} entree(s))`;
      report=await auditJsonInputs(opts.inputs,{
        limits:{maxFiles:opts.maxFiles,maxMatches:opts.maxMatches}
      });
    }
  }catch(e){
    console.error('ERREUR: Audit ou ecriture impossible (verifier les limites et les chemins explicites).');
    process.exit(2);
  }

  if(opts.out){
    try{await fs.writeFile(opts.out,JSON.stringify(report,null,2),{encoding:'utf8',flag:'wx'});}
    catch{console.error('ERREUR: Sortie non creee (fichier existant ou chemin inaccessible).');process.exit(2);}
  }

  if(opts.json){
    console.log(JSON.stringify(report,null,2));
  }else{
    console.log(formatTextReport(report,modeLabel));
  }

  process.exit(report.ok?0:1);
}

main();
