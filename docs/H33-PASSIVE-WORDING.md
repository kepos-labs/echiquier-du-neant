# H33 — Libellés de Dante et Wisp

Base H32 `479b3d2c52234929c7ea08d3c13dfab30617c3cf`. Les éditions historiques du roster sont conservées.

| Passif | Historique et comportement vérifié | Décision |
|---|---|---|
| Dante · Noctua | Le [roster 0.7](ROSTER-0.7.md) emploie « captures de pion ». Dès le commit `1054f65`, le test de Dante fait capturer un pion puis un Cavalier au même pion allié. Le moteur vérifie le type de l’attaquant. H33 vérifie aussi le choix du Verset clair en cas d’égalité. | Préciser l’auteur des captures, les Pages et la restitution de charge dans le registre. |
| Wisp · Phasing | Le [roster 0.6](ROSTER-0.6.md) parle de pièges et champs. Dès `9c0a956`, le test fait sortir un Cavalier d’une cage adverse et refuse le retour. Le test H32 consomme la mine sur la case d’arrivée. La même exception de cage existe dans le moteur d’origine. | Décrire la sortie de cage et rappeler l’effet des pièges à l’arrivée. |
| Narin · Jauge de Glace | Le passif affiche « +1 par ennemi touché ». Le pouvoir chargé Hakchum remet la jauge à zéro même si un ennemi reçoit le Givre. Dans la position `7k/8/8/3n4/8/3R4/8/K7 w - - 0 1`, avec 3 points avant `frost:d3:d4 → d4`, le Cavalier d5 est givré et la jauge finit à 0. Les [arbitrages 0.11](ALPHA-11.md) prévoient la consommation totale. | Écart de précision relevé. La description du pouvoir et le passif pourraient expliciter ensemble la priorité de la consommation dans un lot distinct. |

Les deux descriptions actives sont dans [le registre Wisp](../public/echiquier/wave3-frames.mjs) et [le registre Dante](../public/echiquier/wave4-frames.mjs). Les assertions de texte et de comportement sont dans [les tests H32/H33](../qa/h32-passives.test.mjs). La matrice H31 est régénérée depuis le registre.
