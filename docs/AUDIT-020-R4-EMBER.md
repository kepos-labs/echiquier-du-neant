# Arbitrage R4 — Ember et la nulle Rois seuls

Décision collégiale adoptée (6/6) par délégation d’Alex. Base `374c484`; travail local isolé, sans publication.

## Règle

Deux Rois ne constituent pas encore une position morte pour Ember si l’Inferno est autorisé par le kit, qu’il reste une charge et qu’au moins une pièce éligible est au cimetière, **et** :

- son coût est déjà couvert par les Flammes ; ou
- un feu de ce camp est actif (y compris celui dont l’expiration est retardée par la sécurité royale) ; ou
- une Boule de feu encore dans le kit peut être utilisée ultérieurement : une charge restante ou un bonus stocké.

Le verrou temporel, le CD, une interdiction temporaire de lancer ou un bonus déjà utilisé ce tour ne suppriment pas cette possibilité future. Un feu adverse/expiré ne compte pas. Aucun cadavre éligible, kit sans Inferno, Inferno consommé, ou ressources insuffisantes sans source plausible : retour au critère « Rois seuls » normal. Les autres résurrections ne changent pas. Pat/échec et mat sont toujours testés en premier ; 50 coups et triple répétition restent pleinement applicables. Pas de calcul combinatoire, pas de prétention à garantir qu’une source permettra de payer le coût : la condition évite une nulle prématurée ; les bornes existantes terminent les parties sans progression.

## Reproduction et recette

Témoin concret, reproduit dans les deux orientations : position synthétique `6kQ/8/6K1/8/8/8/8/8 b - - 0 1`, T9, quatre Flammes, Roi d’Ember sur feu allié en g6, aucun pouvoir Volt disponible. Jouer `g8xh8` : la Dame entre au cimetière. Le moteur précédent déclare immédiatement Rois seuls alors que le descripteur Fireball gagnait une Flamme. Avec le correctif, Fireball a4 est effectivement jouable et donne la cinquième Flamme, le Roi adverse revient sur g8, Inferno b2 ressuscite la Dame. Les gains/costs et le tour sont vérifiés.

`qa/audit-020-r4-ember-kings.test.mjs`: 19 tests : 9 scénarios en miroir + 1 compatibilité autres résurrections. RED 12/19 avant correctif ; GREEN 19/19. Cas : feu seul sans charge/bonus, lancement payant, bonus sans charge, verrou temporel/CD/silence/bonus déjà utilisé, coût déjà couvert sans source, aucune source/feu adverse/expiré, cimetière vide ou non éligible, kit verrouillé, charge Inferno épuisée, répétition et limite 50, Nekros/Sevagoth et partie classique. `outcome` est lu sans mutation. Les tests de feu seul prennent en compte le tick de fin de tour à l'Inferno (coût -1 et gain +1 si le Roi reste sur son feu).

Régressions ciblées Ember et P3A : 92 tests groupés PASS. Le changement de règles nécessite une nouvelle révision moteur et l’attestation de scope historique lors de l’intégration ; ce lot ne modifie ni schéma, ni version, ni paquet. Aucun accès production.
