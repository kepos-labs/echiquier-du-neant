# Alpha 0.9 - Anomalies

Base candidate alpha 0.8 (33be8be). Aucune publication en production. Premier lot : 48 Warframes, 144 capacités principales, paliers 3/10/17/15/3. Zephyr, Follie et Sirius & Orion sont P5.

## Règle de classification
P1 Starters = liste éditoriale Mag, Volt, Excalibur. Priorité P5 si un drapeau : plus de trois capacités distinctes ou roue à trois options, topologie/hors-plateau, autonomie/RNG. Sinon P4 si formation modifiée, P3 si standard et système persistant (terrain, invocation, jauge, plan, séquence mémoire), P2 autrement. Les choix binaires restent en P3/P4. Sevagoth ne dispose pas d’une seconde barre et Titania ne quitte pas le plateau, donc conservent leurs paliers.

## Plan
- Registre, filtres, tests de géométrie des frères et de la roue.
- Stockage hors-jeu typé, réservations, retours sûrs, expiration, encre.
- Redirection d’Autoportrait : l’attaquant reste sur sa case, l’effigie est détruite, le tour est consommé ; interdit si l’échec persiste. Rebond optionnel via cases finales proposées.
- Les frères ont des identités distinctes : un seul frère actif, autres pièces normales jouables, mouvement autonome déterministe vers l’ennemi le plus proche puis centre, aucune capture ni échec prématuré ; si un frère est capturé le survivant devient actif. Les quatre étoiles les plus récentes sont conservées et Clash les consomme sans en créer.
- Puits de lumière central puis croix ; attraction du trou noir à la création ou translation, priorité N/S/E/O puis diagonales. Segment de Clash discrétisé déterministement.
- Validation par simulation, suivi des réserves dans la répétition et le pat, navigateur PC/mobile et matrice.

## Extension à 50
Grendel et Koumei ajoutés aux Anomalies. 50 Warframes, 150 capacités principales, groupes 3/10/17/15/5.
- Festin cible un pion ou mineure ennemie adjacente orthogonalement, hors Faille/Pétrification ; 2 proies maximum et 3 tours personnels gelés. Ventre protège les non-royaux de la moitié de Grendel contre les pions. Nourrir réduit les autres CD de 2, avance T de Régurgitation de 2, aura de riposte sur 1/2 alliés. Régurgitation : choisir proie, source alliée, direction ; jusqu’à 4 cases libres. Pion impacté détruit définitivement, retire protections et fige la cible 2 tours. Mineure revient immobilisée 1 tour, pousse la cible ou la fige si bloquée. Retour originel ou plus proche libre, direction N/S/E/O puis diagonales.
- Koumei : 3d6 à chaque lancer (compteur immuable en simulation). Kumihimo est un fil de 3 cases vides, un actif, 2 tours, disparaît sur premier contact d’un ennemi non royal. 3–8 entrave la capture sur passage ou arrêt ; 9–13 stase sur arrêt ; Béni barrage et immobilise. Omikuji T4, charme anti-pion et un défi seedé parmi pion au-delà du milieu, capture mineure, non-pion central, échec classique ; durée quatre prochains tours personnels. Réussite donne un nouveau décret unique Fortune (-1 CD futurs min 2), Soie (mineures immunisées aux déplacements forcés), Égide (centre anti-pion). Béni valide instantanément. Bunraku centre à portée 3, zone 3×3 sans Roi : freeze 1 ; ≥9 recul des pions ; Béni décret. Mauvais présage (2+ dés 1) augmente le CD de 1, aucun échec critique.
- Arbitrages moteur : cases réservées uniquement pour les ballons, Ventre sans réservation ; une action gratuite ou expiration ne peut produire un échec illégal, donc report si nécessaire. Effigie redirige une tentative en détruisant le leurre, attaquant sur sa case. Choix de rebond proposé comme destination finale. Auto-frère évite les menaces royales. Graine affichée et saisissable.

Après audit indépendant : 418 tests ciblés réussis, tests navigateur PC/mobile, matrice des 2 500 appariements (15 000 actions, 8 779 lancers, 1 bonus). Voir [AUDIT-09.md](AUDIT-09.md). Candidat corrigé d071e1d, hors production.
