# L20 — Wukong, Défi mono-cible

Base produit : 29a1bb9. Une activation à la demi-ply p choisit un seul Jumeau et consomme le tour comme avant. Protection `defy` jusqu’à p+4 (exclu) ; à p+2 le Jumeau peut encore capturer, sauf malus indépendant. Le malus propre à Défi est `defySilenceAt=p+4`, exact à cette demi-ply et indépendant de l’ancien champ `silence`. Il interdit les captures via `captureAllowed` mais n’affecte ni les déplacements sans capture ni la carte d’attaque. Une action bonus ne fait pas progresser l’horloge. Les protections et contournements existants (Sonar notamment) ne sont pas modifiés.

Le champ est validé par le codec, inclus dans la répétition (échéance relative ; valeur 0 incluse) et supprimé après son échéance. L’inspecteur signale le malus futur, puis la capture interdite active. Le Bâton de fer est une élimination distante qui ne consulte pas `captureAllowed` dans le moteur antérieur : ce changement ne l’assimile pas à une capture classique. Les effets de purge qui retirent un malus de capture retirent également le malus propre à Défi.

Stockage : Ballons de Follie peut stocker un Jumeau (son type logique est twin, pas q), sans geler les horloges. Si retour bonus anticipé, les deux dates sont préservées, puis le malus se déclenche normalement. Si retour après expiration, aucun malus n’est réactivé. Ventre de Grendel exclut les Jumeaux (minorKind). Le code générique de dégel du Ventre décale néanmoins la nouvelle échéance sur le même référentiel ply que defy, sans changer l’admissibilité.

Anciennes parties/relectures : le changement de règles nécessite une frontière de version moteur à l’intégration ; aucun bump apporté dans ce lot indépendant.
