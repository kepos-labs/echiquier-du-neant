# Alpha 0.10 — Quatre nouveaux kits directs

Base : `3c2f88564b8928f53a3b8157bbfd5bace3fc9bcd`, second audit Hermès H11–H14 intégré (20/20 régressions vérifiées localement). Candidat isolé, sans publication.

54 Warframes, 162 capacités principales, cinq paliers : 3 / 14 / 17 / 15 / 5. Les quatre nouvelles formations sont standard. Voir [roster complet](ROSTER-0.10.md).

## Primitives

- **Cyte-09** : chemin de capture spécifique vers une cible repérée (une seule pièce ou paroi physique traversable ; pas de Roi traversé, de Faille, ni de cage ou piège contourné). La carte d'attaques du Roi reste inchangée. Ravitaillement et Instinct de meute de Voruna ignorent la protection non absolue en capture classique ; redirection et esquive distinctes demeurent. Neutralisation élimine les pions/mineures et purge/immobilise les Tours.
- **Chroma** : réinitialisation des CD sur capture d'une pièce lourde, sans réduire T ; Armure d'épines donne une action gratuite conditionnelle à l'état de début de tour et valide les deux Rois. Effigie ignore l'immobilisation pendant deux tours personnels et autorise une traversée alliée sans capture, sans étendre les attaques.
- **Gyre** : premier voisin orthogonal à la capture d'un Fou/Cavalier (N/S/E/O), attraction vers une case sélectionnée, Grâce cathodique et restitution bornée à trois charges, arc déterministe (distance puis orientations cardinales, diagonales) sans reciblage.
- **Voruna** : isolement calculé par les huit voisins avant capture. Crocs/Descente utilisent une sélection en trois étapes (allié, ennemi, destination) ; pas de saut de géométrie royale, ni de promotion ni d'en passant par pouvoir.

## Validation

- Suite ciblée : 452/452, dont 28 nouveaux cas couvrant les 12 pouvoirs et 4 passifs, l'identité des commandes, sécurité royale, obstacles, protections et action gratuite.
- Chrome PC/mobile : 54 options, filtre Anomalies, Repérage, Armure d'épines, Horizon de bobine et sélection triple Crocs de Raksh ; aucune exception JS.
- Matrice : 2 916 appariements ordonnés, 17 496 actions et 10 266 capacités, aucune violation, 0 action bonus. Ne pas considérer cette matrice comme un test d'équilibrage.

## Limites

L'équipe de départ, les délais de déblocage, les charges et CD suivent les spécifications d'Alex. Les interactions rares tardives (au-delà de six demi-coups, retours/expirations combinés) demandent en complément des tests ciblés et de vraies parties. Ne pas publier sans accord.
