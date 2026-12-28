# Sélection Orokin — conception et plan

Validé par Alex le 28/12/2026 : deux terminaux symétriques (un pour chaque camp), bordures dorées, fond sombre, curseur et flux d'analyse. Les données révélées restent lisibles. Le flux utilise les vraies métadonnées du roster, sans corpus dupliqué. Aucun délai pour sélectionner ou lancer. La piste multijoueur reste isolée.

## Approches
- Retaper chaque fiche à la main : rejetée, double-maintenance.
- Terminal décoratif avec lorem ipsum : rejetée, n'aide pas à choisir.
- Enrichir les aperçus existants : retenue. Conserver les sélecteurs natifs, règles de progression, données et commandes ; ajouter des lignes de fiche séquentielles et un flux visuel indépendant, sans modifier le moteur.

## Implementation plan
1. Ajouter des assertions navigateur sur les deux archives, la source FRAMES, les kits verrouillés, la pause, la préférence de mouvement réduit, les sélections rapides et mobile 390px. Vérifier le rouge avant le code.
2. Modifier index.html, game.mjs et game.css uniquement : contrôleur global de pause, structure du terminal, rang/nom/passif/formation/3 cartes détaillables, métadonnées exactes, décoration non annoncée. CSS progressif et sans boucle JS ; pause ou mouvement réduit = contenu final statique. Le flux reste discret et limité à un bloc. Lancer les tests.
3. Vérifier 67 configurations, démarrage immédiat, 390/1280px, npm test et test:browser. Séparer du serveur privé et conserver la production existante jusqu'à validation des artefacts.
