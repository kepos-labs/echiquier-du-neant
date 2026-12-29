# L20 — Révision moteur 0.14.3

Base exacte du produit Alpha 0.19 : `29a1bb9592340816ec02daf9338b1f12bc29ffa1` (0.14.2). Alpha 0.20 prévoit des changements effectifs de durées/buffs, donc révision distincte avant intégration des lots mécaniques. Ce commit **ne modifie aucun comportement de jeu** : seule constante produit `ENGINE_REVISION = '0.14.3'` dans `match-schema.mjs`. Version applicative 0.19.0 et cache 19.0 conservés jusqu'au stamp de sortie. Codec, enveloppes, protocole, schémas/identités de stockage/localStorage/IndexedDB, politique de progression et autorité profil inchangés.

## Preuves historiques

`qa/fixtures/engine-0142-l20.json` généré **avant** le bump depuis le checkout exact 29a1bb9, en mode rapide et graine fixe, exclusivement synthétique. Chaque groupe est une vraie suite de commandes du moteur :

- Ember contre Volt : 3 Immolations effectivement consommées, première Flamme acquise au tour d'activation, puis véritable Boule de feu bonus après les trois gains. 8 actions.
- Trinity contre Volt : Puits de vie (buff représentatif), échéance historique `wellGuard=2` après lancement au demi-coup 0, puis actions jusqu'à expiration. 4 actions.

Snapshots initial / après première action / final canoniques et empreintes SHA256, journaux de commandes, replays IA et leur stockage/export exacts. Sur 0.14.2, vérificateur IA et rejeu canonique validés avant génération du fixture ; bundle 2/2 vérifié. Aucun ancien fixture (0.14.0/0.14.1 ou Aqualames) modifié.

## Compatibilité

Le test `qa/l20-engine-revision-0143.test.mjs` RED sur 0.14.2 puis GREEN sur 0.14.3 garantit :
- snapshots 0.14.2 explicitement refusés, idem journaux et actions d'ancienne révision sur snapshot courant ; rejet IA `UNSUPPORTED_VERSION` sans exécution d'action ;
- anciennes parties IA listables et exportables, objets historiques exacts, pas de réétiquetage, pas d'écriture du stockage lors de lecture/export/refus. Faux relabel 0.14.3 échoue à `INITIAL_STATE_MISMATCH` par ancien hash ; tentatives collision d'identité refusées. Export mixte affiche la révision actuelle pour l'enveloppe d'export seulement, conserve 0.14.2 dans chaque match ancien ;
- les mêmes intentions enregistrées de nouveau sous la révision courante sont vérifiées par rejeu canonique et IA, sans exiger égalité des effets entre anciennes/nouvelles règles ; profil frais synthétique byte-identique, nouvelles écritures uniquement dans le journal IA ;
- vrai nouveau salon loopback en mémoire : protocole 1, moteur 0.14.3, sélection Ember/Trinity et coup joué ; aucune migration de DB ou requête de production.

La suite `engine-revision.test.mjs` conserve les preuves des plus anciennes versions. L'audit IA garde les anciens fichiers intacts et actualise uniquement les attentes de révision actuelle. Aqualames : la fixture synthétique continue d'être construite par le vrai moteur importé, l'ancien journal 0.14.1 reste incompatible ; le test lie PRIVATE_ENGINE_VERSION à la constante du moteur courant. Même principe pour Dagath. Nouveau test intégré à `npm test`.

## Garde de déploiement future 0.20

Avant une bascule serveur 0.14.2 → 0.14.3, il faut drainer **tous** les salons non expirés : lobby, playing, finished (peuvent lancer une revanche), et tout état inconnu. Ne jamais interrompre ni supprimer un salon, ne pas migrer/relabeller une ancienne partie canonique pour la faire accepter par le nouveau moteur. Compteur agrégé seulement ; barrière externe + propagation et recompte zéro selon procédure autorisée. Un rollback éventuel doit respecter la même barrière et le même drain, préserver le profil IndexedDB autoritaire et ne pas restaurer une DB par-dessus des données récentes. Le changement de seule constante ne constitue pas un feu vert de publication : recette intégrée des buffs, stamp 0.20, contrôle serveur/ARM et WAN restent à effectuer.
