# Audit alpha 0.20 R4 — arbitrage Profanation

Base `374c484`. Décision collégiale : Profanation récompense une capture effective d'un adversaire hors pion, invocation, Golem, Ombre et Venari ; une pièce sauvée ne réduit ni le déblocage, ni le CD. La perte effective ultérieure de l'identité sauvée donne une seule réduction. Les autres passifs ne sont pas modifiés.

## Implémentation

`engine.mjs` utilise pour Profanation le prédicat `actual` de la boucle commune de captures (qui sert déjà notamment à Lavos et aux remboursements de Citrine/Nokko). Pas de garde supplémentaire `desc.kind==='normal'` : on préserve le contrat de capture antérieur pour tout descripteur admissible. L'horloge, ses bornes et l'absence de charge rendue restent inchangées. Le texte courant de la fiche Nekros est explicite sur capture effective, exclusions et Décomposition/Immortel.

## Tests RED/GREEN

`node --test qa/audit-020-r4-nekros.test.mjs` : **63/63** (RED 17 échecs exacts : 8 restaurations, 8 exclusions Ombre/Venari et 1 texte). Captures canoniques, identité, cimetière, horloge du déblocage (13), horloge CD (6), stock et rejeux déterministes sont vérifiés.

- Nokko dans les deux camps : un vrai Bonnet de l'Aube est lancé à c6/c3, capture d4–d6 miroir, sauvetage sur champignon sans entrée au cimetière ni réduction ; la deuxième prise sur la même identité est réelle et réduit de 1. Deux configurations d'horloge par camp.
- Wukong dans les deux camps : Jumeau typé sur d6/d3 dans la fixture, Immortel de retour près du Roi, sauvegarde de la même identité puis capture par Fou sur sa case restaurée, une seule réduction. Les cases de retour sont volontairement différentes selon l'ordre canonique absolu des coordonnées, pas une hypothèse de miroir strict. Deux configurations d'horloge par camp.
- 12 types par camp et horloge : pions, Cavalier, Fou, Tour, Dame, Conculyste, Clone, Golem, Ombre Nekros, Ombre Sevagoth, Venari, capture absorbée par bouclier. Les pièces éligibles effectivement perdues (y compris Conculyste) réduisent de 1 ; aucun autre type ne le fait. Les fixtures d'unités spéciales et d'horloges sont synthétiques, vérifiées par codec ; aucune prétention à une partie depuis la formation standard.
- Zéro charge n'autorise aucun remboursement ni changement des deux horloges ; réduction plafonnée au début du prochain tour personnel. Texte vérifié. Chaque trajectoire valide est sérialisée et rejouée sous le moteur courant.

293/293 sous-tests Node de régressions (wave2/wave3/special/wave12, Destin 0.19, lots R3 P3B/P4A/P4B, full-roster-interactions). Version moteur, garde d'empreinte, archive historique et package à intégrer par le responsable du candidat R4. Pas de live.
