# Échiquier du Néant 0.30 — laboratoire local

Le laboratoire reprend la version publique 0.22 et le Conclave 0.23, puis assemble la file 1v1 non classée, le Conclave IV et la recette de progression facultative dans un dossier de test distinct. La racine publique du dépôt continue de servir la version de référence. Les nouveaux fichiers de source sont sous `labs/alpha-030/source`.

## Essayer le laboratoire

Avec Node.js 24, Git et `tar`, depuis ce clone Git :

```powershell
node labs/alpha-030/materialize.mjs ../echiquier-030-recette
cd ../echiquier-030-recette
node tools/run-030-local.mjs
```

L’assemblage lit la base et le laboratoire du commit courant dans Git. Il crée un dossier neuf. Le lanceur ouvre deux ports de loopback, un pour la file 1v1 et un pour le Conclave IV. Deux profils indépendants permettent de confirmer la file, de rejoindre le salon et de tester la reprise du siège. Pour le Conclave IV, la variante réseau locale Starters est limitée à Mag, Volt et Excalibur. Les recettes comptes utilisent des profils et données synthétiques sur loopback.

## Vérifier

```powershell
npm.cmd ci --prefix server/accounts --offline --ignore-scripts --no-audit --no-fund
npm.cmd test
npm.cmd run test:unranked-lab
npm.cmd run test:unranked-browser
npm.cmd run test:024
npm.cmd run test:024-browser
npm.cmd run test:progression-receipt-browser
npm.cmd run test:025
npm.cmd run test:025-browser
npm.cmd run test:025-roster-gate
npm.cmd run test:four-lobby-browser
node tools/four-local-admission-smoke.mjs four-lab-result.json
node qa/replay-lab-browser.test.mjs
node qa/mobile-hud-browser.test.mjs
```

Chrome peut être sélectionné via `CHROME_PATH`. La commande d’installation hors ligne utilise le cache npm déjà préparé de la machine de recette. Les exemples de configuration de déploiement et les données de recette privées restent hors du paquet de source. Les illustrations nécessaires au jeu proviennent de la base Git existante.

La publication et les chemins WAN, OAuth et DNS restent soumis à validation séparée. Les inscriptions réelles et tout élargissement des admissions réseau restent fermés.
