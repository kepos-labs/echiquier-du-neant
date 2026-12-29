# Alpha 0.18 — lisibilité intégrale

Décision Alex du 28/12/2026, 18h13 : H31–H33 d'Hermès + suite confiée aux autres agents. Hermès au repos ; pas de nouveau chantier mécanique, réseau, économie, profil ou compétition. Production 0.17.0 `19cd8b7` reste intacte ; socle de travail `40d2e0459fd50faf9787815630d77d214862cff8` rebasé et testé. Branche d'intégration locale séparée.

## Objectif joueur

Comprendre les règles et la conséquence d'une sélection avant de confirmer l'action. Un effet visuel doit rendre visible une donnée moteur réelle, pas faire croire à un résultat certain lorsque le hasard ou une décision de joueur demeure. Les corrections doivent conserver l'identité Orokin, les surfaces aérées, les cartes durables, l'inspecteur, les deux arsenaux et l'accessibilité souris/clavier/tactile. Les nouveaux concepts à effets distincts par Warframe ou les refontes lourdes ne sont pas incluses. Privilégier les conventions existantes : 6 couches plateau, 10 archétypes, max 2 micro-badges, détail complet inspecteur, durée vérifiable, couleurs + symbole/texte, contraste et reduced motion. Aucune reconstruction de résultat ni révélation du RNG futur.

## Chantiers indépendants

| Lot | Périmètre | Agent / preuve attendue |
|---|---|---|
| H31–H33 | Socle 201 preuves, 178 aperçus, 67 preuves de passifs, précisions Dante/Wisp | Rebase exact, déjà vérifié |
| L18-PASSIFS | Les 67 textes passifs ; ambiguïtés réelles et positions | Registre champ desc seulement, QA unique |
| L18-POWERS-P1-P3 | 41 frames / 123 pouvoirs | Chaque texte et preuve, règles effectivement codées ; champ spell/text seulement |
| L18-POWERS-P4-P5 | 26 frames / 78 pouvoirs | Cas hors gabarit, sélections, durée ; Koumei courant seulement |
| L18-CONCLAVE-UX | Tour, sélection, statut, erreurs, nulle/revanche | UI privée uniquement, desktop/mobile ; protocole inchangé |
| L18-CODEX-ATELIER | Fiches/paliers/boutique/tutoriel, hover/focus/keyboard | Bugs réels, stabilité grille, tests Chrome ; aucune modification progression |
| L18-QA-TACTIQUE | Corpus indépendant, avant confirmation, positions et vrais inputs | Tests non biaisés ; classify PASS/PARTIAL/HOLD. Correctifs raccourci direct et promotion si prouvés |
| L18-HUD | Antigravity ; états/terrain/ghost/jetons, durée et accessibilité | HUD/CSS ciblés, preuves avant/après, aucune mécanique nouvelle |

## Intégration et gate

Les branches sont isolées ; pas de push/deploy. Fusionner après examen des vrais diffs et des tests, résoudre conflits des registres par champs `desc` vs `spells`, vérifier que seuls textes/notes évoluent. Pas d'assertion de couverture exhaustive si seule preuve d'appel moteur ; documenter trous et HOLD d'intention. Comparer les règles, transitions et fichiers moteur/codec/progression/stockage au 0.17, hors descriptions. Exécuter corpus indépendant, `npm test` et recettes Chrome desktop/mobile, notamment promotion, clavier confirmation, 67 frames/fiches, profil IDB intact et réseau local synthétique. Version cache unique 18.0 à figer après lots, version PvP compatible vérifiée. Aucune autorisation de publication à ce point ; proposer candidat et maintenance distincte si changement client privé ou serveur requis. La release 0.17 est saine au contrôle 18h18.
