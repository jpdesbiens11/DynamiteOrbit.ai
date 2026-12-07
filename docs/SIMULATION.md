# Simulation — des éléments finis volontairement simples

La brique **Simulation** (onglet Physique → Simulation) calcule en quelques secondes les déformations, les contraintes
ou les températures d'une pièce ou d'un assemblage. Elle vise **80 % de la réalité ou mieux**, pas la dernière
décimale : assez pour décider de commander le prototype, pas pour signer une note de calcul.

**La thermo-mécanique a été retirée en v0.350.0** (JP, 7 décembre 2026 : « Tu peux enlever la partie thermal dilation please, the
exemple and function is confusing and not used that much in the industry »). Plus de physique « Thermo-mécanique », plus d'exemple du
busbar ni des dalles, plus de charge α ΔT dans le solveur, ni dans le script ni dans les fichiers APDL, CalculiX et Nastran. Un cas
gardé avant s'ouvre en Thermique, et l'écran le dit ; ses appuis et ses efforts restent pour un calcul de structure ; une simulation
thermo-mécanique gardée au rapport y reste, marquée « calcul gardé avant v0.350.0 ». Le mot `KIND thermo` et le mot `THERMAL` du
script sont refusés avec cette phrase.

Elle ne remplace pas le calcul à la main ; elle le suit. L'écran écrit d'abord **l'estimation analytique** du modèle
simple équivalent, puis lance la simulation, puis compare les deux.

## 1. La démarche

L'ordre de la démarche est celui ci-dessous. À l'écran, ce que l'on **fait** est épinglé en tête du volet de droite —
« Lancer la simulation », puis « Voir le résultat » / « Revenir au modèle » — et ne défile pas. Avant un calcul, le
volet montre l'estimation à la main, puis la méthode ; après, **le résultat d'abord** (chiffres, zones, couleurs,
recoupement, essais), l'estimation et la méthode en dessous. Chaque groupe des deux volets se replie d'un clic sur son
titre (`docs/ERGONOMIE.md`) : replier « Cas de charge » fait remonter « Symétries et coupes » et « Zones de
raffinement » ; les types du cas de charge (Appuis, Efforts, Sources…) se replient aussi.

1. **Avant de calculer — l'estimation à la main.** Dès que les appuis et les efforts sont posés, l'écran reconnaît le
   modèle simple équivalent et écrit le calcul pas à pas, comme un analyste le ferait dans un tableur :
   - structure : **poutre encastrée chargée en bout** (σ = M c / I, δ = F L³ / 3 E I) ou **barre en
     traction-compression** (σ = F / A, δ = F L / E A). La portée L est lue entre l'appui et le point d'application ;
     la section — aire, moments quadratiques, fibre la plus éloignée — est **la section réelle**, lue sur le maillage
     au droit de l'appui ;
   - thermique : **conduction 1-D** vers une face tenue en température (ΔT = P L / k A), ou **bilan global de
     convection** (T = T∞ + P / h A) avec le **nombre de Biot**, qui dit si la pièce est quasi isotherme — auquel cas
     le bilan à la main suffit presque ;
2. **La simulation.** Un clic ; le solveur tourne à côté de la page, qui reste utilisable.
3. **Le recoupement.** Un tableau « à la main / simulation / écart » et un verdict :
   - écart de 20 % ou moins : **concordant**, le résultat est crédible ;
   - jusqu'à 50 % : **écart notable**, regarder où la simulation concentre la contrainte ;
   - au-delà : **discordant**, ne retenir ni l'un ni l'autre avant d'avoir compris pourquoi.

Une simulation gardée (« Ajouter au rapport ») entre dans le rapport de revue avec son estimation, son résultat et
son écart.

Deux précisions qui comptent :

- **Une fourchette quand les appuis sont vissés.** Une pièce tenue par des vis de part et d'autre de l'effort est une
  poutre sur deux appuis, quelque part entre l'appui simple et l'encastrement : l'estimation donne les deux bornes, et
  la simulation doit tomber entre elles.
- **La contrainte nominale, pas la pointe.** Sous une vis ou au bord d'un encastrement, la contrainte calculée est une
  pointe locale qui dépend du maillage ; un calcul à la main ne la prédit pas. Le recoupement compare donc la
  contrainte **hors zones d'appui** (à deux cubes de distance). La pointe reste affichée, avec sa marge.

### À la souris, sur la pièce

- **La vue montre la pièce elle-même**, telle que le noyau l'a construite — ses faces, ses arêtes, ses points — avec le
  maillage de cubes par-dessus, en traits fins. On pointe la pièce, pas les cubes.
- **Choisir un endroit** : chaque appui et chaque effort se choisit **à la souris** — le bouton « Choisir dans la vue »,
  puis un clic sur une face, une arête ou un point : il s'allume en bleu sous le curseur, puis en vert quand il est
  choisi — ou dans la liste, pour une interface ou tout un côté du produit (voir plus bas).
- **Symboles** : des cônes bleus là où la pièce est tenue ; des flèches rouges pour une force, dans son sens, avec sa
  valeur ; des flèches orange pour une pression ; des losanges pour la chaleur et les températures imposées.
- **Échelle des couleurs** : son bas et son haut se règlent au curseur ou au clavier, la vue suit en direct. Ce qui
  dépasse l'échelle passe en magenta, ce qui est dessous en gris — pour voir d'un coup d'œil où l'on dépasse une
  limite. « Auto » revient à l'échelle qui couvre tout le résultat.
- **Coupe** : comme dans toutes les vues 3D, un bouton inverse le côté coupé (Maj + S).

### Le cas de charge est un arbre

Dans le panneau de gauche, le cas de charge se lit comme l'arbre d'un outil de calcul, par type :

| Type | Numéro | Couleur | Symbole sur le modèle |
|---|---|---|---|
| Appuis (encastrement, ou directions bloquées) | A1, A2… | bleu | cônes |
| Efforts — force, dans la direction donnée | E1, E2… | rouge | flèches dans le sens de la force |
| Efforts — pression | E… | orange | flèches normales à la face |
| Sources de chaleur | Q1… | orange vif | losanges |
| Températures imposées | T1… | cyan | losanges |

- Un **clic sur une ligne** la sélectionne : sa face s'allume sur le modèle dans la couleur de son type, ses valeurs
  s'ouvrent sous la ligne (« Choisir dans la vue » pour pointer la face à la souris ; la liste des régions reste là pour
  une interface difficile à cliquer).
- L'**œil d'un type** affiche ou masque ses étiquettes sur le modèle (`A1`, `E1 · 100 N −Z`…). L'élément sélectionné
  garde toujours la sienne. Un clic sur une étiquette du modèle sélectionne sa ligne.
- **+** ajoute un élément du type et attend le clic d'un endroit de la pièce ; un clic droit sur la pièce fait de même.
- **La direction d'une force** se règle dans ses paramètres : l'un des six sens (+X, −X…), ou « autre direction… » et
  ses trois composantes — seules leurs proportions comptent, (1 ; 0 ; −1) pousse à 45° entre +X et −Z, et la flèche de
  la vue suit. Une force posée sur une face part d'office vers la matière, perpendiculairement à la face, même
  inclinée. Une pression, elle, pousse toujours perpendiculairement.
- **Ce qu'un appui bloque** se coche : X, Y, Z. Les trois, c'est un encastrement ; une seule, l'endroit glisse dans
  les deux autres (une face qui repose, une arête en appui simple). Le solveur dit quel mouvement reste libre si le
  produit n'est pas assez tenu.

Le modèle de l'arbre est pur (`web/js/analysis/fea/bc_tree.js` : `bcTree`, `bcLabels`, `BC_COLORS`, `loadDir`,
`pushInto`, `supportDofs`) ; le panneau le dessine (`web/js/modules/fea_tree.js`).

### On / Off et copies : des cas à comparer

Chaque condition du cas de charge, chaque zone de raffinement et chaque plan de coupe ou de symétrie a un interrupteur
On / Off et un bouton « Dupliquer » (la copie naît à Off). Ce qui est à Off reste dans l'arbre et ne compte pour rien ; Alt + clic met une
condition seule à On parmi celles de son type. Chaque essai retient le cas qu'il a calculé, et « Les essais de cette
séance » met les cas côte à côte. **Le cas de charge est gardé dans le projet** (`project.cases`) : chaque changement
est une étape annulable, et le cas revient à la visite suivante — après un rechargement ou chez un coéquipier. Les
résultats, eux, sont ceux de la séance. **Une pièce garde plusieurs cas, chacun sous son nom** (v0.98) : le groupe
« Cas de charge (n) » les liste, un clic passe de l'un à l'autre, le « + » en fait un nouveau à partir d'une copie du cas
en cours, et chaque essai dit de quel cas il vient ; l'arbre des conditions du cas en cours est le groupe
« Conditions du cas ». Voir [VARIANTES.md](VARIANTES.md).

### Toute face, toute arête, tout point de la pièce

Une condition se pose sur **la géométrie réelle** : n'importe quelle face — plane, cylindrique (un alésage), inclinée,
au fond d'un boîtier —, n'importe quelle arête, n'importe quel point de la pièce.

- Un **clic** choisit ce qui est sous le curseur : une face ; une arête quand le curseur est dessus ; un point quand il
  est au bout d'une arête. **Ctrl + clic** en ajoute d'autres : plusieurs faces, arêtes et points forment **un seul
  endroit**, pour une seule condition.
- Le **clic droit** agit sur ce qui est choisi : « Appui ici », « Effort ici », « Pression ici » (il faut une face),
  « Source de chaleur ici », « Température imposée ici » — et, pour ce qui s'y trouve déjà, « Régler E2… » et
  « Retirer E2 ». Sur une face ou une arête, « Effort en ce point précis » pose la force là où l'on a cliqué.
- La ligne de l'arbre dit ce que c'est : « Face plane · 13 501 mm² », « Cylindre Ø 8 (alésage) », « Arête droite ·
  148 mm », « Point (6 ; 107,5 ; 42) », « 2 faces · 1 arête ». Dans un assemblage, le nom de la pièce suit.
- **Caché ?** Tournez la vue, ou coupez-la (« Coupe » dans la barre de la vue, Maj + S pour changer de côté).
- **La face d'une coupe** : sur un modèle réduit par une symétrie ou une coupe (§ 4), la face que le plan laisse se
  pointe comme une autre — « Face de coupe X » — pour y poser un appui, un effort ou une pression. Le plus souvent ce
  plan porte déjà sa condition (une symétrie le bloque) ; un effort qu'on y met est compté en entier.
- Un côté entier du produit (« Face dessus (+Z) ») et une interface (« Interface IF1 — 4 vis ») restent dans la liste
  de chaque ligne : ce sont des endroits de fonction, pas des faces.

