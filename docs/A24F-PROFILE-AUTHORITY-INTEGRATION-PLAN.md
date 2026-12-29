# A24f — plan d'intégration 0.17.1 du profil local IndexedDB

**Statut : plan prêt, câblage UI HOLD.** Base f81f0ac (A24a prototype) ; intégrer d'abord le correctif normalisation erreurs IDB 62b1af6 et résultat final A24b. Aucun changement de la release 0.17, import toujours absent de son interface. Aucun compte, réseau, fusion ou coécriture. La preuve A23f interdit de réintroduire un CAS autour de deux lectures localStorage, même sous Web Lock.

## 1. Inventaire exhaustif du chemin de progression actuel (0.17)

| Fichier / point d'entrée | Accès existant | Remplacement candidat |
|---|---|---|
| progression.mjs : PROFILE_KEY, createStore.read/transact | lecture/écriture unique JSON localStorage ; relecture optimiste | Retenir fonctions domaine pures (freshProfile, validateProfile, priceFor, purchase, renewContracts, beginMatch, settleMatch) ; adapter autorité IDB ; aucun appel createStore après activation authority. |
| progression.mjs : withProfileLock, noteProfileStorageChange | verrou éphémère, event legacy, contrôle snapshot en mémoire | IDB transaction readwrite + revision ; WeakMap de beginMatch reste défense en profondeur. L'événement localStorage n'autorise ni n'invalide le règlement d'un match IDB. |
| shop.mjs : storage/store/profile/failure ; loadProfile | copie de lecture synchrone pour affichage, récupération erreur, solde | Cache d'affichage snapshot + revision ; loadProfile devient asynchrone sous gate authority. Seul read() IDB décide du contenu ; ne jamais fallback sur ancien raw ou profil frais pour écrire. |
| shop : currentProfile/storageError, updateBalances, drawShop/drawContracts/buildCard | affichage catalogue, solde, kit, maîtrise, contrats et boutons | Rendu depuis snapshot confirmé ; désactiver toutes mutations tant que chargement, erreur ou migration non acceptée ; Découverte garde accès au roster complet. Ignorer lectures tardives si leur génération de requête est périmée. |
| shop : profileTransaction(fn), clic shop-buy | achat sous verrou, résultat + affichage | Capturer revision au rendu du bouton ; authority.transact(revision, p=>purchase(p,id,stage)). Sur conflit : relecture, redessiner, demander nouveau clic. Ne jamais auto-réessayer sur nouvelle revision. Désactiver bouton en attente. |
| shop : renewContracts | renouvellement sous verrou | Même CAS capturé avant clic. Si reçu inconnu, relire et afficher état sans réexécuter automatiquement. |
| shop : bindShop/openShop/closeShop, filtre, storage event | load au démarrage, à l'ouverture, sur événement legacy ; onClose syncTrack | Initialisation non bloquante pour Découverte. Shop demande autorité (migration si nécessaire) ; fermer ne lance pas d'écriture. En authority, événement storage legacy déclenche seulement détection divergence ; événements focus/visibility/BroadcastChannel optionnel déclenchent une relecture IDB coalescée. |
| profile-transfer.mjs : exportProfile/rawProfileBackup, bindProfileTransfer | export JSON et backup brut depuis LS ; import pur existe mais UI retirée A23f | Export courant via authority.exportProfile() ; backup courant via authority.rawBackup() ; export legacy d'origine via snapshot.legacyRaw et legacy courant via authority.legacyBackup() explicitement étiquetés. Aucun fallback présenté comme export autoritaire. |
| profile-transfer.mjs : prepareImport/commitImport purs | validateur A19, tests sur adaptateur JSON | Réutilisés uniquement dans authority. Candidat import opacity : authority.prepareImport(fileText), confirmation native avec révision capturée ; authority.commitImport(preview). Refus stale sans réexécution. Plus aucune liaison directe au LS. |
| game.mjs : setup drawPreview/populateRoster/syncTrack, choix playTrack | lecture du cache local pour roster et disponibilité | Dès sélection Progression, attendre snapshot valide ; start désactivé si pending/error/migration ; si retour Découverte, ne jamais attendre IDB pour jouer. Rendu roster/kit depuis snapshot confirmé. |
| game : start click | loadProfile puis beginMatch, nouvelle game avec kit | Relecture autoritaire avant début de match ; capturer revision + profil identiques, garder {match,revision} mémoire seulement. Bloquer double démarrage, vérifier que piste/frames n'ont pas changé pendant await (ou rendre contrôles temporairement inertes). Ne pas attendre IDB pour start Découverte. |
| game : settleProgress, render(outcome), abandon, retryReward | snapshot WeakMap, verrou, profilTransaction, crédit par ID, retry | Règlement par authority.transact(matchRevision, p=>settleMatch(...)). Révision de départ, jamais celle du cache rafraîchi. Garder protections settlementPending/settledMatches, restart désactivé durant confirmation. Si PROFILE_CHANGED, relire : reçu du même ID présent = déjà crédité (afficher reçu sans write), sinon message match invalidé, pas de retry. PROFILE_STORAGE : retry même ID/même revision ; relecture pour reçu ambigu avant tout nouvel essai. |
| game : back/reset/tutorial loadGame | réinitialise progressMatch, aucun gain sur reset ; relecture LS | Purger aussi matchRevision ; retour Découverte immédiat, refresh IDB séparé. Tutoriel, duel local et rapide ne reçoivent jamais de révision ni de crédit. |
| AI replay, PvP, autres clés locales | journal distinct et autorité PvP indépendante | Hors périmètre, pas de mélange du profil ni accès réseau. |
| rollback 0.17 | ancien code écrivain LS | Après premier utilisateur migré, rollback doit garder adapter IDB + désactiver seulement import si nécessaire. Revenir complètement à l'écrivain LS est interdit sans export/restauration volontaire et plan spécifique. |

