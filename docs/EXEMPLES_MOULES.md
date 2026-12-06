# Moulage et fonderie : un projet par procédé

Demande de JP (5 décembre 2026) : « refaire l'exemple demo des pièces moulées injectées plastiques et high pressure die cast
métalliques… dimensionner comme tu veux le tout selon l'application visée. L'important est que le feature respecte le DFM » ;
puis « sépare les demo de pièce et fais un projet pour chaque type, la pièce seulement et les analyses clés FEA / analytique
pour commencer sa validation ». Le registre : `web/js/demo/demo_cast.js` (`CAST_DEMOS`, une ligne par procédé, une carte de
l'accueil chacune), tenu par `tests/node/cast_demos.test.mjs` : chaque pièce se construit, passe ses règles DFx **sur son
maillage** sans erreur ni avertissement, son moule a un gate choisi et rien « à corriger » ni « à vérifier », sa gamme se joue
dans l'Atelier de fab, ses notes citent des règles du livre de son procédé, son dessin a l'anglais de chaque texte, ses cas de
la Simulation nomment des endroits que la pièce a, ses calculs gardés ont le verdict « ok » et une matière de la base des médias.

Pièces **originales**, inspirées des principes des pièces de l'industrie : aucune image, aucun dessin, aucune marque repris.
Les cas de charge sont des **charges statiques équivalentes**, et chaque cas le dit. Le mouliste et la fonderie ont le dernier mot.

## 1. Injection plastique — le châssis porteur (`EDU-IM`, v0.310.0)

Le châssis intérieur d'un enregistreur de données portatif (produit fictif) : il porte deux cellules 18650 dans un berceau
et la carte électronique, qu'il tient par deux crochets élastiques, sans vis. PC-ABS, 150 × 90 × 26 mm, environ 62 g
(`web/js/demo/demo_cast_im.js`).

| Ce que la pièce montre | Comment | Règle de l'outil |
|---|---|---|
| Paroi unique | 2 mm partout ; cloison 1,6 mm (80 %) ; nervures 1,2 mm (60 %) | MLD-01, MLD-08 |
| Dépouilles | 1° sur les parois (`tub`), 0,5° sur la cloison et les nervures | MLD-02 |
| Aucun tiroir | Les sorties de câble et du connecteur sont des encoches ouvertes au plan de joint : le noyau les forme | MLD-07 |
| Crochets élastiques sans lifter | Bras 1,4 × 10 mm libre sur 14,2 mm, lèvre de 1,2 mm vers la carte : 1,25 % de déformation pour 2 % ; la lèvre est formée par une broche de l'empreinte qui passe par une fenêtre du fond (shut-off) | MLD-11 |
| Bossages | Ø8 pour inserts M2,5 posés à chaud (trou Ø4), détachés des parois | MLD-03 |
| Rayons | Rayon intérieur du fond 1 mm, la moitié de la paroi | MLD-04 |
| Point d'injection | Edge gate au plan de joint, côté −X, vestige ≤ 1 mm | — (plan du moule) |

Analyses gardées dans le projet : deux cas de la Simulation sur la pièce — « Chute de 1,2 m — la carte sur ses quatre
bossages » (les quatre bossages de fixation tenus, 353 N sur ceux de la carte : 60 g arrêtés sur 2 mm, environ 600 g) et
« Chute sur le bout — les cellules poussent la paroi −X » (553 N) — et le calcul du crochet (poutre encastrée, PC-ABS de la
base des médias : l'effort qui écarte le bras de la profondeur de la lèvre, la contrainte, la flèche). Les masses de la carte
et des cellules et la distance d'arrêt sont des **exemples**, pas des mesures.

## 2. Haute pression — la planche (`EDU-HPDC`, v0.320.0)

Cinq pièces coulées sous haute pression, chacune d'un produit mécatronique fictif (`web/js/demo/demo_cast_hpdc.js`) :

| Pièce | Produit (fictif) | Ce qu'elle montre | Règles de l'outil |
|---|---|---|---|
| Corps de pompe à volute, A380 | Pompe de circulation du refroidissement liquide d'un variateur | Paroi de 3,5 mm ; bride mince (4 mm) raidie par six bossages ; embout d'aspiration dans le sens du démoulage ; **un seul tiroir**, pour l'orifice de refoulement ; face du couvercle surfacée et six taraudages M5 après coulée, le long d'un **parcours d'outil écrit par Claude** (exemple, lu et vérifié par l'outil) | CST-01, 02, 05, 06, 08 |
| Carter de moteur à ailettes, A380 | Moteur sans balais d'une articulation de bras robotisé | Fût de 4 mm, 24 ailettes **axiales, parallèles au démoulage** (aucun tiroir), 2,6 mm au pied, 2 mm au bout ; portée de roulement alésée H7 | CST-01, 02, 05, 06, 08 |
| Boîtier d'électronique à bossages, A380 | Carte de commande d'un variateur | Paroi unique de 2,5 mm, **dépouille de 2° modélisée** ; bossages du couvercle liés aux parois ; encoche du connecteur ouverte au plan de joint ; nervures du fond | CST-01 à 05, 08 |
| Moyeu à bride, A380 | Roue motrice d'un petit robot de livraison | Bride de 4 mm et **six nervures radiales** au lieu d'une bride épaisse ; alésage H7 et face d'appui usinés | CST-01, 02, 05, 06, 07 |
| Capuchon à collerette, Zamak 3 | Bout d'axe d'une articulation | Paroi de 2 mm, dépouille de 1° dedans et dehors ; aucune reprise | CST-01, 02, 03, 05 |

**Ce que le noyau de l'outil ne fait pas, et ce qui est approché** : la volute est à **section rectangulaire** (le plan du
canal est une spirale ; une section ronde demanderait un balayage le long d'une spirale) ; la **pale vrillée** sur un moyeu
de la planche montrée par JP n'est pas faite (il faudrait un lissage entre sections tournées) ; les dépouilles du corps de
pompe, du carter et du moyeu ne sont pas modélisées — l'outil les demande au moule (CST-02, information).

Analyses gardées : quatre cas de la Simulation — le flexible d'aspiration qui tire sur l'embout (150 N) et le tuyau de
refoulement qui pèse sur la tubulure (150 N), le carter qui rend 15 W à l'air calme à 40 °C, le boîtier chauffé par sa carte
(8 W) sur une plaque froide, la charge radiale de la roue au bout du moyeu (400 N) — et quatre calculs : le fond du canal sous
3 bar, les six vis M5 du couvercle, les ailettes à l'air calme, les six vis M5 de la jante au couple de la roue. Pressions,
pertes, efforts et couples sont des **exemples** à confirmer.

## 3. Sable — le corps de palier (`EDU-SAND`, v0.320.0)

Le palier de l'arbre d'entraînement d'un convoyeur de tri robotisé (fictif), A356-T6, 170 × 60 × 108 mm
(`web/js/demo/demo_cast_gravity.js`). Parois épaisses et régulières de 12 mm (CST-01) ; modèle en deux moitiés, le joint au
niveau de l'axe ; dépouilles au modèle, 2° dehors et 3° sur le noyau (CST-02) ; l'alésage, travers au démoulage, fait par un
**noyau en sable** (pas de tiroir en sable) ; une **masselotte** sur la bague, la masse la plus épaisse (CST-07, règle des
modules) ; alésage Ø72 H7, semelle surfacée et trous percés après coulée (CST-05). Analyses : la charge radiale du roulement,
la semelle sur le bâti (4 000 N) ; les deux vis M12 sous l'effort de la courroie (1 500 N, un exemple).

## 4. Basse pression — le carter de réducteur (`EDU-LPDC`, v0.320.0)

Le carter du réducteur de roue d'un robot de livraison (fictif), A356-T6, Ø172 × 69 mm. Une cloche tournée **remplie par le
bas** : le gate (stalk) au centre du fond, là où l'alésage du roulement est usiné ensuite — sa trace disparaît ; parois et fond
de 6 mm, moyeu de 10 mm (basse pression : 3 à 10 mm) ; dépouille de 3° **dessinée dans le profil tourné** ; deux risers sur la
bride, sur la face usinée. Analyses : la charge radiale de la roue sur le roulement de sortie (600 N), la bride boulonnée par six
vis M6 au couple de sortie (40 N·m, un exemple).

## 5. Coquille par gravité — la console de moteur (`EDU-PM`, v0.320.0)

La console qui porte le motoréducteur d'un convoyeur à bande (fictif), A356-T6, 120 × 80 × 110 mm. Semelle et âme de 8 mm,
deux goussets de 6 mm (CST-01) ; l'alésage du moteur, travers au démoulage, sur **un seul noyau métallique** (CST-08) ; deux
masselottes sur le dessus de l'âme ; face du moteur et semelle surfacées, quatre taraudages M6 (CST-05). Analyses : le
motoréducteur secoué à 5 g (200 N, charge statique équivalente), la console tenue par ses quatre vis sur le bâti ; l'âme
calculée comme une poutre en porte-à-faux, sans les goussets (prudent).

**Ce que l'outil ne lit pas encore** : une dépouille dessinée dans un profil tourné (le carter basse pression, le capuchon HPDC) —
la règle CST-02 la redemande au moule et dit « modèle droit » ; elle lit les dépouilles des opérations `draft`, `tub`, `pad` et
`boss`. Et le livre du sable ne porte pas CST-08 alors que la vérification la donne aussi pour le sable (« un core »).

## L'ancienne démonstration

« Deux pièces moulées » (une coque injectée, une équerre HPDC, `demo_molded.js`, v0.162.0) est retirée en v0.320.0 : le châssis porteur
et la planche HPDC la remplacent, et gardent ce qu'elle avait de bon — le moule de la pièce dans l'Atelier de fab, la pièce
coulée brute jusqu'à ses reprises, le parcours d'usinage écrit par Claude. Une copie gardée parmi ses projets reste à son
propriétaire : elle n'a pas d'historique de démonstration, rien ne lui est retiré.

Les notes du châssis et de la planche HPDC citent les règles des skills de leur procédé, `injection-molding` (IM-) et `hpdc`
(HPDC-), avec entre parenthèses la vérification de l'outil qui les tient (MLD-, CST-) ; en les relisant, les congés du HPDC
sont passés à 1 × la paroi (HPDC-03) et la dépouille de 3° des faces de fermeture du châssis est dite (IM-04, IM-14). Le
sable, la basse pression et la coquille citent les vérifications CST- en attendant leurs skills.

## D'où viennent les règles

Des lignes du registre des sources, avec leur niveau de vérification vrai : **`dfx-mold`** (moulage et fonderie : guides de
fournisseurs et d'associations — niveau « usage »), **`mold-plan`** (le mold d'une pièce : convention de l'outil), pour
les procédés à risers **`riser-modulus`** (extrait), et une source lue pour ces exemples, **`im-guide-read`** :

- **Lu le 22 novembre 2026** — Protolabs, *Plastic Injection Molding — Design Guidelines*
  (https://www.protolabs.com/services/injection-molding/plastic-injection-molding/design-guidelines/). Seuls des nombres en
  sont repris : dépouille de 0,5° pour une face verticale, 2° dans la plupart des cas, 3° au moins sur une face légèrement
  texturée ; paroi recommandée de 1,14 à 3,56 mm pour l'ABS, de 1,02 à 3,81 mm pour le polycarbonate (la page attribue ce
  tableau à une autre source). Le châssis en tient compte : paroi de 2 mm, dans les deux plages ; dépouille de 1° sur des
  parois lisses — au-dessus du minimum de 0,5°, au-dessous des 2° conseillés « dans la plupart des cas » : un mouliste peut
  demander plus ; le châssis n'a pas de face grainée (poli mat SPI B-2). La page ne
  donne ni la règle des nervures, ni celle des bossages, ni les points d'injection : ceux du châssis restent ceux de
  l'usage (`dfx-mold`).
- **Ouvert, sans nombre repris** — Xometry, *Design Guide: Die Casting* : la page ne donne que la table des matières ; le
  guide se télécharge. Les règles de la planche HPDC (parois de 2 à 4 mm, dépouilles, un tiroir pour un trou travers, surépaisseur
  d'usinage) restent celles de l'usage (`dfx-mold`) ; la norme NADCA n'a pas été lue.
- Deux autres pages publiques demandées ce jour-là n'existaient plus (erreur 404).

Les exemples ne reproduisent aucun modèle, aucun dessin, aucune marque. Le mouliste et la fonderie ont le dernier mot.
