# H24 — compteur de drain indépendant (maintenance uniquement)

Exécuter seulement après autorisation de maintenance, avec le chemin explicite
de la base SQLite de l'arbitre (aucune découverte automatique de base) :

```text
node tools/private-drain-count.mjs "<chemin-local-de-la-base-SQLite>"
```

Le compteur ouvre SQLite en lecture seule (`DatabaseSync(...,{readOnly:true})`)
et effectue une seule agrégation cohérente au même instant `Date.now()`.
Il utilise les lignes `expires > now` de la table `rooms`. Il ne lit/
n'imprime aucun code de salon, jeton, position ou journal dans le rapport.
Le seul stdout possible en cas de lecture réussie est un JSON de ce format :

```json
{"lobby":0,"playing":0,"finished":0,"other":0,"total":0}
```

- Exit **0 (GO pour le compteur)** : les cinq compteurs valent zéro.
- Exit **1 (HOLD)** : au moins un salon non expiré existe, même terminé,
  ou avec un statut inconnu, absent ou nul (`other`).
- Exit **2 (HOLD)** : aucune sortie JSON, erreur générique ; chemin absent,
  base illisible, schéma incompatible, corps JSON malformé (même expiré),
  expiration non entière ou incohérence d'agrégat. Ne pas traiter une
  erreur comme un zéro.

`total` est calculé séparément et doit être égal à la somme des quatre
catégories ; aucune valeur n'est négative. Le statut inconnu ne doit jamais
être assimilé à une absence de salon. Les lignes expirant exactement à
l'instant du comptage sont exclues.

Le WAL reste pris en compte : ne pas utiliser `immutable=1`, qui pourrait
masquer des transactions actives. Une lecture SQLite peut prendre des verrous
ou utiliser des fichiers auxiliaires WAL/SHM ; aucune écriture du contenu de
la base n'est effectuée. Si les fichiers auxiliaires ou droits empêchent la
lecture sûre, conserver HOLD et ne pas changer les droits pour contourner
le contrôle.

**Condition H24 de migration** : après arrêt de la création de nouveaux salons,
ce compteur ET les vérifications indépendantes prévues doivent confirmer le
zéro intégral (y compris `finished` et `other`). Toute divergence, tout total
non nul ou toute erreur impose HOLD. Le résultat est une photographie, pas
une autorisation de migration ou de redémarrage ; garder la création bloquée
jusqu'à la décision et recontrôler au moment de la maintenance.

Test local uniquement, sur bases synthétiques Node 24 :

```text
node --test qa/private-drain-count.test.mjs
```

Aucune base de production n'a été ouverte pour cette implémentation.
