# H35-D — Follie et guide de portée / CD

Base exacte 2d22f14. Contre-lecture H34 §190–192 sur les trois pouvoirs de Follie ; texte seulement et guide. Aucune modification du moteur, du protocole ou des règles.

| Pouvoir | Correction | Preuve |
|---|---|---|
| Perspective forcée | La cible est l'arrivée finale proposée, pas le Tremplin à cliquer. Rebonds autorisés de 1–2 cases au-delà du Tremplin, même au-delà de portée 3 ; direction signée de chaque écart. Téléportation directe prioritaire si même source/destination est légale sans rebond. | wave7-actions perspective, déduplication et priorité `springRebound`; engine makeAction rebond ; h35d-follie-guide et review09 H13. |
| Carnet de croquis | Modes nommés explicitement : roue solo/local, boutons Conclave. Pour un rebond, arrivée finale choisie. Aucun changement de cap, invocation ou durée. | wave7-actions WAVE7_MODES / sketch ; game modes / graveChoices ; private-client modeNames et renderSpecialSources. |
| Plein Air | Répétition de cible unique uniquement si proposée. Retour à case de départ ou autre autorisée, voisins orthogonaux des cases de retour **effectives**, Encre = 4 demi-coups à partir du retour ; immobilisation au prochain tour de cible. | wave7-actions pleinair (ancre) ; engine returnBalloons. h35d-follie-guide : retour alternatif d4→d5, cible e5 gelée/encrée, e4 (voisine du départ seulement) intacte, timer exact. |

## Aperçu

En local, l'aperçu existant ne ment pas : position synthétique Tour d4, Tremplin allié f5. Pour l'arrivée G6, seule la téléportation D4→G6 existe (priorité directe). Pour H7, la projection retourne deux segments D4→F5 (`move`) puis F5→H7 (`slide`), et le focus existant annonce « Tremplin en f5 · Arrivée en h7 ». L'action réelle arrive sur H7 sans mutation avant confirmation de la position de départ. Le test exige segments, focus, marqueur d'arrivée, et résultat réel. Aucun changement du rendu requis. Le Conclave ne reçoit pas pour autant de nouveau trajet anticipé ; toute future représentation de trajectoire avant confirmation devra utiliser une donnée autoritaire, pas une inférence client. Hors lot / pas de changement de wire.

## Aide commune

- Portée non spécifiée : grand écart colonne/rangée (Chebyshev), d4→f5 = portée 2, bien que la distance en pas orthogonaux soit 3. Géométrie, ligne dégagée, chemin réel et distance explicitement différente restent des restrictions distinctes.
- T et CD personnels : Attraction T2 CD3 utilisée à ton T2, indisponible T3/T4/T5, disponible T6 si charge et cible légales et sans réduction/augmentation du CD. Un demi-coup = un tour consommé par l'un ou l'autre camp ; actions bonus sans consommation du tour ne l'avancent pas.
- Preuve : test sur vraie partie non rapide, trois tours personnels de recharge, info.wait et charge restante exactes.

## Vérification

`qa/h35d-follie-guide.test.mjs` 3/3 ciblés PASS ; `qa/review09.test.mjs` 20/20 ; `qa/wave8.test.mjs` 27/27 ; `qa/presentation.test.mjs` PASS ; `qa/l18-normalisation.test.mjs` garde SHA normalisés et 268 métadonnées/strings PASS. Aucun Chrome, serveur, production, GitHub ni rapport aveugle modifié.