Vérification : grep PROFILE_KEY, setItem, createStore, loadProfile, profileTransaction, beginMatch, settleMatch dans public/echiquier. Les seuls écrivains du document de progression sont gain/achat/renouvellement via createStore/transact et l'ancien commitImport pur (aujourd'hui non relié à l'UI). Les autres modules localStorage (journal IA, tutoriel, réglages) sont hors périmètre.

## 2. Deux gates statiques, même origine, jamais d'activation publique accidentelle

Créer un module de configuration statique avec PROFILE_AUTHORITY_ENABLED=false et PROFILE_IMPORT_ENABLED=false en candidat initial. Aucun query param, switch de préférence, console ou stockage local ne fait partie du mécanisme de release. Test navigateur local peut servir une variante de ce module depuis son serveur de test loopback ; ne pas publier cette variante.

- Gate authority false : parcours 0.17 inchangé (export seul). Aucun open IDB/migration implicite. Ne jamais déployer cet état en rollback après migration réelle.
- Gate authority true + import false : source unique IDB pour progression et export ; import visiblement indisponible sans handler.
- Gate authority true + import true : import autorisé uniquement après GO QA et activation de 0.17.1 explicitement décidée. La seconde gate n'autorise jamais l'import si la première est fausse. Après publication authority true, conserver l'adapter même si import doit être désactivé.

Sur gate authority true, supprimer toutes les écritures legacy du chemin produit (pas de réutilisation de createStore.transact en secours). En cas de fail IDB, la progression est indisponible en écriture, Découverte/tutoriel/local restent jouables sans profil.

## 3. Migration explicite et récupérable

Le prototype A24a migre actuellement au premier open ; ajouter dans le prochain diff (après validation A24b) un contrat de migration explicite, par exemple openProfileAuthority({migration:'probe'|'confirm', expectedLegacyRaw}). Ne pas lister toutes les DB ni dépendre de indexedDB.databases.

