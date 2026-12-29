# Révision 0.14.7 — arbitrages R4

Base de règles conservée : 374c484247fde269a14c9403d2ef3641c8b17d58 (application 0.20.0, moteur 0.14.6, codec 1). R4 change les règles : nouvelle révision moteur 0.14.7, même codec/protocole 1. Les anciennes archives ne sont ni retapées ni réétiquetées.

## Archive authentique 0.14.6

Le fichier qa/fixtures/engine-0146-audit020-round4.json a été enregistré avant modifications depuis un worktree détaché strictement propre de la base exacte. SHA-256 UTF-8 : e5f4c0cdc151bbbd6ee4a7765efdc86a6b54489e4747ee0420fd544e868fe314 (79 630 octets). Générateur reproductible : node qa/generate-engine-0146-fixture.mjs CHEMIN_BASE_PROPRE CHEMIN_SORTIE.

Titania / Hildryn en formation initiale, rapide, neuf intentions réelles : e2e4, e7e6, d1f3, a7a6, f3f5, h7h6, Razorwing f5, Pillage e6→f5, a2a3. Le moteur source prouve la transformation encore active à ply9, l'immunité aux pions non retirée, la capture e6xf5 impossible et l'absence de défense lourde acquise. Snapshot initial, intermédiaire (après Razorwing), final, journal, replay IA et export complet authentiques vérifiés par le moteur source. Aucun match privé réel.

Sous 0.14.7, qa/audit-020-engine-revision-0147.test.mjs exige :
- refus des snapshots/journaux/replays 0.14.6 avant leur exécution, ni relabel ni écrasement du stockage/profil ;
- mêmes intentions enregistrées de neuf, géométrie Razorwing conservée mais protection anti-pions levée, acquisition de défense lourde et capture e6xf5 désormais légale ;
- égalité canonique au rejeu et export mixte conservant les deux générations.

RED attendu avec le seul bump de version (gain de défense lourde non encore corrigé). Les cinq groupes historiques antérieurs sont verts sous le bump 0.14.7, de même que les 5 gardes de normalisation L18/L20 avec scope provisoire.

## Garde de portée source

Le nouveau scope qa/fixtures/audit-020-round4-mechanics-scope.json journalise le delta exact depuis la base R3, avec contexte inverse et SHA-256 de chaque source gelée. La normalisation est strictement CRLF→LF et cache 19/20 vers 17 comme auparavant. Les 22 sources règles, le schéma/codec et les sources de présentation concernées sont inclus. Les chemins relatifs repo complets permettent de suivre aussi server/ui/private-client.mjs. Aucune description n'est exclue des hashes ni des hunks de ce scope.

Le manifeste R4 possède un champ descriptions contenant uniquement les différences de chaînes FRAMES sur le commit revu (frame, id, previous, current), autorisées par liste fixe : Nekros passif, Titania Razorwing, Hildryn Pillage, Follie Plein air, Octavia Maillet. La garde L18 affirme les valeurs nouvelles exactes, puis associe les descriptions historiques exactes correspondantes après inversion intégrale des hunks R4, R3, R2 et R1. Les manifests historiques L19 et les empreintes L18/L20 ne sont pas modifiés.

Le scope de cette branche ne contient que le bump du schéma : il n'est pas le scope final. Après fusion et revue des arbitrages, depuis le checkout propre de leur commit intégré, exécuter :

    node qa/generate-audit-020-r4-scope.mjs HEAD qa/fixtures/audit-020-round4-mechanics-scope.json CHEMIN_BASE_PROPRE
    node --test qa/l18-normalisation.test.mjs
    node qa/audit-020-engine-revision-0147.test.mjs

Le générateur refuse une source produit inattendue, un texte cadre non autorisé, un commit non descendant de la base, un arbre source ou cible ne correspondant pas exactement au commit revu, un hunk ambigu ou une reconstruction différente de la base gelée. Après revue, inspecter et commiter le scope produit, puis lancer la recette globale. Ne pas regénérer le scope à l'aveugle pour faire taire un échec.
