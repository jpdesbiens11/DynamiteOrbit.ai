# Les pièces mécaniques du commerce

Demande de JP (5 décembre 2026) : « improve commercial part libraries mec, passive electronics, and all ». La visserie, les
roulements, les joints et les petites pièces achetées se prennent dans la **Bibliothèque** (`#/library`, section « Mécanique
du commerce ») ou depuis « Ajouter » de l'Assemblage (« Pièces du commerce »). Une vis d'un joint de motif de vis se pose aussi
**d'un clic** depuis la fiche du joint.

## Faites par la plateforme, d'après les cotes de la norme

Aucun dessin ni modèle de fabricant n'entre dans le dépôt : chaque pièce est reconstruite (`web/js/cad/mech_parts.js`) par la
révolution de son profil autour de Z — un prisme pour un six pans —, avec ses cotes par taille. **Le filet n'est pas dessiné** :
une tige, le trou d'un écrou ou d'un insert sont au diamètre nominal. Chaque famille dit **comment ses cotes ont été vérifiées** :

| Niveau | Sens |
|---|---|
| cotes lues | la table de la norme a été comparée à une page publique ouverte et lue (son adresse est dans la note de la pièce) |
| cotes à vérifier | cotes de la norme saisies de mémoire : à comparer à la fiche du fournisseur avant de commander |
| valeurs typiques | une pièce sans norme de cotes : l'ordre de grandeur courant de ce genre de pièce |

