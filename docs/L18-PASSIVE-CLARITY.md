# L18 — Audit des 67 passifs (Alpha 0.18 préparatoire)

Socle `40d2e0459fd50faf9787815630d77d214862cff8` (0.17 finale + H31–H33). Revue des 67 libellés actifs, du corpus H32, des déclencheurs moteur (`engine.mjs`, `terrain.mjs`, actions wave5/7/8/10/11) et du roster 0.12. **28 descriptions clarifiées, 36 conservées, 3 HOLD d’arbitrage.** Ce n’est pas une preuve exhaustive des interactions.

La seule modification produit porte sur `FRAMES[id].desc` ; aucun pouvoir, formation, application d’effet, compteur, IA, protocole ni RNG modifiés. Les sources historiques H31/H32, qui décrivent leurs versions respectives, restent intactes. Les descriptions H33 de Dante/Wisp sont conservées.

## Inventaire

| Warframe | Décision, motif |
| --- | --- |
| mag | RECT. Seuil ≥2, jetons exclus ; le pion conserve les captures (terrain:pinnedPawn). |
| volt | Conservé. Une traversée de pion allié au maximum, sans capture (terrain:ray). |
| excalibur | Conservé. Parade du preneur non royal au prochain tour adverse ; H32. Les exclusions des invocations viennent des règles transversales. |
| ember | RECT. Une Flamme par Immolation distincte, allié/ennemi ; trois distinctes donnent une Boule de feu bonus. |
| frost | Conservé. Glace sans glissade, murs toujours bloquants. |
| dagath | RECT. Source de la riposte : le preneur non royal du Cavalier, à son prochain tour. |
| loki | RECT. Protection anti-pions uniquement des pièces Loki non royales sur a/h. |
| rhino | RECT. C’est la Tour qui réalise la capture ; seuls les pions ennemis orthogonalement voisins de l’arrivée sont immobilisés. |
| nova | RECT. La sanction concerne le preneur ennemi non royal et la capture d’une pièce Nova hors pion/invocation/Golem. |
| nekros | RECT. Ce sont les captures effectuées par Nekros ; réduction de la disponibilité puis du CD, tant qu’il reste une charge. |
| limbo | Conservé. Plan commun pour capturer, rayons hors Faille traversent les pièces de Faille. |
| saryn | RECT. Case d’arrivée de tes captures, pas case du pion pris en passant ; Sol béni adverse exclu. |
| vauban | Conservé. Immunité aux déplacements forcés adverses, formation échangée. |
| nidus | RECT. Mutation sur rangée 6 côté Blanc ou 3 côté Noir, coup classique uniquement. |
| equinox | Conservé. Jour a–d immunité aux états d’immobilisation gérés par ce passif ; Nuit e–h déplacements forcés. Les obstacles physiques restent indépendants. |
| mirage | RECT. Coordonnées des clones miroir et suivi dans la direction de la Dame. |
| khora | Conservé. Retour une fois après 3 tours personnels, case adjacente légale ; report si bloqué explicitement. |
| atlas | RECT. Première capture effectuée par chaque Golem, pas capture subie. |
| xaku | HOLD. « sauf si elle donne échec » est ambigu ; le moteur teste si la mineure ciblée donne déjà échec au Roi du preneur, pas si le coup projeté donnerait échec à l’autre Roi. Deux positions reproductibles dans QA. |
| protea | Conservé. 3 pouvoirs payants ; mineure/intermédiaire gratuite en charge, CD conservé, majeure ne consomme pas le bonus. |
| ivara | Conservé. Diagonale arrière des pions dans moitié adverse. |
| wisp | Conservé H33. Sortie de cage vers case hors cage ; pièges à l’arrivée. |
| mesa | Conservé. Fou resté immobile lors du dernier tour ; capture orthogonale adjacente. |
| gauss | Conservé. Distance de Chebyshev ≥3 sur déplacement classique réel ; CD baisse sans modifier T. |
| wukong | Conservé. Retour d’un Jumeau une fois, si case adjacente libre et légale ; preneur occupe la case. |
| ash | Conservé. Menace échantillonnée au début du tour ennemi, sanction si immobile. |
| trinity | Conservé. Pions adjacents au Roi, immobilisations ordinaires et déplacements causés par l’adversaire. |
| valkyr | Conservé. Cavalier/Fou qui vient de capturer ignore immobilisation et interdiction de capture pendant la période décrite. |
| oberon | HOLD. Le texte promet purge des malus sans exception ; liste moteur ciblée. Radiation nouvellement introduite reste malgré purge de Silence. Ne pas décider seul le périmètre de la purge. |
| sevagoth | Conservé. Captures effectives non-pion, quelle que soit l’allégeance, hors invocations ; max 4 Âmes. |
| dante | Conservé H33. Captures par ses pions, deux Pages par restitution, tie-break clair. |
| titania | Conservé. Fous franchissant un pion allié sans capture. |
| kullervo | Conservé. Capture classique de non-pion par Cavalier/Fou ; CD -1, T inchangé. |
| zephyr | Conservé. Couture a/h pour les pièces, contrôle inclus, roque classique. |
| banshee | RECT. Ciblage direct du Fou/de la Dame eux-mêmes ou un voisin parmi 8 ; taxe +1 une seule fois. |
| harrow | Conservé. Capture classique d’un immobilisé par un allié non royal, protection contre pions/mineures. |
| lavos | Conservé. Capture classique non-pion : baisse CD sans avancer T. |
| gara | Conservé. Mur détruit/expiré, voisins orthogonaux ennemis non royaux interdits de capture. |
| nezha | Conservé. Immunité feu et double pas initial pose le feu sur passage libre de terrain. |
| baruuk | Conservé. Retenue 4, perte d’allié effectif et coûts de capacité, min 0. |
| styanax | Conservé. Pion voisin orthogonal d’un autre pion allié, immunité déplacement forcé adverse. |
| nyx | Conservé. Ennemi non royal réellement déplacé par un pouvoir ne capture pas à son prochain tour. |
| garuda | RECT. Perte d’un allié hors pion/invocation par capture classique adverse, pas ta propre capture ennemie. |
| hildryn | RECT. Traversée de la frontière depuis ta moitié, une seule fois ; un mouvement déjà dans la moitié adverse ne suffit pas. |
| revenant | Conservé. Capture sur les deux premières rangées de son camp, immobilisation du preneur non royal. |
| inaros | Conservé. Tours/Dame ignorent réductions de portée et interdictions de capture. |
| follie | RECT. Retour de charge sur capture classique d’un non-pion marqué de ton Encre, pas celle adverse. |
| siriusorion | RECT. Restriction des coups classiques limitée au frère inactif ; autres pièces jouables. Pouvoir coloré change frère actif et ajoute une étoile ; pas autonome sous réserve. |
| grendel | RECT. Ventre non vide dès une proie : la protection s’applique sans attendre deux proies. |
| koumei | RECT. Dés de six faces par pouvoir validé, défi Omikuji temporaire / Décrets uniques permanents ; aucun engagement de seed en ligne. |
| cyte09 | Conservé. Capture classique à distance de Chebyshev ≥3, CD baisse sans avancer T. |
| chroma | Conservé. Perte classique Tour/Dame, remise à disponibilité dans la limite de T, limitation de portée du preneur non royal. |
| gyre | RECT. Fou/Cavalier allié qui capture ; voisin de la case capturée, priorité N/S/E/O. |
| voruna | Conservé. Cavaliers, cible isolée dans son voisinage de 8 cases ; protections non absolues, hors Faille. |
| caliban | RECT. Type du preneur non royal sur capture classique d’un allié, une seule adaptation active. |
| yareli | Conservé. Première capture classique de Méruline interceptée, elle devient Cavalier sur place. |
| jade | Conservé. Séraphin et chants ; Grâce protège ses pions adjacents orthogonaux, Fureur mineures adjacentes. |
| oraxia | Conservé. Tisseuses sur a/h, protection contre capture à distance >2. |
| uriel | RECT. Capture réalisée par Démon ou cible marquée par Uriel, jamais simple perte d’un Démon. |
| brysko | RECT. Capture classique adverse hors pion, Laika sur plateau avant capture (elle-même comprise), annule CD dans la limite de T. Retour reporté faute de case. |
| narin | RECT. Neote +1 si touche, absorption +1, Hakchum non chargé +1/cible ; chargé (≥3) vide entièrement, y compris si nouvelles touches. |
| citrine | RECT. Capture classique sur cible dans rayon 2 du Prisme ou portant ton Cristal. Protection à partir de deux Éclats, rayon 1 autour du Prisme. |
| hydroid | RECT. Arrivée ennemie sur tes Inondations, perte des protections et portée diminuée pour non-Cavaliers ; immunité Hydroid. |
| octavia | HOLD. « purge les malus » ne signifie pas tous : liste moteur exclut notamment Lanterne, Faille et Pétrification; la partie Silence est bien purgée. Arbitrage périmètre attendu. |
| qorvex | RECT. Ennemi non royal termine adjacent à ton Pilier ; Radiation contourne les protections ordinaires durant l’effet sans les supprimer. |
| temple | RECT. Coup classique à ton précédent tour personnel ; Sync réduit seulement CD du pouvoir lancé, +1 Lizzie. |
| nokko | RECT. Capture classique, retour une fois et consommation du champignon actif le plus proche si légal. |

## Preuves

`node --test qa/l18-passive-clarity.test.mjs` : 28 tests de lisibilité, comportant des positions de référence et actions via les API du moteur, plus 3 tests de caractérisation HOLD séparés. RED avant rédaction : 22/22 puis 6/6 assertions de libellé échouent alors que les comportements attendus passent ; GREEN : 31/31. Les états synthétiques déjà présents servent à isoler une condition, pas à inventer une règle.

Les HOLD ne modifient ni règles ni libellés. Pour Xaku, rendre la phrase exacte exige décider si l’exception voulue concerne le Roi du preneur déjà en échec ou l’échec projeté à l’adversaire. Pour Oberon/Octavia, décider de la liste canonique des malus à purger, dont les effets ajoutés ultérieurement.

Narin : cohérent avec l'arbitrage ALPHA-11 et le registre du pouvoir. La jauge chargée est remise à zéro même lorsque Hakchum touche de nouvelles pièces ; ne pas transformer cette remise à zéro en +1 par cible.
