# Académie 0.21 — contre-audit d'équivalences P1/P2 + P5

Base `e26d62d`, lecture des 85 exercices P1/P2 et des 31 exercices P5. Une exploration exhaustive de 1 902 autres intentions légales de même mode/pouvoir a donné 29 validations, toutes avec l'effet visé (rangée de Tornades, colonne Dernier rempart, ordre inverse Plein Air/Nourrir, interception par Mine de Vitesse quel que soit le choix au-delà d'e3). Aucun faux succès mécanique confirmé.

En revanche, la comparaison indépendante d'états complets hors journal/ancre a identifié des inversions de sélection inutilement refusées : Polarisation, Écrasement, Pacte, Carreaux, et les 3 exercices Kumihimo. Les validateurs acceptent maintenant les deux sens lorsqu'ils conduisent à l'effet attendu ; les indices le précisent. Aveuglement Excalibur garde d4 comme source obligatoire, car choisir directement le pion d5 masque la leçon « même sans ligne dégagée ». Bunraku garde d4 comme centre, car cet objectif est géométriquement explicite. Aucun changement de règle du moteur.

Clash de Sirius/Orion vérifie désormais les identités finales d3 (`w:d5`, Sirius) et e5 (`w:d3`, Orion) plutôt que seulement la présence des deux frères. Le retour pédagogique explique le pas autonome après échange. La note P5 affiche T, charge et CD exacts depuis FRAMES, et le texte Glouton indique la présence d'au moins une proie plutôt qu'un Ventre « rempli ».

`qa/academy-equivalence.test.mjs`: 9 RED / 1 témoin vert sur base, puis 10/10 GREEN (7 inversions comparées par égalité mécanique complète, témoin Excalibur, sensibilité de l'oracle Clash, note P5). Récette ciblée agrégée `node --test qa/academy-equivalence.test.mjs qa/academy-p12.test.mjs qa/academy-p5.test.mjs` : 141/141 GREEN. Pas de publication ni de modification partagée du contrôleur.
