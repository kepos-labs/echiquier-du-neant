# A23c — État visuel du verrouillage tutoriel A18

Base `626317c`. Reproduction indépendante Chrome headless : après un coup d'exercice incorrect, le vrai moteur passe le trait aux Noirs mais le contrôleur tutoriel attend une réinitialisation. Avant correctif, le dock actif passait au dummy noir et le bandeau invitait à jouer alors que l'entrée était bloquée. Même problème en attente de réponse de démonstration et à la fin de la leçon.

## Correction

- Séparation stricte entre trait/résultat moteur et état de présentation du tutoriel. Pendant un tutoriel, le dock reste celui du camp apprenant, Blancs ; l'arsenal adverse reste celui du dummy noir. À trait noir, les charges/CD blancs utilisent `info` en lecture seule sur le camp affiché (aucune génération d'action depuis cette vue), et les commandes demeurent désactivées.
- Un seul message de phase dans `tutorialLockPresentation` pour le panneau de tutoriel, statut, instruction et aide du plateau : réinitialiser, attendre la réponse noire, passer à la Warframe suivante ou quitter/rejouer le parcours. La transmission de tour est masquée pendant le verrou ; aucun camp/dock n'est désigné actif.
- Cases du plateau en `aria-disabled="true"` pendant ce verrou, sans empêcher de les inspecter au clavier/souris ; exécution d'action effectivement bloquée, pas de cibles/prévisions proposées pendant le verrou. L'aide de l'arsenal précise la lecture seule. La reprise/restauration du step réactive les actions et la transmission blanche normales.
- Le vrai trait moteur, le véritable résultat éventuel, la séquence des actions et le script de réponses restent intacts. En duel normal, affichage et bascule du dock continuent de suivre le trait. Aucune modification du moteur, de la prévisualisation H31, de la progression, du journal IA ou des profils.

## Validation

- `node qa/tutorial.test.mjs` : RED avant correctif (dock noir après erreur) puis PASS ; vrai Chrome headless, erreur étapes 1 et 2, attente réelle de la réponse, blocage des cases, réinitialisation, Mag/Volt/Excalibur terminés, parcours complet, viewport mobile 390×844, replay/reset-all/sortie, duel classique avec véritable bascule noire, pas de mutation du profil/replay.
- `node qa/ai-replay-browser.test.mjs`, `node qa/presentation.test.mjs`, `node qa/progression.test.mjs` : PASS.
- Modern Web Guidance `accessibility` : les cases inspectables utilisent `aria-disabled` avec un blocage JavaScript réel (« aria-disabled=true keeps the element focusable … you must also prevent activation ») ; les pouvoirs inutilisables restent des boutons natifs désactivés.

Aucune publication ni donnée réelle. Le diagnostic H31 des appels `drawPreview` après sortie est volontairement hors périmètre et suivi séparément.
