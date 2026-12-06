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

Les ids des règles des skills par procédé (session E du programme du 5 décembre) remplaceront ceux de l'outil dans les notes
quand ils seront publiés. Les deux pièces de l'ancienne démonstration (ci-dessous) restent jusqu'à la publication du HPDC.

# Deux pièces moulées, pour apprendre (ancienne démonstration)

Demande de JP (point 14 du plan, 20 novembre 2026 : « c'est vraiment important ») : une pièce plastique moulée par injection
— ribs, parting line, points d'injection (gates), dépouilles — et une pièce die cast haute pression ; « on doit voir le flux
complet de la pièce : conception, gamme animée, puis le dessin 2D et les artéfacts destinés au fournisseur ».

Accueil → « Deux pièces moulées » (`web/js/demo/demo_molded.js`, `moldedProject()`).

## Les deux pièces, et ce qu'elles montrent

| | Coque injectée (`EDU-IM-SHELL`) | Équerre injectée sous pression (`EDU-HPDC-BRACKET`) |
|---|---|---|
| Procédé, matière | Injection plastique, PC-ABS | HPDC (die casting), aluminium A380 |
| Paroi | 2 mm partout (`tub`) | 4 mm |
| Dépouilles | 1° sur les parois, 0,5° sur les nervures et les bossages | 1° sur les nervures et les bossages |
| Nervures | 1,2 mm — 60 % de la paroi | Deux nervures de renfort entre semelle et flasque |
| Bossages | Quatre bossages de vis, trou noyé Ø 2,2 sur 6 mm (au plus 3 × Ø), écartés des parois | Deux bossages, trous venus de fonderie |
| Gate | Edge gate au plan de joint, côté −Y | Ingate au plan de joint côté +X, overflows en face |
| Plan de joint | Bord supérieur | Plan du dessous |
| Tiroirs (slides) | Aucun : le moule s'ouvre en deux | Un : les trous du flasque sont perpendiculaires au démoulage — l'onglet Mold le dit, et ce qu'il coûte |
| Reprise | — | Deux posages au centre d'usinage : le plan d'appui surfacé de 0,5 mm (il emporte la ligne du plan de joint et sa bavure), puis, sur lui, les bossages percés Ø 6,8 et taraudés M8 sur 12 mm |

Chacune **passe ses règles DFx sans avertissement** : c'est la leçon. Les trois avertissements que la première version
recevait — un rayon intérieur trop petit, un core pin trop long pour son diamètre, un filetage trop court dans l'aluminium —
ont été corrigés, et la note du dessin dit pourquoi.

## Le flux, écran par écran

1. **Pièces** — le modèle 3D, l'arbre de construction ; l'onglet **Mold** : le gate (en tuiles), le plan de joint tracé en
   rouge, les tiroirs, les traces que le moule laisse ; l'onglet **DFx** : rien à corriger.
2. **Atelier de fab** — la gamme jouée étape par étape. Le **moule est celui de la pièce**, lu de son plan de moule
   (`mouldIn` de `core/fab_scene.js`) : les deux demi-moules se séparent à SON plan de joint — au bord de la coque, sous
   l'équerre —, la carotte traverse le demi-moule fixe à côté de la pièce et le canal court dans le plan de joint jusqu'à
   SON point d'injection — en bord pour la coque, l'ingate en lame pour l'équerre, ses trois overflows en face. Pour
   l'équerre, la pièce reste **brute de fonderie** jusqu'à ses reprises, qui sont deux **posages d'usinage** (le dessous
   d'abord : il sert d'appui au second) ; leur parcours d'outil est un **exemple écrit par Claude**, lu et vérifié par
   l'outil comme toute réponse d'IA (« Usiner » l'anime). Le diaporama **`.pptx`** du fournisseur, le film, la gamme en
   Word / PDF.
3. **Dessins** — la feuille en anglais, le bloc de tolérances, les notes du moule ; une vue de détail se trace sur une zone.
4. **Ce qui part au fournisseur** — le STEP, le PDF du dessin, la gamme, le diaporama avec un cadre « Réponse du fournisseur »
   par phase (bouton « Partager » en tête de chaque studio).

## D'où viennent les règles

Des lignes du registre des sources, avec leur niveau de vérification vrai : **`dfx-mold`** (moulage et fonderie : guides de
fournisseurs et d'associations — niveau « usage »), **`mold-plan`** (le mold d'une pièce : convention de l'outil), pour
les procédés à risers **`riser-modulus`** (extrait), et une source lue pour ces exemples, **`im-guide-read`** :

- **Lu le 22 novembre 2026** — Protolabs, *Plastic Injection Molding — Design Guidelines*
  (https://www.protolabs.com/services/injection-molding/plastic-injection-molding/design-guidelines/). Seuls des nombres en
  sont repris : dépouille de 0,5° pour une face verticale, 2° dans la plupart des cas, 3° au moins sur une face légèrement
  texturée ; paroi recommandée de 1,14 à 3,56 mm pour l'ABS, de 1,02 à 3,81 mm pour le polycarbonate (la page attribue ce
  tableau à une autre source). La coque en tient compte : paroi de 2 mm, dans les deux plages ; dépouille de 1° sur des
  parois lisses — au-dessus du minimum de 0,5°, au-dessous des 2° conseillés « dans la plupart des cas » : un mouliste peut
  demander plus ; la face grainée est le fond, perpendiculaire au démoulage, qui n'a pas besoin de dépouille. La page ne
  donne ni la règle des nervures, ni celle des bossages, ni les points d'injection : ceux de la coque restent ceux de
  l'usage (`dfx-mold`).
- **Ouvert, sans nombre repris** — Xometry, *Design Guide: Die Casting* : la page ne donne que la table des matières ; le
  guide se télécharge. Les règles de l'équerre (paroi de 4 mm, dépouille de 1°, tiroir pour un trou travers, surépaisseur
  d'usinage) restent celles de l'usage (`dfx-mold`) ; la norme NADCA n'a pas été lue.
- Deux autres pages publiques demandées ce jour-là n'existaient plus (erreur 404).

Les exemples ne reproduisent aucun modèle, aucun dessin, aucune marque. Le mouliste et la fonderie ont le dernier mot.
