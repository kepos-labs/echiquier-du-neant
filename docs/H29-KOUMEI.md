# H29 — Koumei, contre-revue du profil réseau

Base bba7f10. Décision proposée : HOLD réseau. Conserver le verrou de server/private-server.mjs:14 et le solo tel quel. Aucun changement A20 dans ce lot.

## Preuve indépendante — une défense royale conditionnelle

Depuis la racine, en Node avec --input-type=module :

```js
import * as E from './public/echiquier/engine.mjs';
for (const seed of [7,9,1]) {
 const g=E.newGame('koumei','volt','r7/8/8/8/8/8/2k5/K7 w - - 0 1',{rapid:true,seed});
 console.log(seed,E.isCheck(g),E.normalMoves(g).length,
  E.spellActions(g,'kumihimo').length,E.outcome(g),
  E.playSpell(g,'kumihimo','a3','c3'),E.isCheck(g,'w'));
}
```

Position synthétique du laboratoire. Dans les trois cas, Blanc est en échec sans coup classique. Graine 7 (6,6,2) : 36 orientations de fil légales, a3→c3 bloque la tour et sauve le Roi. Graines 9 et 1 : zéro défense, mat noir. Les autres sorts n'offrent aucune réponse. Aucune conclusion sur la fréquence en partie humaine.

Le barrage modifie la géométrie (wave8-actions.mjs:23–24). outcome (engine.mjs:575–576) consulte la légalité des sorts avant le mat et le pat. privateIntents (match-codec.mjs:28) appelle outcome. Cacher seulement Bunraku ou uniformiser les refus ne suffit donc pas. L'intersection de toutes les ancres déclare ici un mat même avec le tirage 7.

## Choix de règle à soumettre à Alex

- Ancres universelles : information cachée, mais perte de défenses et de cibles légales en solo. Accepter uniquement comme variante explicite.
- Déclaration irrévocable d'un pouvoir avant révélation : que faire si aucune cible légale ? Un nouveau tirage permet de chercher un résultat favorable. Perdre le tour peut laisser un Roi en échec. Ne pas adopter ce modèle sans règle supplémentaire.
- Recommandation : engager le tirage côté arbitre avant toute consultation de légalité, ouvrir le choix au joueur actif sur les options réellement légales. Conserver les mêmes possibilités, coûts et résultats que le solo. Accepter explicitement que la liste et parfois la fin de partie renseignent sur la classe du tirage engagé. Aucun accès aux tirages suivants. Ne montrer les dés complets qu'au lancement confirmé. Si toute information avant lancement est interdite, cette proposition reste HOLD.

## Contrat minimal pour A20

1. Au début de partie ou après consommation, réserver côté serveur un seul paquet frais, issu du générateur système, indépendant des paquets futurs. Conserver le flux commun en miroir comme dans le solo (compteur global). Lier au match, à la révision du profil et à l'index. Pas de graine de partie exposée. Ne pas réutiliser les graines de laboratoire comme source réseau.
2. Persister le paquet avant toute vue, calcul terminal ou réponse dépendante. Calculer toute la transition, y compris le verdict du tour suivant, avec le bon paquet. Écrire ensemble état, index, reçu et journal. Lecture, refus, doublon, reconnexion, redémarrage, offre de nulle, temporisation et coup classique ne renouvellent rien. Seul un pouvoir Koumei effectivement validé consomme un paquet. Le choix n'exige aucune nouvelle requête de tirage et ne crée aucun tour bloqué.
3. Défi et récompense sont réservés indépendamment, attachés à leur événement et révélés uniquement à leur échéance. En miroir une option déduite peut bénéficier au prochain joueur si le premier passe par un coup classique. Rendre cette propriété explicite. Une file par siège changerait le profil.
4. Rejeu versionné à partir des événements et des résultats effectivement utilisés, y compris ceux nécessaires au verdict terminal sans lancement. Un export public incomplet doit être déclaré non vérifiable si une preuve manque. Jamais de paquet encore jouable dans la projection. Une réservation SQLite garantit la stabilité entre reprises, pas une preuve indépendante de l'équité de l'arbitre.

## GO conditionnel

Comparer au solo à résultat fixé sur les trois positions ci-dessus, leur miroir noir, un pat sans coup classique, une sortie de Faille, Bunraku vide, un défi différé et un miroir Koumei. Vérifier la parité des intentions, du verdict et du compteur avant/après redémarrage, double soumission et changement de siège. Vérifier que les vues publiques ne dépendent jamais du paquet suivant. Ne pas admettre Koumei avant arbitrage de visibilité, tests du profil et revue indépendante.
