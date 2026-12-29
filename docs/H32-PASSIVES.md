# H32 — Références indépendantes des passifs

La règle de départ est la ligne de passif du [roster Alpha 0.12](ROSTER-0.12.md) et le registre `FRAMES` de la version examinée. Les positions et résultats attendus sont écrits à la main dans [le corpus H32](../qa/h32-passives.test.mjs). Les états injectés représentent un effet déjà actif. Chaque ligne vérifie un comportement précis du passif. Les autres branches et interactions restent hors preuve.

| Warframe | Attente exécutable | Point d’implémentation | État |
|---|---|---|---|
| mag | [Position et assertion](../qa/h32-passives.test.mjs#L17) | [terrain.mjs](../public/echiquier/terrain.mjs#L89) | Preuve directe sur la position. |
| volt | [Position et assertion](../qa/h32-passives.test.mjs#L18) | [terrain.mjs](../public/echiquier/terrain.mjs#L156) | Preuve directe sur la position. |
| excalibur | [Position et assertion](../qa/h32-passives.test.mjs#L19) | [engine.mjs](../public/echiquier/engine.mjs#L267) | Preuve directe sur la position. |
| trinity | [Position et assertion](../qa/h32-passives.test.mjs#L20) | [terrain.mjs](../public/echiquier/terrain.mjs#L24) | Preuve directe sur la position. |
| valkyr | [Position et assertion](../qa/h32-passives.test.mjs#L21) | [engine.mjs](../public/echiquier/engine.mjs#L255) | Preuve directe sur la position. |
| banshee | [Position et assertion](../qa/h32-passives.test.mjs#L79) | [wave5-actions.mjs](../public/echiquier/wave5-actions.mjs#L9) | Preuve directe sur la position. |
| harrow | [Position et assertion](../qa/h32-passives.test.mjs#L22) | [engine.mjs](../public/echiquier/engine.mjs#L249) | Preuve directe sur la position. |
| styanax | [Position et assertion](../qa/h32-passives.test.mjs#L23) | [terrain.mjs](../public/echiquier/terrain.mjs#L26) | Preuve directe sur la position. |
| nyx | [Position et assertion](../qa/h32-passives.test.mjs#L85) | [engine.mjs](../public/echiquier/engine.mjs#L281) | Preuve directe sur la position. |
| garuda | [Position et assertion](../qa/h32-passives.test.mjs#L24) | [engine.mjs](../public/echiquier/engine.mjs#L245) | Preuve directe sur la position. |
| hildryn | [Position et assertion](../qa/h32-passives.test.mjs#L25) | [engine.mjs](../public/echiquier/engine.mjs#L282) | Preuve directe sur la position. |
| revenant | [Position et assertion](../qa/h32-passives.test.mjs#L26) | [engine.mjs](../public/echiquier/engine.mjs#L246) | Preuve directe sur la position. |
| inaros | [Position et assertion](../qa/h32-passives.test.mjs#L27) | [terrain.mjs](../public/echiquier/terrain.mjs#L65) | Preuve directe sur la position. |
| cyte09 | [Position et assertion](../qa/h32-passives.test.mjs#L28) | [engine.mjs](../public/echiquier/engine.mjs#L242) | Preuve directe sur la position. |
| chroma | [Position et assertion](../qa/h32-passives.test.mjs#L29) | [engine.mjs](../public/echiquier/engine.mjs#L241) | Preuve directe sur la position. |
| gyre | [Position et assertion](../qa/h32-passives.test.mjs#L30) | [engine.mjs](../public/echiquier/engine.mjs#L122) | Preuve directe sur la position. |
| voruna | [Position et assertion](../qa/h32-passives.test.mjs#L31) | [terrain.mjs](../public/echiquier/terrain.mjs#L68) | Preuve directe sur la position. |
| ember | [Position et assertion](../qa/h32-passives.test.mjs#L32) | [terrain.mjs](../public/echiquier/terrain.mjs#L18) | Partiel. Passage sur le feu vérifié. Accumulation des Flammes à vérifier dans ce corpus. |
| frost | [Position et assertion](../qa/h32-passives.test.mjs#L33) | [terrain.mjs](../public/echiquier/terrain.mjs#L20) | Preuve directe sur la position. |
| loki | [Position et assertion](../qa/h32-passives.test.mjs#L34) | [terrain.mjs](../public/echiquier/terrain.mjs#L58) | Preuve directe sur la position. |
| nova | [Position et assertion](../qa/h32-passives.test.mjs#L35) | [engine.mjs](../public/echiquier/engine.mjs#L265) | Preuve directe sur la position. |
| limbo | [Position et assertion](../qa/h32-passives.test.mjs#L36) | [terrain.mjs](../public/echiquier/terrain.mjs#L22) | Preuve directe sur la position. |
| saryn | [Position et assertion](../qa/h32-passives.test.mjs#L37) | [engine.mjs](../public/echiquier/engine.mjs#L269) | Preuve directe sur la position. |
| protea | [Position et assertion](../qa/h32-passives.test.mjs#L38) | [engine.mjs](../public/echiquier/engine.mjs#L96) | Partiel. Consommation du bonus vérifiée. Acquisition et interactions avec la majeure à vérifier dans ce corpus. |
| ivara | [Position et assertion](../qa/h32-passives.test.mjs#L39) | [terrain.mjs](../public/echiquier/terrain.mjs#L106) | Preuve directe sur la position. |
| wisp | [Position et assertion](../qa/h32-passives.test.mjs#L40) | [terrain.mjs](../public/echiquier/terrain.mjs#L39) | HOLD texte de règle. La sortie de cage est confirmée. L’arrivée sur la mine la consomme. La formulation du roster sur les pièges et champs reste à préciser. |
| ash | [Position et assertion](../qa/h32-passives.test.mjs#L86) | [engine.mjs](../public/echiquier/engine.mjs#L284) | Preuve directe sur la position. |
| oberon | [Position et assertion](../qa/h32-passives.test.mjs#L41) | [engine.mjs](../public/echiquier/engine.mjs#L312) | Preuve directe sur la position. |
| sevagoth | [Position et assertion](../qa/h32-passives.test.mjs#L42) | [engine.mjs](../public/echiquier/engine.mjs#L253) | Preuve directe sur la position. |
| dante | [Position et assertion](../qa/h32-passives.test.mjs#L90) | [engine.mjs](../public/echiquier/engine.mjs#L256) | HOLD texte de règle. La Page est générée par un pion qui capture une mineure. Une Tour qui capture un pion ne génère aucune Page. La formulation du roster est ambiguë. |
| lavos | [Position et assertion](../qa/h32-passives.test.mjs#L43) | [engine.mjs](../public/echiquier/engine.mjs#L252) | Preuve directe sur la position. |
| gara | [Position et assertion](../qa/h32-passives.test.mjs#L44) | [engine.mjs](../public/echiquier/engine.mjs#L370) | Preuve directe sur la position. |
| nezha | [Position et assertion](../qa/h32-passives.test.mjs#L45) | [engine.mjs](../public/echiquier/engine.mjs#L122) | Preuve directe sur la position. |
| baruuk | [Position et assertion](../qa/h32-passives.test.mjs#L46) | [engine.mjs](../public/echiquier/engine.mjs#L248) | Preuve directe sur la position. |
| narin | [Position et assertion](../qa/h32-passives.test.mjs#L94) | [wave10-actions.mjs](../public/echiquier/wave10-actions.mjs#L54) | Partiel. Gain de Glace par absorption vérifié. Autres sources et plafond à vérifier dans ce corpus. |
| citrine | [Position et assertion](../qa/h32-passives.test.mjs#L47) | [wave11-actions.mjs](../public/echiquier/wave11-actions.mjs#L79) | Preuve directe sur la position. |
| hydroid | [Position et assertion](../qa/h32-passives.test.mjs#L48) | [wave11-actions.mjs](../public/echiquier/wave11-actions.mjs#L86) | Preuve directe sur la position. |
| octavia | [Position et assertion](../qa/h32-passives.test.mjs#L99) | [wave11-actions.mjs](../public/echiquier/wave11-actions.mjs#L118) | Preuve directe sur la position. |
| qorvex | [Position et assertion](../qa/h32-passives.test.mjs#L49) | [wave11-actions.mjs](../public/echiquier/wave11-actions.mjs#L102) | Preuve directe sur la position. |
| temple | [Position et assertion](../qa/h32-passives.test.mjs#L50) | [wave11-actions.mjs](../public/echiquier/wave11-actions.mjs#L120) | Preuve directe sur la position. |
| nokko | [Position et assertion](../qa/h32-passives.test.mjs#L51) | [wave11-actions.mjs](../public/echiquier/wave11-actions.mjs#L61) | Preuve directe sur la position. |
| dagath | [Position et assertion](../qa/h32-passives.test.mjs#L52) | [engine.mjs](../public/echiquier/engine.mjs#L264) | Preuve directe sur la position. |
| rhino | [Position et assertion](../qa/h32-passives.test.mjs#L53) | [engine.mjs](../public/echiquier/engine.mjs#L268) | Preuve directe sur la position. |
| nekros | [Position et assertion](../qa/h32-passives.test.mjs#L54) | [engine.mjs](../public/echiquier/engine.mjs#L550) | Preuve directe sur la position. |
| vauban | [Position et assertion](../qa/h32-passives.test.mjs#L55) | [terrain.mjs](../public/echiquier/terrain.mjs#L28) | Preuve directe sur la position. |
| nidus | [Position et assertion](../qa/h32-passives.test.mjs#L56) | [engine.mjs](../public/echiquier/engine.mjs#L192) | Preuve directe sur la position. |
| equinox | [Position et assertion](../qa/h32-passives.test.mjs#L57) | [engine.mjs](../public/echiquier/engine.mjs#L88) | Partiel. Immunité de Jour vérifiée. Déplacement forcé de Nuit à vérifier dans ce corpus. |
| mirage | [Position et assertion](../qa/h32-passives.test.mjs#L58) | [engine.mjs](../public/echiquier/engine.mjs#L186) | Preuve directe sur la position. |
| khora | [Position et assertion](../qa/h32-passives.test.mjs#L59) | [engine.mjs](../public/echiquier/engine.mjs#L383) | Partiel. Retour au troisième tour vérifié. Report quand toutes les cases sont occupées à vérifier. |
| atlas | [Position et assertion](../qa/h32-passives.test.mjs#L60) | [engine.mjs](../public/echiquier/engine.mjs#L260) | Preuve directe sur la position. |
| xaku | [Position et assertion](../qa/h32-passives.test.mjs#L61) | [engine.mjs](../public/echiquier/engine.mjs#L132) | Preuve directe sur la position. |
| mesa | [Position et assertion](../qa/h32-passives.test.mjs#L62) | [terrain.mjs](../public/echiquier/terrain.mjs#L105) | Preuve directe sur la position. |
| gauss | [Position et assertion](../qa/h32-passives.test.mjs#L63) | [engine.mjs](../public/echiquier/engine.mjs#L553) | Preuve directe sur la position. |
| wukong | [Position et assertion](../qa/h32-passives.test.mjs#L64) | [engine.mjs](../public/echiquier/engine.mjs#L195) | Preuve directe sur la position. |
| titania | [Position et assertion](../qa/h32-passives.test.mjs#L65) | [terrain.mjs](../public/echiquier/terrain.mjs#L42) | Preuve directe sur la position. |
| kullervo | [Position et assertion](../qa/h32-passives.test.mjs#L66) | [engine.mjs](../public/echiquier/engine.mjs#L257) | Preuve directe sur la position. |
| caliban | [Position et assertion](../qa/h32-passives.test.mjs#L67) | [terrain.mjs](../public/echiquier/terrain.mjs#L61) | Preuve directe sur la position. |
| yareli | [Position et assertion](../qa/h32-passives.test.mjs#L68) | [engine.mjs](../public/echiquier/engine.mjs#L131) | Preuve directe sur la position. |
| jade | [Position et assertion](../qa/h32-passives.test.mjs#L69) | [terrain.mjs](../public/echiquier/terrain.mjs#L62) | Partiel. Grâce vérifiée. Fureur et traversée du Séraphin à vérifier dans ce corpus. |
| oraxia | [Position et assertion](../qa/h32-passives.test.mjs#L70) | [terrain.mjs](../public/echiquier/terrain.mjs#L63) | Preuve directe sur la position. |
| uriel | [Position et assertion](../qa/h32-passives.test.mjs#L71) | [engine.mjs](../public/echiquier/engine.mjs#L237) | Preuve directe sur la position. |
| brysko | [Position et assertion](../qa/h32-passives.test.mjs#L72) | [engine.mjs](../public/echiquier/engine.mjs#L239) | Partiel. Retour au deuxième tour vérifié. Réinitialisation de Mise à terre à vérifier. |
| zephyr | [Position et assertion](../qa/h32-passives.test.mjs#L73) | [terrain.mjs](../public/echiquier/terrain.mjs#L10) | Preuve directe sur la position. |
| follie | [Position et assertion](../qa/h32-passives.test.mjs#L74) | [engine.mjs](../public/echiquier/engine.mjs#L251) | Preuve directe sur la position. |
| siriusorion | [Position et assertion](../qa/h32-passives.test.mjs#L75) | [wave7-actions.mjs](../public/echiquier/wave7-actions.mjs#L29) | Partiel. Frère actif et étoile vérifiés. Déplacement autonome et plusieurs étoiles à vérifier dans ce corpus. |
| grendel | [Position et assertion](../qa/h32-passives.test.mjs#L76) | [terrain.mjs](../public/echiquier/terrain.mjs#L55) | Preuve directe sur la position. |
| koumei | [Position et assertion](../qa/h32-passives.test.mjs#L77) | [wave8-actions.mjs](../public/echiquier/wave8-actions.mjs#L7) | Partiel. Tirage local, compteur et masquage de l’aperçu vérifiés. Équité réseau hors périmètre. |

## Aperçus et inspecteur

- Silence de Banshee au quatrième tour. Vérifier la durée sur le compteur du camp adverse et confirmer la durée après exécution.
- Les immobilisations annoncées reprennent les marqueurs calculés à partir de l’état effectif, qui tient compte des immunités. Les cibles de Tranquillité utilisent leur case finale.
- Le parcours Chrome vérifie les descriptions de Mag et de Volt dans le même duel, après changement de focus.
- Koumei conserve un avertissement générique. La position de référence vérifie l’absence de zone prévisualisée, la pureté et le tirage après validation.
