# A11-D — normalisation conservatrice de la prise en passant dans la répétition

Candidat local issu du commit `1f6da29`, indépendant d'A11-B. Aucun changement de FEN jouable, de droit à la prise en passant, de définition de pouvoirs ou d'action. Les scénarios sont synthétiques. Aucun changement de version ou déploiement.

## Contre-exemple et approche

Le moteur distinguait les clés de répétition par `fen({forceEnpassantSquare:true})`, y compris un droit en passant totalement inerte (aucun pion ne peut l'utiliser). Excalibur vs Excalibur en Test rapide : `e2-e4`, puis deux cycles des Cavaliers g8-f6 / g1-f3 / f6-g8 / f3-g1. La position et tous les coups/pouvoirs disponibles se répètent trois fois ; la première portait `e3`, les deux suivantes `-`. Avant patch : compteur 2, pas de nulle.

Remplacer la clé brute par `chess.fen()` n'est pas valide pour les variantes : Zephyr peut traverser la couture a/h (après `h7-h5`, `a5xh6 e.p.` est légal mais chess.js omet `h6`). Inversement, le feu de Nezha peut bloquer `d6`, même si chess.js déclare la prise en passant possible. Le gel et la sécurité du Roi peuvent aussi changer le résultat. Un générateur pseudo-légal seul ne suffit pas lorsqu'une prise ouvrirait l'échec sur son Roi.

La variante ajoute un second piège **effectivement reproductible**. Chroma vs Excalibur, FEN `4k3/3p4/8/8/4P3/8/8/4K3 w - - 0 1`, rapide : épines `thorns e4` ; Noir `d7-d5` ; Blanc n'a alors aucune prise en passant possible. Le pion Blanc est menacé par d5, donc `thornstep e4-e5` gratuit est légal. La FEN conserve d6, le tour reste blanc ; `e5xd6 e.p.` devient légal. Une normalisation fondée uniquement sur la liste des prises immédiatement disponibles serait donc incorrecte.

Le candidat conserve une solution volontairement prudente :

- Pas de case cible en passant : retour immédiat de `-`, sans nouveau travail.
- Case active avec possibilité d'action gratuite en temps signalée par `availableSpells` / `info(...).bonus`, non verrouillée et non désactivée : conserver la case brute. Il n'est pas nécessaire de générer toutes les branches de bonus ; même un bonus finalement illégal entraîne une conservation prudente, et donc éventuellement une répétition manquée, jamais une fusion forcée par ce raccourci.
- Sinon : inverser la géométrie des diagonales avant du pion avec `moveAt` pour obtenir les deux seules origines possibles (couture incluse), vérifier qu'elles portent un pion du camp actif, puis interroger `normalMoves(g,from)` pour les seules origines candidates. Conserver la cible si une action effectivement légale porte `flags` en passant (`e`), sinon remplacer par `-` dans la **clé** seulement.

La chaîne `normalMoves(g,from)` → `terrainPseudoMoves` → `normalAction` → `makeAction` → simulation `Chess`, terrain et effets, ne rappelle ni `outcome`, ni `record`, ni `positionKey`. Le filtre `from` borne les simulations à deux pions. Un bonus en temps peut changer les droits pendant le même tour ; une capacité Protea gratuite en charge seulement consomme le tour et n'est pas une action gratuite en temps. Inspection des producteurs actuels : les seuls `bonus:true` dans les actions spécialisées correspondent à Orbe (Nova), Rappels (Protea/Wisp), Ballons (Follie), Pas d'épines (Chroma), et la Boule bonus Ember utilise directement `info.bonus`. Toute future action gratuite doit être exposée par cette même métadonnée.

**Limite volontaire :** cette approche corrige l'EP inerte démontrée et évite les faux rapprochements dus aux bonus, mais n'est pas une preuve de répétition complète pour toutes les variantes. Dans une position avec bonus signalé mais ne pouvant jamais rendre l'EP effective, elle peut conserver une distinction sans effet. Une normalisation exhaustive supposerait une recherche potentiellement combinatoire des chaînes de bonus ; elle n'est pas souhaitée dans le calcul récurrent de la clé. Préserver une distinction prudente est préférable à une fausse nulle.

## Tests et coût

Le test de régression `qa/ep-repetition.test.mjs` a d'abord échoué (`e3` au lieu de `-` dans la clé). Il passe après le correctif : troisième position équivalente, arrêt terminal et rejeu par codec ; EP réelle classique et Zephyr deux couleurs ; échec découvert et feu Nezha bloquant ; exception de traversée Ember ; Chroma de chaque couleur avant/après vrai bonus puis capture réelle et replay déterministe. Chaque vérification de clé contrôle l'absence de mutation du snapshot. Les contrôles existants de bonus Chroma/Nova qui conservent ou suppriment la véritable EP, et le reste de `npm test`, sont conservés.

Mesure exploratoire locale, Node 24.20, états synthétiques, aucune donnée joueur : 20 appels d'échauffement par variante, trois séries alternées de 120 calculs de clé, médiane des moyennes (ms/appel). Comparaison avec la clé non modifiée d'A11-B (seul son verdict Khora diffère) :

| Cas | Ancien | Candidat |
|---|---:|---:|
| Sans EP, formation standard | 0,0250 | 0,0250 |
| EP inerte, aucun pion | 0,0288 | 0,0364 |
| Zephyr, EP réelle | 0,0051 | 0,1672 |
| Nezha, deux pions candidats bloqués | 0,0070 | 0,1835 |
| Chroma, droit latent à un bonus | 0,0058 | 0,0093 |

Ces chiffres donnent seulement un ordre de grandeur sur ce PC, pas une borne de latence ou un benchmark de toutes les Warframes. Aucun seuil chronométrique fragile dans les tests. Le nombre de simulations est borné par conception, et le chemin sans EP n'en ajoute aucune.

## HOLD production / compatibilité des journaux

Le moteur modifie uniquement le calcul de `positionKey`, utilisé dans `seen` puis dans le hash canonique et le rejeu privé/IA. Cela peut modifier un verdict terminal et une empreinte même lorsque la FEN jouable est identique. Un ancien snapshot dont la clé courante mentionne une EP désormais inerte peut être rejeté par le codec (`Missing current repetition key`) ; un snapshot sans EP peut se décoder alors que ses anciennes entrées `seen` resteraient comptées selon la convention précédente. Les deux cas ont été reproduits sur des snapshots de fixture encodés par le moteur ancien : après e2-e4, le nouveau décodeur rejette avec `Missing current repetition key`. Après un cycle des Cavaliers, il accepte le snapshot mais le compteur normalisé vaut 1 au lieu de 2 et l'ancienne clé `e3` subsiste dans `seen`. **Ne pas mélanger ces versions.**

Il faut une décision explicite de révision moteur et de politique de coexistence avec les journaux antérieurs, qui restent exportables mais vérifiables avec leur moteur de référence. Les parties actives doivent rester sur leur ancienne sémantique ou être drainées avant bascule. Ne pas réécrire leurs anciens `seen`, leurs verdicts ou leurs hashes et ne pas changer silencieusement les versions persistées. Version/codec volontairement inchangés dans ce candidat isolé ; aucune publication.