1. Au premier accès Progression/Boutique, ouvrir en mode probe. Si DB existante, read() autoritaire, jamais de migration. S'il s'agit d'un upgrade initial et legacy vaut null, création fresh (transaction schema+record) ; si legacy est illisible/inaccessible, ne jamais présumer une absence. Si legacy est présent (même JSON invalide), sans consentement avorter l'upgrade et renvoyer PROFILE_MIGRATION_REQUIRED. Aucune DB migrée ni donnée legacy écrasée ; le résultat peut être retenté.
2. Afficher une boîte native « Activer la nouvelle sauvegarde locale » ; expliquer que le profil restera sur ce navigateur, fermeture/rechargement des anciens onglets avant de continuer, copie unique du brut historique, aucun compte ni réseau, ancien brut conservé. Boutons « Exporter ma sauvegarde actuelle » (JSON si strictement valide, sinon TXT brut exact), « Annuler » (focus initial), « Activer la sauvegarde ». Découverte reste disponible si annulation.
3. Au consentement, nouvelle lecture legacy dans le callback onupgradeneeded et comparaison byte-exact à expectedLegacyRaw de l'aperçu. Si différent, abort et exiger nouvel aperçu/consentement, jamais migrer une autre version à la place. Si deux onglets confirment simultanément, IDB n'exécute qu'un upgrade ; le second lit le record existant et affiche la source autoritaire.
4. Si brut corrompu : le record IDB garde raw exact et legacyRaw immuable ; profil:null/error, aucune progression/achat. Autoriser backup brut, puis import de sauvegarde valide seulement si gate import activée et confirmation explicite ; pas de réparation heuristique.
5. Si legacyChanged=true : avis visible « Une ancienne page a modifié l'ancienne sauvegarde ; elle n'a pas été fusionnée avec ta progression actuelle. » Offrir trois exports explicitement nommés (courant IDB, legacy original, legacy actuel si différent). Ne pas remigrer ni synchroniser. La nouvelle autorité reste seule écrivable ; la version ancienne n'est pas prise pour un conflit IDB de règlement.
6. Si DB/record manquant après migration connue, l'app ne doit pas écrire sur un profil supposé neuf. Le prototype échoue fermé si record manquant, mais suppression ENTIER DB ne peut pas se distinguer de premier usage sans marqueur distinct. UI doit traiter création/recréation comme migration fresh explicite quand legacy existe, jamais comme confirmation d'un profil courant ; sauvegardes nécessaires. Un marqueur séparé éventuel reste un signal d'alerte, pas une autorité/cas atomique.

## 4. Séquences / erreurs UX

- État cache d'affichage : loading / migration_required / ready valid / corrupt / storage_unavailable ; revision opaque. Ne jamais confondre freshProfile d'affichage avec profil writable. Retirer les vieux messages d'erreur après lecture/commit confirmé ; ne pas masquer une divergence legacy.
- Acheter et renouveler : attente lock UI uniquement locale (pas Web Lock comme sûreté), CAS IDB. Bouton redevient disponible sur erreur selon nouvel état. Conflit = « Le profil a changé dans un autre onglet. Vérifie ton solde puis confirme à nouveau. »
- Start progression : snapshot read frais ; beginMatch et revision même objet ; match peut finir sans gains après divergence autoritaire. Règlement duplicate : vérifier ID match dans registre et cohérence frame/résultat avant afficher un reçu existant (ne pas prétendre avoir effectué une nouvelle écriture). Le quantum de retry reste ancienne revision ; aucune recompense/affinité/contrat recalculé en fonction d'un nouveau profil.
- Import : input fichier uniquement dans gate true, taille et UTF-8 fatal, prepareImport opaque prévalidé, aperçu solde/châssis/parties, modal Annuler par défaut, backup autoritaire téléchargeable, commit après confirmation. Nouvel import remplace totalement, pas de fusion ; si révision change pendant modal, refuser et ouvrir nouvel aperçu sur action utilisateur. Annuler/Échap = aucun write. En présence ancien legacy divergent, avis et exports séparés, import n'écrit que IDB.
- Export : async snapshot IDB read ; JSON format A19 inchangé. Si strict échoue, backup brut courant ; si autorité inaccessible ne pas étiqueter ancien raw comme courant, bouton legacy distinct. Aucun jeton révision/epoch dans JSON. Téléchargement local seulement.
- Événements : BroadcastChannel optionnel de notification sans contenu de profil ni revision persistante, focus/visibility relecture. Exactitude assurée par CAS, même event retardé/bloqué. Versionchange IDB ferme connexion, UI bascule erreur et peut demander reload ; aucun fallback LS.
- Rollback : conserver DB et adaptateur IDB sur le rollback produit. Si un bug grave rend IDB indisponible, désactiver écritures et laisser export/récupération explicites plutôt que retourner à LS. Ne jamais effacer DB ou legacy pour résoudre un conflit.

