# A11-E — recette de révision moteur 0.14.1

Candidat local issu du point d'intégration `3d7f7f8` (merge A11-C, dont le commit `0477cfa`). A11-B `d7f8f6c` et A11-D `c28f0f1` sont intégrés dans cette branche isolée uniquement. Aucune modification du site, d'un serveur ou de données de joueurs.

## Versions réelles de référence

- Source de production historique : `44ae35578c05d26aadef5d4fe968c39769997bec` puis `1f6da29a96c43bbf1dd71067e4684c75d701a603` (documentation de la mise en ligne Alpha 0.16.6). Le diff entre ces deux SHA ne concerne que `docs/PRIVATE-PUBLIC-RELEASE.md` et `docs/ROADMAP.md` : code moteur/codec identique. Le package de cet ancien checkout est `0.16.6` et `ENGINE_REVISION` est `0.14.0`.
- Candidat : `ENGINE_REVISION='0.14.1'` dans `public/echiquier/match-schema.mjs` (unique identité moteur), propagée au codec, à la projection privée, au journal PvP et à l'enregistreur/vérificateur IA. `CODEC_VERSION=1`, version de document IA 1, protocole HTTP 1 : formats et enveloppes ne changent pas. Le changement est sémantique : verdict terminal Venari, clé de répétition EP conservatrice.
- Proposition de version de l'application à la prochaine livraison : Alpha **0.16.7**. Badge, package app, libellé et paramètres de cache restent volontairement à `0.16.6` sur cette branche de recette ; la publication coordonnée devra mettre à jour ces éléments ensemble, notamment les imports versionnés du moteur et les assets clients.

Les notes A11-B et A11-D décrivent les candidats séparés avant révision ; A11-E est la décision de distinguer explicitement leurs règles une fois réunies. La preuve de répétition avec bonus demeure conservatrice, non exhaustive (voir A11-D).

## Jeu de fixtures historique vérifiable

`qa/fixtures/engine-0140.json` est un fichier synthétique, construit par les API **de l'ancien moteur** dans un checkout détaché et propre à `1f6da29`. Aucun journal de joueur n'a servi de source. SHA-256 du fichier UTF-8 : `793db973b70eecaacc1abe2d3c01f9870a6d8b2bba9f909a519eff182a4e60d3`.

Régénération (un checkout de référence propre est exigé ; l'écriture UTF-8 directe évite une conversion d'encodage console Windows) :

```powershell
node qa/generate-engine-0140-fixtures.mjs <ancien-checkout-exact> qa/fixtures/engine-0140.json
```

Le générateur refuse les mauvais SHA et les checkouts legacy modifiés. Avant d'exporter, il vérifie sous 0.14.0 le décodage/réencodage canonique, les empreintes, le rejeu privé complet, et le vérificateur IA/bundle 0.14.0. Une deuxième génération depuis les mêmes sources a été comparée octet à octet, SHA identique.

Deux scénarios :

1. Excalibur vs Excalibur, e2-e4 puis deux cycles des Cavaliers : snapshot après le premier coup (FEN EP e3), après un cycle (FEN EP `-` mais clé historique de e3), après deux cycles (ancien compteur 2, pas de nulle). Les actions sont enregistrées par le vrai A05 avec statut `interrupted`, et validées par son ancien vérificateur (9 actions). Le journal privé est également reproduit sur l'ancien moteur.
2. Dernière pièce de Khora = Venari avant capture : identité `venari` placée comme dans la formation Khora, baseline synthétique enregistrée, capture réelle par le Roi. Le droit de réapparition est programmé mais le verdict historique faux « Rois seuls » est authentiquement celui de 0.14.0, et son rejeu privé reste cohérent avec ces anciennes règles.

## Recette 0.14.1

`qa/engine-revision.test.mjs` a d'abord échoué tant que la révision moteur était 0.14.0, puis passe avec 0.14.1. Il contrôle que chaque snapshot 0.14.0, y compris ceux dont la clé actuelle ne contient pas d'EP, est refusé avec `Unsupported private snapshot version`, et qu'une entrée de journal 0.14.0 greffée sur un nouvel état est refusée par version. Les octets/objets de la fixture contrôlée restent inchangés.

A11-C rend l'ancien match IA réellement listable avec `incompatibleCount=1`, exportable individuellement, exportable également dans une enveloppe de bundle du nouveau moteur. Rien n'est rejoué par le nouveau vérificateur pour cette révision (`UNSUPPORTED_VERSION`, `checkedActions=0`). Lecture, export et refus de l'ancien match n'ont provoqué aucune écriture/effacement dans le stockage mémoire de fixture. L'export individuel conserve version, résultat, FEN et empreintes d'origine. Le bundle mixte garde l'identité **de chaque match**, même s'il est produit avec un en-tête exporteur 0.14.1. Une partie 0.14.1 démarrée dans le même store et jouant exactement les mêmes actions se termine réellement par triple répétition ; son rejeu IA et privé est valide, l'ancien match distinct est conservé sans mutation. Le nouveau vérificateur ne déclare pas les deux résultats comme compatibles.

Les tests A11-B et A11-D couvrent également : retour Venari après trois tours, retour consommé, deux camps, Laika anticipée, EP inerte, EP légitime standard et Zephyr couture deux camps, feu Nezha/Ember et sécurité du Roi, pas gratuit Chroma qui rend un futur EP possible. L'ancien probe A11-B qui reproduisait le défaut EP est désormais vert dans ce candidat (3 passages, triple). La FEN jouable n'est pas normalisée, seulement la clé de répétition.

## Conditions de livraison (HOLD jusqu'à la recette de publication)

- Avant changement d'arbitre, vérifier **zéro salon non expiré** en tout état `lobby`, `playing`, `finished` afin de ne pas interrompre une partie ni supprimer/rendre illisible un replay PvP encore dans sa fenêtre de conservation. Ne pas ouvrir de nouveau salon entre le contrôle et la bascule. Aucun contrôle ou changement de DB n'a été exécuté par cette branche de recette.
- Ne pas réécrire les anciennes clés `seen`, les états, verdicts ou empreintes, ni convertir leurs en-têtes en 0.14.1. La séparation explicite évite l'ancienne erreur démontrée d'import partiel d'un snapshot au compteur de répétition incohérent.
- Garder le SHA historique exact et son vérificateur en lecture seule. Si quelqu'un demande plus tard la vérification d'un journal IA 0.14.0, exporter **le match individuel**, le vérifier à l'aide de l'ancien code (par exemple `node tools/verify-ai-replay.mjs <export-individuel.json>` depuis le checkout historique). Un bundle mixte 0.14.1 ne doit pas être présenté comme un bundle entièrement vérifiable par le moteur ancien. La nouvelle UI conserve l'export, elle ne contient pas un moteur dual ni une conversion automatique.
- La révision moteur n'est pas un format nouveau : codec, protocole et API inchangés. Ne déployer que la release d'application 0.16.7 coordonnée (moteur et cache assets cohérents), après contrôle indépendant des ressources site et de l'arbitre. Aucun déploiement dans cette recette.
