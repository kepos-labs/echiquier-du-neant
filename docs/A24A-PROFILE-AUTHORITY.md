# A24a – prototype autorité de profil IndexedDB (0.17.1)

**Candidat isolé, non raccordé à l'UI.** Alpha 0.17 conserve export seul. L'import public ne revient qu'après validation indépendante et intégration du prototype à la boutique/progression.

## Décision

L'incident A23f prouve qu'un Web Lock n'est pas une barrière de cohérence des caches localStorage. Un verrou permanent de propriétaire d'onglet peut réduire la concurrence mais ne couvre pas les anciennes pages ne coopérant pas, et empêche un usage multi-onglets normal. Le candidat choisi remplace la source de vérité modifiable par un seul enregistrement IndexedDB, sans serveur ni compte. Aucun miroir localStorage, aucun fallback d'écriture. Ne pas traiter BroadcastChannel ou événements storage comme preuve de fraîcheur.

- DB echiquier-du-neant-profile-authority-v1, object store profile, clé current, enregistrement {schema:1, epoch, counter, raw, legacyRaw}. L'époque aléatoire n'est qu'un jeton d'incarnation local ; pas exportée ni transmise. La révision visible est epoch:counter, compteur croissant par transaction effective. Même un import identique incrémente ; ABA impossible dans l'autorité.
- Migration initiale atomique : onupgradeneeded crée le store et copie la chaîne localStorage v1 exacte (ou null si absente), dans la même transaction d'upgrade. On ne parse ni n'écrase le brut historique. Si la lecture legacy ou l'add échoue, l'upgrade avorte et une réouverture peut retenter. Une DB existante sans record ou format inconnu échoue fermée, jamais de remigration implicite à partir de la sauvegarde. Aucun write/delete de la clé historique ni autre clé localStorage.
- Le record conserve le brut legacy d'origine en sauvegarde locale immuable (peut être illisible) et le brut autoritaire courant. Divergence legacy signalée (legacyChanged true, null si inaccessible), jamais fusionnée automatiquement. Les deux copies sont consultables/exportables explicitement ; le nouveau code n'écrit que dans IDB. Un ancien onglet 0.17 peut encore écrire dans son ancien stockage : pendant la migration, demander fermeture/rechargement des anciennes pages, signaler si divergence, proposer export des deux versions et résolution explicite du joueur. Cela ne peut plus écraser l'autorité IDB.
- Pour toute mutation, une transaction readwrite unique réalise get + comparaison exacte de révision + transformation synchrone + put. Le résultat ne devient confirmé que sur transaction.oncomplete ; abort/erreur/fermeture invalide ne doit pas confirmer un changement. Résolution concurrente par IDB, pas de fenêtre CAS inter-stores. Durabilité strict demandée, sans promesse de survie à suppression des données navigateur/coupure machine.
- Le validateur v1 A19 est réutilisé : profil courant illisible ou incohérent renvoie profile:null/error et raw préservé ; un import valide peut le remplacer après confirmation/CAS. Les mutations doivent rester exportables et bornées. Les imports candidats sont privés à l'instance, leur aperçu est gelé et revalidé avant put. Aucune modification du moteur, des gains, des kits ou du format JSON exporté.

## Contrat API

    const authority = await openProfileAuthority(); // option {factory, legacyStorage, name} pour QA synthétique
    const snap = await authority.read(); // {revision, counter, profile, raw, legacyRaw, legacyChanged, error}
    const match = beginMatch(snap.profile, frame, opts);
    const result = await authority.transact(snap.revision, p => settleMatch(p, match, game));
    const preview = await authority.prepareImport(fileText);
    // afficher l'aperçu, proposer les exports, confirmer explicitement avant:
    const imported = await authority.commitImport(preview);
    const transferJson = await authority.exportProfile();
    const currentRawBackup = await authority.rawBackup();
    const legacyCurrentRaw = authority.legacyBackup(); // snapshot legacy lu sans écriture
    authority.close();

PROFILE_CHANGED = révision devenue périmée/candidat consommé : relire sans rejouer automatiquement. PROFILE_STORAGE = écriture non confirmée/DB inaccessible ou corrompue. Le callback transact doit être synchrone ; une mutation renvoyant le même objet est un no-op. Pour un reçu de règlement perdu après commit, relire le registre par ID de match ; ne jamais recréditer après CAS périmé. Aucun chemin d'écriture localStorage en parallèle dans la future UI.

## Intégration 0.17.1 proposée (non effectuée)

1. Ouvrir l'autorité avant d'activer boutique/progression ; Découverte indépendante. En cas d'échec, désactiver mutations, avertissement et sauvegarde legacy disponible. Présenter clairement la migration et l'origine du brut ; ne pas créer un profil neuf silencieusement si record existant manque.
2. Adapter shop/game aux snapshots asynchrones : conserver revision du début de partie, CAS à chaque achat/renouvellement/règlement. Conflit = relire, demander nouveau choix/duel, pas de retry automatique à une nouvelle révision. Si rejet de stockage, retry possible avec même révision et même ID.
3. Relier export/backup/import uniquement à authority. Aperçu + confirmation, export de sauvegarde avant remplacement ; snapshot opaque de prepareImport jamais reconstruit par l'UI. Diffusion de notification de révision facultative pour rafraîchir l'affichage, jamais pour autoriser une écriture.
4. Mettre à jour toutes les URL de modules cohérentes. Anciennes pages 0.17 et rollback ne partagent pas l'autorité : ne pas réactiver les anciens écrivains comme si une synchronisation existait. Garder source legacy intacte, communiquer fermeture des vieux onglets et divergence ; pour rollback conserver IDB comme autorité, sinon exporter l'autorité avant procédure explicite de restauration.

Limites : suppression de toute la DB par le navigateur ne peut pas être distinguée d'une première installation sans second marqueur durable. L'époque protège les références anciennes lors d'une recréation, mais pas la récupération de données effacées hors app ; les exports restent nécessaires. Le counter=0 correspond à une migration initiale ou recréation ; signaler le choix de source à l'utilisateur. Ce prototype ne prouve ni résistance à la triche locale ni persistance après coupure matérielle.

## Validation réelle

node qa/profile-authority-browser.test.mjs — Chrome headless, deux onglets réels même origine loopback et profil temporaire. Scénarios : créations concurrentes, copie byte-exact locale, achat→import stale, import→mutation stale sans exécuter callback, ABA identique, concurrent imports un seul vainqueur, vrai abort après put, ancienne donnée divergente sans coécriture, réparation du brut corrompu via import, reopen, règlement réel +180 et retry non dupliqué, candidat opaque, échec d'accès legacy et vrai abort migration après add suivis de retry, record manquant fail closed, DB recréée nouvelle époque, callback async rejeté. Aucun profil réel lu ni réseau extérieur. Test RED avant existence du module puis GREEN.
