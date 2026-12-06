# Une carte faite ailleurs : importer, puis aller-retour avec les outils du métier

Demande de JP (5 décembre 2026) : « PCBA, ajouter à la plateforme import Gerber, ODB++, projet Altium ou KiCad ». DynamiteOrbit ne
remplace ni KiCad ni Altium : il dessine vite un premier jet sérieux, puis fait des allers-retours avec eux — **une retouche faite à la
main ailleurs ne doit jamais être écrasée par une régénération**. Manque relevé sur un projet réel (privé, non nommé ici) : aucun import,
une reprise faite à partir de captures d'écran.

Programme (session 🛠 PF « PCBA import », coordonnée par la session 🔀 MIX du 5 décembre), une étape publiée à la fois :

| Étape | Ce qui se lit | État |
|---|---|---|
| 1 | **Projet KiCad** : `.kicad_pcb`, `.kicad_sch`, `.kicad_pro`, ou le dossier en `.zip` | **fait (v0.294.0)** |
| 2 | **ODB++** (`.tgz`, `.tar`, `.zip`, fichiers `.Z` compris) | **fait (v0.302.0)** |
| 3 | **Dossier de fabrication** : Gerber RS-274X (X2, X3) + perçage (Excellon, XNC) + IPC-D-356 ; avec un CPL et une BOM, les composants | **fait (v0.307.0)** |
| 4 | **Altium** : IPC-2581 (révisions B et C, de tout outil qui l'exporte) et ODB++ exportés d'Altium ; `.PrjPcb` lu pour la liste des documents | **fait (v0.314.0)** |
| 5 | **Aller-retour KiCad** : export du projet, réimport en trois voies (`externe:KiCad`, verrou) | **fait (v0.317.0)** |

Le `.PcbDoc` binaire d'Altium n'est pas publié : il vient après les formats neutres (décision de la session MIX), et l'écran le dit.

## 1. Où

**PCBA › « Importer une carte… »** — le bouton de la page vide du PCBA, et le pictogramme `upload` de la tête de l'écran. Les fichiers
se déposent ou se choisissent ; la carte est lue, **montrée avant que rien ne change** (aperçu dessiné, comptes, ce qui n'est pas lu, ce
qui est approché, les fichiers laissés de côté, l'ERC et le DRC de la plateforme sur la carte lue), puis « Importer la carte » l'ajoute au
projet en **une étape annulable** (Ctrl + Z). Convention suivie : les dialogues d'import des outils ECAD (« Importer un projet non-KiCad »
de KiCad, l'Import Wizard d'Altium) ; ce qui est maison est la liste de ce qui n'est pas lu et de ce qui est approché, montrée avant.

Écran : `web/js/modules/pcba_import.js`. Lecture, pure : `web/js/pcba/board_import.js` (formats, `.zip`, détection), `web/js/pcba/sexpr.js`
(les s-expressions de KiCad, lues et écrites, et les morceaux de leurs dessins — partagé avec la bibliothèque, pour les `.kicad_mod`),
`web/js/pcba/footprint_import.js` (**le seul lecteur d'une empreinte KiCad**, `kicadFootprintNode` — sa géométrie dans son repère, l'angle
exact de chaque pastille ; `kicad_pcb.js` n'y ajoute que le placement : où, quelle face, quel net), `web/js/pcba/kicad_pcb.js`,
`web/js/pcba/kicad_sch.js`, `web/js/pcba/ecad.js` (la carte neutre → une carte de la plateforme, une seule fois pour tous les formats).

## 2. Ce qui est lu d'un projet KiCad

D'après les formats que KiCad publie (dev-docs.kicad.org, lus le 5 décembre 2026 : registre des sources, `kicad-format`) — aucun code de
KiCad. KiCad 6 à 9 ; un fichier de KiCad 5 (`module`, `net_class`) est lu là où ses mots sont ceux d'aujourd'hui, et c'est dit.

| Du fichier | Dans la carte de la plateforme |
|---|---|
| `Edge.Cuts` (lignes, arcs, cercles, rectangles, polygones — de la carte et des empreintes) | le contour : le plus grand profil fermé ; un rectangle reste `size` ; sinon un polygone (`outline`, arcs en cordes à 0,02 mm) ; un rond de 6,5 mm au plus à l'intérieur devient un trou non métallisé (`holes`), un autre profil une découpe (`cutouts`) |
| couches de cuivre, `general (thickness)`, `stackup` (cuivre, `copper_finish`, couleur du vernis) | `layers`, `t`, `copper`, `finish`, `mask` |
| `footprint` : référence, valeur, champs (`MPN`, `Manufacturer`, `LCSC`…), `layer` (dessus / dessous), `at`, `locked`, `attr` | un composant (`parts`) : `ref`, `value`, `mpn`, `maker`, `lcsc`, `side`, `rot`, `fixed`, `dnp` |
| ses pastilles (`pad`) : numéro, type, forme, taille, perçage, net, `pinfunction`, `pintype` ; son `F.CrtYd` et son `F.Fab` | une empreinte de la carte (`library`) : `pads`, `pins` (nom et type de la broche), `courtyard`, `body` ; une seule par empreinte et par orientation |
| `segment`, `arc`, `via` | `tracks` (un arc en cordes à 5 µm, son point du milieu gardé), `vias` |
| `zone` | une zone qui couvre la carte devient le **plan** de sa couche (`planes`) ; une zone partielle ou interdite est **gardée telle quelle** (`pours`) pour l'aller-retour |
| `.kicad_pro` : `net_settings.classes`, `netclass_patterns`, `netclass_assignments` | les classes de nets de la plateforme (`rules.classes`, avec `from`) |
| `.kicad_sch` : valeur, champs, noms et types des broches des symboles | ce que la carte n'a pas (la valeur, le MPN, le nom d'une broche) |

Chaque composant, piste, via et zone garde l'identifiant que KiCad lui a donné (`ext: { kicad: "<uuid>" }`) : un second import le
retrouvera (étape 5). Un net de la feuille racine (`/SDA`) s'appelle `SDA` ici, son nom de KiCad gardé (`ext`). La carte porte
`imported` : l'outil, le fichier, sa version, la date, ce qui n'est pas lu et ce qui est approché — le guide les rappelle.

**La classe d'un net** suit son nom et sa classe dans KiCad (`GND` → masse ; `+3V3`, `VCC`, `VBAT` → puissance) ; **sa tension** est
lue de son nom (`+3V3` → 3,3 V) et c'est dit, à vérifier dans Classes de nets. **Une broche sans net** dans le fichier est marquée non
connectée (`nc`) : c'est le choix du concepteur, l'ERC ne la signale pas. **La classe de l'atelier** (standard, JLCPCB, fine) est celle
qui tient la plus fine piste et le plus petit trou du fichier.

## 3. Ce qui est approché, ce qui n'est pas lu

Approché (dit à l'aperçu, gardé dans `imported.approx`) :

- **un composant tourné d'un angle qui n'est pas un quart de tour** : la plateforme tourne ses composants par quarts ; il est posé à 0°,
  ses pastilles à leur place exacte, son angle gardé (`src.angle` de l'empreinte) pour l'export ;
- **une pastille tournée en biais** : décrite par le rectangle qui l'englobe (le contrôle d'espacement est plus sévère que le vrai) ;
- **les pastilles à coins arrondis, chanfreinées, trapézoïdales ou libres** : décrites par leur rectangle (le cuivre réel est un peu plus petit) ;
- **un perçage oblong** : un trou rond de la petite dimension ; **un perçage décalé** : centré ;
- **une via borgne ou enterrée** : traversante ;
- **la hauteur d'un corps** : le fichier n'en a pas (KiCad la garde dans le modèle 3D) — un exemple par nature (`zGuess`), en pointillé et
  clignotant dans la Nomenclature (colonne « Hauteur ») jusqu'à ce qu'elle soit entrée ; le guide la demande ;
- **la tension d'un net**, lue de son nom.

Pas lu (dit, gardé dans `imported.unread`) : la **sérigraphie** et les dessins libres (la plateforme redessine contour et repère de chaque
composant), les **modèles 3D**, les empreintes sans pastille (logos), les groupes, les gouttes (teardrops), les **règles personnalisées**
(`.kicad_dru`), la **connectivité du schéma** (fils et étiquettes : les nets de la carte font foi), un symbole sans empreinte sur la carte.
Les **zones partielles** sont gardées mais **ni dessinées ni vérifiées** : les polygones de cuivre sont une étape à venir de la plateforme ;
les pastilles qu'elles seules relient restent « à router ».

## 4. Ce que la documentation de KiCad ne dit pas

Lu d'après l'usage, à vérifier sur un fichier que KiCad a écrit (registre des sources, `kicad-usage`) : l'axe Y est tourné vers le bas
(retourné vers le haut à la lecture, l'origine posée au coin inférieur gauche du contour) ; un angle positif tourne dans le sens
antihoraire vu à l'écran ; **l'angle d'une pastille dans un fichier de carte est son orientation absolue** (celle de l'empreinte
comprise) ; la position d'une pastille est relative à son empreinte, tournée de l'angle de l'empreinte, et une empreinte retournée dessous
garde ses pastilles telles qu'elles sont écrites (leur place se calcule, elle n'est jamais retournée une seconde fois) ; le `.kicad_pro`
(JSON) n'a pas de page publiée.

## 4 bis. Ce qui est lu d'un modèle ODB++

D'après « ODB++Design Format Specification », release 8.1 update 4 (Siemens, téléchargée sur odbplusplus.com et lue le 5 décembre 2026
dans ses sections utiles — registre des sources, `odb-format` ; son texte est sous l'accord client de Siemens : lu pour l'interopérabilité,
rien n'en est recopié). KiCad 9, Altium, Allegro et Xpedition l'exportent. Lecteur : `web/js/pcba/odb_read.js` ; archives : `web/js/core/untar.js`
(`.tar`, `.tgz`, et la compression LZW « UNIX compress » des fichiers `.Z`, comparée à un compresseur indépendant).

| Du modèle | Dans la carte |
|---|---|
| `misc/info` (unités), `matrix/matrix` | les couches de cuivre dans leur ordre (`SIGNAL`, `POWER_GROUND`, `MIXED`), les couches de perçage, les couches de composants ; un seul « step » lu — celui qui porte les composants —, un panneau ou un coupon non lus, et c'est dit |
| `steps/<step>/profile` | le contour (l'île) et ses trous (découpes, ou trous de la carte s'ils sont ronds et petits) ; un arc (`OC`) en cordes |
| `eda/data` | les nets dans leur ordre ; ce que chaque objet du cuivre porte comme net (sous-nets `SNT` et leurs `FID`) ; les packages et leurs broches |
| `layers/comp_+_top|bot/components` | les composants (`CMP` : package, place, rotation **horaire**, miroir), leurs propriétés (`VALUE`…), leurs toeprints (`TOP` : broche, place, net), le fabricant et la référence (`VND`, `MPN`) ; le nom de pièce du système (`part_name`) n'est pas pris pour une référence de fabricant |
| `layers/<cuivre>/features` | la pastille d'une broche (le symbole et son orientation : tournée, puis miroir en X) ; les lignes (`L`) et les arcs (`A`) en pistes ; les surfaces (`S`) en plans ou en zones gardées |
| couche de perçage, ses `features` et ses `tools` | le perçage d'une broche (métallisé ou non), les vias ; un trou seul non métallisé devient un trou de la carte |

Unités : `UNITS=MM` (symboles en microns) ou `INCH` (symboles en mils), un symbole pouvant dire les siennes (` I`, ` M`). Symboles lus :
`r`, `s`, `rect`, `oval` ; approchés par leur rectangle ou leur disque (dit) : rectangles arrondis ou chanfreinés, losanges, octogones, hexagones,
anneaux, pastilles thermiques ; un symbole propre au modèle (dossier `symbols/`) n'est pas lu, son objet est laissé de côté, et c'est dit.
Non lus : la sérigraphie, le vernis, la pâte et les couches de documentation (la plateforme les refait), les objets en polarité négative
(dégagements : recalculés), les textes, l'empilage (`stackup.xml`) et l'épaisseur. Un modèle sans `eda/data` est lu avec les nets de ses
toeprints seulement, ses pistes et vias sans net.

Les fichiers d'essai : la même carte « capteur » écrite en ODB++ par `tools/ecad_samples_odb.mjs` (la couche du dessus en pouces, le reste en
millimètres ; un composant dessous ; un dégagement négatif) ; **lue, elle donne la carte du projet KiCad** — mêmes pastilles aux mêmes places,
mêmes nets, pistes, vias, plans, contour et trous (`tests/node/pcba_import_odb.test.mjs`). Deux fichiers `.Z` y sont écrits par un
compresseur indépendant (le paquet `ncompress`), et relus par `gzip`.

