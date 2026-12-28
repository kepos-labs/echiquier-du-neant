# Alpha 0.6 — six nouveaux kits
Conserver le tag 0.5.0 et son moteur commun. Ajouter Protea, Ivara, Wisp, Mesa, Gauss et Wukong avec les 18 charges/CD/T spécifiés. Tous sélectionnables sans progression, logique simultanée dans makeAction.
Primitives : champ noStop (arrêt interdit uniquement), turret typée, rappel gratuit et garde royale ; capture arrière d'Ivara et tyrolienne ; réservoirs Hâte/Vitalité et feu follet intangible ; tir réflexe Mesa, traversée alliée et marquage ; réduction CD Gauss, protection distance et déviation classique ; twins et retour sûr Wukong. Cadence Protea exclut le lancer gratuit du compteur.
Arbitrages : tyrolienne reste active pendant deux tours personnels jouables après sa création ; réservoirs partagent les cases de terrain, un troisième remplace le plus ancien ; rappels expirent même inutilisés. Choix de retour déterministe et royally safe. Tests red/green, matrice étendue, navigateur, publication uniquement si validé.

## Validation
- 197 tests ciblés réussis (150 hérités, 47 nouveaux).
- 625 appariements ordonnés, 3 750 actions dont 2 358 pouvoirs ; matrice de smoke, rappels gratuits couverts par tests ciblés.
- Tests navigateur : 25 sélections et 3/9/13 groupes, Protea, Wukong, Wisp, Ivara, PC/mobile, sans exception JS.
- Deux régressions supplémentaires : Xaku copie la portée diagonale limitée des Jumeaux ; Marcheur nuageux déclenche le portail à son arrivée.
- L’équilibrage compétitif reste à valider en parties réelles.