**Ce que le maillage en fait.** Les cubes ne suivent pas la pièce : une face est portée par les faces de cubes qui
reposent sur elle — à moins de 0,8 cube, et tournées du même côté, pour ne pas prendre l'autre côté d'une paroi
mince ; une arête, par les nœuds de surface les plus proches le long de sa ligne ; un point, par le nœud le plus
proche. Autour d'un alésage, l'aire de l'escalier de cubes dépasse celle du cylindre d'environ un quart : la résultante
d'une pression y reste juste (elle ne voit que les aires projetées), une puissance ou une force y est simplement
partagée entre les nœuds. Si la pièce a changé et que l'endroit n'existe plus, l'arbre le dit et le calcul attend.

Code : `web/js/analysis/fea/entity.js` (pur) — `trisRegion`, `pathNodes`, `nearestNode` ; le solveur lit les régions
`{ tris }`, `{ path }`, `{ near, r: 0 }`, `{ cut }` et `{ any: […] }` ; `web/js/core/mesh_clip.js` — `bakeMesh`,
`clipMesh`, `faceTris` (la pièce placée et coupée pour la vue) ; `web/js/modules/fea_places.js` (les endroits choisis,
leurs mots, leurs symboles). L'ancienne « face pointée » du maillage (`patch.js`) reste une région du solveur ;
l'écran ne s'en sert plus.

### Les valeurs à entrer clignotent

Quand une condition est posée, l'outil lui donne une valeur d'**exemple** (100 N, 0,1 MPa, 5 W, 25 °C) — comme pour le
premier cas proposé à l'ouverture. Ce n'est pas la vôtre : tant qu'elle n'est pas entrée, sa ligne clignote dans le
volet de gauche avec la mention « à entrer », son champ clignote, et **la simulation ne se lance pas**. Tapez votre
valeur, ou gardez l'exemple (Entrée, ou la coche à côté du champ).

### Ce que le cas de charge signale, pendant qu'on le construit

En tête du cas de charge, le guide liste ce qui manque ou ce qui cloche, le plus grave d'abord ; un clic sur une ligne
mène à l'endroit, qui clignote un instant.

| Niveau | Exemples | Bloque le lancement |
|---|---|---|
| À corriger | Produit tenu nulle part ; aucun effort ; chaleur sans sortie (ni convection ni température imposée) ; endroit disparu de la pièce ; endroit qui ne porte aucun nœud du maillage ; morceau que rien ne tient et qui porte un effort ou un appui ; appui qui ne bloque aucune direction ; force sans direction ; température sous le zéro absolu | oui |
| À entrer | Valeur d'exemple pas encore entrée ni confirmée | oui |
| À vérifier | Effort sur une face encastrée ; morceau que rien ne tient et qui ne porte rien (laissé de côté) ; corps plus mince qu'un cube ; valeur nulle ; pression de plus de 50 MPa (unité ?) ; source sur une face tenue en température ; dilatation nulle | non |
| Conseil | Deux appuis identiques au même endroit ; force négative ; pression négative ; zone de raffinement qui traverse plusieurs parois | non |

Les règles sont pures et testées (`web/js/analysis/fea/case_check.js`, `caseIssues` ; ce que le maillage en dit :
`web/js/analysis/fea/pieces.js`, `meshCaseIssues`) ; l'affichage est celui du guide
commun à tous les écrans (`web/js/core/guide.js`).

### Aller et venir entre le modèle et le résultat

Deux vues, un bouton à deux positions en bas de la vue 3D (et le même à côté de « Lancer la simulation », en tête du
volet de droite) :

- **Modèle et conditions** — le modèle en gris, ses appuis, ses efforts, ses sources et leurs étiquettes. C'est ici que
  le cas se modifie : clic droit sur une face, valeurs à gauche.
- **Résultat n** — le dernier calcul, en couleurs, avec son point le plus sévère.

Un résultat n'est plus perdu quand on retouche le cas ou le maillage : il reste affichable, marqué « d'avant » jusqu'au
prochain calcul. On regarde, on revient au modèle, on corrige, on relance : chaque calcul est un **essai** numéroté, et
le panneau liste les essais de la séance (cubes, contrainte de pointe, déplacement, facteur de sécurité minimal). Les six
derniers se réaffichent d'un clic. Un résultat qui ne bouge plus quand on affine le maillage ou qu'on précise les appuis
est un résultat sur lequel on peut s'appuyer. Dans la vue « Résultat », un clic droit propose de revenir au modèle.

### Le facteur de sécurité en couleurs

« Ce que les couleurs montrent » bascule entre la **contrainte** (échelle réglable, comme avant) et le **facteur de
sécurité** : la limite élastique du matériau divisée par la contrainte de von Mises, en chaque point — par corps dans un
assemblage. Il se lit contre le **facteur visé** (1,25 · 1,5 · 2 · 3 · 4, ou toute valeur de 1 à 20) :

| Couleur | Facteur | Lecture |
|---|---|---|
| Rouge sombre | sous 1 | au-delà de la limite élastique |
| Rouge | de 1 au facteur visé | sous la marge visée |
| Orange, de l'orangé à l'ambre | du facteur visé à 1,5 fois | marge juste |
| Bleu, du bleu au cyan | de 1,5 à 3 fois | marge confortable |
| Vert | 3 fois et plus | large marge — de la matière à gagner, peut-être |
| Gris | — | limite élastique inconnue pour ce matériau |

Le point le plus faible porte son étiquette sur le modèle (« FS 0,73 »), l'indicateur du panneau prend la couleur de sa
bande, et une phrase dit la part de la surface sous la marge. Le facteur est aussi **indicatif** que la contrainte dont
il vient : sur ce maillage grossier, les concentrations locales ne sont pas résolues, et les limites élastiques sont des
valeurs typiques — la fiche de la nuance fait foi. Code : `web/js/analysis/fea/safety.js` (pur), panneau
`web/js/modules/fea_result.js`.

### Avant la simulation : l'écran des modèles analytiques

L'onglet « Modèles analytiques » a la même structure que la Simulation et que les autres studios :

| Volet de gauche — ce que l'on entre | Centre — ce que l'on regarde | Volet de droite — ce que l'on choisit et ce que l'on obtient |
|---|---|---|
| Le modèle en cours, la pièce du projet dont on reprend les dimensions, puis les entrées par groupe (géométrie, chargement, matériau, critères) | En haut, le **schéma 2D** du modèle avec sa question, son verdict et ses trois valeurs clés ; en bas, le **même modèle en 3D**, dessiné aux dimensions tapées, avec ses efforts, ses appuis et ses étiquettes | « Modèles » : les 21 calculs en **tuiles rangées par physique** — une couleur et un pictogramme par physique, le schéma du modèle comme pictogramme de sa tuile, quelques mots dessous ; « Résultat » : verdict, valeurs, vérifications et marges ; « Calcul » : les étapes, les hypothèses, la validité, la source ; « Rapport » : les calculs gardés |

Le 3D est tracé avec les nombres entrés (`web/js/analysis/physics/scene3d.js`, pur et testé) : une portée doublée
double la poutre, douze ailettes en montrent douze. Une disproportion saute aux yeux avant que le verdict ne tombe.
Ce qui est raccourci ou épaissi pour rester lisible le dit dans son étiquette (un tube très long, le cuivre d'une
piste). Ce n'est pas la pièce : c'est le modèle simple que le calcul suppose.

Les valeurs d'un modèle neuf sont des **exemples**. Leur champ est marqué, le prochain à entrer clignote, le guide les
compte, et « Ajouter au rapport » attend qu'elles soient tapées ou confirmées (Entrée dans le champ, ou « Tout
confirmer »). Sans modèle choisi, le centre propose les cinq physiques. Fenêtre étroite : le volet de droite passe
sous celui de gauche au lieu de disparaître.

