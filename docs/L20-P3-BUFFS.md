# Alpha 0.20 — Buffs mono-cible P3

Base `29a1bb9`. Décision Alex : seules les capacités ciblant exactement une pièce alliée et conférant une protection d'un tour passent à deux tours. Verset final clair (même case deux fois ou deux alliés), parade de Citrine déclenchée par capture et rappel bonus de Wisp exclus. Aucun changement de malus, terrain, portée, charges, CD, progression, purge instantanée ou effet d'équipe.

| Pouvoir | Protection | Horloge (avant → après) | Exceptions conservées |
|---|---|---|---|
| Ash — Écran de fumée | Capture depuis une case non voisine interdite | smoke: ply+2 → ply+4 | Roi/Dame exclus comme cible, capture adjacente autorisée ; contournements habituels |
| Dante — Verset clair | Garde contre captures par valeur ≤ cible | guard: ply+2 → ply+4 | Pion/Cavalier/Venari seulement ; valeur supérieure peut capturer, dernier Verset inchangé |
| Baruuk — Esquive | Captures à portée ≤2 interdites | elude: ply+2 → ply+4 | Roi/Dame exclus comme cible ; Roi attaquant et contournements admis ; Retenue −1 instant, pas de coût répété |
| Temple — Cri | Triomphe normal ou incapturable Sync | triumph / defy: ply+2 → ply+4 | Hors Roi/Dame ; Sync seulement si coup classique au tour précédent ; purge instantanée, CD −1 et +1 Lizzie inchangés |

Le lancement consomme le tour : durée réelle restante de 3 demi-coups, affichage 2 tours, protection aux deux prochains tours adverses, expiration au début du deuxième prochain tour du lanceur. Aucun changement aux compteurs d'actions bonus ni autres branches de protection qui partagent les mêmes clés d'état. Le texte des quatre pouvoirs annonce cette échéance exacte ; Temple précise que Sync substitue la protection pour la même durée et purge immédiatement.

Périmètre contrôlé : 24 Warframes / 72 pouvoirs officiels de P3. Les autres buffs sont déjà au moins à deux tours (Splinter, Naraemagi, Halo, Anchor), permanents (Immolation, passifs conditionnels), dérivés de terrain/aura/équipe (Hâte, Vitalité, Sol béni, Ampli, Bonnet de l'Aube, Prisme), instantanés ou liés à une action bonus/résurrection ; aucun changement. Les malus adverses, les invocations et terrains, les ressources et les effets multi-cibles restent inchangés.

## QA

- `qa/l20-p3-buffs.test.mjs` : RED cinq groupes de durée à 1 demi-coup restant au lieu de 3 ; GREEN 7 groupes, cinq variantes et deux camps, protection effective aux deux réponses, capture légale à la troisième, affichage de durée 2 puis 1, contrastes de capture permise, CD/charge, Retenue, dernier Verset, purge et Lizzie, Final Verse une/deux cibles inchangé.
- `qa/l18-normalisation.test.mjs` : guard historique + métadonnées 2/2 inchangés ; garde de trois sources d'actions par hachage du socle 29a1bb9 (exactement quatre substitutions inversées) = 3/3 tests PASS. Quand fusion de lots concurrents : ajouter chaque literal autorisé aux exceptions des sources partagées, ne pas remplacer les digests. Normalisation de cache 19/20 vers 17 seulement.
- Régressions réelles : wave3 47, wave4 50, wave6 39, wave11 34, wave12 32. Aucun test antérieur n'exigeait l'expiration d'un buff modifié à l'ancien tour ; aucune assertion affaiblie, aucun moteur bump ni déploiement.