## 4 ter. Ce qui est lu d'un dossier de fabrication (Gerber, perçage, IPC-D-356, placement, nomenclature)

D'après « The Gerber Layer Format Specification », révision 2026.05, et « XNC Format Specification », révision 2021.11 (Ucamco,
téléchargées sur ucamco.com et lues le 5 décembre 2026 : registre, `gerber-spec` et `xnc-spec`). La norme IPC-D-356A n'a pas été lue : ses
colonnes sont lues comme la plateforme les écrit et comme les outils les écrivent couramment (registre, `ipc-d356-usage`). Lecteurs :
`pcba/gerber_parse.js` (un fichier Gerber), `pcba/excellon_parse.js` (un perçage), `pcba/fab_text_read.js` (IPC-D-356, placement,
nomenclature), `pcba/gerber_import.js` (le dossier entier vers la carte neutre). Le petit lecteur de `pcba/gerber_read.js` reste celui qui
relit les fichiers que la plateforme écrit.

| Du dossier | Dans la carte |
|---|---|
| le rôle de chaque Gerber : son attribut `.FileFunction` (X2), sinon son nom (`.GTL`, `.GBL`, `.G1`…, `F_Cu`, `In1_Cu`, `.GKO`, `Edge_Cuts`…) | les couches de cuivre dans leur ordre, le contour ; vernis, sérigraphie, pâte et dessins d'assemblage **ne sont pas repris** (la plateforme les refait), et c'est dit |
| le fichier de contour (`Profile`) : lignes, arcs, régions | le contour (le plus grand profil fermé), ses découpes, ses trous ronds |
| chaque « flash » du cuivre (ouvertures `C`, `R`, `O`, `P`, macros évaluées avec leur arithmétique) | une **pastille**, fusionnée d'une couche à l'autre par sa place ; une macro (coins arrondis, rectangle tourné) est décrite par le rectangle qui l'englobe (dit) |
| les tracés (`D01`, arcs `G02` / `G03` en `G75`) | les **pistes** — des tracés qui se suivent avec la même ouverture et les mêmes attributs font une seule polyligne ; un arc en cordes |
| les régions (`G36` / `G37`) | une zone qui couvre la carte devient le **plan** de sa couche ; une zone partielle est gardée (`pours`) |
| les objets en polarité négative (`LPC` : dégagements) | **lus pour savoir ce qu'un plan ne touche pas**, non repris (la plateforme recalcule ses dégagements) |
| les perçages (Excellon, XNC, ou Gerber de perçage) | le trou d'une broche (métallisé ou non), les **vias** (un trou métallisé que nul composant ne réclame), les trous de la carte |
| l'attribut `.N` (X2), sinon l'IPC-D-356, sinon **la connexité du cuivre** | les **nets** ; reconstruits du cuivre, ils s'appellent `N$1`, `N$2`… (dit) ; `N/C` est une pastille seule |
| l'attribut `.P` (X2 : référence, broche, fonction), la **couche de composants X3** (`.C`, `.CRot`, `.CFtp`, `.CVal`, `.CMPN`, `.CMfr`), l'IPC-D-356 | qui réclame chaque pastille : les **composants**, leur place, leur angle, leur empreinte, leur valeur, leur MPN |
| le fichier de **placement** (CSV : `Designator`, `Mid X`, `Mid Y`, `Rotation`, `Layer` — JLCPCB, KiCad, Altium) | la place et l'angle de chaque composant ; **seul**, il attribue chaque pastille au centre le plus proche de sa face, ses broches numérotées par place — à vérifier, et c'est dit |
| la **nomenclature** (CSV : `Designator`, `Comment` ou `Value`, `Footprint`, `LCSC`, MPN, fabricant) | valeur, empreinte, `lcsc`, `mpn`, `maker` |

