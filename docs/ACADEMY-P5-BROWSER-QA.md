# Recette navigateur Académie — P5

Script autonome qa/academy-p5-browser.test.mjs. Depuis ce worktree, fournir le chemin du checkout à tester comme argument : le serveur statique lit exclusivement public depuis ce checkout, sur 127.0.0.1 et un port éphémère. Le navigateur Chrome headless utilise un profil temporaire distinct et des vrais événements CDP souris/tactile. Aucune mutation des fichiers du candidat, aucun accès production. Les solutions des modules servent uniquement à piloter le navigateur comme un joueur et à calculer un état attendu dans un moteur Node indépendant ; aucune injection d'état de partie dans le navigateur.

## Résultat exact testé : 42c53e6

PASS 31/31 exercices, soit :
- Souris bureau 1280×920 : Zephyr 5, Sirius & Orion 7, Koumei 6.
- Tactile mobile 390×844 : Follie 8, Grendel 5.
- 5 mauvais coups moteurs réellement légaux (premier exercice de chaque module) déclenchent un refus, verrouillage des cases, reset de l'étape et restauration du plateau initial.
- Chaque exercice vérifie indépendamment depuis le DOM les 64 cases (occupation, camp, type logique, terrain, Ballons réservés, immobilisation), le nombre exact d'entrées de journal, le succès affiché, l'étape explicitement suivante et l'enregistrement de l'achèvement.
- Les trois modes du Carnet et le bonus global Pop sont atteints par vrais gestes tactiles, avec confirmation d'aperçu si nécessaire ; choix de la proie du Ventre puis lanceur puis direction réellement réalisés ; les modes de chaque frère et les trois états de fil Koumei, les ressources et le défi de sécurité royale sont joués.
- Aucun défilement horizontal en mobile ; aucune exception JS ; zéro requête externe et aucune écriture du profil de progression ou du journal IA.

Recette exécutée sur worktree détaché du candidat 42c53e6, sans dépendance de l'état du checkout d'intégration. L'instrumentation a été corrigée durant le premier passage pour sélectionner l'arsenal bureau (quickbar masquée) et confirmer en tactile même si un message de reset est visible : aucune modification du jeu nécessaire.

Neuf captures ont été produites dans le dossier de preuves temporaire annoncé en sortie (D:Tempoid-academy-p5-proof-B4xoHW lors du passage). Inspection visuelle des captures mobile Pop groupé et Régurgitation : affichage de réussite/verrouillage, Tour/Cavalier rendus, compteur Ventre 0/2 et immobilisation visible. Le reste des assertions DOM porte sur le contenu rendu, non sur une revue graphique exhaustive de tous les écrans. Les preuves peuvent être régénérées avec le script.

Ajouter éventuellement ce script aux recettes manuelles avant publication ; pas de changement automatique du package.

## Contre-recette de la version estampillée b90356c

PASS 31/31 de nouveau sur checkout détaché strictement b90356c (0.21, correctifs pédagogiques des équivalences P5, protection R4 gelée). Code de sortie 0 ; mêmes actions clavier natif non utilisées, mêmes 18 exercices souris et 13 tactile, cinq refus/reset et comparaisons de plateau/journal/ressources, aucun échec d'isolation. Preuves régénérées dans D:Tempoid-academy-p5-proof-brFWcp. Aucun changement de code du candidat entre la recette et son résultat ; seuls les fichiers de rapport de ce lot sont mis à jour.
