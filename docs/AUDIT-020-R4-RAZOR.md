# Audit 0.20 passe 4 — Ailes rasoirs : garde distincte de la forme

Base : `374c484`, moteur 0.14.6 avant révision d'intégration. Arbitrage collégial validé. Aucun changement de version, paquet ou publication dans ce lot.

## Règle

- Le lancement d'Ailes rasoirs applique deux horloges indépendantes : `razor` pour la forme de mouvement (Roi + Cavalier), `razorGuardUntil` pour la protection anti-pions. Elles démarrent avec la même valeur (quatre demi-coups). Les contournements de protection existants continuent d'agir ; Sonar ne purge pas la garde.
- Toute purge centrale retire la seule garde anti-pions. La forme reste intacte, sans apparition surprise d'une ligne de Dame ou retour prématuré à sa géométrie. Pillage ne gagne sa protection lourde que si au moins une protection réellement active a été retirée. Une seconde purge du même effet déjà retiré ne requalifie pas le bonus.
- Le report de sécurité du retour à la forme Dame ne rallonge pas l'horloge de garde. La garde expire et est supprimée indépendamment ; la clé de répétition conserve uniquement la durée encore active de chacune des horloges.
- Le schéma canonique valide le nouvel entier non négatif et interdit une garde sans forme ou dépassant la durée de cette dernière. Le stockage Ventre décale les deux horloges ensemble ; Ballon ne suspend aucune horloge. Les pouvoirs actuels de stockage excluent les Dames, donc les tests de retour sont explicitement des fixtures synthétiques acceptées par le codec et non des trajectoires présentées comme atteignables.
- En solo, la case signale la garde (classe shield et texte distinct) seulement tant qu'elle est active. Dans les deux modes, le registre de statuts distingue forme et protection, leurs durées et leurs règles. La projection Conclave, l'inspecteur et l'aperçu utilisent ces statuts canoniques.
- La documentation explicite cette règle pour Titania et Hildryn.

## Contre-test associé : Xaku / Portée

Vrai lancement de Vast Untime contre une Dame sous Ailes rasoirs dans chaque camp : le saut était refusé alors que la description de Xaku exclut explicitement sa réduction de portée sur cette forme. Test rouge puis vert après exemption **uniquement** du malus `xakuSlow` lorsque la transformation est active. La Dame non transformée est toujours réduite à six cases ; les limites de portée de Warcry et Ophanim restent appliquées, pour la géométrie légale et la carte d'attaques. L'inspecteur indique désormais la suppression du saut de Cavalier lorsque la portée est effectivement limitée à une case, au lieu de promettre le saut.

## Preuves

`qa/audit-020-r4-razor.test.mjs` : 16/16 cas. Pillage dans les deux orientations, première protection réelle et seconde purge (CD accéléré explicitement ; le CD normal dépasse la durée de la protection), état pur et rejeu d'intents, prévisualisation, carte d'attaques, garde d'origine, prolongation de sécurité dans les deux camps, Sonar, Nyx, Styanax, exclusivité Neutralize, inondation Hydroid, horloges et codec, stockage synthétique, Xaku et projection de portée sous Warcry. Validation des mutations canoniques invalides et de la clé de répétition. Onze cas rouges sur douze avant première implémentation ; deux rouges Xaku et un rouge de présentation sous Warcry avant correctifs ciblés.

Suites historiques ciblées : wave4/7/8, terrain, private-codec, presentation, tactical-notes, R3 P1P2, R3 P4B, 25 validations supplémentaires (L20 buffs, répétitions de purge et P1–P3), toutes vertes. Chrome Conclave local (`qa/l20-buffs-browser.test.mjs`) : activation Titania, Pillage adverse réel, forme et garde distinctes, inspecteur desktop et mobile, pas de régression Trinity/Wukong.

Chrome solo/hotseat (qa/browser.test.mjs) : partie jouée depuis la formation standard, Dame h5 transformée, classe shield et annonce anti-pions présentes, Pillage de g6 retire la garde, un saut h5→f6 reste possible. Suite navigateur complète verte, sans exception JS.
