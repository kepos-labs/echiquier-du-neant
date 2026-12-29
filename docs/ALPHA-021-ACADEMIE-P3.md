# Académie 0.21 — Spécialistes (P3)

Base `6c086fa`, branche isolée `feature/021-academy-p3`. Modules ESM natifs, aucune modification du moteur, du contrôleur, de l'HTML, de l'économie ou du Conclave. Pas de publication.

## Contenu livré

`public/echiquier/academy-p3.mjs` expose `lessons` dans l'ordre exact de `FRAME_TIERS[2].keys`. Les 24 Warframes sont **Ember, Frost, Loki, Nova, Limbo, Saryn, Protea, Ivara, Wisp, Ash, Oberon, Sevagoth, Dante, Lavos, Gara, Nezha, Baruuk, Narin, Citrine, Hydroid, Octavia, Qorvex, Temple, Nokko**. Aucun ancien spécialiste P2 n'est compté ici.

**120 exercices : 72 pouvoirs distincts joués, 24 passifs, 24 défis.** Chacun a objectif/indice en français, intention moteur légale, simulation isolée, résultat concret vérifié, feedback expliquant l'effet. Les objectifs spécifient le camp adverse pour les 14 exercices réactifs (`learnerSide:'b'`) ; la Warframe étudiée reste blanche. 58 exercices signalent explicitement une position préparée. Les 3 pouvoirs sont les 3 premières étapes de chaque module, puis le passif et le défi. Chaque module donne T, CD et charges des pouvoirs, en expliquant que le mode rapide de l'Académie sert à l'entraînement.

Les défis exercent notamment des cas distincts et récents : bénéfice de bonus Ember, glissade ennemie Frost, échange Loki sur portail, déplacement gratuit d'orbe Nova, parade d'échec Limbo, propagation Saryn, rappel Protea, tyrolienne Ivara, rappel Wisp, contre Hémorragie Ash, Reckoning sur sol béni, déclenchement Moisson Sevagoth, Tragédie de Dante, Sonde rangée Lavos, coupe Gara sans mur, absorption Halo Nezha, immunité contre Berceuse Baruuk, Hakchum non chargé Narin, capture sur Cristal Citrine, poussée sur eau Hydroid, rappel adverse Wisp près de Maillet Octavia (règle R4), Radiation Qorvex, Cri Temple sans Sync et déclenchement unique Nokko.

## Contrat et preuves

`qa/academy-p3.test.mjs` : **121/121 GREEN**. Le test d'inventaire compare les 72 IDs aux pouvoirs réels, dans le bon ordre, et garantit 120 IDs d'étape distincts. Pour les 120 exercices : fixture créée deux fois identique, solution proposée par le moteur, cible illégale refusée sans mutation, autre action légale acceptée par le moteur mais refusée par le validateur pédagogique, solution réussie avec effet concret et Roi en sécurité, validation sans mutation, reset reconstruit identique. Validation supplémentaire par `applyIntent`/`encodeCanonical` et `replayJournal`, digest égal au jeu direct pour les 120 états synthétiques ; pas de réseau utilisé ni de prétention à une ouverture de partie réelle.

Lecture du jeu existant : les ancres de cimetière (Inferno), les variantes `mode:`, les pouvoirs bonus (orbmove/anchorRecall/willoRecall) et les sélections composites `chakra:`, `cut:`, `frost:`, `creuset:` sont déjà supportés par les contrôles du jeu. Le validateur compare le mode, la source et l'arrivée *résolue* de l'intention, plus l'effet observé (nécessaire lorsque la cible choisie diffère de la destination réelle). Il ne lit pas une chaîne de texte pour décider du résultat. Les boutons et l'enchaînement réel du contrôleur Académie restent à valider dans la recette intégrée desktop/mobile ; le module ne déclenche aucun auto-play.
