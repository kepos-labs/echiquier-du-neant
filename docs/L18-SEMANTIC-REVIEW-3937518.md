# Contre-recette du glossaire 3937518

Candidat exact `3937518ae3222a1941c55bf649a33b7971b72701`. Oracle `d158210` importé sans modification (`aeac77d`), `node qa/l18-semantic-terms.test.mjs` : 24 PASS / 20 REVIEW, cinq contrastes moteur PASS. Base 29 PASS / 15 REVIEW. Le score textuel ne signifie pas régression de vingt règles : le candidat définit des variantes canoniques différentes de certaines formes de l'oracle, donc inspection par clause obligatoire. La QA produit ne doit pas s'aligner mécaniquement sur un mot-clé.

| REVIEW | Verdict manuel | Justification |
|---|---|---|
| Styanax Axios | Faux positif | « portée 3 » équivaut aux 3 cases de l'oracle. wave6 `straight && cheb<=3 && rayClear` ; droit/diagonale dégagée exact, obstruction immobilise. |
| Hildryn Balefire | Corrigé, faux positif | `repousse` remplace recul ; « ne peut pas capturer » est la forme choisie du glossaire, fx.silence si bloqué. |
| Mag Crush | Faux positif | `ennemies` / `adverses` même camp ; `minDist` exclut Roi, le nouveau « au moins une à portée 3 d’un allié non royal » exact. |
| Rhino Stomp | Corrigé, faux positif | `immobilise` remplace fige ; « portée 2 » exact (`zone(s,2)`), prochain tour des ennemis. |
| Atlas Petrify | **Vraie omission ancienne P1** | `terrain.attacked` exclut `petrified>turns`, et `captureAllowed` rejette sauf protection purgée : distinguer Pétri de Root. Ajouter « cesse d’attaquer pendant l’effet » et garder 2 prochains tours. Le glossaire l’admet, la fiche ne le dit pas. |
| Lavos Ophidian | Faux positif de formulation | « ne peut pas capturer à son prochain tour » = capture interdite, forme choisie du candidat, CD −1 conservé. |
| Nyx Chaos | Corrigé, faux positif | Même forme canonique (pas de pouvoir bloqué), global et voisins ennemis conservés. |
| Citrine Prismgem | **Confusion résolue** | Ancien « réduit au silence » ambigu ; `wave11 tagSilence` cible un ennemi non royal à portée 2 après capture classique effective près du Prisme, nouveau texte exact. |
| Nokko Sporesource | **Confusion résolue** | Ancien « silence » ambigu ; `wave11 silence(b)` premier ennemi non royal, rebonds immobilisent d'autres, champignons rechargés. Nouveau texte exact. |
| Narin Naraemagi | Faux positif | « remplace tes autres boucliers » = un seul actif, wave10 clearFx des autres shield + shieldUntil ply+4 ; 2 tours exact. |
| Nezha Halo | **Incohérence P1 de terme** | `shield:true, halo:true, shieldUntil:ply+6` ; prochaine capture classique échoue, attaquant non royal immobilisé à son prochain tour. « preneur » laisse entendre une capture effective, « anneau protecteur » n'identifie pas le même bouclier absorbant que Rhino/Kullervo/Narin. Nom Halo conservé, utiliser même famille + supplément. |
| Wukong Defy | Faux positif | `defy:ply+2, silence:turns[c]+2` ; absolue ensuite ne peut pas capturer, formulation canonique correcte. |
| Loki Decoy | **Incohérence P2** | `wave2 token(g,c,s,'decoy')`, vraie nouvelle identité de jeton comme Maillet/Prisme ; « place » vs « invoque » n'est pas faux mais ne satisfait pas demande même mécanique/même verbe. |
| Ember Inferno | Faux positif | Dame = reine (préférer Dame canonique), coût et rangée conforme `spellActions`, le pion doit retourner rangée de départ et case sans glace. |
| Nekros Shadows | Faux positif | Dame = reine ; dernier grave non q/k, rangées conformes, shadow ply+8 = 4 tours. |
| Grendel Feast | **Incohérence/omission P1** | `offboard type:'belly', until:ply+6` avec storedFx/turns et suppression de l'occupation ; garde « avale » possible comme flavour mais expliquer « stocke dans le Ventre, libère sa case, états suspendus », un max de deux. Le candidat ne fabrique pas 3 tours, mais le mot Ventre et la différence avec ballon manquent. |
| Follie Plein Air | **Nouvelle omission P1** | `offboard type:'balloon', until:ply+4`, case réservée et éclatement automatique/bonus ; nouvelle description a supprimé l'identifiant Ballon, « éclatement » sans objet. Rétablir « stocke dans un ballon, case réservée ». |
| Protea Anchor | Faux positif | « action bonus permet de retourner » = rappel gratuit, glossaire action bonus ne consomme tour ; fenêtre 3 prochains tours confirmée. |
| Nova Antimatter | Faux positif | « action bonus » = gratuite selon glossaire, déplacement orbe une case au prochain tour, `bonus:true` ; disparaît même sans victime, ajout conforme. |
| Frost Freeze | **Précision améliorée** | `until:ply+4` ; expiration début du deuxième prochain tour du lanceur. « 2 tours complets » pouvait faire croire deux tours après le lancement, nouvelle horloge exacte. |