**Ce que la pièce dit passe dans le modèle.** Ouvrir un modèle sur une pièce y porte d'emblée ce que la pièce dit sans
être construite : les propriétés de sa matière et, pour un **busbar**, sa bande (largeur, épaisseur, longueur le long
de la fibre du milieu — pas l'enveloppe), son courant déclaré et l'émissivité de sa finition (cuivre nu 0,4 ; étamé ou
nickelé 0,1 ; argenté 0,05 ; gainé 0,9 — valeurs typiques). Le bouton « Vérifier l'échauffement » de l'écran Busbars
ouvre donc le calcul déjà rempli ; chaque valeur dit d'où elle vient sous son champ, et reste à vérifier. « Reprendre
ses dimensions » ajoute ce qui demande la pièce construite (enveloppe, masse, trous).

**Garder un calcul, au nom de sa pièce.** « Garder ce calcul » le garde dans le projet sous un **nom** — proposé avec
le nom de la pièce d'abord (« Busbar — Busbar », puis « … (2) »), modifiable (« Busbar HV+ — pointe 150 A »). On en
garde autant qu'on veut par pièce, au fil du temps ; l'onglet « Rapport » les range **par pièce**, le dernier d'abord,
et chacun se rouvre avec ses données. Quand le projet est dans Google Drive, la **fiche** du calcul — données,
résultats, vérifications, étapes, hypothèses, référence — est rangée en texte dans `03_Analyses/<pièce>/<nom>.txt`
(`runSheet`, `runsByPart`, `runName` dans `web/js/analysis/physics/index.js`). L'écriture dans Drive n'a pas été
essayée sur un vrai compte dans cette session.

## 2. Le maillage : un seul gabarit, le cube

La pièce est découpée en **cubes identiques** : une grille régulière posée sur son enveloppe, dont on garde les
cubes dont le centre est dans la matière. La finesse se règle de deux façons, comme dans les outils de calcul du métier (un
curseur de densité, ou une taille d'élément globale) :

- le **curseur** « Finesse du maillage », de 500 à **100 000 cubes** (16 000 avant la v0.225), qui avance par rapports — chaque
  cran multiplie le nombre de cubes par le même facteur, le grossier et le fin ont la même place ;
- la **taille des cubes h**, tapée en millimètres : elle l'emporte sur le curseur (qui se grise) et fixe le maillage, pour le
  refaire tel quel dans un autre code. « Auto » rend la main au curseur. Elle est gardée dans le cas de charge (`h`, 0 quand le
  maillage suit `cells`).

Sous les deux, la ligne du maillage dit ce qu'il est et ce qu'il coûte : « 54 880 cubes de 1,43 mm · 61 335 nœuds · 184 005 ddl
· ≈ 26 s ». Le temps est un **ordre de grandeur** mesuré sur ce solveur (`web/js/analysis/fea/mesh_plan.js`) : une itération
coûte 0,65 µs par cube en structure et 0,14 µs en thermique, et le nombre d'itérations suit l'élancement de la pièce — une
poutre trapue de 200 × 40 × 20 mm en demande 442 à 14 580 cubes, une plaque de 200 × 200 × 5 mm 2 170 à 12 800. Mesuré sur un
seul cœur (Node.js) ; la machine change tout, une pièce creuse est plus lente. Au-delà de 20 s, le guide le dit en conseil ;
au-delà de **300 000 cubes**, la page ne tient plus le calcul et le guide retient le lancement (une taille h plus grande, une
symétrie ou une zone de raffinement à la place).

| Maillage (poutre 200 × 40 × 20 mm, structure) | Cubes | Itérations | Temps mesuré |
|---|---|---|---|
| curseur à 16 000 (l'ancien bout) | 14 580 | 442 | 4,2 s |
| 50 000 | 54 880 | 685 | 26 s |
| 100 000 (le nouveau bout) | 98 260 | 832 | 55 s |
| 200 000 (au-delà du curseur : h tapé) | 212 960 | 1 075 | 2 min 45 s |

Les deux dernières lignes ont été mesurées pendant que d'autres calculs tournaient : un peu longues. La flèche de cette poutre
bouge de 0,4985 mm à 0,4988 mm entre 14 580 et 212 960 cubes : sur une pièce trapue, le maillage fin
sert les détails et les pointes, pas la flèche.

- C'est robuste : aucun mailleur à régler, aucune géométrie qui « ne maille pas ».
- C'est rapide : tous les éléments étant identiques, leur matrice se calcule **une fois** par matériau.
- C'est grossier, et assumé : un détail plus petit qu'un cube (petit trou, congé, chanfrein) disparaît ; une surface
  courbe devient un escalier. Là où un détail compte, une **zone de raffinement** met des cubes plus petits (§ 5).

Dans un assemblage, et dans une pièce de plusieurs corps (un boîtier en PA66 et ses arbres en acier), les corps qui se
touchent ou s'interpénètrent partagent leurs nœuds : les contacts sont **collés** en structure et **parfaits** en
thermique. Chaque corps garde son matériau. Un cube dont le centre est dans deux corps (un arbre emmanché, un insert)
va au **plus petit** des deux : l'arbre garde tous ses cubes d'acier, quel que soit l'ordre des corps
(`claimOrder` de `web/js/analysis/fea/voxel.js`).

**Un morceau que rien ne tient** (v0.348.0, `web/js/analysis/fea/pieces.js`). Le maillage se lit en morceaux reliés par
leurs nœuds ; un morceau est tenu s'il porte un appui, une température imposée ou une convection, ou s'il touche un
morceau tenu. Un plan de symétrie ne tient rien à lui seul.

- Un morceau détaché qui **ne porte rien** (un petit composant, une nervure que le maillage grossier sépare du reste)
  est retiré **cube par cube**, seulement lui, jamais le corps entier. Le guide le dit avant le lancement (« à
  vérifier ») et le résultat après : « 300 cubes du corps « Bloc », près de (50 ; 10 ; 27) mm, laissés de côté… ».
- Un morceau détaché qui **porte un effort, un appui ou une source de chaleur** arrête le calcul. Le guide le dit
  avant le lancement (« à corriger », sur la ligne de la condition, et l'action attend) ; le calcul lancé quand même
  est refusé avec la même phrase. **Aucun résultat ne s'affiche** : sans ce morceau, l'effort serait perdu ou reporté
  sur le nœud le plus proche d'un autre corps.
- Quand **rien n'est tenu**, rien n'est retiré : le solveur dit ce qui manque.

Avant v0.348.0, l'outil retirait **tout le corps** dont un morceau était détaché. C'est le constat du châssis du Rover
fictif (6 décembre 2026, v0.346.0) : le corps principal était laissé de côté, seul l'arbre était calculé, et les
efforts posés sur le corps principal tombaient sur l'arbre. L'écran montrait 10 088 MPa pour 3,2 MPa au recoupement.

**Un endroit qui ne porte aucun nœud** (un ajustement dont la région tombe dans l'alésage, un point dans un jeu) est
« à corriger » au guide avant le lancement, avec la distance du nœud le plus proche (`regionReach`,
`meshCaseIssues`). Un voisinage de rayon r (les vis d'une interface) compte les nœuds dans r ; un point, dans deux
cubes. Un corps plus mince qu'un cube est « à vérifier » : le maillage ne le voit pas.

**Une face extrême dit son corps** quand la pièce en a plusieurs : « Face dessous (−Z) — sur le corps « Arbre » ». La
face −Z est le bas de la boîte de toute la pièce, et elle peut tomber sur un arbre qui dépasse plutôt que sur le
corps auquel on pense (`faceOn`).

## 3. Les éléments et le solveur

| | Structure | Thermique | Modal |
|---|---|---|---|
| Élément | hexaèdre à 8 nœuds **à modes incompatibles** (Wilson, Taylor) | hexaèdre à 8 nœuds trilinéaire | celui de la structure, et sa **masse cohérente** (ρ ∫ NᵀN) |
| Inconnues | 3 déplacements par nœud | 1 température par nœud | 3 déplacements par nœud, par mode |
| Pourquoi | l'hexaèdre ordinaire est beaucoup trop raide en flexion ; les modes incompatibles rendent la flexion juste **même avec un seul élément dans l'épaisseur** | suffisant pour la conduction | la même raideur que la statique : un mode de flexion juste avec peu de cubes |
| Conditions aux frontières | encastrement, ou appui par direction ; force de direction quelconque répartie sur une région ; pression sur une face | température imposée ; puissance sur une région ; convection (h, T∞) sur les faces exposées | les appuis seulement ; les efforts et les sources ne comptent pas |
| Résultat | déplacements, contrainte de von Mises aux nœuds, réaction d'appui | températures, bilan de puissance | fréquences propres, formes propres, masse effective selon X, Y, Z |

Le système est résolu par un **gradient conjugué préconditionné**, sans jamais assembler la matrice : le produit se fait
élément par élément. **Le préconditionneur est une multigrille géométrique** (v0.351.0, `analysis/fea/mg.js` ; Briggs, Henson &
McCormick, *A Multigrid Tutorial*, SIAM 2000) : chaque niveau plus grossier regroupe 2 × 2 × 2 cubes, sa raideur est celle du corps le
plus présent fois la part remplie (un choix de l'outil : les niveaux grossiers guident les itérations, le résultat reste celui du
maillage fin), le passage d'un niveau à l'autre est l'interpolation trilinéaire, le lissage un Jacobi pondéré (deux passes avant et
après), le niveau le plus grossier résolu par un gradient conjugué. Sur la poutre console : une vingtaine d'itérations au lieu de 450 à
700, environ quatre fois plus vite ; un maillage de moins de 6 000 inconnues garde la diagonale. Le résultat ne change pas : le gradient
conjugué itère jusqu'à la même tolérance sur le maillage fin (1e-8 avec la multigrille).

**Le modal** (v0.351.0, JP, 7 décembre 2026 : « ajouter la capacité de faire du modal / fréquence nat ») résout K φ = ω² M φ pour les
modes les plus bas (1 à 20, `modes` du cas) par **LOBPCG** (Knyazev, SIAM J. Sci. Comput. 23, 2001), préconditionné par la même
multigrille (`analysis/fea/modal.js`) : un bloc de vecteurs améliorés ensemble, une projection de Rayleigh-Ritz à chaque pas, arrêt
quand ‖Kx − λMx‖ / ‖Kx‖ < 1e-4. Les vecteurs de départ sont la gravité selon X, Y, Z puis des vecteurs tirés d'un générateur fixe : un
même cas redonne les mêmes modes. Une pièce sans appui (corps rigide à 0 Hz) ou sans masse volumique est refusée avec une phrase. La
masse effective de chaque mode (Γ² / masse) dit la part de la masse qu'il met en mouvement dans chaque direction, et son cumul si
assez de modes ont été cherchés (l'usage : 80 à 90 % dans les directions qui comptent). Une forme propre n'a pas d'échelle : son plus
grand déplacement est mis à 1. Le recoupement à la main suit Euler-Bernoulli (Blevins, *Formulas for Natural Frequency and Mode
Shape*) pour une poutre encastrée-libre (λ₁ = 1,8751) ou encastrée aux deux bouts (λ₁ = 4,7300). Ce qui n'est pas fait : la
précontrainte (un mode sous charge), l'amortissement, la réponse à une vibration (harmonique, aléatoire, PSD), les zones de
raffinement en modal (le modèle seul est résolu, et c'est dit).

Tout le code — maillage, éléments, solveur — est dans ce dépôt
(`web/js/analysis/fea/`), sous licence MIT, sans bibliothèque externe.

Les régions des conditions aux frontières sont les **faces, les arêtes et les points de la pièce**, ses **interfaces**
et les côtés de son enveloppe : on tient une pièce par là où elle se fixe, on la charge par là où elle reçoit l'effort.

## 4. Symétries et coupes : résoudre une partie au lieu du tout

Un produit identique des deux côtés d'un plan, **tenu et chargé de même**, se résout sur un seul côté : rien ne
traverse ce plan. Un demi, un quart ou un huitième des cubes donne la même réponse — ou des cubes plus fins pour le
même temps de calcul. C'est le premier geste d'un analyste ; l'écran le fait avec lui.

**Trouver les plans.** La section « Symétries et coupes » du volet de gauche lit le maillage : pour chaque axe, elle
compare chaque cube à son vis-à-vis de l'autre côté du plan milieu (matière et matériau). Elle dit aussi si **le
chargement** est symétrique : chaque appui, chaque effort, chaque source doit être sa propre image ou avoir son jumeau
de l'autre côté ; un effort qui pousse *à travers* le plan est antisymétrique, et l'écran le dit. Deux réponses « oui » :
le bouton **« Utiliser »** coupe le modèle. Un seul « oui » : « Forcer », en connaissance de cause.

**Couper où l'on veut.** Le bouton « + », ou un clic droit sur la pièce (« Couper le modèle ici »), pose un plan à
l'endroit choisi pour **isoler une zone**. Chaque plan se règle : son axe, sa position, le côté gardé, et ce que le
plan porte :

| Condition sur le plan | Structure | Thermique |
|---|---|---|
| **Symétrie** | aucun déplacement à travers le plan, glissement libre dans le plan | aucune chaleur ne traverse |
| **Tenu** | le plan est encastré : ce que l'on a retiré est rigide | — |
| **Libre** | rien de l'autre côté | aucune chaleur ne traverse |
| **Température** | — | le plan est à la température donnée |

**Ce que le calcul fait de la coupe** (`web/js/analysis/fea/symmetry.js`) :

- le maillage place un de ses plans **exactement** sur chaque coupe, et le budget de cubes est dépensé sur ce qui
  est gardé : au même réglage de finesse, un quart de modèle a des cubes plus petits ;
- les appuis, les efforts et les sources gardent le sens qu'ils ont **sur le produit entier** : une force de 100 N sur
  une face que le plan partage en deux vaut 50 N sur le demi-modèle ; un nœud du plan porte la moitié de sa part (le
  quart sur l'arête où deux plans se croisent) ; ce qui est entièrement du côté retiré est porté par son jumeau ;
- la **face de coupe est à l'intérieur du produit** : ni convection, ni pression dessus ;
- l'estimation à la main reste faite **sur le produit entier** : une coupe change le coût, pas la réponse ;
- le rapport dit quelle part du produit a été résolue, et avec quelles conditions.

La vue montre ce qui est résolu : on voit l'intérieur du produit par la face de coupe, et les symboles ne sont
dessinés que sur le côté gardé.

### Le plan de symétrie est une frontière bloquée

Un plan de symétrie ne bouge pas : rien ne le traverse, tout se déforme autour de lui. Dès qu'un plan est utilisé comme
symétrie, il apparaît donc **parmi les appuis** du cas de charge — `S1 · Symétrie · plan X = 40 mm` —, avec ses cônes
bleus sur le plan et son étiquette sur le modèle.

- Ce qui est bloqué est le déplacement **perpendiculaire** au plan ; la matière reste libre de glisser dans le plan. C'est
  la condition qui donne, sur la moitié, le même résultat que sur le produit entier — un encastrement complet du plan le
  fausserait.
- **Plusieurs plans à la fois, un par axe** (JP, 28 novembre 2026 : « activer toutes les symétries l'une après l'autre… ramener
  une pièce circulaire à une section de 90° ») : deux plans donnent un **quart** du produit, trois un **huitième**. Une pièce
  ronde d'axe Z se ramène à 90° par les plans X et Y qui passent par son axe. Chaque plan est sa frontière bloquée — S1, S2, S3
  parmi les appuis ; sur l'arête où deux plans se croisent, seul le mouvement le long de l'arête reste libre. Les plans encore
  libres restent proposés (« Utiliser aussi → 1/4 »), et quand plusieurs le sont, avec un chargement symétrique, **« Utiliser
  les 2 → 1/4 »** les pose d'un coup (`allSymmetries` de `symmetry.js`). Vérifié (`tests/node/fea_mesh_plan.test.mjs`) : un
  barreau rond Ø 20 × 100 mm tiré de 1 000 N, résolu sur un quart par Y et Z — allongement et contrainte du modèle entier à
  0,5 % près, un quart de la réaction, rien ne bouge en travers sur l'axe ; le même en thermique.
- Une **symétrie cyclique** (un secteur de 30° ou 45° d'une pièce de révolution) n'est pas possible : les cubes ne suivent pas
  un plan incliné. Seul le secteur de 90° (deux plans d'axes) l'est.
- Cette frontière **ne se retire pas seule** : elle porte un cadenas. Si l'on tente de l'effacer, une fenêtre explique
  qu'elle vient de la symétrie et propose de **retirer cette symétrie** — la partie qu'elle retirait revient dans le calcul,
  les autres plans de symétrie restent.

## 5. Zones de raffinement : des cubes plus petits là où l'on regarde

Un détail — un trou, un congé, le bord d'un appui — demande des cubes plus petits que le reste. Affiner tout le maillage
coûte cher ; une **zone de raffinement** n'affine que là où l'on regarde.

**Ce que l'on place.** Un volume, posé dans le modèle :

| Forme | Ce que l'on donne |
|---|---|
| **Cylindre** | son axe (X, Y ou Z), son diamètre, sa longueur |
| **Prisme à section carrée** | son axe (X, Y ou Z), le côté du carré, sa longueur |

et son centre. Le plus direct : **clic droit sur la pièce → « Raffiner le maillage ici »** — la zone est posée au point,
son axe le long de la normale de la face. Ou le « + » de la section « Zones de raffinement », puis un clic sur la pièce.

**Une seule paroi, par défaut.** La longueur de la zone se choisit — c'est elle qui décide de ce que la zone traverse.
Posée sur le couvercle d'une boîte, une zone ne doit pas filer à travers toute la boîte : elle prend d'office
**l'épaisseur de la paroi sous le point** (plus un demi-cube de chaque côté) et se centre dedans. Sa carte dit ce
qu'elle traverse — « Traverse une paroi de 3,2 mm », « Traverse 2 parois » — et, dans le second cas, le bouton
« Une seule paroi » la ramène à la plus proche de son centre ; le guide le rappelle, en conseil. Une zone posée sur
un trou trouve la paroi dans laquelle le trou est percé.
La carte de la zone règle sa forme (deux pictogrammes), son axe, ses cotes, son centre (trois champs, ou « Viser » puis
un clic) et sa finesse : des cubes **2, 3 ou 4 fois plus petits**. Le diamètre (ou le côté) que l'outil propose est un
exemple : il clignote, et le calcul attend qu'il soit entré ou confirmé.

**Ce que l'on voit.** Le contour de la zone et son nom (Z1, Z2…), et surtout **sa forme imprimée sur la pièce, en petits
cubes** : ce que le volume partage avec le produit est remaillé, dans la couleur des zones. La ligne du bas compte les
cubes fins à côté de ceux du modèle.

**Comment c'est maillé.** Une zone prend des **cubes entiers du modèle** — sa forme, en cubes : tout cube qu'elle atteint.
Chacun est recoupé en 8, 27 ou 64 cubes, sur les mêmes lignes de grille, et **la géométrie y est relue** : un détail plus
petit qu'un cube du modèle, que le maillage grossier ignorait, réapparaît. Un fragment fin que rien ne relie au reste
est laissé de côté, et l'écran le dit. Une zone compte au plus 40 000 cubes fins ; deux zones ne se touchent jamais (un
cube du modèle reste toujours entre elles).

**Comment c'est résolu : un seul maillage.** Le modèle sans les cubes pris et les cubes fins de chaque zone sont résolus
**ensemble**. Sur le bord d'une zone, chaque nœud fin est **lié** au cube du modèle sur lequel il repose : il se déplace (ou
s'échauffe) comme ce cube le dit à cet endroit. Ces nœuds ne sont pas des inconnues ; leur raideur et leurs efforts sont
reportés sur les coins qui les mènent. La zone raidit ou assouplit donc le modèle autant qu'il faut, et le modèle charge
la zone autant qu'il faut : rien n'est supposé sur le bord.

- Les appuis, les efforts, les sources et la convection **qui tombent dans la zone** y sont repris : une face du produit
  est reportée face par face sur les petits cubes, une interface est le même endroit de l'espace ; un effort réparti
  sur des nœuds est partagé entre la zone et le reste, sans être compté deux fois.
- Les trois physiques, et les symétries : une zone à cheval sur un plan de symétrie est coupée comme le reste.
- Le calcul est fait **deux fois** : le modèle seul d'abord (il dit si le cas tient, et sert de comparaison), puis avec ses
  zones. Compter le double du temps.

**Ce que le résultat dit.** Les chiffres de tête et les couleurs sont ceux du maillage composé. Un tableau donne, par zone,
son maillage, **sa pointe**, ce que **le modèle seul** donnait au même endroit, et l'écart. Une simulation gardée pour la
revue emporte ses zones.

**Ce qu'il faut savoir.**

- Les cubes restent des cubes : une surface courbe est un escalier plus fin, pas une courbe. La pointe monte quand on
  affine ; comparer 2, 3 et 4 fois dit si elle se stabilise. Au fond d'une **entaille vive**, elle ne se stabilise jamais.
- Le lien du bord est un peu plus raide que la matière : laisser le bord de la zone à **deux cubes du modèle** au moins du
  détail regardé. Le guide le signale quand la zone est plus étroite que deux cubes.
- Une face, une arête, un point de la pièce pris dans une zone y sont relus sur les petits cubes.

Un premier essai, à sens unique — les déplacements du modèle seul imposés sur le bord de la zone — a été écarté : sur la
plaque trouée du tableau ci-dessous, il donnait de −10 % à +35 % selon la taille de la zone, parce que le modèle grossier
est trop souple ou trop raide là où la zone change la géométrie. Partir de la solution du modèle seul pour gagner du
temps a aussi été essayé, et écarté : cela demande plus d'itérations, pas moins.

Le code : `web/js/analysis/fea/refine.js` (ce qu'est une zone : sa forme, ses cubes, son maillage fin, ses liens, sa part
du cas), `web/js/analysis/fea/composite.js` (le modèle sans ses zones, la résolution liée, la peau composée),
`web/js/analysis/fea/entity.js` (`zoneWalls`, `fitToWall` : les parois qu'une zone traverse), `web/js/modules/fea_zones.js`
(l'écran) ; tests : `tests/node/fea_refine.test.mjs`, `tests/node/fea_entity.test.mjs`.

### Ranger les volumes des zones

Le volume d'une zone est un outil : on en a besoin pour la poser et la régler, moins pour lire le résultat. L'œil du
groupe « Zones de raffinement » cache ou montre les contours et les étiquettes des zones dans la vue. Par défaut ils
sont **montrés sur le modèle** et **rangés sur le résultat** ; l'œil bascule l'un ou l'autre, et chaque vue garde son
choix. Cachés, le maillage fin reste visible, et le survol de la carte d'une zone la montre le temps du survol.

## 5 bis. Instruments : ce que liraient les capteurs du banc, et la vue infrarouge

Demande de JP (19 novembre 2026) : poser un **capteur de température** dans un calcul thermique et une **jauge de
déformation** dans un calcul de structure, voir leurs lectures à l'écran ; et regarder un résultat thermique comme une
**image infrarouge**. C'est ce que le banc d'essai collera sur le produit — thermocouples, jauges — et ce que la caméra
thermique montrera, dit avant que le banc existe : de quoi choisir où instrumenter, et recouper l'essai ensuite.

| Instrument | Étiquette | Se lit sur | Lecture |
|---|---|---|---|
| **Temperature sensor** (capteur de température) | TC1, TC2… | un résultat thermique | la température au point, en °C |
| **Strain gauge** (jauge de déformation) | SG1, SG2… | un résultat de structure | l'allongement le long de son axe, en µm/m (10⁻⁶, la « microdéformation » des instruments) ; positif : la matière s'allonge |
| **Rosette 0°/45°/90°** (rosette rectangulaire) | une jauge à trois grilles | les mêmes | les deux déformations principales ε1, ε2, l'angle de ε1 depuis la grille à 0° ; en structure, les contraintes σ1, σ2 et von Mises de la surface |

### Poser, régler

Un clic droit sur la pièce → « **Instrumenter ici** », ou le « + TC » / « + SG » du groupe « Instrumentation » puis un
clic — **sur le modèle ou sur le résultat**. Sur le résultat de structure, la vue montre la déformée amplifiée : le
point cliqué est ramené à sa place sur le produit (`undeform`). Chaque instrument a sa carte : un nom libre (« près de
la vis »), son point X, Y, Z (au clavier, ou « Viser »), son interrupteur, sa copie.

Une jauge a un **axe**, dans le plan de la face où elle est collée : 0° suit l'axe du modèle le plus couché dans cette
face (X avant Y avant Z), 90° est en travers ; n'importe quel angle se tape, 0° / 45° / 90° se cliquent. L'axe d'une
jauge neuve est un **exemple** : son champ clignote, son trait est en pointillé dans la vue, et **sa lecture attend**
qu'on le tourne ou qu'on le confirme (Entrée, ou la coche). Le calcul, lui, n'attend pas : un instrument n'en fait pas
partie.

### Un instrument se lit sur le résultat gardé

Chaque calcul garde de quoi être relu en n'importe quel point (`probe.js`) : ses cubes, ses nœuds, la température ou
les déplacements de chaque nœud — les cubes fins des zones de raffinement d'abord, le reste du modèle ensuite.
**Poser un instrument, le déplacer, tourner une jauge ne relance rien** : la lecture suit aussitôt, et le résultat ne
devient pas « d'avant ». Ctrl + Z ramène l'instrument, pas le résultat.

- Le point est lu dans **le cube qui le contient** — ou le plus proche, à deux cubes au plus : les cubes suivent le
  produit, ils ne sont pas le produit — par l'interpolation trilinéaire de ses huit nœuds, celle que le solveur suppose.
  La carte dit quand la lecture vient d'un cube voisin, et à quelle distance.
- Une jauge lit `d · ∇u · d` : l'allongement d'une courte ligne le long de son axe `d`, tiré des déplacements des
  nœuds. C'est la **déformation totale** — comme sur une vraie jauge.
- Derrière un **plan de symétrie**, l'instrument est lu à son image (et l'axe d'une jauge avec lui) ; derrière une
  **coupe** simple, rien n'est calculé : la carte le dit.
- Dans une **zone de raffinement**, il est lu sur les cubes fins.
- Sur un assemblage, il lit le corps sur lequel il a été posé, même au bord d'un autre.

Dans la vue : un point, le trait de l'axe d'une jauge (trois traits pour une rosette), et une étiquette — « TC1 ·
39,2 °C », « SG1 · +312 µm/m » — placée sur la déformée. Dans le volet de droite, le groupe « Instrumentation » donne
le tableau des lectures et, à côté, **ce que chaque instrument lisait à l'essai d'avant** de la même physique, avec
l'écart : mettre une condition à Off, relancer, et lire ce que cela change à chaque capteur.

### On / Off, copie, guide, rapport

Comme toute entrée du cas : un instrument à Off est gardé et ne lit rien ; sa copie naît à Off, au même point, sous son
propre numéro (un numéro n'est jamais redonné). Les instruments sont dans le cas de charge (`project.cases`, clé
`sensors`) : un nouveau cas les emporte en copie, le fichier `.dwiz` les porte, l'aller-retour IA aussi. Le guide les
suit sans jamais retenir le calcul : axe à confirmer, instrument hors du maillage ou du côté retiré par une coupe,
lecture prise sur un cube voisin, doublon, « tous à Off ». « Ajouter au rapport » garde les lectures avec la
simulation (`simulations[].sensors`) : elles sortent dans le rapport de revue, sous le résultat.

### La vue infrarouge

Sous « Ce que les couleurs montrent », un résultat thermique a trois vues : **Rainbow** — l'échelle d'un calcul, du
bleu au rouge, avec le maillage — et deux vues infrarouges, **IR · Iron** (noir, violet, rouge, orange, jaune, blanc)
et **IR · White hot** (du noir au blanc). En infrarouge le maillage est retiré, le **point chaud** et le **point
froid** sont marqués comme sur une caméra, et l'échelle se règle comme avant (bas, haut, « Auto ») : pour comparer
avec l'image prise au banc, lui donner le même bas et le même haut que sur la caméra. Ce qui sort de l'échelle prend
une couleur qu'elle n'a pas (vert au-dessus, bleu en dessous pour Iron).

Ce **n'est pas une image de caméra simulée** : c'est la température calculée de la surface. Ni émissivité (un métal nu
se lit plus froid qu'il n'est sur une vraie caméra), ni reflets, ni résolution du capteur ; l'écran le dit. Les deux
échelles sont fabriquées par l'outil (`palette.js`) : aucune palette de fabricant n'est reprise.

### Ce qui est vérifié, ce qui ne l'est pas

Vérifié par `tests/node/fea_sensors.test.mjs`, contre des solutions exactes : une droite de température lue
exactement, en surface et à cœur ; une barre en traction — σ / E le long, −ν fois autant en travers, à 1–2 % ; une
console en flexion — ± M c / (E I) sur les deux fibres à 5 %, rien sur la fibre neutre ; la rosette contre le tenseur
dont elle sort, et la contrainte qu'elle annonce contre l'effort appliqué ; le demi-modèle symétrique lu comme le
modèle entier ; un capteur dans une zone de raffinement ; le retour de la déformée au produit. Et dans Chromium : la
pose sur le modèle et sur le résultat, la lecture sans relance, l'annulation, les trois vues thermiques.

Pas vérifié, et à savoir : aucune comparaison avec un essai réel. Un instrument est ici **un point** : un vrai
thermocouple a une soudure, une colle et des fils qui tirent de la chaleur ; une vraie jauge moyenne la déformation sur
sa grille, a sa propre sensibilité transverse et sa propre dérive thermique. Les modes incompatibles de l'élément ne
sont pas ajoutés à la lecture d'une jauge (nuls en flexion pure, de moyenne nulle sur un cube). Et la lecture vaut ce
que vaut le maillage : près d'un trou, d'un congé ou du bord d'un appui, elle est indicative — une zone de raffinement
l'affine.

## 5 ter. Partir d'un calcul à la main : le modèle simplifié

Un calcul à la main et une simulation de la même chose valent plus ensemble. Sous le schéma d'un modèle analytique
(`#/physics`), « Simuler cette géométrie » fait du calcul un **modèle simplifié** — une petite pièce aux dimensions du
modèle, dans sa matière, avec son cas de charge déjà posé — et ouvre la Simulation dessus (`studyOf` / `putStudy` de
`web/js/analysis/physics/to_fea.js`, une seule étape annulable). Il ne reste qu'à lancer ; le recoupement dit si les deux
calculs s'accordent.

- **Ce n'est pas une pièce du produit** : elle porte `study` (le modèle et ses valeurs), n'entre dans aucun assemblage, et
  l'Atelier la range en dernier, sous sa propre nature, « Simplified models ». Une par modèle analytique (`MS-CANT`,
  `MS-PLATE`…) : simuler de nouveau la met à jour.
- **Sa marche vers le haut** ramène au modèle analytique, avec les valeurs dont elle a été faite.
- **Ce qui est repris** : la poutre encastrée chargée en bout (section rectangulaire ou ronde) ou par une charge répartie
  (section rectangulaire : une pression sur la face du dessus), la plaque encastrée sous pression, la paroi d'un seul
  matériau (température imposée d'un côté, puissance de l'autre).
- **Ce qui ne l'est pas, et l'écran dit pourquoi** : un appui simple (une ligne sous un bout), un couple, un empilement de
  matériaux, une section donnée par son inertie, le flambement — la simulation ne les tient pas exactement, donc rien
  n'est fabriqué à moitié.
- **Matière** : celle du média choisi dans le modèle ; si le calcul utilise des valeurs tapées, la simulation prend
  l'aluminium 6061-T6 et le dit.
- **Essayé** : poutre de 1000 × 100 × 100 mm, 1000 N en bout — 0,5797 mm à la main, 0,5803 mm en simulation.

## 5 quater. Exemples de validation, et le même cas dans un autre logiciel

Demande de JP (28 novembre 2026) : « for each model type a simple FEA example that we can run on demand to validate the solver in
Orbit and the boundary conditions behavior… get an equivalent "code" that can be copied and sent out to an existing platform (Ansys
APDL, Solidworks, Onshape, Altair…) with the simple model and compare results with the same mesh size ». Le but : savoir si le solveur
d'Orbit est bien réglé, en refaisant le même calcul dans un code du métier.

### Les exemples de validation : un cas simple de l'industrie par physique

JP, 28 novembre 2026, sur une capture de la marge de droite : « il y a trop d'exemples, c'est confus, et ceux-ci ont l'air analytiques…
mettre 1 seul exemple, qu'on loade avec ses conditions FEA, sa géométrie 3D et son mesh, faire rouler dans Orbit, et ensuite prendre le
code de simulation pour une autre plateforme et aller le faire tourner ailleurs pour confirmer nos modèles Orbit » ; le 29 novembre :
« ce serait de mettre des exemples FEA simples de thermique aussi et stress thermique, comme la poutre cantilever », puis « ça peut être des
cas simples de l'industrie plus parlants en fait, je ne t'ai pas demandé de rester sur la poutre… c'est un cas simple pour le stress
seulement ».

Sous le maillage, dans le groupe « Modèle », **quatre boutons — Structure, Thermique, Modal, Fluide** — chargent chacun un exemple
(`BENCH_SHOWN` de `analysis/fea/bench.js`), un cas simple que l'on rencontre en conception, avec une réponse de manuel, sans symétrie
(toute plateforme les refait), le maillage tapé :

| Bouton | L'exemple | Attendu | Orbit | CalculiX 2.21, même maillage |
|---|---|---|---|---|
| **Structure** | **la poutre console de JP** (« fait alu 6061-T6, 100 × 100 × 1000 mm avec 1000 N en bout, je sais le résultat attendu, 0,58 mm ») : encastrée en −X, 1000 N vers −Z sur la face +X ; cubes de 10 mm | flèche 0,58 mm (F L³ / 3 E I = 0,5797 mm) | 0,5806 mm (+0,1 %) | 0,5806495 mm |
| **Thermique** | **l'ailette d'un dissipateur extrudé** : 40 mm de haut, 50 mm dans le flux d'air, 2 mm d'épaisseur, aluminium 6063-T5 (k = 209 W/m·K) ; base à 80 °C (sur le module de puissance), air forcé à 25 °C, h = 25 W/m²·K ; cubes de 1 mm | bout à 74,72 °C (ailette à bout convectif, Incropera § 3.6) ; 5,5 W évacués, efficacité 94 % | 74,67 °C (−0,07 %) | 74,67267 °C |
| **Fluide** | **une plaque froide** (v0.352.0) : aluminium 6063, 500 × 42 × 12 mm, percée d'un canal de 10 × 4 mm ; eau à 25 °C, 3 L/min, 300 W pris, Σ K = 1,5 | 3,43 kPa (0,498 psi) par Swamee-Jain ; Re 8 129 ; l'eau sort à 26,44 °C | 3,418 kPa (−0,44 %), 0,4957 psi | le débit de 0,0498451 kg/s pour le frottement d'Orbit imposé (Orbit : 0,0498444, 0,0013 %) |
| **Modal** | **une barre d'aluminium en console** (v0.351.0) : 1000 × 100 × 50 mm, aluminium, encastrée en −X, six modes ; cubes de 10 mm | f₁ = 40,83 Hz (flexion dans l'épaisseur, Euler-Bernoulli), f₂ = 81,66 Hz (dans la largeur) ; 61,3 % de la masse dans le premier mode | 40,9956 Hz (+0,4 %), 81,356 Hz | 40,99588 Hz, 81,3568 Hz ; les six modes à 0,04 % au plus |

(Le busbar en cuivre bridé, exemple de la thermo-mécanique, est parti avec elle en v0.350.0.) **Le modal et CalculiX** (`*FREQUENCY`, C3D8I, masse cohérente) : les deux premiers modes à 0,001 %, les modes hauts à 0,04 % au plus — probablement la masse que C3D8I donne à ses nœuds internes, à vérifier. Les fichiers APDL (`ANTYPE,MODAL`, `MODOPT,LANB`, `LUMPM,OFF`) et Nastran (`SOL 103`, `EIGRL`, `PARAM,COUPMASS,1`) n'ont pas tourné. L'effort sur chaque appui se lit
dans le résultat (`reactions`), pas seulement leur somme.

Toutes les plateformes refont la structure (Onshape ne fait ni thermique ni symétrie) ; la thermique se refait
dans Ansys (APDL ou Workbench), CalculiX, SolidWorks Simulation (Thermal), Altair Inspire.
**L'ailette et CalculiX diffèrent de 0,0002 %** : Orbit pose la convection d'une face par quarts sur ses quatre coins, CalculiX l'intègre
sur la face (`*FILM`) ; sur un bloc presque isotherme (l'exemple de convection) les deux coïncident, le long d'une ailette la
température varie d'un coin à l'autre. C'est dit sous l'exemple.

Sur l'exemple chargé, le volet de droite devient un **parcours en quatre étapes**, chacune sa couleur et son numéro :

1. **Chargé dans Orbit** — ce qu'est l'exemple, son maillage, ce qu'il vérifie.
2. **Le lancer dans Orbit** — « Lancer la simulation » ; chaque grandeur s'écrit à côté de sa valeur attendue et de son écart.
3. **Prendre son code pour une autre plateforme** — les boutons de « Code pour un autre logiciel », ici même.
4. **Le faire tourner ailleurs, et comparer** — la valeur à retrouver, ce que **CalculiX 2.21 a déjà donné au même maillage**, et un
   champ où taper ce que l'autre logiciel trouve : l'écart s'affiche — vert jusqu'à 2 %, orange jusqu'à 5 %. Au même maillage (APDL,
   CalculiX, Nastran) le même nombre est attendu ; en tétraèdres (Onshape, SolidWorks), quelques pour cent.

**Un cas qui n'est plus celui de l'exemple est dit** (JP, 29 novembre 2026, sur une capture : la poutre de 1000 mm sous le cas de la
poutre d'acier d'avant, 100 N et un maillage automatique — un cas gardé d'une version d'avant, ou ramené avec un état plus ancien du
produit) : `benchDrift` compare la pièce (géométrie, matière) et le cas (physique, appuis, efforts, sources, températures imposées,
convection, charge thermique, coupes, zones de raffinement) à l'exemple. Un écart du **cas** : la marge le dit en tête, avant l'écart,
chaque grandeur passe à « cas changé » au lieu d'un pourcentage, et le guide le signale ; un écart du **maillage** seul (h tapé autre que
10 mm, ou le maillage automatique) : la valeur attendue reste, celle de CalculiX est celle de h = 10 mm. « Remettre l'exemple » recharge
la pièce, son cas et son maillage, en une étape annulable.

**L'attendu suit vos valeurs** (JP, 30 novembre 2026, sur le busbar — exemple retiré depuis — porté à 60 °C au lieu de 85 °C : « je ne vois pas la force finale de ce
modèle… et je ne vois pas d'erreur ») : quand le cas change seulement là où la formule de l'exemple peut suivre (`follows`, `forCase` de
chaque attendu) — l'effort en bout de la poutre (F L³ / 3 E I), la base et l'air de l'ailette —,
l'attendu est recalculé avec les valeurs du cas, « attendu pour ce cas », et l'écart reste lisible ; un autre changement (un appui retiré, la
géométrie, la matière) rend la ligne « cas changé », non comparable. Le changement est dit à côté de l'écart, à l'étape 2, et en tête du
volet.

**L'effort sur chaque appui** est dans tout résultat de structure : le plus grand en chiffre (« Effort sur un appui »),
puis chacun selon X, Y et Z (`supportForces` de `analysis/fea/summary.js`, les réactions appui par appui du solveur) — ce que la pièce reçoit
de chaque appui ; une borne, une vis ou un mur en reçoit autant, en sens inverse.

**La règle qui demandait une source de chaleur** à tout cas thermique qui n'avait qu'une température imposée a été corrigée en le
faisant : une température imposée et une convection à une autre température suffisent (l'ailette) — la règle retenait le lancement.

**Les cas publiés que le solveur rejoue en petit maillage** (la tige d'OpenStax, le barreau rond de MechaniCalc…) ont quitté la marge
de la Simulation : ils sont dans l'Aide (`#/help/validation`), un lien du groupe « La méthode » y mène, et les Modèles analytiques
gardent les leurs. **Les cinq autres exemples** (traction, la petite poutre d'acier de 200 × 20 × 10 mm — l'exemple d'avant —, plaque sur un quart
par deux symétries, conduction, convection) restent dans le code (`BENCHES` de `analysis/fea/bench.js`) : les essais et `tools/fea_ccx_check.mjs` les rejouent,
contre leur valeur attendue et contre CalculiX ; l'écran en montre deux (`BENCH_SHOWN`).

Les valeurs de matière de l'exemple sont les siennes (`study.material`) ; c'est un modèle simplifié (`study.bench`), rangé avec les
autres dans l'Atelier ; le recharger le remet à neuf. Code : `web/js/analysis/fea/bench.js`, écran `web/js/modules/fea_bench.js`.

### Code pour un autre logiciel

Le groupe « Code pour un autre logiciel », dans le volet de droite de toute simulation, écrit le cas **tel qu'Orbit le résout** —
mêmes nœuds, mêmes cubes, chaque direction tenue de chaque nœud (appuis et plans de symétrie), chaque force nodale, chaque
température imposée, flux et face convectée, — dans le langage d'un autre code. Ce qui
diffère alors est l'élément et le solveur : c'est ce que l'on vérifie.

| Cible | Fichier | Élément | Physiques |
|---|---|---|---|
| **Ansys Mechanical APDL** | `.mac` (batch, ou `/INPUT`) | SOLID185, KEYOPT(2) = 3 (simplified enhanced strain : modes incompatibles) ; SOLID70 en thermique | les trois |
| **CalculiX** (libre) · proche d'Abaqus/Standard | `.inp` | C3D8I (modes incompatibles) ; C3D8 en thermique, la température au ddl 11 (Abaqus : DC3D8) | les trois |
| **Nastran** (MSC, Simcenter) · **Altair OptiStruct** | `.bdf` (SOL 101) | CHEXA — la formulation se choisit dans PSOLID, selon le solveur | structure |
| **Onshape** | FeatureScript `.fs` (la pièce) + fiche `.md` (la simulation, à la main) | (maillage de l'outil) | structure |
| **SolidWorks Simulation, Altair Inspire, Ansys Workbench** | fiche `.md` | (maillage en tétraèdres de l'outil) | les trois |

**Onshape** (choix de JP par menu : « FeatureScript + fiche Onshape ») ne lit aucun script de simulation. D'après son aide, lue le
28 novembre 2026 : la Simulation se pose **dans un Assembly** (« Available in: Assembly »), à la main — loads Force, Pressure, Moment,
Bearing, Acceleration, Angular velocity ; une pièce tenue en **fixant une instance**, les pièces reliées par des mates — ; **ni thermique**
(« Simulation does not support fluid or thermal analysis »), ni réglage de taille de maille, ni symétrie n'y ont été trouvés ; plans
Professional et Enterprise. Ce qui part vers Onshape est donc **la géométrie, en FeatureScript** (l'export existant de la pièce, ses
paramètres comme entrées — ceux d'un surrogate compris ; expérimental, jamais lancé dans Onshape), et **une fiche pour Onshape** :
le Feature Studio, la matière custom, l'Assembly, un bloc d'appui relié par un Fastened mate et fixé pour chaque face tenue (notre
lecture de l'aide : à essayer), les loads, ce qui n'a pas d'équivalent, les valeurs d'Orbit à retrouver. Un cas thermique se dit
« ne se refait pas dans Onshape », avec les mots de son aide ; un cas coupé par symétrie se refait entier. Code :
`web/js/analysis/fea/deck_onshape.js`.

- Un clic ouvre le texte : les 400 premières lignes, « Copier tout », « Enregistrer » (avec la note de la plateforme en commentaire
  du langage). Une fois le cas lancé, **la tête du fichier porte les valeurs d'Orbit à retrouver** : déplacement maximal (USUM),
  von Mises maximal moyenné aux nœuds (SEQV), réaction totale ; T max, T min, chaleur sortie. Les fichiers APDL finissent par les
  commandes qui impriment les mêmes grandeurs.
- **Unités** cohérentes : mm, N, MPa, t/mm³ en structure ; mm, W, °C (k en W/mm·K, h en W/mm²·K) en thermique.
- **Ce qui ne part pas** : les zones de raffinement (leurs nœuds sont liés aux cubes par des équations) — le fichier est le modèle
  seul, et le dit. La convection est écrite sur les faces (matrice cohérente) ; Orbit la répartit en quart de face par coin : écart minime.
- **Les outils à interface** maillent en tétraèdres : la même taille h ne fait pas le même maillage. La fiche le dit ; pour un
  maillage identique nœud pour nœud, prendre les fichiers d'entrée. Altair : OptiStruct lit le `.bdf`, HyperMesh l'importe.
- **Vérifié** (`tests/node/fea_bench_deck.test.mjs`) : chaque fichier APDL, **relu par le solveur d'Orbit**, redonne son résultat à
  10⁻⁶ près — en structure, sur un quart par deux symétries, en thermique avec convection : il porte bien le
  même problème discret. Les fichiers CalculiX et Nastran portent les mêmes nœuds, cubes, appuis et forces ; ceux de Nastran tiennent
  dans les 80 colonnes du format fixe.
- **Lu** pour écrire les fichiers : l'aide d'Ansys 18.2 (copie publique) — la numérotation des faces de SOLID185 et SOLID70, `SFE,CONV`
  (KVAL 0 : h, KVAL 2 : température ambiante), le nom des options KEYOPT(2) : la 3 (« simplified enhanced strain ») n'y est que nommée,
  la 2 (« enhanced strain ») y est décrite — 9 ddl internes contre le shear locking, soit les modes incompatibles, et 4 contre le
  volumetric locking ; le fichier dit d'essayer les deux. Le manuel de CalculiX (copies publiques des versions 2.5 et 2.7) — C3D8I
  (« incompatible mode eight-node brick », version de Taylor), les faces F1 à F6, `*FILM`, `*CFLUX` et `*BOUNDARY` (ddl 11),
  `*NODE PRINT, TOTALS=ONLY`. **Non lu** : la documentation de Nastran et d'OptiStruct (aucune copie publique
  n'a pu être ouverte) — le fichier Nastran est écrit de l'usage, de mémoire, et le dit.
- **Refait dans CalculiX 2.21** (le 28 novembre 2026, paquet `calculix-ccx` d'Ubuntu, dans la session de développement) : les
  fichiers `.inp` des exemples (dix avant v0.350.0, sept depuis), lancés par `ccx`, redonnent les **mêmes déplacements et les mêmes températures qu'Orbit — au
  plus 0,00002 % d'écart**, et les mêmes sommes RF par direction (−5 390 N pour la tige, 245,025 N pour le quart de plaque). Même
  élément (C3D8I, modes incompatibles ; C3D8 en thermique), même maillage : le solveur d'Orbit, ses appuis, ses symétries et sa
  convection se comportent comme ceux d'un code du métier.

  | Exemple | Grandeur | Orbit | CalculiX 2.21 |
  |---|---|---|---|
  | Tige d'acier | déplacement max | 1,795938 mm | 1,795938 mm |
  | **Poutre de JP** (alu, 1000 × 100 × 100 mm, 1000 N) | flèche ; RF Z | 0,5806494 mm ; 1 000 N | 0,5806495 mm ; 1 000 N |
  | Petite poutre d'acier | flèche | 0,7579858 mm | 0,7579858 mm |
  | Plaque, un quart | flèche ; RF Z | 0,08255026 mm ; 245,025 N | 0,08255026 mm ; 245,025 N |
  | Barreau chauffé | T max | 71,37248 °C | 71,37248 °C |
  | Bloc refroidi par l'air | T max | 96,47689 °C | 96,47689 °C |
  | Dalles de béton | déplacement max | 0,1344068 mm | 0,1344069 mm |
  | Bloc chauffé, libre | déplacement max | 0,2680444 mm | 0,2680445 mm |

  Le volet de droite d'un exemple porte ce que CalculiX a imprimé, et l'écart du calcul qui vient de tourner ; un essai tient
  qu'Orbit retrouve ces nombres. **À refaire soi-même** : `node tools/fea_ccx_check.mjs` (il faut `ccx`), une ligne par exemple.
- **La somme RF d'un code** est K u sur les nœuds tenus : la réaction **plus** les charges posées sur ces mêmes nœuds. Orbit écrit
  la réaction K u − f ; ses fichiers portent aussi la ligne « K u sur les directions tenues », et le fichier CalculiX imprime un total
  par direction (`NFIXX`, `NFIXY`, `NFIXZ`) pour la comparer telle quelle.
- **Pas vérifié** : aucun fichier n'a été lancé dans Ansys ni dans Nastran / OptiStruct (pas de licence dans la session). Leur
  premier essai est le vôtre — dites-nous l'écart. Les contraintes se comparent à mesure égale : von Mises moyenné aux nœuds
  d'un côté, aux points de Gauss de l'autre ne donnent pas le même nombre près d'un appui.

Code : `web/js/analysis/fea/deck.js` (le cas résolu sur le maillage), `deck_apdl.js`, `deck_ccx.js`, `deck_nastran.js`,
`deck_sheet.js` ; écran `web/js/modules/fea_deck.js`.

## 5 quater bis. Le réseau 1D d'un liquide, et son couplage à la Thermique

JP, 7 décembre 2026 : « du fluidique simple (ex. tuyau de cooling rectangulaire avec flow d'eau unidirectionnel comme un waterjacket) pour
jauger des pertes de charge en PSI (kPa) » ; par menu : « Réseau 1D + couplage ». La physique **« Fluide — réseau 1D, perte de charge »**
(v0.352.0, `analysis/fea/hydro.js`, écran `modules/fea_fluid.js`) ne maille rien : un liquide (eau, eau-glycol, huiles, de la base des
fluides) traverse des **passages en série**, chacun rectangulaire (a × b) ou rond (Ø d), sa longueur, sa rugosité ε, ses pertes
singulières Σ K et le nombre de passages identiques côte à côte (le débit partagé également) ; chacun se met à On ou à Off, se copie (la
copie naît à Off), se retire. Le réseau se lit à mesure qu'on l'écrit : aucun bouton « Lancer ».

| | Laminaire (Re ≤ 2 300) | Turbulent (Re ≥ 4 000) |
|---|---|---|
| Frottement (Darcy) | f Re de Shah & London pour un rectangle (96 pour deux plaques, 56,91 pour un carré), 64 pour un rond | Colebrook sur le diamètre hydraulique Dh = 4 A / P, résolu par itération |
| Échange (Nu) | Shah & London, flux de chaleur constant (H1), 4,364 pour un rond | Gnielinski |

Entre 2 300 et 4 000, une droite de l'un à l'autre, dite « transition, incertaine ». La perte de charge est
Δp = f (L / Dh) ρ v² / 2 + Σ K ρ v² / 2, en Pa, kPa et psi ; les propriétés du liquide sont celles de sa température moyenne (l'entrée
plus la moitié de son échauffement P / ṁ cp). Les K d'usage (entrée vive 0,5, sortie 1,0, coude…) sont offerts et dits d'usage.

**Le couplage** : en Thermique, la condition **« Eau du canal »** (W1, W2… ; `coolant` du cas) se pose sur les parois d'un canal comme une
source ou une température — un clic droit, ou « Choisir dans la vue » — et y met le h et la température moyenne du réseau du même cas
(`coolantFilm`) ; **une face refroidie par l'eau n'est plus dans l'air** de « Toutes les faces exposées » (le solveur, les zones de
raffinement et les fichiers pour d'autres logiciels l'écartent). L'estimation à la main lit le canal en premier : T ≈ T_eau + P / (h A).
Un seul h et une seule température pour tout un canal : l'échauffement le long du canal n'est pas suivi.

**L'exemple « plaque froide »** (bouton « Fluide ») : la plaque, son canal, son réseau — et, passé en Thermique, 300 W sur le dessus et
« Eau du canal » sur les parois déjà posés (une région nommée de l'exemple, `study.regions`). Vu dans Chromium : 28,79 °C à la main,
28,78 °C par la simulation, les 300 W sortis par l'eau.

**CalculiX** : « Enregistrer (.inp) » écrit le réseau en éléments de fluide (type D, PIPE WHITE-COLEBROOK entre deux PIPE INOUT,
`analysis/fea/deck_net.js`) ; le frottement d'Orbit y est imposé, CalculiX rend le débit. Son facteur de forme multiplie le frottement
laminaire seulement (essayé : 1,5 divise le débit laminaire par 1,5, sans effet en turbulent) : φ = f Re / 64 y porte Shah & London.
Trois réseaux ont tourné dans ccx 2.21 — laminaire, turbulent, deux passages à l'eau-glycol dont trois côte à côte — : le débit d'Orbit
à 0,006 % au plus. Les pertes singulières ne sont pas dans le fichier (les raccords de CalculiX suivent leurs propres corrélations) ;
elles s'ajoutent à la main. Ce qui n'est pas fait : un réseau qui se ramifie, un gaz, l'écoulement qui s'établit à l'entrée (dit quand il
pèse), l'ébullition, une pompe et sa courbe.

## 5 quinquies. Le script Orbit, et le surrogate d'une pièce

Demande de JP (28 novembre 2026) : « beeing able to change the code underneath the analysis dynamically in our own FEA would be very
nice even if that overrun the actual parts parameters… save the part inside the FEA module as a surrogate with modified parameter and
be able to apply thoses modified parameter to the initial source when stabilized (new version of part with tracability) ». Choix par
menu : un **script Orbit paramétrique** ; le surrogate revient à la pièce **en variante**.

### Le script

Le groupe « Script Orbit » du volet de droite ouvre le cas en texte — une ligne par chose, les mots en anglais comme le métier les
écrit, les valeurs en SI et en mm, « # » pour commenter, « OFF » devant une ligne pour la garder sans qu'elle compte :

```
PART DRV-BASE
KIND structure                     # structure | thermal
PARAM L = 160                      # un paramètre de la pièce (un paramètre calculé ne s'écrit pas)
MATERIAL PC-ABS                    # un nom de la bibliothèque, ou E= nu= k= alpha= rho= Re=
MESH h=3                           # ou MESH cells=3000
SAFETY 1.5
SYMMETRY Y at=55 keep=+            # CUT X at=10 keep=- bc=free | fixed | temp T=25
FIX iface:IF1                      # FIX face:-Y dofs=Y : un appui de glissement
FORCE face:+X F=100 dir=-Z         # dir=(1,0,-1) : une direction quelconque
PRESSURE face:+Z p=0.002
HEAT face:-Z P=5                   # TEMP face:-X T=20
CONVECTION h=10 Tamb=25            # CONVECTION off
THERMAL T=80 Tref=20               # THERMAL field Tref=20 : le champ calculé
```

- **« Vérifier »** dit chaque erreur avec son numéro de ligne (mot inconnu, valeur manquante, endroit qui n'existe pas sur la pièce,
  deux plans sur un axe…) et **ce qui changerait** ; **« Appliquer »** n'applique qu'un script sans erreur, en **une étape annulable**.
  « Copier », « Enregistrer (.orbit) », « Importer un script… » : un script écrit à la main ou par une IA s'ouvre pour être vérifié
  avant d'être appliqué.
- **Les endroits sont ceux du cas** (`face:-X`, `place:P1`, `iface:IF1`) : un endroit nouveau se choisit dans la vue, le script reprend
  sa clé. Une valeur écrite dans le script est une valeur entrée : elle ne clignote plus.
- Ce que le script n'écrit pas pour sa physique reste tel quel (les sources de chaleur d'un cas de structure, les appuis d'un cas
  thermique), comme **les zones de raffinement et les instruments**, qui ne sont pas dans le script.

### Le surrogate

- **Un PARAM ou un MATERIAL changé ne touche pas la pièce** : l'outil fait son **surrogate** (`SG-<pièce>`), une copie qui vit dans la
  Simulation — mêmes opérations, ses paramètres à elle, sa matière à elle si le script en donne les valeurs — et l'ouvre. Un modèle
  simplifié (`study.surrogate` : la pièce source, la date, le script) : il n'entre dans aucun assemblage, l'Atelier le range avec les
  modèles simplifiés. Un par pièce, renouvelé à chaque script appliqué. On y itère : script, lancer, script, lancer…
- **Stable, il revient à la pièce en variante** : son groupe dit ce qui diffère de la source (« Longueur (L) : 160 → 165 ») ;
  **« Appliquer à la pièce source… »** demande le nom de la variante (proposé : « FEA · L 165 · 2026-11-28 »), et en une étape annulable :
  la pièce garde son état sous « Origine » (la première fois), la nouvelle variante prend les valeurs et devient celle en cours.
- **La trace** : sur la pièce, `feaTrace` (la date, la variante, le surrogate, le cas, chaque paramètre avant → après, le dernier
  résultat) et une ligne dans ses notes ; et **un point d'historique** « Après la Simulation » est posé.
- **La matière ne revient pas** : ce n'est pas une valeur d'une variante. Le surrogate le dit ; la matière se change dans la pièce.
- Un **assemblage** n'a pas de surrogate : son script change le cas, pas ses pièces.

Code : `web/js/analysis/fea/script.js` (le langage : `scriptOf`, `readScript`, `planScript`), `web/js/analysis/fea/surrogate.js`
(`makeSurrogate`, `surrogateDiff`, `applySurrogate`) ; écran `web/js/modules/fea_script.js` ; essais `tests/node/fea_script.test.mjs`.
Vu dans Chromium : le script d'une pièce de la démonstration, L changée, le surrogate ouvert, la variante rapportée et son point
d'historique.

## 6. Ce qui est vérifié

**Contre des exemples publiés** (`docs/VALIDATION.md`, groupe « Validation » du volet de droite) : le solveur rejoue quatre
exemples chiffrés de manuels et de pages publiques — deux barreaux bout à bout en conduction, une tige en traction, un
barreau rond en flexion, des dalles bridées qui chauffent — sur un petit maillage dit dans chaque cas. La valeur attendue
y est celle que la source imprime. C'est peu, et tout en barreaux : ce que ces cas ne couvrent pas est écrit à côté.

**Contre des solutions exactes**, écrites dans les tests — des recoupements internes, pas des cas publiés. Les tests
(`tests/node/fea.test.mjs`, `tests/node/fea_precheck.test.mjs`, `tests/node/fea_bodies.test.mjs`) comparent le solveur à des solutions exactes :

| Cas | Simulation | Solution exacte | Écart |
|---|---|---|---|
| Poutre encastrée acier 100 × 10 × 10 mm, 100 N en bout, 2 × 2 cubes dans la section — flèche | 0,1894 mm | 0,1920 mm | −1,3 % |
| Même poutre, **un seul cube dans l'épaisseur** — flèche | 0,1892 mm | 0,1920 mm | −1,5 % |
| Même poutre — contrainte de flexion à mi-portée | 30,0 MPa | 30 MPa | +0,1 % |
| Barre en traction — contrainte et allongement | — | F / A, F L / E A | moins de 3 % |
| Plaque carrée encastrée sous pression, un cube d'épaisseur — flèche au centre | 0,00546 mm | 0,00524 mm | +4 % |
| Même plaque — contrainte au bord de l'encastrement (pointe) | 8,9 MPa | 10,9 MPa | −19 % |
| Barre en conduction, 10 W, une face à 20 °C — température de l'autre face | 70,4 °C | 70 °C | +0,5 % |
| Bloc refroidi par convection — température moyenne | 129,2 °C | 129,2 °C | 0 |
| Deux matériaux en série — températures d'interface et de bout | — | résistances en série | moins de 2 % |
| Poutre fléchie dans son plan de symétrie, **demi-modèle** — flèche et contrainte de pointe | celles du modèle entier | modèle entier, mêmes cubes | moins de 0,5 % |
| Plaque encastrée sous pression, **quart de modèle** — flèche au centre | celle du modèle entier | modèle entier, mêmes cubes | moins de 0,2 % |
| Bloc chauffé, refroidi par convection, **demi-modèle** — températures et bilan | celles du modèle entier, 2,5 W sur 5 | modèle entier | moins de 0,2 % |
| Poutre coupée à mi-longueur, plan **tenu** — flèche | — | F L³ / 3 E I avec L = 50 mm | moins de 5 % |
| Plaque trouée, **pression dans l'alésage** (une face cylindrique de la pièce) — résultante sur l'appui | 0,000 N | 0 (elle s'équilibre) | moins de 0,001 N sur 1 250 N de pression |
| Force de direction quelconque (3 ; −4 ; −12 N) en **un point** de la pièce — réaction d'appui | −3 ; 4 ; 12 N | l'opposé | 0 |
| Demi-plaque **tirée par sa face de coupe** à 10 MPa — réaction | p × l'aire de la face | la même | 0 |
| Barre en traction, **zones de raffinement** de finesse 2, 3 et 4 (jusqu'à deux à la fois) — contrainte dans tous les cubes | 10,000 MPa | 10 MPa | moins de 0,01 % |
| Plaque 80 × 40 × 5 mm trouée ⌀ 8 mm en traction, **zone** ⌀ 12 puis ⌀ 24 autour du trou, cubes 2 fois plus petits — pointe | 25,2 à 25,4 MPa | maillage fin partout, mêmes petits cubes : 25,4 MPa | moins de 3 % (le modèle seul : 29,7 MPa, +17 %) |
| Même plaque, trou ⌀ 2 mm, **plus petit qu'un cube** — pointe dans la zone | 20,0 MPa | maillage fin partout : 20,0 MPa | moins de 3 % (le modèle seul ne voit pas le trou : 10,1 MPa) |
| Demi-plaque sur son plan de symétrie, avec sa **zone** — pointe et déplacement | ceux de la plaque entière | plaque entière, même zone | moins de 0,1 % |
| Poutre poussée sur une face qu'une **zone** recouvre en partie — réaction d'appui | 120 N | 120 N | moins de 0,01 % |
| Barre entre 100 °C et 20 °C, avec une **zone** — température de chaque nœud | sur la droite | la droite | moins de 0,001 °C |
| Barre chauffée de 3 W et refroidie par convection, avec une **zone** — bilan | 3,000 W évacués | 3 W | moins de 0,01 % |
| Bloc PA66 120 × 20 × 20 mm **traversé par un arbre en acier** ⌀ 8 mm, encastré et chargé sur le bloc (200 N en bout) — flèche | 2,879 mm | poutre en porte-à-faux à la main, 2,880 mm | 0 ; aucun cube retiré, l'arbre garde ses cubes d'acier |
| Même bloc, avec une **nervure détachée** (300 cubes, rien n'y est posé) — flèche | celle du bloc sans la nervure | le même bloc | la nervure seule retirée, et dite ; avec le plan de symétrie, 150 cubes, moins de 2 % |
| Même bloc, un **effort posé sur la nervure détachée** | calcul refusé, guide « à corriger » sur E2 | — | aucun résultat ; de même en thermique pour une source |

Un cas de 3 400 cubes (13 400 inconnues) se résout en environ 0,6 s ; une plaque mince tenue par des vis demande
plus d'itérations (quelques secondes).

## 6 bis. Références : d'où vient la mécanique

Demande de JP (28 novembre 2026) : « a reference section to better understand where you have taken the mechanic of FEA (structural,
thermal, fluid/CFD, etc.) ». Le groupe « Références », au pied du volet de droite, et la liste entière dans l'Aide (`#/help/fea`,
`#/help/fea/<id>`) suivent le solveur étape par étape, chaque étape sa couleur et son pictogramme :

| Étape | Ce que fait le solveur | Sources (et comment elles ont été lues) |
|---|---|---|
| Les équations | élasticité linéaire, petits déplacements ; Fourier et Newton en thermique | Zienkiewicz et al. (non lu) ; Incropera (testé) |
| L'élément | hexaèdre à 8 nœuds, neuf modes incompatibles condensés, Gauss 2 × 2 × 2 | Taylor, Beresford, Wilson 1976 et Wilson et al. 1973 (non lus : éditeur fermé) ; le C3D8I de CalculiX et SOLID185 d'Ansys (**lus**, copies publiques) |
| Le maillage | cubes identiques (voxels), zones de raffinement liées | choix de la plateforme (aucune source revendiquée) |
| Le solveur | gradient conjugué préconditionné par la diagonale, sans assembler | Shewchuk 1994, § 12 et annexe B3 (**lu**) ; Hestenes et Stiefel 1952 (non lu) |
| Ce que l'on lit | von Mises moyenné aux nœuds, réactions, bilan de chaleur | usage de la RDM |
| Contre quoi c'est vérifié | exemples publiés, formules fermées, solutions exactes | OpenStax (**lu**) ; Roark (testé) ; Timoshenko et Woinowsky-Krieger (à vérifier) ; Timoshenko 1925 (non lu) ; NAFEMS (non lu, non rejoué) |
| Les codes du métier | les fichiers d'entrée au même maillage | aide d'Ansys 18.2 et manuel de CalculiX (**lus**) ; Nastran / OptiStruct (non lus) |
| Fluides et CFD | **aucun écoulement, aucune CFD** — l'air n'entre que par un h donné | White (les Modèles analytiques, testé) ; Patankar (non lu : pour dire ce que la Simulation ne fait pas) |

Ce que la Simulation ne fait pas, et ce qu'aucune source lue ne couvre, a sa propre ligne (`FEA_REF_GAPS`). Liste :
`web/js/analysis/fea/fea_refs.js` (pure) ; écran : `web/js/modules/fea_refs_ui.js` ; essais : `tests/node/fea_refs.test.mjs`.

## 7. Ce que la brique ne fait pas

- **Concentrations de contrainte** : la contrainte de pointe d'un maillage grossier est indicative. Au bord d'un
  encastrement, autour d'un trou ou dans un congé, la valeur locale réelle peut être deux à trois fois plus élevée.
  Une **zone de raffinement** (§ 5) la regarde de plus près, sans la garantir : des cubes, même petits, restent des cubes.
- **Linéaire, statique, petits déplacements** : pas de plasticité, de flambage, de contact qui s'ouvre, de fatigue. En
  dynamique, les fréquences propres seulement (v0.351.0) : aucune réponse forcée, aucun amortissement.
- **Fluide** : un réseau 1D de passages en série (v0.352.0), écoulement établi ; aucune CFD, aucun écoulement en 3D, ni gaz, ni
  branche qui se partage, ni ébullition ; un seul h et une seule température pour tout un canal dans la Thermique.
- **Thermique en régime permanent** seulement ; pas de rayonnement. **Plus de thermo-mécanique** (retirée en v0.350.0).
- **Matériaux isotropes**, valeurs typiques : la fiche de la nuance fait foi.
- **Parois minces** : il faut au moins un cube dans l'épaisseur, donc beaucoup de cubes pour une grande pièce mince.
- **Symétries** : planes et parallèles aux faces de l'enveloppe, un plan par axe (jusqu'à un huitième) ; pas de symétrie
  cyclique (un secteur d'une pièce de révolution autre que 90°), pas d'antisymétrie. Les réactions affichées sont celles de la partie résolue. Le contrôle du chargement
  compare la position et la taille des régions, pas leur forme exacte : il se lit comme un garde-fou.

- **Instruments** (§ 5 bis) : des points, sans taille, sans colle et sans fils ; pas de compensation thermique d'une
  jauge, pas de sensibilité transverse. **Vue infrarouge** : la température calculée sur l'échelle d'une caméra, pas
  une caméra simulée — ni émissivité, ni reflets.

Pour ces cas, la brique dit *où regarder* ; un calcul détaillé ou l'essai en laboratoire tranche.
