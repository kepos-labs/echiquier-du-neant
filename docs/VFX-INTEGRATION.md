# VFX – intégration progressive, alpha 0.15 visuelle

Priorité : 22 unités/jetons, avec distinction de camp par forme (socle rond ivoire / losange graphite), noms accessibles et glyphes de secours. Les pièces orthodoxes restent inchangées. Les icônes sont issues exclusivement des sept atlas Nano Banana documentés ; le script de fabrication vérifie leurs SHA-256 puis découpe, cadre et réduit sans redessiner.

1. Test de couverture des 22 types, terrains, états spéciaux et ressources ; vérification des fichiers et des arrivées simulées.
2. Créer les WebP 96/192 px optimisés (aucune dépendance à l’exécution). Le renderer associe les types logiques du moteur aux fichiers, non à la FEN.
3. Ajouter le rendu sur plateau, aperçu et dock, puis les textures de terrain et les jauges. Conserver intégralement les badges et contours tactiques, les durées, assistances et la règle de non-arrêt. Les illustrations ne portent aucune décision de légalité.
4. Vérifier les 67 formations, vrais lancers de pouvoirs, images chargées/fallback, contraste, 390 px et 1920 × 1080. Les impacts animés attendent un journal d’événements suffisamment exact ; pas de trajectoires ou d’effets inventés. Production inchangée jusqu’au contrôle final.

## Vérifications du candidat

- 104 motifs dérivés à 96 et 192 pixels, 208 WebP (2 358 040 octets), sources intactes. 22 types spécialisés affichés dans les deux camps, avec socle distinct (rond ivoire / hexagone graphite).
- 30 états/modes de terrain, illustrations de 9 familles d'état et de 10 catégories de ressource ; marque Ballon et des unités hors plateau. Les formes tactiques, noms, durées et glyphes de secours restent indépendants des images. L'aperçu utilise l'identité logique issue de l'état simulé.
- `npm test` : vérifications moteur, progression, 121 aperçus de pouvoirs et nouveau test de couverture des assets. `npm run test:browser` : trois suites headless, test de 44 combinaisons type/camp, vrai duel Atlas/Mirage, vérification à 390 et 1920 px, ressource et terrain réels, fallback d'image. Aucune exception JS signalée.
- Les planches d'impacts sont prêtes et découpées mais **aucune animation d'impact n'est présentée comme une résolution exacte** avant le contrat d'événements moteur. Les variantes cosmétiques des Démons et les six pièces orthodoxes restent pour un lot ultérieur ; celles-ci conservent leurs glyphes historiques.
- Pas de changement aux règles, aux CD, à la boutique ou aux comptes. Les 67 Warframes restent en mode Découverte.

## Production

28/12/2026 : Cloudflare Pages a accepté 268/268 fichiers. Comparaison HTTP : 265/268 exacts au premier passage, les trois derniers exacts après propagation. Les 28 fichiers non-jeu sont strictement identiques à l'alpha 0.14. Le scénario `QA_ORIGIN=https://archimedean.pages.dev node qa/art-browser.test.mjs` a également réussi sur le site public (44 sprites et test du vrai duel). Aucun profil de joueur réel modifié. Archive précédente 0.14 conservée pour retour arrière.
