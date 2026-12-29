# A24g - Recette contradictoire du raccord UI autorite de profil

Base : API correigee 62b1af6 et tests A24b b833c16/778b4c7. Aucun code produit modifie par ce lot. Le test `node qa/profile-authority-ui-concurrency.test.mjs` sert les vrais assets sur loopback et active les deux gates seulement dans la reponse HTTP de test. Chrome headless utilise un profil jetable et deux fenetres sur la meme origine, avec preuve des deux PID renderer par trace Chromium. Les clics, fichiers et formulaires passent par l'interface, le lecteur API est reserve aux assertions hors chemin utilisateur.

## Oracle etabli avant la recette

- Premier acces : raw legacy non nul (meme corrompu) -> aucune DB creee avant consentement ; annulation ne change aucun octet, export brut exact, et modification du legacy apres apercu impose nouvel accord. Une copie valide a 420 Vestiges issue de deux victoires manuelles (180 et 240) conserve ces octets.
- Acheter Mag niveau 2 coute 60 => 360, un achat, aucun changement localStorage. Renouvellement d'un contrat termine conserve 360, remet seulement le contrat a zero, date locale. Le profil de reference est ecrit a la main, non genere par la fonction de calcul produit.
- Un import identique change la revision et invalide le match en cours, meme avec notifications inter-onglets coupees ; le reglement ne doit ni payer ni proposer un retry stale. Inversement, reglement d'un abandon avant huit tours cree exactement un recu de 0 et refuse l'import prepare avant lui. Un echec de stockage doit garder revision et profil exacts et permettre une nouvelle tentative du meme reglement, une seule fois.
- Le remplacement complet restaure le profil frais. Courant IDB, historique initial et legacy modifie sont trois exports distincts ; rechargement relit l'autorite, sans remigration ni fusion.
- Contexte navigateur distinct : sans acces IDB, Progression ne doit pas ecrire ni demarrer, mais Decouverte doit rester jouable ; avec acces restaure et legacy null, creation fresh automatique sans ecrire la cle historique.

## Resultat candidat 146edfa (gates actives)

GO pour ces scenarios : deux executions completes du corpus vertes (derniere : PID 39612/26980, verifie avant et apres navigation en UI). La seule adaptation du harness apres premier essai fut d'attendre l'installation reelle des handlers et la stabilisation asynchrone du roster, plutot que cliquer avant le chargement du module. Le corpus ajoute un remplacement different avant reglement, en plus de l'ABA import identique. Etat/revision recoupes entre les vrais renderers, export via vrai telechargement, aucun code produit modifie. Les erreurs asynchrones natives et le CAS bas niveau restent couverts par A24b.

Limite : les abandons testes dans ce corpus rapportent zero (un recu de registre discriminant) ; le test propre A24f couvre egalement le reglement avec Vestiges apres huit tours. Le cas IDB indisponible injecte un `SecurityError`, la quota un `QuotaExceededError` synchrone, sans saturer le disque. Aucune donnees reelles ni reseau exterieur.
## Discriminant supplementaire, RED 146edfa

Une vraie transaction readonly termine, mais le callback oncomplete de l'application est retenu par injection dans le renderer. Cliquer Start en Progression, changer vers Decouverte pendant l'attente : sur 146edfa le bouton Start demeure desactive pendant plus de 10 s (trace PID 28048/8972, tous les tests precedents PASS). Le test doit aussi relacher le callback apres demarrage Decouverte, sans remplacer le match ni muter le profil. HOLD de ce nouveau discriminant jusqu'au correctif du lot dedie.

## Contre-recette f1dcc7c : GO

A24g complet PASS exit 0 sous Chrome PID 22052/41476, scenario du callback differe inclus. Le mode Decouverte demarre avant la resolution retenue, celle-ci est liberee ensuite sans remplacement du duel ni mutation. La recette agent qa/profile-discovery-hung-browser.test.mjs passe egalement exit 0 : une vraie transaction readwrite retenue rend la lecture IDB pendante; Decouverte demarre, puis une nouvelle partie Progression et son reglement fonctionnent apres liberation. Ce HOLD est leve. Aucun changement produit effectue par le lot QA.
