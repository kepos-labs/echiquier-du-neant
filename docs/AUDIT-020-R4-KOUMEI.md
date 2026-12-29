# R4 Koumei — règle confirmée

Vote collégial : Béni si somme ≥ 14 ou au moins deux 6, priorité Béni. Aucun changement de code moteur, d'aléa, de texte ni de journal.

La fausse alerte « somme =14 » du rapport R3 est liée au rendu du terminal PowerShell : le passif et la description de Kumihimo contiennent réellement le caractère Unicode U+2265 (≥), confirmé par codePointAt(0) au runtime. Aucun correctif de libellé nécessaire. Le code describeRoll est déjà conforme.

Oracle indépendant : énumération des 12 triplets triés bénis (166, 266, 356, 366, 446, 455, 456, 466, 555, 556, 566, 666), puis les 216 triplets ordonnés. Résultat :
- 56 ralentissements (somme 3–8) ;
- 122 stases (9–13, après priorité Béni) ;
- 38 barrages bénis (dont 3 permutations de 166) ;
- 16 mauvais présages (+1 CD, tous parmi les 56 ralentissements).

Chaque issue est vérifiée dans V1 et V2, V2 avec les deux sièges, sans mutation du tape ni alias de la copie des dés. Cas limites 111, 116, 126, 445, 166, 356, 555, 556, 666 joués réellement en local et V2 des deux camps : mode du fil, CD, compteur, dés engagés, refus invalide sans consommation, projection/journal rejoués, indépendance du jet futur, aucune donnée secrète exposée. Les 18 scénarios réels et deux oracles sont verts.

Commande : node --test qa/audit-020-r4-koumei-oracle.test.mjs. Tests de Koumei privés préexistants restent applicables aux autres pouvoirs et aux quatre défis. Ce lot ne prétend pas échantillonner le caractère uniforme du générateur de nombres aléatoires.
