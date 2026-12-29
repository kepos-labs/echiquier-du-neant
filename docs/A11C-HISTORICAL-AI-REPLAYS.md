# A11-C — Compatibilité des journaux IA historiques

Base : `1f6da29`. Aucun changement de révision moteur, de moteur, de codec, de vérificateur CLI, de profil ni de données réelles.

## Stockage distinct du rejeu

Le journal local valide désormais la **représentation** de la collection et de chaque match, séparément de la compatibilité de son triplet `(engineVersion, codecVersion, schemaVersion)`. Une autre version reste lisible lorsque son enveloppe est du même format fermé, avec champs attendus, identifiants, horodatages, types d'actions, descripteur initial et résultat structurellement valides. Une version différente n'autorise aucun nouveau champ arbitraire ni donnée interdite. Aucun catalogue d'identifiants du moteur courant n'est consulté pour décider de conserver une entrée historique. Les formats inconnus dont la représentation diffère, les entrées nulles/malformées, doublons et champs privés restent refusés sans écrasement du stockage brut. Une autre version du conteneur de stockage est acceptée seulement avec exactement la même enveloppe validée et son numéro est conservé dans les écritures/suppressions partielles ; aucune migration implicite.

- L'interface affiche les révisions d'une entrée incompatible et « Version incompatible … exportable, non rejouée ». Elle emploie les identifiants de Warframes d'origine, et marque le statut comme déclaré. Le bouton Vérifier est désactivé ; le vérificateur indépendant garde son contrôle `UNSUPPORTED_VERSION`, avec zéro action vérifiée.
- Export JSON individuel et global toujours manuel et local ; les valeurs des matchs historiques et leurs empreintes sont conservées exactement, sans renommer ni recalculer leur version. La `engineVersion` de l'enveloppe d'un bundle identifie l'exporteur courant ; chaque entrée conserve son propre triplet. Un bundle hétérogène n'est pas annoncé vérifié : seuls les matchs compatibles peuvent être rejoués, avec détail par entrée.
- Les matchs incompatibles sont supprimables explicitement ; une nouvelle partie CPU peut coexister avec ces archives. Une collision d'identifiant d'une nouvelle partie avec un historique incompatible refuse l'écriture au lieu de remplacer l'historique.
- Rétention existante inchangée : au plus 20 matchs/512 Kio, éviction des plus anciens selon l'ordre existant, quel que soit leur triplet ; aucun effacement supplémentaire à cause d'un changement de version. Exporter les matchs à conserver à long terme avant que cette fenêtre ne soit saturée.

## Re-vérifier un export historique

1. Exporter **le match individuel**, sans modifier son JSON.
2. Retrouver dans Git le **commit exact** qui a enregistré le match (révision moteur/codec/schéma concordante ; une chaîne de version identique ne garantit pas à elle seule un code identique). Dans une copie ou un worktree détaché, utiliser le code de ce commit, pas la production ni le navigateur du joueur.
3. Depuis ce checkout, exécuter `node tools/verify-ai-replay.mjs <chemin-vers-match-exporté.json>`. Le résultat n'est valable que pour ce moteur exact et reste une vérification par rejeu dans le même moteur, pas une preuve indépendante de légalité. Une absence de code exact ou version inconnue doit rester « non vérifié » ; ne jamais corriger les empreintes, la FEN, les actions ou les numéros de version pour forcer un verdict vert.

## Validation

`node qa/ai-replay.test.mjs` (également inclus dans `npm test`) : RED/GREEN lectures d'anciennes révisions, versions codec/schéma inconnues de forme identique, export mixte, garde de vérification, écriture d'un nouveau match, collision, rétention, suppression, conteneur versionné préservé, corruption/PII refusées et données originales intactes. `node qa/ai-replay-browser.test.mjs` : Chrome headless local et profil éphémère, label explicite, vérification inactive, export historique via Blob capturé sans télécharger de fichier réel, actualisation du journal avec une nouvelle partie CPU, vérification de la nouvelle partie, suppression explicite de l'ancienne. Aucun réseau hors serveur de test loopback ni modification de données réelles.
