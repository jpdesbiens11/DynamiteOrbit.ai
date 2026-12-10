# Les joints

Une interface est définie **une fois** et portée par **deux pièces** : même type, même clé, mêmes paramètres ; côté A
sur l'une, côté B sur l'autre. C'est ce qui permet à l'assemblage de s'accoupler seul. Un **joint** est une paire
d'interfaces accouplées : il a un numéro, un genre, et ce qui le tient.

## Le registre des joints

Écran Assemblage, onglet Mates → « Joints ». Une ligne par joint :

| Colonne | Contenu |
|---|---|
| N° | `M1`, `M2`… — **gardé pour toujours** : un joint retiré ne rend pas son numéro (`mseq` dans l'assemblage) |
| Joint | Boulonné, Collé, Encliqueté, Emmanché, En appui, Goupillé, Traversant, Guidé |
| Pièces | la pièce et l'interface de chaque côté, la clé partagée |
| Ce qui le tient | tiré des interfaces en parcourant l'assemblage : vis, inserts, écrous, goupilles, colle |
| Procédé | `4 × M3` ; film, plage, colle et préparation d'un collage ; ajustement d'un emmanchement |

« Registre (.csv) » l'écrit pour un tableur. La même visserie et la même colle entrent dans la nomenclature (onglet BOM)
et dans la gamme d'assemblage ([GAMMES.md](GAMMES.md)), avec le couple de serrage ou les étapes de collage.

## Interne ou externe

Une interface **interne** attend sa jumelle sur une autre pièce du projet : tant qu'elle est seule, l'assemblage la
montre « libre », propose la pièce complémentaire, et la règle DFA-02 la signale.

Une interface **externe** (`external` dans le fichier ; case à cocher dans l'Atelier et dans le dialogue d'interface)
regarde ce qui entoure le produit — le châssis du client, un mur, un câble. Elle n'attend aucune pièce du projet : elle
est listée à part (« Interfaces externes »), comme le contrat du produit avec son environnement, et aucune règle ne
cherche son vis-à-vis. Dans un premier design écrit par une IA, une interface sans jumelle qui n'est pas marquée externe
est signalée dans l'aperçu.

## Le joint collé

Type d'interface `bond` (« Je me colle sur… » dans l'Atelier) : deux plages planes de `w × h`.

| Paramètre | Sens |
|---|---|
| `gap` | épaisseur du film de colle, en mm — **tenue par construction**, de l'une des deux façons ci-dessous |
| `lip` | largeur de la lèvre d'appui qui entoure le logement de colle, en mm (3 par défaut) |
| `adhesive` | `epoxy`, `acrylic`, `polyurethane`, `cyanoacrylate`, `silicone`, `tape` — des familles génériques, sans marque |
| `prep` | `degrease`, `abrade`, `primer`, `plasma` |
| `cure` | texte libre ; à défaut, celui de la famille de colle |

Chaque famille porte sa plage usuelle de film, une tenue typique au cisaillement, son maintien et sa polymérisation
(`ADHESIVES` dans `web/js/cad/interfaces.js`) : des ordres de grandeur pour dimensionner, la fiche du produit acheté
fait foi.

### Ce qui tient le film : un logement de colle, ou des plots

Le côté B porte la géométrie. Deux options (`opts`) :

