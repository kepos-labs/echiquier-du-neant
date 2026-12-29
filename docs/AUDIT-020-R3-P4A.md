# Audit alpha 0.20 — troisième passe, lot P4A

Base : `170b2d9`. Scénarios de laboratoire déterministes, deux camps, aucune partie live. Les descriptions courantes `FRAMES[frame].spells` ont servi de contrat (et non une ancienne version du roster).

## Correction démontrée : Vortex × Cage de Khora

Vauban–Khora : `7k/8/8/4P3/8/4p3/8/K7 b - - 0 1`. Khora lance Cage en d5. e5 est emprisonné, e3 libre. Vortex centré e4 doit sélectionner le premier occupant physiquement éligible (Nord puis Sud), donc le pion sud e3. L'ancienne sélection retenait le pion Nord bloqué par Cage et la validation finale annulait entièrement l'action, alors que le pion Sud remplissait les critères. Correction unique : filtrage `cageAllows(g,t,to,p.color)` avant la priorité et la simulation globale. Pas de modification de priorité ni de sécurité royale, ni du contrat physique de la Cage. Deux cas RED, puis GREEN (les deux camps, commandes canoniques et replay).

## Couverture exacte

Chaque pouvoir ci-dessous a deux scénarios positifs **avec assertion propre de résultat**, cible négative, rejet canonique sans mutation, zéro charge, CD actif, Silence et, pour les slots 2/3, verrouillage de kit. Le coup valide consomme exactement une charge et un tour, fixe son CD, ne laisse pas le Roi du lanceur en échec, et survit à la sérialisation canonique et au rejeu. Chaque FEN vérifie en plus que le Roi non actif n'est pas initialement en échec.

| Warframe | Pouvoirs testés |
|---|---|
| Dagath | wyrd, doom, rakhali |
| Rhino | rhinocharge, ironskin, stomp |
| Nekros | terror, soulpunch, shadows |
| Vauban | mine, photon, bastille (mode Bastille et régression Vortex) |
| Nidus | virulence, larva, ravenous |
| Equinox | rest, pacify, mend (Jour et Nuit) |
| Mirage | sleight, eclipse, prism |
| Khora | whip, ensnare, strangledome |
| Atlas | landslide, tectonics, petrify |
| Xaku | grasp, lost (Silence/Retraite), vast |
| Mesa | ballistic, gallery, peacemaker |

76/76 tests nouveaux : 66 matrice, 2 Vortex/Cage, 8 complémentaires (Rhino/Ancrage/bouclier, Rakhali/Ancrage, Virulence seule, Equinox dualité, Ensnare/Métamorphose, Égarés et Golem copié par Xaku, Batterie sans franchissement/deux obstacles, Ombres capturées ou expirées). 16/16 sous-tests Node de régressions : wave2, wave3, special, l19-dagath-doom, audit-020-larva, audit-020-mirage-autonomy, full-roster-interactions, audit. Les anciennes suites wave2/wave3/special exécutent aussi les passifs, et les effets prolongés (notamment Golem, Venari, Eclipse, Peacemaker et Destin). Ce n'est pas une exploration exhaustive de toutes les combinaisons possibles.

## Question de design conservée, sans mutation

Profanation de Nekros réduit aujourd'hui d'un tour la disponibilité d'Ombres quand le pion non royal et non pion visé est restauré par Décomposition de Nokko. Reproduction : `7k/8/2nn4/8/3R4/8/8/K7 w - - 0 1` avec c6 comme champignon actif ; capture d4–d6, identité sauvée à c6 sans entrée au cimetière, `shadows.unlockAt` 10→9. Le texte de Nokko décrit une capture suivie d'un retour, exclut explicitement Destin mais pas Profanation ; celui de Nekros parle de capture et non de perte définitive. Décision éventuelle à arbitrer plutôt qu'altérer ces règles.

Le digest historique et le changement de révision moteur sont à consolider par le responsable de l'intégration, comme les deux passes précédentes ; ce lot modifie un seul fragment mécanique et n'altère pas les anciens tests d'empreinte.
