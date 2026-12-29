# Audit 0.20 passe 3 — Paliers 1 et 2

Base immuable : `170b2d9`. Périmètre moteur, sans publication. Nouveaux tests : `qa/audit-020-r3-p1p2.test.mjs`.

## Couverture

Les 51 pouvoirs effectivement présents dans FRAME_TIERS sont exercés des deux côtés (102 cas). Chaque titre identifie le pouvoir et la couleur. La position et le résultat attendu sont spécifiés indépendamment de la génération du moteur, via la lecture du Codex et des règles actuelles. Chaque cas contrôle une résolution précise (positions, protections, statuts, charges remboursées ou CD selon le pouvoir), une cible interdite et son refus sans mutation, la génération sans mutation, l'absence de charge, les CD, Silence global, le verrouillage normal T>1, la consommation d'un tour et d'une charge et la sûreté du roi actif. Ce n'est pas une exploration exhaustive de toutes les positions possibles.

| Warframe | Pouvoirs (chacun joué Blanc et Noir) |
| --- | --- |
| Mag | pull, polarize, crush |
| Volt | speed, shield, discharge |
| Excalibur | dash, blind, blade |
| Trinity | well, vampire, blessing |
| Valkyr | ripline, warcry, hysteria |
| Banshee | sonicboom, sonar, silence |
| Harrow | condemn, penance, pact |
| Styanax | axios, tharros, laststand |
| Nyx | mindcontrol, bolts, chaos |
| Garuda | mirror, bloodletting, talons |
| Hildryn | balefire, pillage, aegis |
| Revenant | thrall, reave, danse |
| Inaros | desiccate, devour, sandstorm |
| Cyte-09 | seek, resupply, neutralize |
| Chroma | spectral, thorns (+ action gratuite thornstep), effigy |
| Gyre | coil, cathode, rotor |
| Voruna | dynar, raksh, ulfrun |

17 tests dédiés aux passifs (chacun des 17 kits), y compris protections, immunités et effets d'un pouvoir adverse, et 7 tests ciblés sur les défauts de Vitesse. Total : **126 cas nouveaux**.

## Défauts reproduits et corrigés

- **Vitesse de Volt — trajet non linéaire faux.** Le contrôle initial exige bien une case vide en avant, mais l'action n'emportait pas cette case dans le chemin. Le moteur reconstruisait alors un saut e2→d4 ou une diagonale directe e2→d3 ; une Mine sur e3 n'interceptait pas, et le sol glacé d3 glissait vers c4 au lieu de c3. Le chemin réel [e3,destination] est désormais explicite. Six tests rouges avant la modification, verts après : 2 destinations avec Mine et une glissade, dans chaque couleur, pouvoirs adverses effectivement lancés via intents Conclave, aperçu exact, état canonique et rejeu journal vérifiés.
- **Vitesse de Volt — contournement du blocage d'avance.** Le contrôleur générique des pions n'examinait que le décalage net en rangées. Vitesse pouvait finir latéralement sur la rangée de départ malgré Polarité de Mag ou Shuriken d'Ash, bien que sa première étape doive être un pas en avant. Test rouge puis vert après filtrage de la première étape obligatoire.

Aucun changement des charges, CD, valeurs, formations, ni des autres pouvoirs dans ce lot.

## Points non modifiés / limites

- Inaros Sandstorm tourne dans le sens horaire physique du plateau dans les deux camps (le miroir vertical inverse donc la coordonnée latérale attendue).
- Le moteur distingue les captures inscrites dans le cimetière (Blade) et les destructions sans cimetière (Last Stand, Neutralize, Ulfrun). Comportement constaté, pas de réinterprétation du canon ; à arbitrer séparément si le gameplay de résurrection l'exige.
- Les gels résiduels d'une pièce détruite sont explicitement pris en charge par le codec lorsqu'une preuve historique figure dans la clé de répétition (cf. private-codec.test.mjs) : aucune correction proposée de ce seul fait.
- Les interactions couvertes ne représentent pas les 201×201 paires ni tous les états simultanés possibles. Le parent intègre la révision moteur et vérifie les contrats de compatibilité et le paquet complet.