| Famille | Norme | Cotes | Page comparée |
|---|---|---|---|
| Socket head cap screw — vis CHC | ISO 4762 | lues (M2 à M12) | fasten.it |
| Button head socket screw — vis à tête bombée | ISO 7380-1 | lues (M3 à M12) | fasten.it |
| Countersunk socket screw — vis fraisée | ISO 10642 | lues (M3 à M12) | westfieldfasteners.co.uk |
| Countersunk / pan head hexalobular screw | ISO 14581, ISO 14583 | à vérifier | — |
| Hex nut, hex thin nut | ISO 4032, ISO 4035 | lues | wermac.org, fasten.it |
| Plain washer, small series | ISO 7089, ISO 7092 | lues | fasten.it |
| Plain washer, chamfered | ISO 7090 | à vérifier (cotes d'ISO 7089, chanfrein de mémoire) | — |
| Heat-set insert | — | valeurs typiques | — |
| Hex standoff, male-female / female-female (M2.5, M3) | — | valeurs typiques | — |
| Dowel pin, hardened | ISO 8734 | diamètres lus ; tolérance m6 non lue | fasten.it |
| External / internal retaining ring | DIN 471, DIN 472 | d2 et s lus ; largeur radiale approchée | fasten.it |
| Deep groove ball bearing (623 à 6201) | ISO 15 | lues (d × D × B) | igus.co.uk |
| O-ring | ISO 3601-1 | à vérifier | — |
| Cable gland M12, M16, M20 | IEC 62444 (filetage) | valeurs typiques | — |
| Rubber foot, 4 mm banana jack | — | valeurs typiques | — |

Les pages lues sont celles de fournisseurs ou de références techniques, **pas le texte des normes** (payant, non lu) ; une
autre page lue imprime 10,0 pour le d1 d'une rondelle ISO 7089 M10, 10,5 est retenu. Registre des sources : `mech-parts`.

Chaque pièce est **une pièce achetée** du projet (`family` et `process` : `purchased`), son numéro celui de la visserie des
joints (`ISO4762-M3x12`, `ISO4032-M3`, `INSERT-M3`) : la nomenclature n'en fait qu'une ligne. Sa note dit son repère (la face
d'appui sous la tête à z = 0, la tige vers −Z…). Matière par défaut : inox A2 (304), laiton, polyamide ou silicone — à changer
pour celle achetée (classe de qualité, revêtement). Elle se mate par sa géométrie ([JOINTS.md](JOINTS.md)).

## Poser les vis d'un joint, d'un clic

Sur la fiche d'un joint de motif de vis (onglet **Mates** de l'Assemblage), **« Poser les vis »** (`web/js/core/mech_place.js`) :

1. reprend la vis que le joint demande déjà — ISO 4762, ou ISO 10642 pour une tête fraisée ; sa longueur tirée de l'épaisseur
   serrée et de la prise de filet (`screwLength`) ;
2. en fait une pièce du projet si elle n'y est pas ;
3. en pose une **dans chaque trou du côté A**, la tête sur la face opposée au joint (ou au fond de son lamage, ou affleurante
   pour une tête fraisée), comme la fiche du joint la dessine ; chacune tenue par **deux mates géométriques** — sa tige
   Concentric avec le trou, sa face d'appui sur la face — et libre de tourner sur son axe ;
4. marque le joint (`placed`) : la nomenclature compte les vis comme pièces, plus comme visserie du joint ; la recherche
   d'interférences ne compte pas le filet d'une vis dans le taraudage de son propre joint.

**Un joint de vis à bois** (v0.373.0) reçoit de même la vis à bois fraisée de la Quincaillerie, au numéro de sa quincaillerie, affleurante
dans sa fraisure ; voir [BOIS.md](BOIS.md) § 8.

**Une seule étape annulable** ; « Retirer les vis » les enlève, avec leurs mates. Les écrous, les inserts et les rondelles
d'un joint restent des lignes de la nomenclature, non posés.

**Pas fait** : le filet ; les écrous et les inserts posés d'un clic ; la gorge d'un joint torique (ISO 3601-2) ; un lamage ou une
fraisure du côté A est aujourd'hui taillé sur la face du joint (`cad/interfaces.js`) alors que la tête est posée sur la face
opposée — à reprendre (signalé). **Vérifié** : chaque taille de chaque famille se construit dans le noyau
(`tests/node/mech_parts.test.mjs`), les vis posées dans un couvercle sur son socle (`tests/node/mech_place.test.mjs`), dans
Chromium la bibliothèque, la fiche et « Poser les vis ».

## Poser une fixation en touchant un trou (v0.374.0)

JP, 10 décembre 2026 : « Can I add screws or bolt or nails onscreen easily right now or not? » ; par menu : « Les deux, dans cet ordre ».
L'usage suivi : la fixation posée sur un trou des modeleurs mécaniques — Smart Fasteners et la Toolbox de SolidWorks, « Place from Content
Center » d'Inventor, une pièce insérée sur le mate connector d'un trou dans Onshape : choisir la fixation, puis toucher le trou.

- **Où** : Assemblage › outils de la vue › **« Fixation »** (`modules/asm_fasten.js`). Une barre sous la vue : la famille, la taille, la
  longueur. En **Bricoleur** : vis à bois (métrique, au numéro), clous (commun, à boîte), boulon à carrosserie des Magasins ; dans le
  **Concepteur**, la visserie ISO aussi (ISO 4762, 10642, 7380, 14581, 14583) — `FASTEN_FAMILIES` de `web/js/core/fasten.js`.
- **Toucher un trou** (un cylindre intérieur) : la fixation y arrive **déjà matée** — sa tige **Concentric** avec le trou, l'appui de sa
  tête **Coincident** avec la face plane où le trou débouche **du côté de l'œil** (une tête fraisée : son dessus affleurant) ; il ne lui reste
  qu'à tourner sur son axe. **Un petit trou s'accroche** sans viser sa paroi : le trou dont l'entrée est à moins de 12 px de la ligne de
  visée, le plus proche de l'œil (`holeNear`) — l'accroche des modeleurs. Une tige plus grosse que le trou est dite (un avant-trou, ou une
  autre taille), pas refusée. La pièce où la pointe entre, dans le même axe (`goesInto`), est celle de la fixation : son filet dans un
  avant-trou n'est pas une interférence.
- **Toucher une face plane sans trou** : la fixation se pose au point touché, d'équerre, tenue par **un seul Coincident** — elle peut encore
  glisser sur la face et tourner, et c'est dit ; **la pièce n'est pas percée** (un trou la tiendrait).
- **Ce qui la tient se lit sur elle** : sa tige (le cylindre extérieur sur Z qui descend le plus bas) et l'appui de sa tête (le plan sur
  z = 0) sont lus sur la fixation construite par le noyau (`fastenerRefs`), jamais devinés — chaque famille est dessinée ainsi.