**Sans aucune donnée de composant** (ni `.P`, ni couche X3, ni IPC-D-356, ni placement) la carte est **lue nue** : ses pastilles restent
ensemble comme celles d'une seule empreinte « LANDS », **non montée** (hors nomenclature et placement), un trou métallisé de 0,6 mm ou plus
lu comme la broche d'un composant, un plus petit comme un via — dit. Un dossier Gerber ne porte ni l'épaisseur, ni le cuivre, ni la
finition, ni l'empilage : valeurs d'un prototype standard, à entrer. Un composant qu'aucune couche ne dessine (un trou de fixation nu) est
retrouvé quand la couche X3 ou le placement le centre sur un trou non métallisé. Non lus, et dit : les coordonnées incrémentales et les
répétitions `R` d'un perçage ; un panneau (`SR`) est recopié et dit à vérifier.

Les fichiers d'essai : la carte « capteur » écrite par `tools/ecad_samples_gerber.mjs` **comme un outil de CAO l'écrit** — Gerber X2 avec
ses attributs, macros `RoundRect` et `RotRect`, arcs, plans intérieurs avec leurs dégagements, couches de composants X3, perçage XNC —
**lue, elle donne la carte du projet KiCad** (mêmes pastilles aux mêmes places, mêmes nets, vias, plans, contour, trous) ; **la même carte
nue** (sans attribut, anciens noms, perçage aux décimales implicites) se lit en pastilles, ses nets reconstruits du cuivre ; et **le
dossier que la plateforme écrit pour un atelier** — Gerber, perçage, IPC-D-356, placement, nomenclature, ou leur `.zip` — redonne la carte,
composants, valeurs et `lcsc` compris (`tests/node/pcba_import_gerber.test.mjs`). Aucun dossier écrit par KiCad, Altium ou un atelier n'a
encore été ouvert.

