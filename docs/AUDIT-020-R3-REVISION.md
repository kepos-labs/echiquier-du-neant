# Révision 0.14.6 — troisième audit 0.20

Base gelée : `170b2d93b8dd59c17e448d2534fafd4e3791afed` (0.20.0 / moteur 0.14.5 / codec 1). Règles modifiées : nouvelle révision moteur **0.14.6**, préservation du codec/protocole 1. Pas de modification serveur/stockage ni de déploiement dans ce lot.

## Archive authentique 0.14.5

`qa/fixtures/engine-0145-audit020-round3.json` provient d’un vrai moteur 0.14.5 sur l’arbre propre exact, exécuté avant modification ; générateur reproductible `node qa/generate-engine-0145-fixture.mjs CHEMIN_BASE_PROPRE CHEMIN_SORTIE`. SHA-256 UTF-8 : `f83e3d48858fd4add734d3cbe892e5b0ffe86eb52d4fd080573d5b2fdffeb19c`.

Cinq intentions, depuis formation initiale Loki/Nova, rapide : `a2a3`, Trou de ver `e3→f5`, `e2e3` (pion blanc rejoint f5), `a7a6`, Transposition `f5↔b2`. L’ancien moteur envoie le pion b2 sur e3 au lieu de f5. Snapshot initial, intermédiaire et final, chaque intention et empreinte, replay IA et export complet authentiques. Vérifiés par le moteur source avant gel. Aucun fichier privé réel.

`qa/audit-020-engine-revision-0146.test.mjs` verrouille l’archive et exige rejet de tout ancien snapshot/journal/replay avant exécution sous nouvelle révision ; rejet du simple réétiquetage ; export historique intact ; aucun écrasement du stockage ou profil. Les cinq intentions sont rejouées et enregistrées à neuf sous 0.14.6 : pion e2 en b2, pion b2 en f5, e3 vide ; IA et journal privés déterministes, export mixte conservant les deux générations. RED attendu sans la correction Loki ; PASS avec le seul correctif P3A appliqué temporairement, puis ce worktree a été restauré et ne contient aucun correctif agent. Les archives 0.14.0/1/2/3/4 précédentes restent inchangées ; leurs tests actuels attendent 0.14.6.

## Garde de portée source, à finaliser après revue et intégration des correctifs

`qa/l18-normalisation.test.mjs` inverse désormais les hunks R3 **avant** les hunks des audits R2/R1 et les exceptions anciennes. Il vérifie systématiquement que les 22 sources `engine`, `terrain`, `wave*-actions`, `wave*-frames` reviennent exactement aux hashes gelés de 0.14.5. Le JSON de ce commit contient les 22 hashes de base et aucun hunk, ce qui convient à ce lot révision seulement ; les correctifs agents doivent ensuite être enregistrés explicitement après revue indépendante.

Une fois les corrections choisies et commitées dans le nouvel arbre intégré, exécuter depuis cet arbre :

```powershell
node qa/generate-audit-020-r3-scope.mjs HEAD qa/fixtures/audit-020-round3-mechanics-scope.json
node --test qa/l18-normalisation.test.mjs
node qa/audit-020-engine-revision-0146.test.mjs
```

Le générateur accepte un **commit explicite revu**, descend de 170b2d9, compare uniquement les 22 sources de règles à la base, normalise uniquement CRLF et cache 19/20 vers 17 comme auparavant, retient les hunks exacts avec contexte, exige une seule occurrence de chaque texte nouveau et la reconstruction intégrale du source gelé. Inspecter le JSON résultant, puis le commiter ; ne pas le générer à l'aveugle pour faire passer un échec non expliqué. Test du générateur sur commit indépendant Loki `6763a0c` : 1 fichier, 1 hunk, 22 empreintes ; garde historique 4/4 PASS après application temporaire de ce seul fix. Les deux JSON audit antérieurs n’ont pas été modifiés.

## Recette de lot

- `qa/engine-revision.test.mjs`, `qa/l20-engine-revision-0143.test.mjs`, `qa/audit-020-engine-revision-0144.test.mjs`, `qa/audit-020-engine-revision-0145.test.mjs`: PASS sous 0.14.6 ; ancien stockage et export intacts, nouveau salon synthétique protocole 1.
- `qa/audit-020-engine-revision-0146.test.mjs` : PASS sur correction Loki seule (aucun agent modifié), RED local explicite sans cette correction ; le diagnostic de rejet initial passait déjà avant l'assertion de comportement.
- `qa/l18-normalisation.test.mjs`: 4/4, sur base R2 et de nouveau avec hunk Loki exact.
- À l'intégration : ajouter `node qa/audit-020-engine-revision-0146.test.mjs` à la commande `test:audit-020` du package, puis lancer recette globale après revue et génération scope final. Pas de modification concurrente du package dans ce lot.