- **Au survol**, la face ou le trou en vert, l'axe de la fixation, et la barre dit comment elle sera tenue ; **un clic ou un toucher la pose :
  une étape annulable**, et la barre reste ouverte pour la suivante (comme la Toolbox) ; **Échap** ou la croix la ferme. Sur un écran
  tactile, il n'y a pas de survol : le toucher pose, Ctrl + Z la reprend ; sous 760 px, la barre tient sur une ligne au bas de la vue
  (v0.374.1), ce qui tiendra la fixation est dit par le message qui suit le toucher.
- **L'écrou et la rondelle en face du boulon** (v0.375.0) : un écrou ou une rondelle (ISO 4032, 4035, 7089, 7090, 7092 — dans le
  Concepteur) se tient par **son alésage** (`bore`, `isBore`) : on touche le trou **de l'autre côté**, il se pose sur cette face, dans l'axe ;
  une rondelle posée est elle-même un trou qu'on touche — l'écrou vient dessus. Le boulon, la rondelle et l'écrou d'un même axe sont les leurs
  (`sameAxis`) : pas d'interférence entre eux. En Bricoleur s'ajoutent l'écrou à griffes, l'insert pour le bois, le taquet de tablette et le
  crochet à vélo à visser. **Le piton ne se pose pas d'un toucher** (`NOT_TOUCHED`) : son œil touche le bois en un point, sans face d'appui
  plane ; il se pose à la main. Une patère ou un support de guitare se vissent par leur semelle, pas par une tige : ils ne sont pas offerts.
  **Aligned / Anti-aligned se lisent sur les faces posées** (l'axe d'un cylindre se lit dans un sens ou dans l'autre selon la pièce), jamais
  supposés.
- **Écrou et pièces vissées** (v0.378.0 ; JP, par menu : « Écrou et pièces vissées ») : **un écrou n'est posé que sur un boulon qui le
  traverse** — aucun boulon dans l'axe, ou un boulon qui ne dépasse pas de la hauteur de l'écrou : c'est dit, rien n'est posé (`boltReach`) ;
  en Bricoleur, l'écrou ISO 4032 et la rondelle ISO 7089 sont offerts pour le boulon à carrosserie ; **le piton** se pose dans un avant-trou,
  tenu par un Concentric seul (aucune face d'appui ne se lit sur lui : il peut glisser dans l'axe) ; **les articles à semelle** (patère, pince,
  support de guitare, roulette, patin, clip) se posent sur une face, la semelle contre elle quelle que soit la façon dont l'article est dessiné,
  un Coincident — leurs vis se posent ensuite dans les trous de leur semelle ; ce qui ne se pose pas d'un toucher est dit (`NOT_TOUCHED`). Le
  tableau, article par article : [MAGASINS.md](MAGASINS.md).
- **Comptée une fois** : une pièce achetée de la nomenclature et de la liste d'achat ; la notice de montage la met dans une dernière étape,
  « Poser les fixations » (`core/assembly_notice.js`).
- Essai : `tests/node/fasten.test.mjs` (le noyau, le solveur, l'organisateur de tiroir). **Vu dans Chromium** : bureau 1440 px et iPhone 13
  émulé, mode Bricoleur, une vis à bois touchée dans un trou du fond vu de dessous. **Pas vérifié** : un vrai téléphone ; Firefox et Safari ;
  un trou qui débouche sur une face courbe (dit, non posé) ; un écrou en face d'un boulon touché par le navigateur (l'essai le tient sur le noyau).

## Attaches de harnais (v0.328.0)

Deux familles de plus, le groupe « Harness clips » : le **collier de fixation en P** (`pclip`, Ø 4 à 16 mm de toron) et l'**embase de collier
à visser** (`tiemount`, M3 et M4). Aucune norme de cotes, et aucune page de fabricant n'a pu être lue : leurs cotes sont **typiques**, dites
comme telles. Chacune porte `library.hold`, le point où elle tient le toron : un segment d'un harnais qui passe « par un clip » passe là, et
suit le clip quand il bouge ([HARNAIS.md](HARNAIS.md)).