## 4 quater. Ce qui est lu d'un fichier IPC-2581 (Altium, Allegro, KiCad…)

**La norme IPC-2581 est vendue par l'IPC : elle n'a pas été lue.** Le lecteur suit la structure des **cas d'essai que le consortium
IPC-2581 publie** (ipc2581.com, révisions B et C — ouverts et lus les 5 et 6 décembre 2026 ; rien n'en entre au dépôt) ; ses conventions
ont été vérifiées sur deux d'entre eux, écrits par Allegro en révisions B et C : 42 composants, **493 pastilles retrouvées à leur place
exacte**, 261 nets, aucune incohérence de carte (registre, `ipc2581-usage`). **Aucun fichier écrit par Altium n'a encore été ouvert.**
Lecteurs : `web/js/core/xml.js` (un petit lecteur XML pur, le même dans le navigateur et dans les essais) et `web/js/pcba/ipc2581_read.js`.

| Du fichier | Dans la carte |
|---|---|
| `Content` : dictionnaires de formes (`DictionaryStandard`, `DictionaryUser`) et de traits (`DictionaryLineDesc`), **chacun dans ses unités** | la forme de chaque pastille (`Circle`, `RectCenter`, `RectRound`, `Oval`, `RectCorner` ; les autres décrits par leur rectangle ou leur disque, dit), la largeur de chaque piste |
| `Ecad › CadHeader` (unités : MILLIMETER, INCH, MICRON), `Layer` (`layerFunction`, `side`), `Stackup` (épaisseur totale, cuivre) | les couches de cuivre dans l'ordre de l'empilage, l'épaisseur, le cuivre ; finition et vernis **non lus**, dit |
| `Step › Profile` (`Polygon` et ses `Cutout`, arcs `PolyStepCurve`) | le contour, ses découpes et ses trous ronds |
| `Package` (`Pin`, `Outline`), `Component` (`refDes`, `packageRef`, `layerRef`, `part`, **`height`**, `Xform` rotation et miroir, `Location`) | les composants, leur face, leur angle, **leur hauteur** (une hauteur lue n'est pas un exemple) ; **un composant est tourné dans le sens anti-horaire, puis retourné en X quand il est dessous** (vérifié sur les cas publiés) |
| `LogicalNet` (`PinRef`) | le net de chaque broche |
| `LayerFeature › Set` : `Pad` (et son `PinRef`), `padUsage="VIA"`, `Hole` (`platingStatus`), `Features` : `Line`, `Arc`, `Polyline`, `Contour` | les pastilles de chaque broche (position absolue), les vias et leur perçage, les pistes, les zones — une zone qui couvre la carte devient un plan |
| `Bom › BomItem` (`RefDes`, `Characteristics`), `Avl` (`AvlMpn`, `AvlVendor`) | la valeur, `mpn`, `maker`, `lcsc` ; `populate="false"` → non monté |

Non lus, et dit : la sérigraphie, le vernis, la pâte, les couches d'assemblage et de documentation (la plateforme les refait) ; les gouttes
(`geometryUsage="TEARDROP"`) ; les ouvertures des zones (`Cutout` d'un `Contour` : la plateforme recalcule ses plans) ; les fentes
(`SlotCavity`) ; une pastille qu'aucune broche ne réclame ; un deuxième `Step` (un panneau). Un composant sans pastille dessinée dans le
cuivre reçoit les broches de son boîtier (dit). La révision A est lue comme les révisions B et C, et c'est dit.

**Altium** : dans Altium Designer, File » Fabrication Outputs » IPC-2581 Files (ou ODB++ Files) — le chemin du menu est écrit d'après
l'usage. Un projet Altium (`.PrjPcb`, du texte) déposé avec l'export est lu pour **la liste de ses documents** (« DocumentPath= ») ;
déposé seul, l'écran dit ses documents et quoi exporter (registre, `altium-prjpcb`). Le `.PcbDoc` binaire n'est pas lu.

Les fichiers d'essai : la carte « capteur » écrite en IPC-2581 révision C par `tools/ecad_samples_ipc2581.mjs` (fictive, à la structure des
cas publiés : millimètres, largeurs de trait en pouces, la carte en (10, 5), un condensateur dessous retourné, une DEL à 45°, les plans
en contours, la nomenclature et l'AVL) — **lue, elle donne la carte du projet KiCad** ; et un `.PrjPcb` fictif
(`tests/node/pcba_import_ipc2581.test.mjs`).

## 4 quinquies. L'aller-retour avec KiCad

**« KiCad »**, en tête d'une carte du PCBA (`modules/pcba_kicad.js`), écrit son projet en `.zip` (`pcba/kicad_write.js`, d'après la grammaire
publiée — registre `kicad-format` — et les usages de `kicad-usage`) :

| Fichier | Ce qu'il porte |
|---|---|
| `<id>.kicad_pcb` | le contour (rectangle à coins arrondis en arcs, ou polygone), les découpes et les trous ; l'empilage (épaisseur, cuivre, finition, vernis) ; les nets ; un `footprint` par composant, posé au centre de la pièce, ses pastilles là où la plateforme les met, sa zone d'occupation et son corps, référence, valeur, MPN, fabricant, LCSC ; un `segment` par morceau de piste (un arc en `arc`), les vias, les plans et les zones partielles en `zone` ; le cartouche porte la marque |
| `<id>.kicad_pro` | les classes de nets et leurs motifs |
| `Orbit.pretty/*.kicad_mod`, `fp-lib-table` | les empreintes de la carte, dans leur repère (`kicadModText`) — la bibliothèque « Orbit » du projet KiCad |
| `<id>.orbit.json` | **la base de l'aller-retour** : la carte telle qu'elle est partie (`dynamiteorbit/kicad-base@1`), avec les identifiants stables — KiCad laisse ce fichier où il est |

**Chaque élément porte dans KiCad l'uuid de son identifiant stable** (`core/uid.js`) — ou celui que KiCad lui avait donné, quand la carte en
venait (`ext.kicad`) : une empreinte, un segment, une via. Le schéma n'est pas écrit : la carte porte ses nets, et KiCad ouvre la carte seule.

**Le retour** : le dossier rapporté par « Importer une carte… » (avec son `.orbit.json`) est lu **en trois voies** (`pcba/kicad_merge.js`, sur
`merge3` / `threeWay` de `core/uid.js` — un seul moteur de fusion pour tous les allers-retours) : la base, la carte de KiCad, la carte du
projet aujourd'hui. Ce que KiCad peut changer est lu — la place, l'angle et la face d'un composant ; chaque segment, arc et via ; un plan
entier. **Ce que KiCad a changé et qu'Orbit n'a pas touché est repris, marqué « externe:KiCad » et verrouillé** : Placer, Router et la
régénération des blocs n'y touchent plus (`isLocked`). Ce qu'Orbit a changé depuis est gardé. **Ce que les deux ont changé est un conflit :
la version d'Orbit d'office, celle de KiCad si une personne la choisit**, sur la ligne. Un composant ajouté dans KiCad arrive avec son
empreinte ; un composant retiré part avec ses broches. **Les nets viennent d'Orbit** : une netlist changée dans KiCad, un repère renommé, sont
dits, pas repris. Tout s'applique en une étape (Ctrl + Z). Sans le `.orbit.json`, le dossier s'importe comme une nouvelle carte.

**Le retour est un point de l'Historique** (JP, 29 novembre 2026 : « une fois des tune up faits, on le réinjecte comme un nouveau point
d'historique » ; v0.321.0, `pcba/kicad_return.js`) : ce que le produit a et qu'aucun point ne garde est d'abord gardé par un point « Avant le
retour de KiCad » (la règle d'« Avant la fusion ») ; le retour s'applique en une étape, avec l'entrée de mémoire signée « Orbit » (moment
`kicad` de `AUTO_EVENTS`) ; puis un point « Retour de KiCad » (genre `ecad`, « Retour d'un outil du métier ») se pose, sa note dit le fichier,
ce qui a été repris, ce qui a été gardé, les conflits et le choix fait. Un retour n'est pas une réponse d'IA : il ne va pas au journal des
réponses d'IA, et « Revenir à avant » ne le défait pas — Ctrl + Z, ou un retour au point d'avant dans l'Historique.

**Le critère du programme** (`tests/node/pcba_kicad_roundtrip.test.mjs`) : une carte écrite puis relue revient la même (pastilles, nets,
composants, pistes, vias, plans, zones, contour, trous) ; retouchée « dans KiCad » — sur le texte que KiCad écrirait : une empreinte déplacée,
un segment glissé (son uuid gardé), un segment effacé, un autre ajouté —, pendant qu'Orbit déplaçait un autre composant, elle revient avec
les deux, **et la piste et la position changées dans KiCad survivent au Router (tout effacer) et au Placer**. Un fichier enregistré par KiCad
lui-même n'a pas encore été relu : à faire sur la première carte réelle (registre, `kicad-usage`).

**Pour Altium** : le projet KiCad écrit ici est la voie d'aller-retour (l'assistant d'import d'Altium Designer lit les projets KiCad —
d'après l'usage, à vérifier) ; le dossier de fabrication de la plateforme (Gerber X2, IPC-D-356, placement, nomenclature) et le STEP de la
carte (son jumeau mécanique) partent comme avant. Un écrivain IPC-2581 n'est pas fait ; le retour d'Altium se relit par son IPC-2581 ou son
ODB++, comme une nouvelle carte.

## 5. Formats refusés, et quoi faire

| Fichier | Pourquoi | Quoi faire |
|---|---|---|
| `.PcbDoc`, `.SchDoc` (Altium) | format binaire non publié | exporter en IPC-2581 (File » Fabrication Outputs » IPC-2581 Files : lu depuis v0.314.0) ou en ODB++ (lu depuis v0.302.0) |
| un `.PrjPcb` seul (Altium) | un projet ne porte pas la carte | ses documents sont dits ; exporter la carte en IPC-2581 ou ODB++ et la déposer avec lui |
| `.brd` (Eagle, Fusion) | — | l'ouvrir dans KiCad (Fichier » Importer » Projet non-KiCad), enregistrer, déposer le `.kicad_pcb` |
| `.pro` (KiCad 4 et avant) | ancien format | l'ouvrir dans KiCad 8 ou 9 et l'enregistrer |
| un `.kicad_sch` seul | un schéma ne porte pas de carte | ajouter le `.kicad_pcb`, ou tout le dossier en `.zip` |

## 6. Les fichiers d'essai

Petits, **fictifs**, écrits par `node tools/ecad_samples.mjs` d'après la syntaxe publiée, dans `tests/fixtures/ecad/` ; un essai tient
que les fichiers sur le disque sont ceux que l'outil écrit. « capteur » : 40 × 30 mm, quatre couches, coins arrondis, une découpe et un
trou dans le contour, un connecteur tourné de 180°, deux résistances (0°, 90°), un condensateur **dessous** à 180°, un capteur à huit
broches nommées, une DEL à 45°, un trou de fixation (pastille non métallisée sans numéro), une mire, un logo sans pastille, des pistes
dessus et dessous dont un **arc**, trois vias, deux zones pleines (GND, +3V3) et une zone partielle. Les positions attendues des pastilles
sont calculées **à la main** dans l'essai (`tests/node/pcba_import_kicad.test.mjs`). **Rien n'a encore été ouvert dans KiCad** : la
première vérification sur un fichier écrit par KiCad reste à faire (registre, `kicad-usage`).

Le skill `pcba-layout` porte les règles de l'échange avec les outils ECAD (section « Exchange with other ECAD tools », PCL-110 à PCL-117).
