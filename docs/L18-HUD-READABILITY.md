# L18 — HUD tactique : reprise contrôlée de la proposition Antigravity

Base : 40d2e04. Lot indépendant d'affichage, sans modification moteur, réseau, profils, game.mjs, presentation.mjs ni notes tactiques.

## Ce qui est retenu

La proposition initiale Antigravity regroupait badges, nouveaux effets spatiaux, refonte SVG des aperçus, états des pouvoirs et contraste global. Le sous-lot conservé réduit ce périmètre : tri éditorial des seuls tokens pieceStatuses existants (pétrification, immobilisation, faille puis protections et restrictions), au plus deux mini-badges d'état (à partir de trois, le premier état + un compteur +N) ; au plus deux halos distincts parmi ceux déjà dessinés. Le compteur inclut chaque état masqué, y compris les états de même nature. Le badge de terrain existant reste indépendant et indique +N si plusieurs couches ; ∞ indique l'absence de compte à rebours dans le token, non une invulnérabilité ni l'impossibilité d'un retrait.

Les détails clavier/survol et l'inspecteur continuent d'exposer tous les tokens avec leurs noms, durées lorsqu'elles sont connues et règles existantes. Les sections regroupent les états et terrains cumulés ; aucune durée inconnue de pièce n'est transformée en effet permanent. Les couleurs des badges gardent le codage existant ; texte opaque contrasté, compteur lisible sans couleur et couleurs système en contraste forcé. Aucune animation nouvelle.

## Ce qui est écarté et pourquoi

- spatialSquareEffects n'est pas retenu. Pour Porte solaire, l'activation réelle dépend du clock solarUntil === turns[enemy] et des restrictions de cible (engine.mjs). L'Ampli est conditionnel à l'effet et au type d'unité (terrain.mjs), pas une garantie de zone absolue. L'extension du Sanctuaire dépend notamment du propriétaire, du délai, du pion attaquant et de stripLight (terrain.mjs). Ancre et Feu follet ont des fenêtres/identités spécifiques ; une simple présence de chaînes dans fx n'établit pas l'effet. Les zones de terrain réellement évaluées continuent à venir de terrainTokens ; la décoration de ballon et les zones/aperçus existants sont conservés sans nouvelle déduction.
- La refonte SVG, la priorité des états de pouvoir, la lecture de ressources et le nouveau contraste général n'ont pas suffisamment de preuves pour justifier une modification ici. Les mécanismes de sélection/H28/H30/H31 existants ne sont pas modifiés.
- La priorité des badges n'est pas un ordre de résolution des règles. Aucun nouveau prédicat de jeu ni accès à l'entropie future.

## Recette

- node --test qa/hud-visuals.test.mjs : tous les 11 types, stable, non-mutation, limite et dédoublonnage des halos, terrain superposé.
- node qa/art-browser.test.mjs : RED ancien badge muet sur 5 états, GREEN avec +4 ; Chrome headless réel 1920 et 390 px, deux terrains, détail complet depuis l'inspecteur et accès clavier, Échap, bornes des badges, contraste des badges >=4,5:1, reduced-motion et forced-colors. Fixture de présentation synthétique explicitement construite, pas de prétention à une séquence jouable ni de modification d'état réel ; snapshot inchangé après rendu.
- node qa/presentation.test.mjs, node qa/preview-regression-browser.test.mjs, node qa/tactical-notes.test.mjs, node qa/h32-passives.test.mjs, node qa/tutorial.test.mjs : non-régression H28/H30/H31, H32/H33 et tutoriel (Chrome compris).
- Limites : pas un audit exhaustif de tous les effets en combinaison, ni lecteur d'écran physique, ni proposition de partage HUD Conclave. Aucun déploiement, accès production ou test réseau public. Antigravity n'a pas été relancé ; les recettes sont exécutées indépendamment dans ce clone isolé.
