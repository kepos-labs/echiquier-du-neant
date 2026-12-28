# Intégration de l'entrée multijoueur au Relais

État 28 décembre 2026 : candidat d'intégration locale, **pas de publication de l'entrée et pas d'ouverture G3**. Le serveur réel G2 reste isolé sur le VPS, accessible uniquement par tunnel SSH.

## Parcours et frontière

- L'écran de préparation de l'Échiquier propose deux choix visibles : Simulation (solo/duel local, parcours actuel) et Conclave (duels privés). La navigation Conclave est un lien HTML natif et la fiche fermée publique est statique, sans client réseau ni adresse loopback.
- La cible future du lien Conclave sera une **origine HTTPS privée distincte** de celle du site public, sélectionnée et validée au moment de la publication. On n'embarque pas le client privé ni une API de proxy sur le site hébergeant les autres pages du Relais : les jetons de siège restent dans le sessionStorage du duel, et seule la navigation change d'origine. Le serveur continue à imposer preuve proxy et Origin exact dans son mode HTTPS. Aucun CORS permissif ni transfert de jeton entre sites.
- L'état local (Vestiges, progression et roster de découverte) est conservé sur le site. Les invitations sont produites par la page de l'arbitre, pas par le site statique. Le retour depuis le duel est un lien fixe vers l'Échiquier public, sans données du salon.
- Recette locale : avec le tunnel G2 déjà ouvert sur le PC autorisé, lancer `$env:PRIVATE_PREVIEW_URL='http://127.0.0.1:18789/'; $env:PORT='18790'; npm run dev` puis ouvrir `http://127.0.0.1:18790/echiquier/`. Le serveur de preview écoute sur 127.0.0.1, et remplace uniquement le lien de la page d'entrée à la volée. Cette variable n'est ni lue par le JS public ni publiée dans le HTML versionné. Hors recette, `npm run dev` et le site statique affichent la page de fermeture par défaut. Le réglage de preview n'accepte qu'une URL HTTP loopback avec port explicite et chemin racine.
- Pour publication G3/G4 : valider le candidat Antigravity, la frontière d'accès HTTPS par invitation et la capacité en conditions réalistes. Une fois le nom HTTPS explicitement approuvé, remplacer le lien de fermeture par la cible fixe validée ; ne pas accepter de cible fournie via query string. Les pages hors Échiquier ne sont pas modifiées. G2 et les services existants restent intacts.

## Recette QA vérifiée

- `npm test` : suite complète (moteur 67 Warframes, progression, protocole, nouveau test entrée), verte.
- `npm run test:private-browser` : deux profils Chrome isolés, navigation du site vers le salon sur une origine distincte, perte de réponses et reload, création/rejoindre, mouvement, pouvoir et animation distante, redémarrage de l'arbitre et persistance, dessin des pièces spéciales, accord de nulle, retour au site et duel local. Confirmation : le site ne voit pas le jeton de siège, l'arbitre ne lit pas la progression du site, le mode public fermé propose un retour fonctionnel. Pas d'erreur JavaScript.
- `npm run test:site-private` : lien fermé par défaut, pas d'API dans le site, configuration preview invalide rejetée, tentative de mutation privée depuis l'origine du site refusée par le serveur. Le contrôle porte sur l'intégration locale, non sur Internet.

Aucun changement du service VPS ni des règles du jeu, et aucun serveur public ajouté. La prochaine étape est l'intégration des corrections indépendantes sur une branche dédiée, suivie du test de la frontière HTTPS.
