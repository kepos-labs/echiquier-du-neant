# Échiquier du Néant — Direction VFX, symboles et planches Nano Banana

Brief de production alpha 0.14, référencé au moteur réel (commit d'intégration `2c0356a`). Aucun asset n'est incorporé par ce document. Illustrations originales, non officielles, sans copie des assets de Digital Extremes.

## 1. Périmètre et comptage

- **30 états visuels de terrain** : entrées de `tiles` dans `presentation.mjs`, comprenant les 3 modes de Kumihimo et les 2 réservoirs. Corrosion est stockée séparément (`g.corrosion`).
- **40 indicateurs actuellement reconnus** par `pieceStatuses` : 38 entrées de `statusRegistry` + `root` et `spores`. D'autres états réels ne sont encore visibles que dans le texte, le HUD, les classes historiques ou pas du tout ; ils sont recensés ci-dessous sans inventer d'effet supplémentaire.
- **24 archétypes sémantiques de statut** (S01–S24), **8 familles terrain** (T01–T08) et **18 familles de feedback** (E01–E18) : le langage des formes est partagé entre les 67 Warframes, non 201 illustrations indépendantes.
- **28 types logiques d'unité** : 6 classiques + 12 unités spéciales mobiles + 10 tokens/invocations. Les trois Démons nommés d'Uriel partagent `demon` ; variantes individuelles facultatives ensuite. L'Ombre de Nekros n'est pas un 29e type : elle conserve la silhouette d'origine avec un halo spectral ; Sevagoth a bien sa silhouette propre (`sevaShadow` → `shadow`).
- **7 planches, 104 motifs** : 2 planches 4×3 (spéciales, invocations) et 5 planches 4×4 (sol, structures, statut, impact, ressources). Il n'est pas nécessaire de dupliquer les assets par couleur de camp.
- Sources contrôlées : `engine.mjs` (`makeAction`, `commitAction`, `newGame`, `positionKey`, `captureResolution`, `availableSpells`), `terrain.mjs` (`pieceKind`, `reach`, `captureAllowed`, `protectionPurge`, `forceImmune`), `wave2-actions` à `wave11-actions`, `presentation.mjs`, `hud.mjs`, `game.mjs`, `progression.mjs`. Revérifier les branches conditionnelles et immunités lors de l'intégration : une clé interne ne constitue pas à elle seule une preuve d'effet actif.

## 2. Direction artistique : « le Néant sous verre »

Une console stratégique Orokin après l'effondrement : noir charbon `#141711`, olive sombre `#23291E`, ivoire patiné `#E9E0C6`, or désaturé `#D6B87D`, cuivre brun `#815B38`. Accents du Néant contrôlés : cyan `#75D9E5`, violet `#AB9AE3`, ambre `#F0BF73`, corail `#E88D83`, vert acide `#A9CB79`. Ornements géométriques gravés, légèrement asymétriques (la technologie a vécu), mais formes fonctionnelles simples et reconnaissables. Ni portrait ni logo ni capture du jeu : création originale inspirée de la science-fantasy et des arts décoratifs.

- L'échiquier reste fondamentalement un échiquier : cases lisibles, unité au centre, silhouette contrastée. L'énergie est concentrée à la base, sur un contour ou en bordure des cases. La lecture fonctionne sans couleur : cadenas, épée barrée, anneau hexagonal, viseur, mur plein.
- **Unités** : icônes de pièces taillées dans un matériau cérémoniel, silhouettes nettes à 24 px, belles à 56 px ; pas de minuscule décoration indispensable. Une forme par identité, point d'ancrage et taille identiques. Le rendu attribue blanc ivoire ou noir obsidienne (contour inversé, socle, symbole de camp) à partir du sprite neutre/masque. Un token immobile a un socle bas et un profil moins haut qu'une pièce royale ; un Cavalier spécial signale son identité par sa forme, pas par l'emploi de la silhouette d'un roi.
- **Terrains** : translucides au sol, relief uniquement pour un obstacle bloquant ; les frontières de zones 3×3 sont fusionnées dynamiquement. Feu = chevrons triangulaires, arrêt interdit = bordure diagonale, interception STOP = forme octogonale, glissade = chevrons tangents. Les trois modes Kumihimo ont des formes et couleurs différentes ; ne pas dessiner STOP sur Entrave/Stase.
- **Statuts** : deux micro-badges visibles maximum ; l'inspecteur explique tout avec nom, effet et durée. Bouclier absorbant = anneau hexagonal segmenté, absolu = anneau fermé double, conditionnel = demi-bouclier + pictogramme de restriction. Immobilisé ne signifie pas « n'attaque plus » ; Faille, Pétrification, portée et Voracité modifient la carte d'attaques selon le moteur. Ne pas colorer une pièce comme morte si elle peut toujours bouger.
- **Animations** : aucun GIF généré. Flash 80–120 ms, mouvement/onde 180–280 ms, fade 100–180 ms ; 350 ms max pour majeure. Aucun effet ne retarde la logique. Aucun écran secoué par défaut ; toute pulsation, flash ou mouvement décoratif doit être réduit/désactivé avec `prefers-reduced-motion` et option utilisateur. Ne jamais afficher une cible secondaire, un retour hors-jeu ou un effet non prouvé par le résultat simulé.
- **Compositing** : couche 1 damier/topologie ; 2 terrain ; 3 cases légales, échecs et aperçu ; 4 unité/token ; 5 base/contour de statut ; 6 badges chiffrés. Le sprite n'est jamais chargé avec une durée, lettre ou chiffre peint. Les valeurs sont du texte accessible.

## 3. Inventaire des états persistants, 24 familles sémantiques

Le registre existant n'est pas exhaustif. Les lignes regroupent les clés lisibles (`fx`, `frozen`, `team`, terrains, passifs) selon leur conséquence réelle. Les clés d'expiration/owner/group/id ne sont pas un statut à part entière. Les états à durée personnelle utilisent `turns[color]`, ceux à demi-coups `ply`, selon le moteur ; pas de durée fabriquée dans l'illustration.

| ID | Archétype à afficher / dessin vectoriel | Sources réelles et cas à distinguer |
|---|---|---|
| S01 | **Absorbant** — hexagone segmenté, éclat à rupture | `shield`, `shieldUntil`, `halo` (Rhino, Atlas, Kullervo, Nezha, Hildryn, Narin). Le Halo ajoute le contrôle de l'attaquant. |
| S02 | **Incapturable** — anneau fermé double | `eclipse`, `defy`, `aegisUntil`, Pacte/Hystérie/Sync, Mallet sous `ampliUntil`. Différent de l'absorption : capture non autorisée, sauf exception explicite. `aegisUntil` impose aussi immobilisation. |
| S03 | **Anti-pion** — demi-bouclier et petit pion barré | `parade`, `wellGuard`, `splinter`, `omamori`, `razor` ; Vitalité, `nightShield`, `blessing`, `jadeSong:grace`, `prismGuard`, `lightwell`, `aegis` de Koumei, `belly` de Grendel, Loki bord. Distinguer protections élargies S04/S07. |
| S04 | **Protection de classe/valeur** — bouclier avec symbole(s) de classe | `guard` (Dante, valeur matérielle), `triumph`, `blessing`, `nightShield`, `pillageHeavy` (protection anti-tour en plus), `dynarGuard` (Tour/Dame). `adaptKind/adaptUntil` du Conculyste : classe logique de l'attaquant, y compris custom. |
| S05 | **Protection de distance** — arcs concentriques + seuil texte | `kinetic` (longue distance, exception Cavaliers), `elude` (courte distance), Tisseuse aux bords d'Oraxia. Le filtre réel vient de `captureAllowed`. |
| S06 | **Protection directionnelle** — croissant orienté | `frontGuard` de Garuda ; direction selon camp, pas un cercle universel. |
| S07 | **Protection adaptive/conditionnelle** — demi-bouclier à encoche et type | `stripAdapt`, `stripBelly`, `stripBlessing`, `stripNight`, `stripDecree`, `stripJade`, `stripPrism`, `stripLight`, `stripVitality`, `stripLoki`, `stripWeaver`, `stoneStripped` inhibent une protection ; ne créent pas un nouveau bouclier. Montrer quand effectif, pas seulement lorsque le passif existe. |
| S08 | **Camouflage** — contour brume discontinu, distance 1 | `smoke` : seules certaines captures adjacentes, ne pas griser comme Faille. |
| S09 | **Immobilisation** — cadenas/chaînes socle, silhouette intacte | `g.frozen`, `stun`, `stunnedAt` ; givre, Stase, Rets, Piétinement. Pétrification séparée S16. Tenir compte d'Equinox Jour, Trinity, Oberon, `furyUntil`, `chromaEffigy` (immunités), et `tokenAt` (immobilité de construction, pas malus). |
| S10 | **Interdiction de capture** — épée barrée | `silence` sur pièce, `threadSlow`, Spores x2, auras ; mouvement et carte d'attaques normalement maintenus. Pas `team.abilitiesDisabled` (S23). |
| S11 | **Portée réelle réduite** — flèches tronquées & taquets, valeur | `slow`, `nyxRange`, `darkVerse`, `floodSlow`, `team.disarm`, `team.slow`, `team.xakuSlow`, `gloom` de Sevagoth. Utiliser `reach` + `pieceKind/specialLimit`; pas de faux plafond aux unités immunisées. |
| S12 | **Direction/ancrage restreint** — flèche avant barrée/cage frontière | `noAdvanceUntil`, `talons`, `talonsOwner`, `pinnedPawn` (Mag), `lantern` / `lanternAllows`, `cageAllows`. Pas une immobilisation globale. |
| S13 | **Anti-contrôle** — cadenas ouvert | `furyUntil`, `chromaEffigy`, `specialistAt`, `heavyImmune` d'Inaros (portée/capture), `blessedAt`, Trinity, Equinox Jour. Décrire l'immunité exacte. |
| S14 | **Anti-déplacement forcé** — ancre au sol et flèche réfléchie | `forceImmune`, Vauban, Equinox Nuit, Trinity pions du Roi, Styanax `phalanx`, Sol béni, décret `silk`, Pétrification. Ne protège pas de toutes captures. |
| S15 | **Faille** — contour inversé cyan/violet, transparence contrôlée | `rift`, `riftOwner`, `riftGroup`, `inRift`; même case physique, ni traversée normale arrêtée ni capture entre plans. Ne jamais dessiner hors-plateau. |
| S16 | **Pétrification** — fissure de pierre, silhouette grise | `petrified` (et `stoneStripped` le cas échéant) : bloque ligne, neutralise attaque, distinct du gel. |
| S17 | **Embrase/élément** — petite flamme au socle | `burned` et liste `g.burned`, compteur flammes Ember ; ne pas confondre pièce embrasée et case en feu. `sulfurMark` relève aussi de S19. |
| S18 | **Exposition/brise-protection** — réticule fendu | `sonar`, `radiationUntil`, `crystalUntil`, `crystallizedUntil`, `givre`, `cyteMark` (repérage à travers un obstacle ciblé, pas suppression automatique universelle), `ammoUntil` (bypass attaquant), Jade Fureur et Voruna isolé ; distinguer purge effective et simple marque. |
| S19 | **Marque empilable** — pastille + nombre/nom | `spores`, `sporeOwner`, `idle`, `ink`, `inkOwner`, `givre`, `sulfurMark/sulfurOwner`, `mark/markOwner`, `ashThreatTurn`, `stillTurns`, `trap` ; valeurs utiles si effet actif. |
| S20 | **Lien ciblé** — ligne fine et nœuds d'extrémité | `curseId/curseUntil/curseOwner`, `laikaLink/laikaLinkUntil/laikaLinkOwner`, `vampire/vampireOwner`, `wellGuard` / relation Puits de vie si présente, `thrall`, `talons`. Un lien survolé s'éclaircit, pas un tableau de fils opaques. |
| S21 | **Marque de gain/bonus** — nœud lumineux et losange | `cathodeUntil`, `ammoUntil`, `riposte`, `ballistic`, `hasteAt`, `crystallizedUntil`, `golemUsed`, `amaniteUsed`, `mesaMoved`, `trap` sur clone. Décrire déclencheur et échéance ; pas de flags comptables comme malus. |
| S22 | **Morphologie/mode** — icône géométrie alternative et posture | `brother` + `activeBrother`, `razor` (Dame → Roi/Cavalier), `jadeSong`, `sevaShadow`, `shadow` Nekros, `special` Méruline→Cavalier, `twin`, `venari`, `golem`, `laika` et autres spécialisées. Forme de pièce et mini-diagramme de mouvement dans l'inspecteur. |
| S23 | **Pouvoirs verrouillés** — onde barrée (Silence) vs cadenas boutique | `team.abilitiesDisabled`; côté dock : `info.lockedShop`, `disabled`, `remaining`, `wait`, `unlockWait`, `restraintBlocked`, `bonus`, `free`, `spellActions.length`. Silence (temporaire), disponibilité T, récupération CD, charge épuisée, ressource manquante, absence de cible légale et achat verrouillé sont différents. |
| S24 | **Marque spatiale sans obstacle** — balise transparente | `anchor/anchorUntil` (Protea), `willoDest/willoAt` (Wisp), `thornAt` (Chroma), `solarFile/solarUntil`, `peaceId/peaceUntil`, `ampliCenter/ampliUntil`, `gloom`, `aqualames`, `lantern`, protections/zones `team`, cases réservées Ballons. Marqueur de case sans fausse pièce. |

**Ne pas dessiner comme états permanents :** `hasMoved` (roque/en passant interne, utile uniquement en info), `expires` (badge durée si invocation), identifiants `id`, `owner`, `...Owner`, `...Group`, `...Used`, `...Pending` (affichables dans un widget quand ils décrivent un retour encore possible/imminent), `decompositionUsed`, `evadeUsed`, `immortalUsed`, `merulinaDissipated` (ressource consommée/une fois par match, pas un malus). Les clés de purge `strip*` enregistrent une exemption ; vérifier protection effective. Les `expires`, `until`, `ready`, `bonusAt`, `storedPly`, `storedTurns`, `ply`, `turns`, `seen`, `rngSeed/rollIndex` ne deviennent jamais une texture.

## 4. Inventaire exhaustif du terrain (30 modes) et des zones dérivées

| Famille | Clés/modes moteur, labels | Dessin fonctionnel SVG/CSS + illustration décorative |
|---|---|---|
| T01 Mur | `wall` (glace / Tectonique), `glass`, `anvil`, `pillar` | Volume bas biseauté, trame pleine, bordure épaisse. Même codage bloquant, matériau différent. `wall` ne porte pas toujours une origine fiable : un mur générique et teinte par owner/kit suffisent. |
| T02 Interception | `mine`, `web`, `alchemical` | Forme centrée arme/piège ; STOP seulement sur interception effective. Toile : hors Roi/Tisseuse, selon `webStops`. |
| T03 Fils de Koumei | `thread.mode:slow`, `:stasis`, `:barrage` | Entrave = corde diagonale ambre + épée barrée ; Stase = nœud triangulaire bleu + cadenas ; Barrage = tresse octogonale corail + STOP. Contour continu groupé, s'éteint au déclenchement. |
| T04 Glissade/rebond | `ice`, `spring` | Surface fine, chevrons direction au survol ; l'arrivée est le résultat moteur, pas le motif. |
| T05 Terrain conditionnel | `fire`, `noStop`, `flood`, `g.corrosion` | Feu triangulaire bloque occupation/traversée hors immunité ; champ noStop bordures hachurées « arrêt interdit », traversable ; eau ondulée + purge/portée selon arrivée même forcée (exceptions Cavaliers assimilés) ; corrosion grain vert avec pion barré (pions adverses seulement). |
| T06 Liens de cases | `portal` (Trou de ver), `zipline` (Tyrolienne) | Anneau double apparié A↔A et attache linéaire distincte ; courbe SVG à la demande ; numéro apparié ajouté par code, pas peint. |
| T07 Marqueurs actifs | `orb`, `photon`, `blackhole`, `reap` | Orbe déplaçable (action gratuite), réticule de frappe programmée, puits gravitationnel, marque Moisson. Différencier visuellement ces marqueurs de murs et pièces capturables. |
| T08 Zones de soutien/contrôle | `bastille`, `cage`, `infested`, `reservoir.mode:haste`, `reservoir.mode:vitality`, `blessed`, `lightwell`, `jadeWell` | Périmètre fusionné, remplissage 10–15 %, symbole d'effet au centre. Bastille interdit entrée adverse, cage interdit franchissement de sa frontière, Voracité case de capture frontale des pions ; réservoir Hâte = double chevron, Vitalité = bouclier-pion ; Sol béni, Sanctuaire évolutif et purification Jade distincts. |

Autres géométries réelles qui **ne sont pas des `terrain.kind`** mais doivent être rendues en surcouche SVG : couture a↔h Zephyr (Split-Vector d'échec), frontières Jour/Nuit d'Equinox a–d/e–h, Cataclysme Limbo (groupe Faille), couronne `gloom` de Sevagoth, `solarFile` Wisp, `ampliCenter/ampliUntil` Octavia, aura Prism Citrine, Maillet et Champignons (adjacence/zone réactive), Lanterne Titania, `peaceId` Mesa (cases menacées), liens de protection/riposte, halos de Maîtrise de la case (centre Koumei, bord Loki/Oraxia, camp Grendel/Trinity), marqueurs de sort gratuit (Ancre, Feu follet, pas de Chroma). Réserver une case Ballon sans faux mur ; Ventre n'occupe aucune case. Les périmètres et zones ne doivent jamais être dérivés à partir d'une simple illustration : le snapshot moteur fournit la zone ou l'on s'abstient.

## 5. Pièces et tokens — planches dédiées distinctes des FX

`pieceKind` est la clé logique de référence. Plusieurs unités utilisent le même type physique FEN (`n`, `q`, etc.), donc **ne pas identifier via FEN seul**. Base blanche/noire générée par CSS/SVG ou palette/masque recoloré, pas par deux séries de dessins différents.

### 5.1. Pièces mobiles spécialisées : 12 types, 12 motifs (planche C, 4×3)

| Cellule | Clé `pieceKind`, source | Silhouette / repère immédiat | Géométrie à afficher en mini-diagramme (code) |
|---|---|---|---|
| C01 | `golem`, `fx.golem`, Atlas | Golem : torse trapu pierre, poings carrés, socle large | Pas du Roi non royal |
| C02 | `venari`, `fx.venari`, Khora | Familier félin : tête basse, oreilles et queue courbée | Cavalier |
| C03 | `laika`, `fx.special`, Brysko | Molosse Sentient : tête canine angulaire, oreilles pointues | Cavalier |
| C04 | `sentient`, `fx.special`, Caliban | Conculyste : carapace biscornue, deux lames latérales, losange central | Fou 3 ou orthogonale 1 |
| C05 | `merulina`, `fx.special`, Yareli | Monture aquatique, double aileron profil net posé sur socle | 1–3 cases orthogonale/diagonale |
| C06 | `seraph`, `fx.special`, Jade | Séraphin : couronne triangulaire, deux ailes symétriques larges | Dame limitée à 4 |
| C07 | `weaver`, `fx.special`, Oraxia | Tisseuse : arachnide style, abdomen rond, pattes angulaires | Orthogonale 4 ou diagonale 1 |
| C08 | `demon`, `fx.special`, Uriel | Démon à cornes courbes, tête compacte, rune triangulaire | Diagonale 2 ou orthogonale 1 |
| C09 | `twin`, `fx.twin`, Wukong | Jumeau : masque de singe géométrique et anneau double, unique forme répétée | Tour 3 + Fou 2 |
| C10 | `sirius`, `fx.brother`, Sirius & Orion | Frère solaire : étoile quatre pointes, couronne haute | Fou + orthogonale 1 |
| C11 | `orion`, `fx.brother` | Frère gravitationnel : croissant angulaire et noyau sombre, silhouette horizontale | Tour 4 + diagonale 1 |
| C12 | `shadow`, `fx.sevaShadow`, Sevagoth | Ombre : manteau asymétrique étroit, capuche vide, griffes | Cavalier non royal |

**Variantes ultérieures facultatives** : `demonName:Catenach` (cornes courbes), `Gulphagor` (massif, cornes larges), `Vythelas` (élancé, deux cornes droites et queue bifide) partagent exactement le même déplacement et le même type `demon`. Les différencier par variante visuelle et nom si souhaité, pas par une nouvelle catégorie d'attaque ; Razorwing de Titania (`fx.razor`) transforme la silhouette de Dame temporairement mais reste la même unité en moteur. Ajouter un halo/ailes de géométrie alternative, éventuellement une variante de sprite, pas un « 13e type spécialisé ». Méruline devient Cavalier standard si dissipée.

### 5.2. Tokens/invocations : 10 types + 2 accents non-unités (planche D, 4×3)

| Cellule | Clé moteur/logique | Illu silhouette avec base basse distincte |
|---|---|---|
| D01 | `token:'decoy'` | Leurre : mannequin rigide sans visage sur un petit support circulaire, immobile. |
| D02 | `token:'clone'` | Clone : pion fantôme à second contour asymétrique, mobile non capturant, distinct du vrai pion. |
| D03 | `token:'mue'` → `molt` | Mue : enveloppe/écorce creuse fendillée posée au sol, non humaine. |
| D04 | `token:'turret'` | Tourelle : petit mécanisme sci-fi défensif abstrait à lentille et socle, pas de détail d'arme réaliste. |
| D05 | `token:'effigy'` | Autoportrait : silhouette de carton plié, châssis d'encre comme leurre sacrifiable. |
| D06 | `token:'oversphere'` | Oversphère : sphère électrique suspendue dans une bague ouverte, pas un portail. |
| D07 | `token:'prism'` | Prisme : gemme facettée verticale sur base à trois pieds, rayons courts. |
| D08 | `token:'mallet'` | Maillet : résonateur musical vertical et rond, trois ondes concentriques à la base. |
| D09 | `token:'mushroom_amanite'` | Amanite : chapeau bombé, grosses taches, base étroite ; effet entrave distinct. |
| D10 | `token:'mushroom_dawn'` | Bonnet de l'Aube : chapeau fuselé ouvert en fleurs, nervures radiales ; aide alliée. |
| D11 | `fx.shadow` Nekros (accent, pas type) | Halo spectral creux au socle, à appliquer à la silhouette classique déjà présente. |
| D12 | `g.offboard[].type:'balloon'` (accent, pas type) | Ballon d'encre stylisé avec corde et anneau réservé, sans pièce peinte. |

Les 6 classiques (`p,n,b,r,q,k`) restent Unicode/SVG existants pour le lot P0. Une planche de refonte classique éventuelle après validation de C et D pourra harmoniser tailles et silhouettes sans toucher à la compréhension des pièces.

## 6. Événements : quoi animer et à partir de quelle preuve

| ID | Événement / source | Rendu (SVG/CSS animé, accent bitmap F si utile) |
|---|---|---|
| E01 | `moves` normal, dernier coup, sélection | translation silhouette, ghost survol/focus, destination exacte 120–180 ms ; flèche pleine SVG |
| E02 | capture classique, `captures` avec identité retirée | éclat bref à l'arrivée, retrait cible, compteur captures ; pas d'animation de violence |
| E03 | élimination par pouvoir (`destroy`, retrait commit), sacrifice allié | dissipation/éclats + marque croix, distinguer capture et sacrifice au journal |
| E04 | `captureResolution:'shield'` / `'halo'` | anneau qui se fend et rebond réel ; Halo peut appliquer contrôle à l'attaquant. Cible reste ; ne pas déplacer visuellement attaquant sur cible comme prise réussie |
| E05 | `captureResolution:'evade'` / `'effigy'` | scintillement d'esquive, effigie sacrifiée clairement séparée ; même origine/retour attaquant |
| E06 | `captureResolution:'merulina'` | monture se dissipe, même ID devient Cavalier sur sa case. Différent d'un respawn |
| E07 | `storedIds` + `offboard` Ventre/Ballons | miniature passe du plateau au dock ; réservée Ballon vs aucune case Ventre ; retour calculé moteur uniquement |
| E08 | résurrection/invocation/reprise (`revive`, `recalledIds`, Venari/Laika/Jumeaux/Nokko) | matérialisation, ghost et points d'ancrage exacts ; distinguer unité déjà en jeu qui survit de nouvelle unité |
| E09 | `moves` force/auto/swap : attraction, repoussement, échange, rotation, clones, frère inactif | vectorielle orange directionnelle, flèches simultanées ; source/arrivée réellement résolues, pas direction déduite d'un motif |
| E10 | `springRebound`, glissade, `land` | chevrons cyan/ivoire, ghost sur arrivée ; séquence incomplète = segment résultat en pointillé, ne pas inventer l'intermédiaire |
| E11 | portal/zipline/teleport, rappel Ancre/Willo/Chroma | arc de Bézier, halo entrée/sortie, petit fondu, pas de traversée fictive du centre |
| E12 | mine/web/alchemical/thread barrage, interception | octogone STOP, flash court du piège consommé et marqueur d'effet réel ; Entrave/Stase ne sont pas des STOP |
| E13 | couture a↔h, `checkPaths` trace d'attaque | flèches coupées à la bordure et reprises à l'autre avec même couleur/chevrons (y compris échec rouge), aucune fausse ligne traversant plateau |
| E14 | nouveau vrai gel/capture interdite/portée/Faille/Pétrification | pulse du badge au changement d'état, `simulateLegalOption` et comparaison avant/après ; une immunité qui annule un gel ne déclenche pas d'effet de gel |
| E15 | mur/terrain créé, brisé, expiré, zone active, purge | relief qui monte 150 ms, brisure fine, contour 3×3 fusionné ; disparition au vrai tour d'expiration. `protectionPurge` = bouclier qui s'ouvre, pas une capture |
| E16 | chaîne/résonance/aura électrique : Gyre, Qorvex, Nokko, Prism, Uriel | rayons courts par cibles réelles, un flash à chaque nœud ; on ne donne pas un chemin aux cibles dont le moteur ne fournit pas trajet |
| E17 | cooldown/charge/ressource, `decreeAward`, `koumeiRoll`, retour défi | animation jauge et petit flash sur segment changé, dés et valeur véritables en texte ; aucune animation de dé aléatoire séparée de PRNG |
| E18 | échec, pat, mat, résultat, abandon, crédit Vestiges, unlock/prime/contrat | bandeau court lisible (`boardBanner`, `outcome`, `ledger`), icône distincte victoire/défaite/nulle/abandon. Crédit au moment de sauvegarde confirmée seulement, pas au clic de récompense |

Les événements E01–E18 sont 18 familles de feedback, pas une demande de GIF par pouvoir. La majorité doit être vectorielle ; F fournit seulement des accents de particules statiques que le CSS anime. État de ciblage légal, focus, cases en échec, cibles invalides explicitement prouvées, rayon tronqué, épingles et flèches ne sont jamais des bitmaps prépeints.

## 7. HUD, ressources, jetons et aides UI

**Widgets présents ou exposés par moteur** : segments `flames` + `bonus`; Protea `cadenceCount/cadenceReady`; Uriel `sulfur`; Narin `ice`; Baruuk `restraint` (jauge inverse) ; Sevagoth `souls`; Dante `pages/lastVerse`; Citrine `shards`; Temple `lizzie/lastActionWasMove`; Jade `jadeSong`; Octavia parité de tour; Sirius/Orion `activeBrother/stars`; Koumei dernier dé (dans `g.log.dice`), `challenge`, `decrees` (fortune/silk/aegis). Caliban `adaptKind/adaptUntil`, Wukong `immortalUsed`, Xaku `evadeUsed`, Nokko `decompositionUsed`, Venari/Laika `Pending/Used`, Equinox Jour/Nuit et Gauss/Volt éventuels boosts sont des pastilles d'état/ressources, pas des sprites de pièces supplémentaires. Le dock hors-plateau distingue `belly` et `balloon`, montre miniature réelle + compte à rebours et case d'origine. Le journal de captures garde les mêmes silhouettes que le plateau.

**Shop/progression** : monnaie Vestiges, solde, maîtrise/kit 1–3, prix/charges, hors achat, contrat prêt/actif/terminé, prime, achat réussi ou sauvegarde refusée. `ledger` et `profile` gouvernent l'affichage, aucun faux gain. Les trois slots Mineure / Intermédiaire / Majeure ont une icône de catégorie et une marque d'état (T, CD, rupture de charge, cadenas, silence, ressource, ciblage, gratuit). Les cinq paliers : cinq formes hiérarchiques dérivées d'un même emblème, trait supplémentaire ou losange, non limités à des couleurs. Les icônes de variantes binaires/roues de Follie et doubles kits ne doivent pas faire croire à plus de trois slots. Variantes, cartes et boutons de ciblage restent texte+SVG natif, focus clavier visible.

**Rendu vectoriel obligatoire, sans génération bitmap :** flèches droites/diagonal/chevrons/split, taquets portée, sélection, danger, STOP, échec, contour zone, badges 24 sémantiques S01–S24, chiffres durée/charges, états verrouillés, progression à segments, jetons dés 1–6, liens interactifs et lignes aura, grille/damier, label de case, victoire/nulle/défaite, bouton pin, Escape, raccourcis 1/2/3. Les icônes Nano Banana G sont décoratives, elles ne remplacent ni les symboles fonctionnels accessibles ni la valeur numérique.

## 8. Plan de livraison des 7 atlas Nano Banana

**Contraintes partagées (à coller devant chaque prompt)** : PNG avec véritable alpha transparent, grille invisible en cellules identiques, disposition rigoureuse ligne par ligne gauche→droite, haut→bas. Image 2048×1536 pour grille 4×3, 2048×2048 pour 4×4, ou plus grande même proportion selon le générateur. Chaque cellule logique 512×512 : centre et ancrage identiques, objet contenu dans 400×400 (marge 56), rien hors cellule, aucune lueur/ombre hors case, pas de perspective de scène ou arrière-plan, aucun texte, chiffre, watermark, logo, étiquette, contour de grille ou lettre générée. Contours propres anti-aliasés, lumière douce haut gauche, pas de bloom excessif. Un fond uni magenta `#FF00FF` uniquement si la vraie transparence est techniquement impossible (non mélangé à l'art), à détacher proprement ensuite ; rejeter faux damier imprimé ou halos sales. Si résolution de génération différente, découper avec grille proportionnelle puis redimensionner. Export des cellules de manière déterministe (512² master PNG ; 256² et 128² WebP/PNG selon alpha, éventuellement masque monochrome), alignement identique. Pour le jeu, tester à 24/40/56 px sur deux fonds damier, en monochrome et deux effets superposés. Les noms ID ne sont **jamais** imprimés sur l'image.

| Priorité | Atlas | Cellules | Rôle | Format/cible |
|---|---|---:|---|---|
| P0 indispensable | C `pieces-speciales` | 12 | Identité unités mobiles | 4×3, 2048×1536 alpha, sprites neutres / 512² masters |
| P0 indispensable | D `invocations` | 12 | 10 tokens réels + 2 accents | 4×3, 2048×1536 alpha, profils plus bas |
| P1 terrain | A `sols-et-pieges` | 16 | 16 états de sol | Sol semi-transparent orthographique / 2048² |
| P1 terrain | B `structures-et-zones` | 16 | 14 états terrain restants + 2 motifs supplémentaires | Relief 2.5D et balises / 2048² |
| P1 états | E `accents-statuts` | 16 | 16 accents décoratifs neutres (les 24 badges restent SVG) | 2048², texture transparente périphérique |
| P2 feedback | F `impacts` | 16 | Accents statiques d'événement à animer en CSS | 2048², un motif par cellule |
| P2 HUD | G `ressources` | 16 | Emblèmes décoratifs jauges/monnaie | 2048², iconographie basse densité |

### Prompt 1 — Atlas C, unités spécialisées mobiles (P0)

> Illustrations originales de pièces d'échecs science-fantasy gravées en ivoire patiné et métal olive-or neutre désaturé, silhouette iconographique compacte sur le même socle rond ; lisibles à 24 pixels, pas de personnages réalistes ni visage détaillé. Toutes exactement même échelle, même hauteur de socle et même point d'ancrage, vue frontale 2.5D. Pas de distinction de camp dans la matière, nous recolorons au rendu. Grille stricte 4 colonnes × 3 lignes : ligne 1 = C01 Golem de pierre massif ; C02 Venari félin profil bas et queue courbée ; C03 Laika molosse robotique tête canine ; C04 Conculyste carapace et deux lames. Ligne 2 = C05 monture aquatique double aileron ; C06 Séraphin ailé à couronne triangulaire ; C07 Tisseuse arachnide angulaire ; C08 Démon cornes courbes. Ligne 3 = C09 Jumeau masque de singe géométrique double anneau ; C10 Frère Sirius étoile solaire verticale ; C11 Frère Orion croissant gravitationnel horizontal ; C12 Ombre spectrale capuchon griffes. Éviter les silhouettes de roi, dame et tour classiques. Pas de texte ni logo ni copie d'une licence existante.

### Prompt 2 — Atlas D, tokens/invocations (P0)

> Même direction, matériau neutre et lumière que la planche C, mais unités secondaires à profil bas : toutes sur socle distinct plus mince, jamais confondues avec Roi/Dame/Tour. Grille stricte 4×3. Ligne 1 = D01 mannequin Leurre rigide sans visage ; D02 Clone de pion fantôme double contour ; D03 Mue enveloppe creuse d'écorce ; D04 Tourelle abstraite à lentille circulaire et petit socle, aucun détail d'arme réel. Ligne 2 = D05 Autoportrait figurine de carton d'encre plié ; D06 Oversphère électrique dans anneau ouvert ; D07 Prisme cristal à trois pieds ; D08 Maillet résonateur musical rond et ondes au socle. Ligne 3 = D09 Amanite chapeau bombé à grosses taches ; D10 Bonnet de l'Aube chapeau fuselé à nervures distinctes ; D11 halo spectral Nekros creux à la base, pas de pièce au centre ; D12 Ballon d'encre suspendu à corde et anneau de case réservée, pas de pièce au centre. Silhouette identifiable en noir et blanc à 24 pixels. Ne pas copier de personnage, matériel ou logo officiel.

### Prompt 3 — Atlas A, sols et pièges (P1)

> Planche de décals de sol vus parfaitement du dessus, sans relief de mur ni plateforme pleine : laisser 80 % du damier perceptible au centre, texture périphérique basse opacité, quelques traits gravés en or discret. Chaque motif séparé et carré, pas de bords de case peints. Grille 4×4. L1 : A01 glace stries cyan et chevrons fins ; A02 tremplin d'encre ressort géométrique violet ; A03 feu au ras du sol avec triangles ambre et légère braise ; A04 Éventail d'arrêt interdit bordure à hachures obliques ambre. L2 : A05 eau inondée anneaux ondulés cyan, fine corrosion ; A06 corrosion texture granulaire vert acide limitée au sol ; A07 mine cercle denté et centre sobre ; A08 toile rayons filaires blancs et nœud central. L3 : A09 case alchimique anneau de flacons et rayons verts ; A10 Fil d'Entrave trait diagonal ambre et épée barrée abstraite ; A11 Fil de Stase nœud triangulaire cyan et cadenas ; A12 Fil de Barrage tresse corail à octogone de piège fermé, pas de texte. L4 : A13 Sol béni pétales/losanges verts tendres ; A14 Infestation nervures organiques violettes fines ; A15 Hâte doubles chevrons clairs ; A16 Vitalité demi-bouclier doré avec petite silhouette de pion abstrait. Toutes restent rasantes, transparentes, reconnaissables par forme ; pas de particule envahissante.

### Prompt 4 — Atlas B, structures et zones (P1)

> Planche de marqueurs de plateau tactique originaux, top-down/2.5D compatible grille 4×4. L1 quatre obstacles bien distincts avec relief : B01 mur compact pierre glacée et gravures, bloc solide ; B02 mur de verre facetté translucide mais masse nette ; B03 enclume papier plié, silhouette pleine ; B04 pilier de béton/métal carré biseauté et noyau vert. L2 marqueurs au sol non bloquants : B05 ouverture de portail ronde à double anneau cyan/violet ; B06 extrémité de tyrolienne fine en crochet ; B07 orbe d'antimatière sphère flottante compacte ; B08 cible de frappe à photons concentrique avec quatre angles. L3 : B09 trou gravitationnel noir et arcs violets ; B10 motif de bord de Bastille à barre continue ; B11 frontière cage de Strangledôme à treillis discontinu ; B12 marque Moisson, losange spectral. L4 : B13 Sanctuaire de lumière motif solaire et couronne d'or ; B14 Puits de lumière de Jade motif cristallin vert ; B15 pilier de feu décoratif étroit, braise orange/rouge à utiliser avec même règle feu ; B16 texture aura neutre géométrique légère, moitié transparente, réutilisable en bordure de zone. Seuls B01 à B04 sont de vrais volumes muraux ; les autres restent bas et ne doivent pas être interprétés comme des murs. Pas de glyphes écrits ni texte.

### Prompt 5 — Atlas E, accents décoratifs de statut (P1)

> 16 textures transparentes de petite taille destinées à être superposées autour du socle ou du contour d'une pièce d'échecs ; aucune unité ou objet peint au centre, centre creux entièrement transparent. Contraste doux, pas de forme de badge textuelle. Grille 4×4. L1 : E01 segments hexagonaux dorés fissurables (absorbant) ; E02 double anneau plein ivoire/or (incapturable) ; E03 demi-croissant de bouclier or (conditionnel) ; E04 chaînes/givre à la base sans masquer la pièce. L2 : E05 racines fines vertes au sol ; E06 lignes pointillées serrées violettes (portée réduite) ; E07 brume cyan/violet décalée (Faille) ; E08 fissures de pierre gris neutre au contour. L3 : E09 fumée sombre légère du camouflage ; E10 petites braises oranges sur la base ; E11 spores granuleuses vert acide ; E12 éclaboussures d'encre magenta sombre périphériques. L4 : E13 éclats cristallins rose pâle/cyan et réticule miniature sans texte ; E14 rune de marque/résonance dans les coins ; E15 résille électrique fine couleur or/cyan ; E16 couronne d'aura/anti-contrôle, arcs ouverts. L'image ne donne aucune durée ou signification réglementaire à elle seule : les badges de règle seront dessinés de manière vectorielle séparée. Ne jamais obstruer le centre.

### Prompt 6 — Atlas F, accents d'impact (P2)

> 16 micro-effets isolés et statiques originaux, vus de dessus, sans unité ou cible, aucun gore ni arme réaliste. Brefs accents lumineux que l'on animera par CSS, pas de séquence générée. Grille 4×4. L1 : F01 étincelle fine de déplacement ; F02 petit éclat radial de capture ; F03 dispersion de fragments géométriques (élimination/sacrifice) ; F04 anneau hexagonal qui se fissure (bouclier). L2 : F05 réfraction/esquive à double contour ; F06 papier d'encre qui se disperse (effigie ou monture qui disparaît, accent générique) ; F07 particules montantes d'invocation ; F08 anneau de réapparition spectral. L3 : F09 traînée vectorielle orange pour poussée ; F10 chevrons de glissade cyan ; F11 vortex de téléportation pâle ; F12 éclat octogonal d'interception. L4 : F13 brisure de mur/verre ; F14 pulse de contrôle gel/racines ; F15 étincelles de chaîne/résonance ; F16 flamme/pulse doré de réussite/ressource. Pas de halo opaque qui déborde ; 80 à 350 ms à l'usage, fonctionnement possible monochrome. Ne pas simuler de trajectoire réelle, c'est un élément purement visuel.

### Prompt 7 — Atlas G, emblèmes décoratifs HUD (P2)

> 16 pictogrammes/emblèmes isolés de science-fantasy cérémonielle, or patiné / ivoire / accents d'énergie discrets, aplats forts et contours simples, même taille 400×400 dans chaque cellule, lisibilité à 24 px, aucune lettre ou chiffre. Grille 4×4. L1 : G01 monnaie Vestiges (pièce gravée losange) ; G02 flamme pétale Ember ; G03 mécanisme de cadence (anneau trois crans) ; G04 cristal triangulaire Soufre. L2 : G05 flocon Glace ; G06 retenue (anneau fermé et nœud) ; G07 âme (orbe spectral) ; G08 pages (livre abstrait ouvert). L3 : G09 éclats Citrine (trois facettes) ; G10 Lizzie (cordes de résonateur stylisées) ; G11 étoile solaire Sirius ; G12 étoile gravitationnelle Orion. L4 : G13 dé stylisé sans chiffres/pips (les vraies faces seront dessinées par code) ; G14 défi (petit parchemin scellé) ; G15 décret (sceau géométrique) ; G16 conteneur hors-plateau (coffret/ventre abstrait), les Ballons utilisent D12. Pas de marques officielles ; mêmes proportions et lisibilité que les pièces spécialisées, mais clairement emblèmes UI et non pièces de jeu.

## 9. Réception et contrôle qualité

1. Générer d'abord **C et D** (deux planches testables immédiatement) ; elles répondent à la demande des icônes spécialisées et permettent de fixer silhouette, socle, contraste et style de pièces avant les effets. Si Nano Banana dévie de la grille, préférer regénérer une rangée cohérente ou un sprite isolé ; ne pas accepter cellules mélangées. Générer A/B ensuite si leur teinte ne réduit pas la lisibilité ; E en dernier dans P1.
2. Rejeter toute silhouette confusable avec un Roi/Dame (Séraphin, Jumeau, Frères), token confusable avec un pion (Clone/Mue), Mine/Web/Fil qui indique STOP à tort, deux champignons d'apparence identique, terrain noStop qui ressemble à un mur, halo d'immunité qui ressemble à un bouclier absorbant. Vérifier lisibilité des deux camps sans couleur en 24/40/56 px sur les deux types de case ; comparer silhouettes en noir/blanc.
3. Vérifier découpe 512, marge, alpha, absence d'inscription/filigrane et de pixels débordants. Stocker un manifeste `logicalKind/statusArchetype/terrainKind → assetId` (et `demonName` pour variantes ultérieures, `mue→molt`), et les informations de licence/provenance. Variantes de camp, durée, progression et couleurs d'énergie générées par CSS, pas duplication d'assets. Aucune insertion automatique de résultat de génération non relu.
4. Test visuel fonctionnel sur positions du moteur : Frost/Nova, Rhino/Atlas/Yareli, Koumei (3 fils), Zephyr échec cylindrique, Grendel/Follie hors plateau, Citrine/Nokko (prisme et deux champignons), Caliban/Uriel/Jade/Oraxia/Brysko, jeu miroir avec 2 couleurs, board 720p + 1080p + mobile. Vérifier statut réel (y compris immunité) après `simulateLegalOption` ; les sprites ne doivent jamais devenir une source de règles. Vérifier reduced-motion, daltonisme, focus clavier et 2 badges maximum. Cibles invalides et retours hors-jeu seulement si trace certaine.
5. Revue esthétique à vitesse réelle : les coups ordinaires restent rapides, l'animation d'une majeure ne gêne pas l'enchaînement. Mesurer poids et fluidité ; le chargement doit être paresseux (précharger les sprites des deux frames en duel, pas atlas complets si découpage disponible). Aucune dépendance WebGL obligatoire.

**Ordre : C + D → A + B → E → F + G.** Le cœur fonctionnel reste CSS/SVG et le moteur l'unique autorité. Les illustrations ajoutent de la matière et de la personnalité, le langage graphique indique ce que la pièce peut effectivement faire.

## 10. Première réception — 28 décembre 2026

Les sept planches Gemini/Nano Banana (A–G, 104 motifs) ont été générées, récupérées et inspectées. WebP original avec canal alpha déclaré, 2 336 × 1 752 pour C/D (584 px par cellule) et 2 048 × 2 048 pour A/B/E/F/G (512 px par cellule). Ordres visuellement concordants ; [manifeste](VFX-ATLAS-MANIFEST.json) et SHA-256 des fichiers sources. Les fichiers sources restent dans le pack de production livré au propriétaire : pas de fichiers bruts lourds ni de liens d’accès privés dans Git. Ils ne sont pas déployés.

Points QA à résoudre avant intégration : certains contours et dégradés comprennent des pixels alpha résiduels hors motif ; les sols les plus opaques devront être atténués, et les éléments de décor de zone ne doivent pas être interprétés comme des murs. Tester chaque cellule à 24/40/56 px et sur les deux couleurs de case avec le marqueur de camp ; conserver les badges de règles et périmètres vectoriels. Aucun changement de gameplay.