**HOLD ciblé**, pas une régression générale de règles. Titania Enchant est PASS oracle, mais utilise encore « interdit la capture » contrairement au canon choisi « ne peut pas capturer à son prochain tour ». Réparer cette incohérence avec les six points ci-dessus. Les 44 descriptions testées ne montrent pas de durée/condition ajoutée incompatible avec le moteur, cela ne certifie pas les 268 descriptions du lot. Les formulations de source/cible, horloges et portée vérifiées ici sont plus précises que la base ; ne pas rétrograder le vocabulaire en remettant les anciens mots pour faire passer les regex. Aucune modification produit.
## Contre-recette finale `cd6ce1a675a4184351e2658a1a7cd5eed2811616` — GO ciblé

Oracle gelé `d158210` inchangé : 25 PASS / 19 REVIEW, cinq contrastes comportementaux PASS. Tous les REVIEW restants sont des faux positifs de forme : portée/cases, ennemi/adverse, Dame/reine, « ne peut pas capturer » (canon adopté), action bonus/gratuite, horloge précise plutôt que tours complets, prochain tour plutôt que « 1 tour », pluriel des cases réservées et proies max. Les six points du HOLD précédent sont levés :

- Atlas Pétrification indique que la cible immobilisée et incapturable cesse d'attaquer pendant ses deux prochains tours.
- Nezha Halo est un bouclier absorbant 3 tours et immobilise l'attaquant non royal à son prochain tour (pas un preneur alors que la capture échoue).
- Loki invoque explicitement un Leurre, même terme qu'invocation de Prisme/Maillet.
- Grendel avale dans le Ventre, deux proies max, case libérée, états suspendus hors plateau 3 tours puis retour si légal. L'effet vivant stocké est désormais distinct de la mort et du Ballon.
- Follie stocke dans des Ballons, cases réservées, 2 tours, éclatement en action bonus ou automatique.
- Titania utilise « La cible ne peut pas capturer à son prochain tour », même statut que Lavos/Nyx et non que Banshee.

A16 R15/R17/R25/R27/R28/R29/R30/R34 : 8/8 PASS. Test Gate `qa/l18-normalisation.test.mjs` : 2/2 PASS dans worktree candidat exact LF ; il échoue sur empreinte brute en clone Windows autocrlf (i/lf w/crlf), sans différence de blob produit. Rendre ce test portable ou imposer LF CI ; aucun défaut moteur/prose induit. Le GO porte sur les six cas et l'échantillon de 44, pas une preuve exhaustive de tout le roster. Aucun produit modifié dans la recette QA.