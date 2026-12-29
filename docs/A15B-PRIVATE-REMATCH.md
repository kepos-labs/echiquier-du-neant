# A15b — Revanche du Conclave

À la fin d'un duel, l'un des deux sièges peut proposer une revanche. L'autre peut l'accepter explicitement, ou quitter ; une demande peut être annulée tant que l'arbitre n'a pas ouvert la nouvelle manche. Aucun nouveau lien ni identifiant public. La revanche réutilise le roster, les deux Warframes et les camps (pas de changement de configuration). Aucun transfert de progression, de récompenses, de ressources ou de statuts.

## Protocole et rétention

- Route existante POST /rooms/:code/commands : type SET_REMATCH, accept booléen, version/actionId/expectedVersion habituels. Authentification Bearer et Origin inchangés. Aucun ajout de route, de secret, de cookie ou d'identité.
- Vue authentifiée : round (1 par défaut), rematch (w/b booléens en phase finished, sinon null). Les reçus précisent acceptedRound avec acceptedSeq/acceptedVersion. Les identifiants internes des votes restent privés.
- L'arbitre exige status finished et les deux accords distincts. La capacité de salons actifs est revérifiée au second vote. Les commandes concurrentes de version périmée sont rejetées : après synchronisation, le joueur confirme à nouveau s'il le souhaite. L'exact retry du dernier vote est idempotent.
- Transaction SQLite : nouvelle partie, seed fraîche, seq 0, journal/canonique/état remis à zéro ; version du salon strictement croissante. Les reçus précédents sont supprimés à l'exception des deux consentements menant à la manche courante, conservés jusqu'à la revanche suivante. Les anciens coups et autres commandes ne peuvent être rejoués : leur version est périmée. Aucun schéma de base changé ; les anciens salons sans round/rematch sont lus comme manche 1.
- Le journal privé ne conserve donc que la manche actuelle ; pas d'archive des anciennes manches ni de nouvelle collecte. L'expiration d'une manche terminée (15 min maximum, éviction plus tôt sous pression de capacité) n'est pas repoussée par un vote ou un poll. Une revanche acceptée utilise le TTL normal d'une partie active. Un plafond de commandes borne les répétitions de demandes ; annulation possible même au plafond.
- Client : polling fini 5 s visible / 15 s caché, avec les garde-fous de cadence et de backoff existants ; arrêt au retour aux salons / expiration. Une demande acceptée reste valable après rechargement ; le retour aux salons exige d'annuler sa demande en ligne avant de quitter. Une fermeture d'onglet n'est pas un refus serveur et ne déclenche pas de reprise de salon abandonné.

## Intégration / maintenance

Cette branche modifie seulement la commande et la vue du serveur, l'UI de fin de duel, la cadence finie, et la remise à zéro visuelle par round. A15a (sélection promotion/hors-plateau et présence adversaire) doit conserver ces changements, en particulier le reset de l'intention, les votes et la cadence finie. Pas de modification moteur, Worker ou gate nécessaire pour le transport actuel. Le Worker relaie les JSON de la route commands existante.

La pause de création Worker ne bloque pas la revanche d'un salon déjà existant ; cela peut rallonger le drainage. La règle H24 de zéro total non expiré (y compris finished/other) reste indispensable. Ne pas substituer zéro parties actives à ce critère et ne pas redémarrer si une revanche a relancé une partie. Un blocage dédié des revanches en phase de drain serait une évolution séparée. Déployer uniquement après recette et fenêtre sûre, serveur et UI cohérents.

## Validation locale

node --test qa/private-rematch.test.mjs qa/private-sync.test.mjs

Les tests HTTP/SQLite couvrent les deux accords, retrait, idempotence/concurrence, authentification, champs stricts, capacité, expiration, reprise après redémarrage, ancien replay refusé, journal et état neuf. Le test Chrome privé couvre les deux écrans desktop/mobile et la revanche après rechargement.
