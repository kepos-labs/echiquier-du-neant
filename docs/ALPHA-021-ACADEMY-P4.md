# Alpha 0.21 — Académie P4

Base isolée 6c086fa. Aucun changement de règles, de contrôleur, de réseau ni de publication.

- 21 Warframes (ordre de FRAME_TIERS[3]), 5 exercices indépendants chacune, 105 positions jouables.
- 63 IDs distincts de pouvoirs démontrés, vérifiés contre FRAMES ; 21 exercices passif/formation, 21 défis supplémentaires.
- Défis : Destin déclenché, Peau de fer consommée, Profanation et capture sauvée, Vortex, capture frontale infestée, Rage, Clone-piège, traversée Cage, sécurité après Pétrification, Retraite, traversée Batterie balistique, double pas Redline, Défi consommé, Razorwing privé de garde, Malédiction déclenchée, rappel de Sentient, Aquablades consommées, capture Séraphin dans le Puits, Mercy lourde, rappel de Démon, Takedown et capture Laïka.
- Tous les états sont déterministes, aucun roi initialement en échec. La Warframe étudiée reste toujours blanche ; les passifs réactifs de Dagath, Xaku, Wukong et Caliban se jouent du côté des Noirs afin de déclencher directement la capture adverse, sans action pré-exécutée. Les préconditions synthétiques ou actions préparatoires sont explicites dans l'objectif. Certaines positions commencent après une action adverse réelle (journal non vide) : valider juste après l'action élève, sans réponse automatique.
- QA Node : 107 tests PASS ; 105 solutions légales et effets vérifiés, refus initial, reset, pureté du vérificateur, 49 cibles alternatives et 104 coups ordinaires étrangers réellement exécutés/refusés. Rakhali b4 est le seul choix alternatif équivalent observé, qui résout la même ligne et le même effet ; accepté à dessein.

## Limites de recette

Les solutions empruntent les véritables actions moteur. La recette Chrome intégrée valide directement les quatre passifs réactifs depuis les contrôles normaux (source puis cible, arsenal noir actif), ainsi que la copie Xaku. Pas de prétention à couvrir tous les effets secondaires d'un pouvoir (la QA moteur R3/R4 est distincte). Vérifier en intégration les cibles composites via les contrôles normaux : cimetière Nekros, Bastille/Vortex Vauban, Mutation Nidus et sous-promotion, copie Xaku, modes Silence/Retraite Xaku, global Xaku/Gauss, tourbillon Caliban, Mercy Oraxia. Ne pas considérer le test Node comme preuve de leur jouabilité UI.