- **`well: true` — le logement de colle** (ce que propose l'Atelier pour un nouveau joint) : une poche de `w × h`,
  profonde de `gap`, entourée d'une **lèvre d'appui** de `lip` mm. L'autre pièce repose sur la lèvre : elle n'écrase pas
  la colle, qui garde son épaisseur et reste contenue. Le plan d'accouplement est la face elle-même. La plage prend
  donc `w + 2 × lip` par `h + 2 × lip` sur la pièce.
- **`pips` — des plots de calage** de la hauteur du film (quatre aux coins, trois en ligne sur une plage étroite) : le
  plan d'accouplement est sur leurs sommets. C'est ce que gardent les pièces écrites avant le logement de colle.

Un ruban double face n'a ni l'un ni l'autre : il est sa propre épaisseur.

**Valeurs d'usage, non recoupées à une norme** : lèvre de 3 mm et plus, logement de 0,2 à 0,4 mm de profondeur —
règle d'atelier donnée par JP. La santé du joint signale une lèvre de moins de 3 mm ; la profondeur est comparée à la
plage usuelle de la famille de colle, la fiche du produit acheté fait foi.

**Le joint suit la face.** Dans un bloc ou une plaque, la poche se creuse dans la face. Sur une **coque moulée**, le
dessus est ouvert : une plage de collage « sur le dessus » monte sur un **massif adossé au grand côté avant**, jusqu'au
plan de joint, évidé par dessous pour ne pas faire de masse (comme les bossages) ; la coque s'agrandit de la profondeur
du massif pour que le volume demandé reste libre. Au fond de la coque (« à l'intérieur ») ou sur une paroi, la poche se
creuse dans la paroi.

Ce que l'outil en tire :

- **la géométrie** : le logement de colle et sa lèvre, ou les plots, dans la pièce du côté B ;
- **l'accouplement** : la pièce collée se pose à `gap` de l'autre — vérifié dans l'assemblage résolu ;
- **la nomenclature** : le volume de colle, film plus 30 % de bourrelet, en mL (un ruban : en cm²) ;
- **la gamme** : préparer les plages, déposer le cordon, appuyer jusqu'en butée sur la lèvre d'appui (ou sur les plots), maintenir, polymériser,
  chacun avec son contrôle ; un film hors de la plage de la colle devient une question à l'atelier.

## La santé des accouplements

Chaque joint porte un verdict (`web/js/core/joint_health.js`), recalculé après chaque montage et chaque recherche
d'interférences :

| Verdict | Quand |
|---|---|
| **Sain** | les deux côtés disent la même chose, la géométrie est d'accord |
| **À vérifier** | les paramètres partagés ont divergé (joint non lié, pièce réimportée) ; deux côtés A ou deux côtés B ; clés différentes ; prise de filet plus courte que la matière ne le demande (acier 1 × d, aluminium et cuivre 1,5 × d, plastique 2 × d) ; filet taillé dans le plastique sans insert ; jeu d'une glissière hors de 0,1 à 0,5 mm par face, rainure de moins de 1 mm, languette posée devant la rainure ; film de colle hors de la plage de sa colle, ou sans plots de calage ; un motif de vis qui n'entre pas à l'angle que le joint dit (la pièce est posée à l'angle permis le plus proche) |
| **Rompu** | une interface a disparu ; aucune rotation du joint ne fait coïncider les trous de deux motifs de vis ; les deux interfaces ne sont pas du même genre ; le joint contredit les autres (sur-contraint) ; les deux pièces se traversent |

**Un motif de vis se compare là où les trous tombent** (v0.334.0, `web/js/core/pattern_clock.js`). Un joint aligne les deux
repères de ses interfaces — origine, normale et axe u — puis tourne de son `angle`. Le côté B est généré miroité en v : deux
côtés qui écrivent les mêmes paramètres tombent l'un sur l'autre. Un motif écrit tourné sur un côté est le même motif : le
joint le dit sain à l'angle qui le fait coïncider. `clockOf` donne les rotations du joint qui font tomber les trous les uns
sur les autres (un motif détrompé, ASM-12 : une seule ; un rectangle 2 × 2 : deux ; un cercle de n trous : n) ; **le
solveur pose la pièce à la rotation permise la plus proche de ce que le joint dit** (`clockedMate`, dans `solve`) — le joint
est alors « à vérifier » et dit l'angle à écrire ; **aucune rotation : le joint est rompu**, et la remarque dit si l'un des
motifs est le miroir de l'autre (un côté écrit dans le repère de sa pièce, pas dans celui de son interface). La poignée qui
tourne une pièce autour de son joint ne la fait donc pas tourner hors des rotations permises.

Le jumeau d'une carte (`mountInterface` de `web/js/pcba/twin.js`) écrit le motif de ses trous dans le repère de son
interface : sur la face −Z, v est −Y (`FACES` de `cad/vec.js`). Avant v0.332.0, il l'écrivait dans le repère de la carte et
perçait, pour un motif non symétrique, le miroir des trous de la carte ; un jumeau écrit ainsi est remis à l'ouverture du
projet et à chaque changement de sa carte (`fixMountFrame`, v0.334.0), seulement quand le miroir tombe exactement sur ses trous.

L'assemblage a aussi son verdict d'ensemble : nombre de joints sains, à vérifier, rompus, interfaces **internes** encore
sans jumelle, pièces qu'aucun joint ne tient. Il s'affiche sous la vue (cliquez-le pour ouvrir le registre), en tête de
l'onglet Mates, sur chaque joint avec ses raisons en clair, dans le registre `.csv` (colonnes « Santé » et « Remarques »)
et dans le rapport. C'est une aide pour régler vite un emboîtement, pas un calcul de tenue.

Une **glissière** (`rail`) s'accouple « retournée » (`flip`) : les deux repères coïncident au lieu de se faire face, la
languette est dans la rainure et affleure le bout du profilé ([EXTRUSION.md](EXTRUSION.md)).

## Boîtier et couvercle

Créer une pièce dans l'Atelier à côté de ses voisines **crée l'assemblage** s'il n'existe pas, et l'accouple. Chaque
montage est suivi d'une recherche d'interférences entre pièces voisines, sans la demander : « aucune interférence » ou le
nombre de volumes communs s'affiche sous la vue.

Un couvercle moulé à clips ([MOULAGE.md](MOULAGE.md)) n'a qu'un joint, le plan de joint : le registre le dit
« Encliqueté », et la gamme écrit « Encliqueter… jusqu'au clic » au lieu de vis à serrer.

## Limites

- La tenue d'un collage n'est pas calculée : la surface et la tenue typique sont données, le calcul et l'essai sur
  éprouvettes restent à faire.
- Pas de rainure de colle, de joint torique ni de cordon de soudure comme types d'interface.
- L'interférence est cherchée jusqu'à 14 pièces ; au-delà, elle se lance à la main.
- Le numéro d'un joint est celui de la liaison (`M…`) : il n'y a pas de numérotation séparée par genre de joint.

## L'arbre des accouplements

Dans le volet de gauche de l'Assemblage, sous les pièces, les accouplements se lisent comme le cas de charge de la
Simulation : un arbre **par état** — rompus d'abord, puis à vérifier, puis sains —, chacun avec son numéro, les deux
pièces qu'il joint et la couleur de son état (rouge, orange, vert).

- Un **clic** sur un accouplement allume ses deux pièces, montre son étiquette sur le modèle et ouvre sa fiche à droite.
- L'**œil d'un état** affiche ou masque ses étiquettes sur le modèle. Ce qui cloche se montre d'office ; ce qui est sain
  reste discret tant qu'on ne le demande pas. Un clic sur une étiquette du modèle sélectionne sa ligne.
- Un accouplement rompu dit pourquoi sous son nom, et le guide de la barre du haut le compte.

Modèle pur : `web/js/core/asm_tree.js` (`mateTree`, `mateLabels`, `MATE_COLORS`) ; dessin : `web/js/modules/asm_tree.js`.

## Un mate, montré

Un clic sur un mate — sa fiche dans l'onglet **Mates**, sa ligne dans l'arbre ou son étiquette sur le modèle — montre
**ce qu'il est**, quelle que soit la nature de l'interface. Le même code sert les neuf types
(`web/js/core/mate_view.js`, pur et testé ; `web/js/modules/asm_mate.js` pour l'écran).

- **Dans la vue 3D** : les deux pièces du joint passent en transparence et ce qui les tient apparaît à sa place —
  chaque vis avec sa tête (posée sur la face, noyée dans son lamage ou fraisée — le lamage et la fraisure d'un motif de
  vis sont taillés sur la face de la pièce A opposée au plan de joint, là où est la tête, v0.312.0), son insert ou son écrou ; chaque
  goupille à cheval sur le plan de joint, chassée du côté B ; la portée d'un ajustement ; le contour de la zone d'appui,
  du film de colle, de l'ouverture d'un panneau, de la rainure, de la zone soudée ou de la zone de contact. Le repère de
  l'interface et le nom du joint (`M1 — Bolt pattern`) sont posés sur le plan de joint. Un second clic rend aux pièces
  leur aspect.
- **Dans la fiche** : une **coupe schématique** du joint (A au-dessus, B en dessous, ce qui les lie au milieu ; les
  valeurs écrites sont les vraies, les proportions ne le sont pas), les deux côtés nommés — pièce, interface — et le
  tableau de **ce qui définit le joint**.

| Type | Ce que la fiche dit | Ce que la vue montre |
|---|---|---|
| Bolt pattern | Screws (quantité, norme, longueur), Pattern, Side A — clearance hole (jeu, counterbore ou countersink), Side B — thread (tapped hole, heat-set insert, ou clearance hole et hex nut), standoff, Grip, Position tolerance | tête et tige de chaque vis, insert ou écrou |
| Dowel pins | Dowel pins (quantité, norme), Pitch, Side A — slip fit (F7), Side B — press fit (P7), Position tolerance | chaque goupille, à sa profondeur |
| Shaft / bore fit | Fit (Ø et ajustement), Side A — shaft, Side B — bore, Perpendicularity | la portée de l'arbre, le contour de l'alésage |
| Planar contact | Contact area, pad, Flatness | le contour de l'appui |
| Bonded joint | Adhesive, Bond area, Bond line, glue well ou pips, Quantity | le contour du film de colle |
| Panel cut-out | Opening, Side A — panel, Fixing | le contour de l'ouverture |
| Rail | Side A — tongue, Side B — groove (profondeur, jeu), Length | le contour de la rainure |
| Welded or wire-bonded joint | Process, Weld area, Welds ou Wires, Side A — tab, Current | la zone soudée |
| Pressure contact | Form, Contact area, Contact points, Plating, Force, Current | la zone de contact |

Le **côté A** est toujours celui où la vis entre, l'arbre, la languette, le panneau ; le **côté B** le filetage,
l'alésage, la rainure — quel que soit l'ordre dans lequel le mate nomme ses deux pièces.

Ce que cela ne fait pas : la visserie montrée est une **représentation** (cylindres aux cotes de la norme — tête, tige,
insert, écrou —, sans filet ni empreinte) ; elle n'entre ni dans la masse ni dans la recherche d'interférences, et une
tête de vis qui toucherait une troisième pièce n'est pas signalée. La coupe est un schéma, pas une coupe du modèle.

## Les mates géométriques : une face, une arête, un point

Demande de JP (5 décembre 2026) : « mating automatic by face, edge, point with part rotation possible ». À côté des joints
d'interfaces, une pièce peut se mater **par sa géométrie** : une face, une arête ou un point de chaque pièce, lus de ce
que le noyau a construit. La pièce n'a pas besoin d'interface — une pièce importée, une goupille, une plaque nue.

**Convention suivie** : la commande « Mate » des modeleurs mécaniques — les mates standard de SolidWorks et sa barre
contextuelle, les contraintes d'Inventor, les mate connectors d'Onshape —, reprise de mémoire : leurs pages d'aide sont
rendues par JavaScript et n'ont pas pu être lues (registre des sources, `geo-mates`).

| Geste | Ce qui se passe |
|---|---|
| Un clic sur une face, une arête ou un point d'une pièce, puis **Ctrl + clic** sur une autre | la barre sous la vue propose les mates qui s'appliquent, le genre **déduit** en premier |
| Le bouton **« Mate »** de la vue | la même chose en deux clics simples (Échap abandonne) |
| Survoler un genre de la barre | l'aperçu : la pièce là où ce mate la met |
| Cliquer un genre, ou **Entrée** pour le premier | le mate est écrit, **une étape annulable**, et sa fiche s'ouvre |
| Clic droit sur la vue, deux éléments choisis | les mêmes genres, dans le menu |

**Le genre déduit** (`kindsFor`, `deduce` de `web/js/core/geo_mates.js`) :

| Choisi | Déduit | Aussi offerts |
|---|---|---|
| face plane + face plane | **Coincident**, faces opposées (Anti-aligned) | Distance, Parallel, Perpendicular, Angle |
| cylindre + cylindre | **Concentric** | Parallel, Perpendicular, Distance, Angle |
| cercle + cercle | **Concentric**, les deux centres ensemble (le cercle posé sur le cercle) | Coincident (même plan), Parallel, Distance |
| face plane + cylindre | **Perpendicular** (l'axe normal à la face) | Parallel, Distance, Angle |
| face plane + cercle, arête droite ou point | **Coincident** (dans le plan) | Distance… |
| arête droite + arête droite | **Coincident** (sur une même droite) | Parallel, Perpendicular, Distance, Angle |
| point + point | **Coincident** | Distance |

**Quelle pièce bouge** : la première choisie vient sur la seconde (Onshape, Inventor), sauf si elle est fixée ou tenue
par un joint d'interfaces — alors l'autre. Deux pièces tenues : le mate est refusé, avec la raison.

**Une Distance ou un Angle** prennent la valeur qu'ils mesurent au moment où ils sont faits : rien ne saute ; la fiche
la change.

### La fiche d'un mate

Onglet **Mates**, en tête : « Mates géométriques ». Chaque fiche dit son numéro (`M7` — la même suite que les joints,
`mseq`), son genre, son état (sain, à vérifier, rompu) et ses raisons, et **ce qu'il laisse à la pièce** ; on y change
le genre (les genres que la paire permet), **Aligned / Anti-aligned**, la valeur, **On / Off** (`onOff`), on le copie (la
copie naît à Off) ou on le supprime. Le même menu au clic droit sur la fiche et sur sa ligne de l'arbre des
accouplements (le volet de gauche le range avec les joints, par état). Un clic allume ses deux éléments dans la vue.

### Des mates écrits pour la main : vis posées, fixation touchée

Deux commandes écrivent des mates géométriques à la place de la main, en une étape annulable : **« Poser les vis »** d'un joint de motif
de vis ou de vis à bois (`core/mech_place.js` — deux mates par vis : Concentric dans son trou, la tête sur sa face ; v0.373.0 pour la vis à
bois) et **« Fixation »** des outils de la vue (`core/fasten.js`, v0.374.0 — une vis, un clou ou un boulon touché dans un trou : les mêmes
deux mates ; sur une face sans trou : un seul Coincident, et ce qui reste libre est dit). Ce sont des mates comme les autres : la fiche, le
On / Off, la suppression. Voir [PIECES_DU_COMMERCE.md](PIECES_DU_COMMERCE.md).

### Ce qui reste libre se montre, et se règle

Le solveur (`web/js/core/geo_solve.js`) place la pièce pour que ses mates tiennent en la déplaçant **le moins possible**
(Gauss-Newton à pas de norme minimale) : ce que les mates laissent libre reste où la main l'a laissé. Ce qui reste libre
se lit au rang de la jacobienne : *n* rotations et *m* translations, l'axe d'un tour (par le milieu de la pièce quand une
face la porte), les directions d'un glissement.

- **La poignée ronde orange** (`asm_turn`) tourne la pièce autour de l'axe libre — crans de 5°, Maj 15°, Alt libre ; la
  fiche de la pièce a le même angle en nombre (« Rotation autour de l'axe libre »), mesuré depuis les axes de l'assemblage.
- **La poignée carrée** (`asm_drag`) la fait glisser le long de ce qui reste libre : la main la déplace dans le plan de
  l'écran, le solveur la ramène sur ses mates ; le glissement est dessiné en pointillé.

### Sur-contraint, contradictoire, face perdue : dit, jamais résolu en silence

| Cas | État | Ce qui est dit |
|---|---|---|
| un mate que les autres ne laissent pas tenir | **rompu** | « ne tient pas : il manque 0,4 mm — contradiction avec M5 » |
| un mate dont les deux pièces sont déjà placées par autre chose | rompu s'il ne tient pas (sur-contraint), à vérifier s'il tient (redondant) |
| un mate qui n'ajoute rien aux autres de la même pièce | **à vérifier** — « redondant » |
| une face introuvable sur la pièce reconstruite | **rompu** — la pièce reste où elle était |
| une face retrouvée seulement à quelques millimètres | **à vérifier** |
| les deux pièces se traversent | rompu (recherche d'interférences) |

Le guide de l'écran le dit aussi (`guide()` de `modules/asm_geomate.js`).

### Une face qui survit à une reconstruction

Le noyau numérote les faces dans l'ordre où il les rencontre : ce numéro change dès que la pièce est reconstruite. Un mate
nomme donc ce qu'il tient (`web/js/core/geo_ref.js`) par :

- **ce qui le fait**, quand l'outil le sait : un trou d'une opération et son rang (`{ op: "hole", src: "f2", k: 0 }`), un
  bossage, la face d'une interface (`{ op: "iface", src: "IF1" }`), la face extrême d'un côté de la pièce
  (`{ op: "side", src: "+Z" }`) — retrouvé là où ce qui le fait se trouve maintenant ;
- **sa géométrie** dans le repère de la pièce (`sig`) : un plan (normale, distance, centre, aire), un cylindre (axe, centre,
  rayon, alésage ou non), un cercle, une arête droite (ses deux bouts), un point.

Retrouvé : « same », « followed » (il a suivi ce qui le fait), « near » (le plus proche de son genre, à quelques
millimètres : à vérifier) ou perdu. Une référence écrite à la main — ou par une IA — peut ne nommer que ce qui la fait :

```json
"geomates": [{ "id": "M9", "kind": "coincident",
  "a": { "inst": "i2", "ref": { "kind": "face", "geo": "plane", "by": { "op": "side", "src": "-Z" } } },
  "b": { "inst": "i1", "ref": { "kind": "face", "geo": "plane", "by": { "op": "side", "src": "+Z" } } },
  "aligned": false }]
```

Quand l'identifiant stable des opérations (`uid`, session « AI exchange ») sera publié, `src` le nommera.

### Ailleurs

- **Glisser pour emboîter** ([IMPORT_STEP.md](IMPORT_STEP.md)) : la poignée d'une pièce libre propose aussi ses cylindres,
  ses cercles et ses trois plus grandes faces devant ceux de même taille des pièces posées ; relâcher écrit le mate
  géométrique (Concentric ; Coincident, faces centrées).
- **Sous-assemblages** : un mate géométrique entre ou reste comme un joint quand on forme ou dissout un sous-assemblage
  (`core/asm_form.js`) ; il nomme une pièce d'un sous-assemblage par son chemin (« S~i2 ») et place le bloc entier.
- **On / Off** : une pièce à Off met ses mates en attente (`offOf`) ; un mate à Off ne compte pour rien.
- **DFA-01** compte une pièce tenue par un mate géométrique comme reliée à la base.

**Pas fait** : Tangent, Symmetric, Width, les mates de came (l'engrenage est une relation qui ne place rien : « La chaîne
cinématique », plus bas) ; une boucle de mates entre plusieurs pièces
libres se résout pièce par pièce, pas d'un bloc ; un cône, une sphère ou une surface libre ne se choisissent pas. **Pas
essayé** : le geste au toucher, sous Firefox et Safari.

## La chaîne cinématique

Le constat (JP, 7 décembre 2026, sur le Rover v0.348.0) : « le moteur n'est pas couplé à l'axe des roues, c'est voulu ? ça
avancera pas fort ». Le pignon du moteur n'engrenait rien, et l'assemblage passait toutes les vérifications : un joint dit
où une pièce est posée, jamais qu'elle en fait tourner une autre. Depuis v0.349.0, l'outil suit ce que la sortie d'un
moteur fait tourner.

**Convention** : les mates mécaniques des modeleurs — *Gear mate* de SolidWorks, *Motion constraints* d'Inventor, *Gear
relation* d'Onshape. Une relation lie les tours de deux pièces, elle ne place rien ; le placement reste aux joints et aux
mates géométriques.

### La sortie d'une pièce qui entraîne

Un moteur, un servo déclare sa sortie par une interface **« Drive coupling »** (type `drive` de
`web/js/cad/interfaces.js`) : le côté A est la sortie, le côté B l'entrée de ce qu'elle entraîne ; `params.d` son
diamètre, `params.kind` sa forme (`DRIVE_KINDS` : *shaft*, *pinion*, *pulley*, *spline* — arbre de sortie, pignon, poulie
ou pignon de chaîne, sortie cannelée ou palonnier). L'interface n'ajoute aucune forme à la pièce. Un accouplement A ↔ B
est rigide : l'entrée tourne avec la sortie, tour pour tour.

Ce que la sortie doit entraîner est écrit sur elle, `drives: [{ part, iface?, n?, sure, note? }]` — une pièce, ou une
interface d'une pièce, combien d'exemplaires (`n`, 1 d'office). C'est la fonction de la pièce, pas une donnée du fichier :
**un exemple tant qu'une personne ne l'a pas confirmé** (`sure: false`) ; « Confirmer », dans la chaîne de l'Assemblage,
l'écrit sur l'interface (une étape annulable). La fiche de l'interface (Pièces › Interfaces) a son champ « Entraîne ».

**Un STEP ne la propose jamais** (`STEP_READ` de `web/js/core/step_interfaces.js`) : la forme dit un arbre, un alésage,
jamais qu'une pièce tourne ni ce qu'elle doit entraîner. Chaque type d'interface y dit s'il se lit dans un fichier.

### Les relations d'engrenage et de courroie

`asm.relations` : `[{ id, kind: gear | belt, a: { inst, iface? }, b: { inst, iface? }, ratio, off? }]` — `ratio` est le
nombre de tours de `a` pour un tour de `b` (4 : le pignon fait quatre tours pour un tour de la couronne). L'id suit la
même suite que les joints (`nextJoint`) ; une relation se met à Off, se retire, suit un sous-assemblage formé ou dissous
(`formSub`, `dissolveSub`), et `flatAsm` ouvre celles d'un sous-assemblage. Un bout qui nomme une interface l'occupe :
elle n'attend plus d'accouplement. Assemblage › « Chaînes cinématiques » les liste et en ajoute (`modules/asm_drive.js`).

### Ce que l'outil suit

`web/js/core/drive_chain.js` (pur) part de la sortie et suit les liens, chacun d'une de quatre classes (rigide, rapport,
libre, à vérifier). Un ajustement se lit par la lettre de l'arbre en alésage normal (H), par celle de l'alésage en arbre
normal (h) ; les paramètres des deux côtés se fusionnent, le côté A l'emporte :

| Lien | Passe | Pourquoi |
|---|---|---|
| Drive coupling, motif de vis, goupilles, collé, soudé, découpe de panneau | rigide | rien ne tourne entre les deux pièces |
| Ajustement ISO 286, lettre `a` à `h` (avec jeu) | libre | la pièce y tourne : c'est un palier |
| Ajustement, lettre `js` à `n` (incertain) | à vérifier | il ne tient un couple qu'avec un moyen déclaré |
| Ajustement, lettre `p` à `zc` (serré) | rigide | l'ajustement serré tient le couple |
| Ajustement avec `params.torque` (`TORQUE_MEANS` : clavette, méplat, vis de pression, cannelures, goupille transversale, emmanchement serré) | rigide | le moyen tient le couple |
| Relation d'engrenage ou de courroie | rapport | le rapport se multiplie le long de la chaîne |
| Mate géométrique | à vérifier, sauf si le solveur dit ses rotations libres | rotation libre 0 : rigide ; > 0 : libre |
| Appui plan, contact, rail, autre | à vérifier | — |

**Le bâti** est la carcasse de la pièce qui entraîne, les pièces fixées et ce qui leur est lié rigidement : une sortie qui
y mène rigidement est **bloquée**. Deux chemins qui donnent deux rapports à la même pièce **coincent** la chaîne. Ce que
l'outil ne sait pas suivre est **« à vérifier »**, jamais deviné.

### Ce qui est dit

- **DFA-12 « Chaîne cinématique »** (`analysis/dfa_rules.js`, sévérité error) : une sortie accouplée à rien, bloquée, qui
  coince, ou qui n'atteint pas ce qu'elle doit entraîner ; à vérifier, un rapport à entrer, un but à confirmer, en
  avertissement ou en conseil. DFA-02 ne compte plus une sortie comme une interface libre : c'est l'affaire de DFA-12.
- **Le guide** (`assemblyIssues` de `core/guide_checks.js`) : les mêmes constats, sur l'assemblage de tête seulement (un
  sous-assemblage est lu dans son parent, une fois), et une relation qui nomme une instance absente, sans rapport ou d'un
  genre inconnu.
- **Le skill assembly** : ASM-71 (MUST, `check: "DFA-12"`), et sa question de revue.
- **L'Assemblage** : chaque chaîne en couleur (atteint son but, à vérifier, rompue), ce qu'elle fait tourner et à quel
  rapport, un clic allume ces pièces dans la vue.

### Pas fait

Le sens de rotation (un engrenage extérieur l'inverse) ; le couple et la vitesse — l'outil dit qu'une chaîne mène, pas
qu'elle suffit ; une relation de came, de crémaillère ou de vis (*Rack and pinion*, *Screw*) ; une relation ne place
aucune pièce et n'est pas vérifiée contre la géométrie (entraxe, nombre de dents). Les moteurs du commerce : la
bibliothèque mécanique (`cad/mech_parts.js`) n'en a pas ; ceux des démonstrations déclarent leur sortie (le Rover : le
moteur et le servo, sans changer leur forme). **Essayé dans Chromium** (v0.349.0, le Rover) : la section, l'ajout d'une relation, « Confirmer ». **Pas essayé** : Firefox et Safari.

