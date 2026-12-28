# Alpha 0.11 — Six asymétriques et Narin

Base : alpha 0.10 `505a24f` (54 Warframes, QA verte). Candidat intermédiaire 61 Warframes, 183 pouvoirs, paliers 3/14/18/21/5. Aucun déploiement.

- Conculystes de Caliban, Méruline, Séraphin de Jade, Tisseuses, Démons et Laika sont des unités logiques typées, avec formation miroir et géométrie explicitement définie. Les roques de Yareli côté Dame et d'Oraxia sont désactivés ; les droits des autres formations sont conservés.
- Adaptation de Caliban protège pendant le prochain tour adverse (si elle expirait au début du tour immédiatement après la capture adverse, elle serait sans effet). Un seul type actif ; Progéniture réinvoque le dernier Conculyste capturé sur une case libre des rangées 1/2.
- Méruline se dissipe en Cavalier lorsque sa première capture classique est interceptée. Aucun rebond n'est autorisé s'il laisse le Roi du joueur précédent en échec.
- Grâce/Fureur de Jade basculent par Symphonie. Le Puits de Jade ne bloque pas le plateau ; à l'arrivée, purge les malus alliés ou protections ennemies.
- Les Toiles d'Oraxia, au maximum deux, interceptent une pièce adverse non royale ; les Tisseuses ignorent les Toiles ; une nouvelle Toile remplace la plus ancienne si nécessaire.
- Soufre : T10 avec jauge 3, sinon T14 ; Glace : T10 avec jauge 3, sinon T13. Les seuils restent soumis à la disponibilité initiale, hors laboratoire.
- Laika revient uniquement sur case libre sûre, sans donner échec par son apparition ; si réinvoquée par Mise à terre, le retour automatique en attente est annulé. En l'absence de Laika, la réinvocation peut inclure deux cibles proches ou seulement la réinvocation.
- Narin : absorption donne une Glace ; Nurinarim consomme toute la jauge et propose le choix d'une cible déjà Givrée quand une cible admissible existe, sinon résout l'effet de base. Givre/Marque Soufre persistent sur les identités individuelles. Les unités hors plateau ne sont pas ressuscitées en double.
- Sélections composées : Tourbillon demande source, destination, cible (recliquer destination s'il n'y en a pas) ; Baiser choisit source, cible, destination ; Hakchum choisit source, destination puis cible du bonus éventuel.

## Vérification

486 tests ciblés réussis (34 nouveaux, 20 régressions Hermès conservées). Chrome : 61 sélections, 56 hors Anomalies, les sept nouveaux kits testés en interface, aucune exception JS. Matrice intermédiaire réussie : 3 721 appariements, 22 326 actions, 13 036 lancers et 2 actions bonus. La matrice finale 67 doit couvrir tous les appariements.