## 5. Ordre des commits proposé après contre-audit A24b

A. Migration probe/confirm et nouveau code erreur normalisé ; test upgrade annulé, legacy absent, legacy changé avant confirm, read failure/abort, concurrent confirm, corruption. Rester indépendant du DOM.
B. Runtime adapter activable uniquement par gate statique false : module API initialize/read/transact, snapshot cache sans écriture legacy quand authority true, export calls. Tester direct 2 onglets et non-activation par gate false.
C. Câblage shop + game (loadProfile async, revision capture) et migration UI ; import toujours false. Tester progression normale, concurrent achats/renouvellements/règlements, retry, legacy divergence, absence IDB et Découverte.
D. Câblage import natif A19 sous seconde gate false ; test harness seulement active les deux gates. Tests complet A24b + UI, crash/rollback + export. Activation publiquement ensuite par changement de gate/revision explicite approuvé.

## 6. Matrice de validation candidate (vraie UI)

| Scénario | Critère, pas uniquement DOM |
|---|---|
| Deux onglets frais simultanés sans legacy | Un seul record, même revision, profile frais, aucun write LS. |
| Legacy réel synthétique valide / JSON illisible / accès refusé | Preview avant migration et backup téléchargeable byte-exact ; Annuler laisse legacy et aucun record migré ; consentement transaction unique ; invalides conservés, aucune mutation ; Discovery jouable. |
| Legacy modifié entre preview et confirm | Upgrade avorté et nouvel aperçu requis ; jamais de copie de la version inattendue. |
| Deux onglets import/règlement ordre A puis B et B puis A, IAM A23f | Traces transactionelles (barrière test native et révisions), un seul commit applicable, l'autre PROFILE_CHANGED. Ledger réellement lu IDB des deux onglets et après reload, legacy inchangé. |
| Deux imports mêmes données / achat simultané / renouvellement simultané | Révision monotone, ABA et double action impossibles ; refus stale et message approprié. |
| Abort synchrones/async quota et request error, fermeture/reload | Pas de write confirmé avant oncomplete, raw et revision identiques sur abort, retry même ID et révision, erreur PROFILE_STORAGE stable. |
| Règlement normal IA 8 tours +85, crédit unique, fin/résignation, reset | Montant historique identique ; pas de gain hors Progression ; reload/IDB export valide. |
| Ancien code écrit legacy après migration | IDB unchanged, warning legacyChanged et exports séparés ; pas de remigration/fusion. |
| IDB absent/blocked, record manquant, versionchange, migration impossible | Mutations désactivées et pas de fallback LS, Découverte/tutoriel/local jouables, backup legacy disponible explicitement. |
| Gate false & injection ancien input/dialog | Aucun handler import, aucune DB ouverte en 0.17 mode, tests A23f export-only restent verts. |
| Rollback import true→false sans rollback authority | IDB conserve profils et révisions, import absent, aucune écriture LS. |

Tests de domaine A19/A23a + nouveau A24a, A24b adverse, nouveau qa/profile-authority-ui-browser.test.mjs avec serveur loopback et gates injectées côté serveur test seulement. Les tests existants qa/browser.test et qa/shop-overlay.test passent gate false sans modification de leur comportement 0.17 ; variante authority=true adapte leurs attentes aux lectures IDB et garde snapshots synthétiques. Ne pas utiliser de vrais profils, pas de test prod. Critère GO réactivation import : tous cas ci-dessus sur même SHA, aucun écrivain localStorage pour progression sous gate authority, rapport A24b sans P0/P1 ouvert et revue indépendante.
