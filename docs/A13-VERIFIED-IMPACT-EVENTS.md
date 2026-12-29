# A13 — Motifs d'impact justifiés par les transitions commises

Base `1f6da29`. Périmètre Découverte/Progression contre le Céphalon et duel local. Ni moteur, ni sérialisation, ni journal de progression, ni serveur ou projection privée ne sont modifiés.

## Contrat et limites

`impact-events.mjs` prélève une photographie indépendante des identités sur plateau, cimetière et hors plateau, de la dernière action et du numéro de séquence. L'adaptateur pur ne consulte jamais les actions possibles, ne lit pas le texte de l'historique et ne modifie aucun état. Il renvoie au plus un objet `{kind,square,id,seq}` ou `null`. Les snapshots destinés à la présentation restent en mémoire, ne sont ni stockés ni envoyés.

- **Capture** : retour positif d'une action de type `move`, nouvelle séquence, origine et arrivée réellement commises, même identité de l'attaquant à l'arrivée, victime adverse à la destination (ou case du pion en passant, y compris au-delà de la couture de Zephyr, avec case en passant FEN concordante et géométrie réelle du camp agissant), victime absente du plateau et hors plateau, ajout au cimetière de cette même identité avec même camp/type. La promotion avec capture est admise si l'identité de l'attaquant reste stable. Les prises complexes dont l'arrivée ne correspond plus au mouvement initial sont volontairement ignorées.
- **Respawn** : uniquement `inferno` avec retour explicitement réussi, identité du cimetière correspondant à l'ancre `grave:…`, absence préalable du plateau/hors plateau, retrait du cimetière et présence de la même identité/camp/type sur sa case demandée.
- Aucune déduction à partir d'une simple disparition : bouclier, esquive, Méru­line, Effigie, retrait Ventre/Ballon, expiration d'invocation, simple déplacement forcé, roque, promotion sans prise, rappel ou invocation ambiguë ne reçoivent aucun nouveau motif. Les autres captures de pouvoir ou de jetons sans mise au cimetière, résurrections complexes, réactions en chaîne, réapparitions différées et impacts d'état attendent un contrat moteur plus riche. L'absence de motif n'implique pas l'absence d'effet de jeu.

Le code moteur inscrit les prises non sauvées et non-jetons au cimetière dans `commitAction`, et retire l'identité en cas de `revive`. C'est cette preuve qui est retenue. Le rendu d'expérience existant par déplacement d'identité est conservé, mais l'ancien flash de toute disparition est remplacé par le ring sur événement démontré uniquement.

## Rendu

Le manifeste d'atlas définit les motifs `capture` et `respawn`, présents en WebP 96/192 sous `art/impact`. Animation locale décorative de 420 ms, une seule image maximum, absolue, sans interception de pointeur. Le ring CSS reste visible si une image échoue, et la prochaine action annule/nettoie les effets précédents. Les options de réduction des effets et `prefers-reduced-motion` inhibent le rendu. Le calcul de présentation échoue silencieusement sans bloquer la partie ou sa journalisation.

## Validation

- `node qa/impact-events.test.mjs` : prise classique, en passant, avec promotion, roque/promotion simple, bouclier et Méru­line protégées, Ventre, Ballon, expiration, déplacement forcé, retour Inferno, absence de déduction après échec, répétabilité, absence de mutation de snapshot, présence des deux assets dans le manifeste. RED avant implémentation, GREEN après.
- `node qa/impact-browser.test.mjs` : Chrome headless, serveur loopback éphémère, profil jetable. RED sans motif, GREEN avec motif à la bonne case, absence de flash simple, asset chargé, action suivante immédiate, fallback en cas d'erreur, option effets réduits.
- `node qa/ai-replay.test.mjs` et `node qa/vfx.test.mjs` : verts.

PvP : interface de déduction réutilisable avec preuve comparable, mais aucun changement ou branchement PvP dans ce lot. Ne pas traiter les deltas publics seuls comme preuve de capture sans contrat d'événement explicite. Pas de publication, version de cache finale à aligner lors de l'intégration.

## H27 — Couture Zephyr (contre-revue Hermès)

Correction dérivée exclusivement de `moveAt` du moteur et des identifiants de Warframe copiés dans la photographie de présentation. Les preuves existantes (engagement, séquence, droit en passant, même identité à l'arrivée, victime adverse du type pion nouvelle au cimetière) restent inchangées. Rouge reproduit sur h5→a6 ; tests verts pour les deux couleurs et les deux directions de couture, équivalence en passant ordinaire et refus de couture lorsque seul le camp adverse joue Zephyr. Droit en passant ou preuve de cimetière retirés : aucun motif. `node qa/impact-events.test.mjs` et `node qa/impact-browser.test.mjs` : PASS. Aucun changement de règle, moteur, codec, projection privée ou stockage.
