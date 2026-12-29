# L18 — Vocabulaire des catégories et exclusions

Base 350c4b9. Relecture de 268 descriptions (67 passifs, 201 pouvoirs). **175 descriptions changées** : 22 passifs et 153 pouvoirs. 93 inchangées. Texte uniquement dans les registres ; aucune modification des critères de cible, des horloges, des métadonnées, des formes ni du moteur.

## Normes d’affichage

- « non royal » et variantes remplacés par « autre que le Roi » ou « (sauf le Roi) », selon la syntaxe. Pour les deux camps, « sauf les Rois » si l'exclusion concerne les deux. « hors Roi/Dame » devient « sauf le Roi et la Dame ». Aucun remplacement d'expressions distinctes (« hors pion », « sans Roi dans la zone », etc.).
- Golem et Ailes rasoirs : « comme le Roi, sans être le Roi / sans le devenir », parce que l'ancienne phrase « Roi non royal » décrivait la géométrie, pas un critère d'exclusion.
- Catégorie de base visible dans l'inspecteur : Pion ; Pièce mineure (Cavalier/Fou) ; Pièce majeure (Tour/Dame) ; Roi. Pour une unité spéciale : son nom reste celui de son type, et la forme de base est explicitement distinguée (« Unité spéciale · forme de base : … Les règles de son type propre s'appliquent. »). La catégorie de base n'est pas un critère de légalité.
- Tous les libellés de catégorie proviennent uniquement du `p.type` existant et du type logique déjà disponible (`pieceKind` en solo, `logicalKind` dans le Conclave). Aucun nouveau champ dans la projection ou les journaux. Aucun tooltip supplémentaire sur toutes les pièces : seuls les inspecteurs affichent la catégorie et les tooltips existants sont reformulés.
- Certains effets incluent un ensemble plus large que les pièces mineures classiques : `minorKind` et ses équivalents englobent aussi le Golem, Venari, l'Ombre, le Conculyste, le Démon et Laika. Le guide indique cette liste uniquement pour les effets mentionnant « unités assimilées » à une pièce mineure. Les exclusions spécifiques, par exemple Artémis qui énumère ses cibles sans Golem ni Ombre, restent prioritaires. Hildryn (passif) et Xaku (esquive) utilisent uniquement les types logiques Cavalier/Fou et ne sont donc pas élargis.
- Cas vérifiés : protection mineure de Trinity/Bénédiction, Dante/Verset final, Harrow/passif, Hildryn/Pillage, Chroma/Armure d'épines, Caliban/Progéniture, Temple/Cri du Ripper et Equinox/Mend (captureAllowed, minorKind) ; cibles Grendel/Festin et Régurgitation, Sirius & Orion/Clash, Caliban/Fusionstrike, Oraxia/Mercy, Brysko/Corebreaker, Narin/Hakchum, Cyte/Neutralize, Voruna/Ulfrun, Temple/Solo et Octavia/passif. Jade/Fureur exclut explicitement les pions dans son prédicat mais accepte les mêmes unités assimilées. Brysko/Laika ne revient que près des types logiques Tour/Dame/Roi (pas de type spécial de forme majeure).

## Compatibilité des replays

Les six chaînes de règle historiques avec l'ancien vocabulaire dans `presentation.mjs` ainsi que le libellé géométrique du Golem demeurent **octet pour octet identiques** : elles font partie des projections et du delta de replay. `readableTacticalText` les transforme exclusivement au rendu (texte, sans mutation). Les deux inspecteurs et panneaux d'effets/infobulles partagent ce petit adaptateur dans le module de catalogue d'affichage déjà servi. Aucun changement de route, protocole, codec canonique ou vérificateur de journal.

## QA (locale)

- Garde `l18-normalisation` : 2/2 (268 descriptions uniques, SHA normalisés du moteur et registres hors description, seule exception Nidus autorisée préexistante, métadonnées intégrales).
- `l18-passive-clarity` : 31/31 ; `l18-power-anomalies` 10/10 ; `l18-aqualames` : PASS (rejeux ancien/nouveau, tamper). Assertions lexicales adaptées uniquement aux nouveaux mots, sans élargir les tests de mécanique.
- Oracle sémantique consultatif : 10 PASS / 34 REVIEW avant et après le remplacement du vocabulaire ; 0 nouvelle anomalie lexicale (comparaison avec l'oracle et les textes de 350c4b9, aucune règle supprimée). Ces REVIEW préexistaient et n'impliquent pas une défaillance mécanique.
- `l18-piece-vocabulary.test.mjs` : 268 textes sans ancienne exclusion ; six formes de base, unité spéciale, critères mineurs existants inchangés, règle de terrain historique inchangée et affichage traduit.
- `l18-piece-vocabulary-browser.test.mjs` : vrai arbitre loopback sur DB temporaire + Chrome isolé, desktop Blanc et mobile Noir ; Pion, Cavalier, Tour, Roi et Conculyste/Méruline avec forme de base explicitée ; aucune commande par inspection, pas de débordement horizontal. Également mode local via preview isolée : mêmes catégories et guide. Aucune exception JS.
- Aucun déploiement, historique réel, document de blind ou GitHub modifié. Ash/Ember sont encore le texte de la base reclassé lexicalement : rejouer ce vocabulaire à l'intégration de leur balance indépendante.
