# L18 – Aqualames (Yareli), visibilité sans changement de règles

**Moteur inchangé.** Aqualames inscrit déjà un timer `fx.aqualames = ply+2` ; le moteur applique Silence/Capture interdite à l'adversaire non royal déplacé qui termine son action sur une case orthogonalement voisine d'un porteur actif. Le pouvoir n'immobilise pas, ne bloque pas la traversée et ne désarme pas rétroactivement une pièce immobile. Le compteur public indique le tour adverse encore couvert, et expire au prochain coup consommant le tour.

## Présentation / données

- `pieceStatuses` produit un unique token de la grammaire existante (`kind: mark`) sur le porteur, label Aqualames, compteur calculé par la fonction de durée existante, règle spécifique. Le HUD solo le reprend par ses badges/inspecteur partagés.
- Le Conclave reçoit le même token sous `projectPublic(...).board[].statuses`. Les quatre voisines orthogonales sont dessinées à partir des positions publiques et de ce token, sans terrain ni nouveau prédicat de légalisation. Les contours pointillés ne disent pas qu'une capture est interdite sur la case : le détail explique le déclenchement ; leur disparition suit le timer public.
- Le codec canonique, la version de moteur/protocole, les intentions et les digests restent identiques. Les **nouveaux** journaux enregistrent maintenant l'apparition et la disparition du token via les deltas de projection habituels. Ainsi la reconstruction historique conserve l'aura exactement entre le lancer et son expiration.

## Ancien journal

La fixture `qa/l18-aqualames-legacy-journal.json` a été produite sur f925083 (Alpha 0.18.0), à partir d'une position synthétique et de deux commandes déterministes. Aucun historique réel.

Un journal ancien omettait le token Aqualames, mais conservait toutes les autres informations, notamment le désarmement du destinataire et les digests. Pour le rejouer, le vérificateur construit deux entrées attendues à partir du résultat moteur : actuelle, ou historique (le seul token nouvellement ajouté est exclu des copies générées des deltas pièce, puis les deltas redevenus identiques sont omis). La donnée entrante n'est jamais normalisée. Comparaison exacte de l'intégralité de l'entrée ; le premier delta discriminant fixe le mode pour tous les suivants ; un mélange est rejeté. Une entrée non discriminante est identique dans les deux modes. Aucun digest, champ de logique, état canonique ou autre statut n'est ignoré.

## Recette locale

- `node qa/l18-aqualames.test.mjs`: RED initial token absent ; GREEN porteur, durée, joueur non royal vs roi, expiration sans arrivée adjacente, dissipation véritable puis pion éligible, apparition/expiration dans les deltas, digests historiques identiques ; vieux et nouveaux journaux, rejets altérations et mélanges.
- `node qa/l18-aqualames-browser.test.mjs`: vrai arbitre loopback + DB temporaire + Chrome isolé, desktop Blanc et mobile Noir ; badge/4 cases/détail, pas de terrain, disparition et Capture interdite. Journal réel relu SQLite après arrêt de l'arbitre, reconstruction exacte.
- `node qa/private-codec.test.mjs`, `node qa/presentation.test.mjs`, `node qa/wave11.test.mjs`: PASS.
- Déploiement toujours soumis au drain total ; aucune migration de partie réelle, aucune production touchée.
