# Le bois

> JP, 9 décembre 2026 : « des racks ou des boîtes de rangement pour des ustensiles, des assemblages / outils en bois coupés / percés… pour
> les jeunes aussi… des projets de fin d'année en science… des étudiants en lutherie… des gabarits, design simple avant de crafter à la
> main en détail » ; puis « tu peux mettre des matériaux de base disponibles en quincaillerie, on peut aussi mettre la quincaillerie de base
> (clous, vis, inserts, pentures, etc.) pour aider les bricoleurs à se faire une liste d'achat ».

Le bois est le premier procédé du bricolage (voir « Le virage vers le bricolage » dans `CLAUDE.md`). Ce document dit ce que l'outil sait
du bois, d'où il le tient, et ce qu'il ne promet pas. Il grandit à chaque étape publiée.

## 1. Le procédé et ses matières (v0.355.0)

**Le procédé** `woodworking` — « Woodworking (saw, drill, router) » : débiter à la scie (le trait de scie compté), percer, défoncer
(`cad/materials.js` `PROCESSES`, `cad/shop.js`, `cad/process_plan.js`, `cad/order.js`). La nature « Woodworking » range ces pièces dans
l'Atelier (`core/shop_levels.js`). L'atelier virtuel ne les joue pas (`core/fab_path.js`) : une pièce de bois se lit dans sa liste de
débit et sa notice de montage (étapes 4 et 6).

**Le laser** : le contreplaqué de bouleau et le MDF se découpent aussi au laser CO2 (procédé `laser_cut`, famille « wood » de
`cad/special_processes.js` : 1 à 6 mm, trait d'environ 0,2 mm — d'usage, non lu).

**Les matières** (`cad/wood.js`), `cls: "wood"` :

| Matière | Id | Genre | G12 | E (GPa) | MOR (MPa) | Retrait T / R (%) | C_T (par %) | Page (chap. 5) |
|---|---|---|---|---|---|---|---|---|
| Eastern white pine | WOOD-PINE-EW | résineux | 0,35 | 8,5 | 59 | 6,1 / 2,1 | 0,00212 | 5–7 |
| Black spruce (SPF) | WOOD-SPRUCE-B | résineux | 0,42 | 11,1 | 74 | 6,8 / 4,1 | 0,00237 | 5–8 |
| Douglas-fir (coast) | WOOD-DFIR | résineux | 0,48 | 13,4 | 85 | 7,6 / 4,8 | 0,00267 | 5–7 |
| American basswood | WOOD-BASSWOOD | feuillu | 0,37 | 10,1 | 60 | 9,3 / 6,6 | 0,00330 | 5–4 |
| Black cherry | WOOD-CHERRY | feuillu | 0,50 | 10,3 | 85 | 7,1 / 3,7 | 0,00248 | 5–4 |
| Sugar maple | WOOD-MAPLE-S | feuillu | 0,63 | 12,6 | 109 | 9,9 / 4,8 | 0,00353 | 5–5 |
| Northern red oak | WOOD-OAK-NR | feuillu | 0,63 | 12,5 | 99 | 8,6 / 4,0 | 0,00304 | 5–5 |
| Yellow birch | WOOD-BIRCH-Y | feuillu | 0,62 | 13,9 | 114 | 9,5 / 7,3 | 0,00338 | 5–4 |
| White ash | WOOD-ASH-W | feuillu | 0,60 | 12,0 | 106 | 7,8 / 4,9 | 0,00274 | 5–4 |

Et trois panneaux, **d'usage** (le chapitre des composites lu ne donne aucun nombre) : contreplaqué de bouleau (`PLY-BIRCH`, laser),
contreplaqué de résineux (`PLY-SOFTWOOD`), MDF (`MDF`, laser), chacun avec ses épaisseurs vendues d'usage.

**D'où viennent les nombres.** *Wood Handbook — Wood as an Engineering Material*, USDA Forest Products Laboratory, FPL-GTR-282 (2021),
**lu** sur les PDF des chapitres (site de recherche du Forest Service, Treesearch ; le site du FPL répondait 502 le 9 décembre 2026) :

- chap. 5 (Treesearch 62244) — Table 5–3a, bois sans défaut à 12 % d'humidité : G12, MOR, E, compression et cisaillement parallèles au
  fil, dureté latérale ; Table 5–2, coefficients de Poisson µLR (p. 5–3 ; le pin blanc prend celui du pin blanc de l'Ouest, l'épinette
  noire celui de l'épinette de Sitka : la table n'a pas les leurs, et c'est dit) ;
- chap. 4 (62243) — Table 4–3, retrait vert → anhydre (p. 4–9) ; Éq. 4–9 (p. 4–10) ; Table 4–6a, la masse volumique ρ12 = G12 × 1,12
  (p. 4–13) ; Table 4–7, conductivité (p. 4–15 et 4–16) ; Table 4–8, chaleur massique (p. 4–17) ; la dilatation thermique le long du fil,
  3,1 à 4,5 µm/m·K (p. 4–17) ;
- chap. 13 (62261) — Table 13–2, humidité recommandée à la pose : 8 % en moyenne à l'intérieur, 6 à 10 % pour une pièce seule (p. 13–5) ;
  Éq. 13–3, ΔD = D · C · (MF − MI), et Table 13–5, les coefficients C_R et C_T entre 6 et 14 % (p. 13–16, 13–17) ;
- chap. 8 (62253) — vis à bois : avant-trou ≈ 70 % du diamètre à fond de filet dans un résineux, ≈ 90 % dans un feuillu ; pénétration
  ≥ 7 × d ; distance au bout ≥ l'épaisseur de la pièce traversée, au bord ≥ sa moitié ; bois de bout ≈ 75 % ; panneau de fibres, chant
  contre face par l'Éq. 8–12 (K 44,3 contre 57,3) (p. 8–11, 8–12) ;
- chap. 6 (62245) — Table 6–6, les dimensions du bois d'œuvre (pour l'étape 3).

**Ce qui n'est pas lu, et le dit** : le diamètre à fond de filet d'une vis à bois (pris à 0,65 × d) ; les panneaux ; le rayon d'une
fraise (R3), le trait de scie (3,2 mm), le trait de laser (0,2 mm) ; une pièce « à fibres courtes » au-delà de 2 fois (registre
`wood-usage`).

**Le bois est orthotrope.** E et la résistance des tables valent **le long du fil**, pour du bois **sans défaut** ; en travers il est dix
à vingt fois plus souple, et une vraie planche (nœuds, gerces, fil tranché) est plus faible. Les propriétés de `analysis/physics/props.js`
le disent (`orthotropic: true`, `Rm` = MOR, aucune limite élastique) ; un calcul qui lit un seul E lit le fil.

**Le fil d'une pièce** : `grain: "x" | "y" | "z"`, l'axe des fibres dans le repère de la pièce (convention « Fil du bois » de
`core/format_ref.js`, `docs/FORMAT.md`). Dans le studio Pièces, la section **Bois** de la fiche le choisit, dit le mouvement en
travers du fil entre 6 et 10 % (`seasonalMove`), le retrait, et les trous d'une vis à bois de 3 à 5 mm (`screwHoles`).

**La DFx** (`analysis/dfx_rules_wood.js`) :

| Règle | Ce qu'elle vérifie | Source |
|---|---|---|
| WD-01 | le fil déclaré (bois massif, contreplaqué) — correctif : le long de la grande dimension | langage de pièce |
| WD-02 | pas de pièce « à fibres courtes » (plus de 2 fois en travers du fil) | usage |
| WD-03 | le mouvement en travers du fil, 6 → 10 % ; au-delà de 1 mm, rien de rigide en travers | chap. 13 (lu) |
| WD-04 | l'angle rentrant d'une poche au rayon d'une fraise (R3) — correctif | usage |
| WD-05 | une vis loin du bout (≥ l'épaisseur) et du bord (≥ sa moitié) | chap. 8 (lu) |
| WD-06 | une vis dans le bois de bout ou le chant d'un MDF tient moins | chap. 8 (lu) |
| WD-07 | un panneau dans une épaisseur vendue | usage |
| WD-08 | l'avant-trou d'une vis à bois (documenté, vérifié quand la vis sera un assemblage) | chap. 8 (lu) |

**Le skill** « woodworking » (`skills/data/woodworking.js`, `skills/fr/woodworking.js`, `.claude/skills/orbit-woodworking/`) : douze
règles, chaque MUST tenu par une vérification de l'outil ou disant pourquoi pas (l'humidité se mesure à l'atelier ; l'avant-trou attend la
vis comme assemblage ; l'usage d'une pièce n'est pas dans sa géométrie).

## 2. Les assemblages du bois (v0.359.0)

Quatre assemblages, chacun **une interface** de l'outil (`web/js/cad/interfaces_wood.js`, réunies dans `INTERFACE_TYPES`) : une seule
définition donne les trous ou les entailles de chaque côté, l'accouplement et la quincaillerie de la nomenclature. L'usage suivi : les
assemblages qu'un livre de menuiserie nomme.

| Interface | Côté A | Côté B | Nomenclature | Source |
|---|---|---|---|---|
| `wood_screw` — Wood screw joint | trou de passage d + 0,5 mm (d'usage), fraisure Ø 2d pour une tête fraisée | avant-trou d'après le bois de B : 70 % du fond de filet (résineux), 90 % (feuillu), 85 % (panneau, d'usage) ; profondeur 7 × d | vis à bois, la longueur vendue suivante (pièce traversée + 7 × d) | Wood Handbook chap. 8, p. 8–11 (lu) |
| `nail` — Nailed joint (v0.377.0) | aucun trou dessiné (d'usage : un avant-trou de 3/4 du Ø du clou dans un bois dur) | aucun | clou commun ou à boîte, le plus court vendu ≥ 3 × l'épaisseur de A | Tables 8–1 et 8–2 (lues) ; la règle des 3 ×, d'usage |
| `dowel` — Dowel joint | trou borgne du tourillon, ½ longueur + 1 mm | le même | tourillons, colle PVA | usage |
| `finger_joint` — Finger joint (box joint) | le bout qui se voit : les entailles impaires | la face qui le reçoit : les entailles paires | colle PVA | usage |
| `dado` — Dado, groove or rabbet | la planche qui entre (rien n'est coupé) | la rainure, t + jeu × profondeur | colle PVA | usage |

**Un assemblage d'angle** ne se rencontre pas face à face aux faces que l'on voit : le repère du côté A est déplacé **dans** la pièce de
l'épaisseur de B (`shift` d'un type d'interface, lu par `compileInterface`), pour que les deux repères se rencontrent où les pièces se
touchent — le bout d'une tablette au fond de sa rainure, le bout d'une planche contre la face intérieure de l'autre. Vérifié dans le noyau
(`tests/node/wood_joints.test.mjs`) : les doigts de A remplissent exactement les entailles de B (6 × 100 × 6 mm³ de coin, aucun volume
commun), la tablette s'assied à 6 mm dans sa rainure, les vis et les tourillons s'accouplent par leur clé.

**L'avant-trou suit le bois** de la pièce qui tient la pointe (`build.js` donne `opts.kind` d'après sa matière) ; **WD-08** dit un
avant-trou fait pour un autre bois (correctif d'un clic) et une pointe qui n'a pas 7 × d de bois. Les entailles d'un joint à doigts et
d'une rainure ne demandent pas le rayon d'une fraise (WD-04) : leurs angles sont ceux du joint. La colle à bois (PVA) entre dans les colles
(`ADHESIVES.pva`, d'usage : sur le bois, c'est le bois qui cède d'abord). Chaque assemblage tient la rotation (`matePass`) et ne se lit pas
dans un STEP (`STEP_READ`). La fiche d'une pièce de bois a ses quatre boutons (« Assemblages du bois »).

**Ce qui n'est pas fait** : une entaille à mi-bois (half-lap), un tenon et sa mortaise, une queue d'aronde ; la résistance d'un
assemblage collé ; une rainure arrêtée dessinée avec le rayon de la fraise à ses bouts.

## 3. Ce qu'on trouve en quincaillerie (v0.362.0)

**Le bois d'œuvre** (`web/js/cad/wood_stock.js`) : un nom vendu (« 2 × 4 ») donne sa dimension réelle, sèche — un 2 × 4 fait 38 × 89 mm,
un 1 × 6 fait 19 × 140 mm, un 4 × 4 fait 89 × 89 mm (*Wood Handbook*, Table 6–6, p. 6–11, lue : la norme américaine PS 20, que le tableau
cite ; PS 20 elle-même n'est pas lue). Le bois canadien (règles de la NLGA, CSA O141) se vend aux mêmes dimensions dans les quincailleries
du Québec : **d'usage**, ni CSA O141 ni les règles de la NLGA n'ont été lues. Les longueurs vendues (planches de 6 à 12 pi, bois de
charpente de 8 à 16 pi), les feuilles (4 × 8 pi = 1 220 × 2 440 mm, demi et quart de feuille), les goujons de 36 po, les bouteilles de
colle sont d'usage ; le bois franc raboté deux faces vient de la Table 6–4, p. 6–6 (un 4/4 fait 21 mm). `lumber`, `lengthsSold`,
`lumberFor` (la plus petite pièce vendue qui tient une section, et ce qu'il faut refendre), `lengthFor`.

**La forme de brut « Bois d'œuvre »** (`lumber` de `cad/stock.js`) : une pièce taillée dans un 2 × 4 dit ce qu'on achète — « 2 × 4 (38 ×
89 mm réels), tronçonné à 600 mm dans une longueur de 8 pi » ; une section hors série dit qu'elle se refend, une longueur au-delà de 16 pi
qu'elle s'aboute. Un panneau de bois (`sheet`) se vend dans les épaisseurs de son panneau (contreplaqué de bouleau : 3, 4, 6, 9, 12, 15,
18 mm), et s'appelle « Panneau ». Le bois se tronçonne : aucune surépaisseur d'usinage.

**La quincaillerie du bois** (`web/js/cad/mech_parts_wood.js`, groupe « Wood hardware » de Bibliothèque › Mécanique du commerce), faite par
l'outil comme toute pièce du commerce, chaque famille avec le niveau de lecture de ses cotes :

| Famille | Cotes | D'où |
|---|---|---|
| Clou commun (6d à 60d) | longueur, diamètre | Table 8–1, p. 8–2, **lue** ; tête et pointe d'usage |
| Clou à boîte (3d à 20d) | longueur, diamètre | Table 8–2, p. 8–2, **lue** |
| Vis à bois au numéro (n° 6 à 14), tête plate, empreinte carrée | tige | Table 8–9, p. 8–12, **lue** ; tête, empreinte et longueurs d'usage ; ASME B18.6.1 non lue |
| Vis à bois métrique (Ø 3 à 6) | toutes | d'usage — le numéro de la vis de l'assemblage « vis à bois » (`WOODSCREW-4x40`) |
| Insert fileté pour le bois (M4 à M8) | toutes | d'usage, trou de pose compris |
| Penture (2 à 3 ½ po) | toutes | d'usage ; la fraisure des trous n'est pas dessinée |
| Équerre d'angle (1 à 3 po) | toutes | d'usage |
| Taquet de tablette (5 mm, ¼ po) | toutes | d'usage |
| Tourillon cannelé (Ø 6 à 12) | toutes | d'usage — le numéro des tourillons de l'assemblage (`DOWEL-8x40`) ; les cannelures ne sont pas dessinées |
| Attache de plateau en 8 (v0.384.0) | toutes | d'usage ; un anneau dans une creusure de la traverse (foret à façonner Ø 19), l'autre sous le plateau : elle pivote, le plateau bouge en travers du fil ; paquet de 8 |
| Attache de plateau en Z (v0.384.0) | toutes | d'usage ; la patte basse glisse dans un trait de scie de la traverse ; paquet de 8 |
| Équerre d'angle de table, 3 et 4 po (v0.384.0) | toutes | d'usage ; ses pattes à 45° dans un trait de scie de chaque traverse ; paquet de 4 ; la vis à double filet de sa taille au milieu |
| Vis à double filet (M6 à M10) (v0.384.0) | toutes | d'usage ; filet bois d'un côté, métrique de l'autre, non dessinés ; paquet de 10 |

**Ce qui l'accompagne** (v0.393.0) : une pièce achetée dit les vis que sa pose demande (`comes` de sa famille : l'attache en 8, deux vis Ø 4 × 16 ;
l'attache en Z, une ; l'équerre de table, quatre Ø 4 × 20 ; une penture ou une équerre, deux par trou d'une aile) — des vis de la Quincaillerie,
comptées par `hardwareToBuy` sur la même ligne que celles des assemblages (la liste d'achat et le Coût), et dans la notice (« pour poser … »).
D'usage, vendues à part : quand la boîte les fournit, on les raye (`comesOf` de `core/wood_lists.js`).

Chaque taille se construit dans le noyau (`tests/node/mech_parts.test.mjs`) ; **Bibliothèque › « Bois du magasin »** (`modules/wood_store.js`)
montre le bois d'œuvre, les panneaux, le bois franc, les goujons et la colle, chacun « lu » ou « d'usage ». Aucun magasin, aucune marque,
aucun prix.

**Ce qui n'est pas fait** : le bois d'œuvre traité, les moulures, le contreplaqué de pin en pouces (15/32 po…) au-delà de ses quatre
épaisseurs ; les clous de finition, les agrafes, les vis à terrasse ; une vis qui choisit seule sa longueur dans la Bibliothèque (l'assemblage
« vis à bois » le fait déjà).

## 4. La liste de débit et la liste d'achat (v0.365.0)

L'écran **« Liste d'achat »** (`#/buy/<asm:ID | part:ID>`, `modules/wood_buy.js`), ouvert depuis « Fabriquer » d'une pièce de bois et depuis
« Bois du magasin » de la Quincaillerie, lit un produit — un assemblage ou une pièce — et écrit deux listes (`core/wood_lists.js`, pur) :

- **la liste de débit** (cut list) : chaque pièce de bois, combien, son épaisseur, sa largeur et sa longueur réelles (son brut `lumber` le long
  de son axe, sinon la pièce construite), son fil (la longueur se prend le long du fil quand la pièce le dit ; sinon la plus grande cote, et le
  guide le dit), et ce dans quoi elle se coupe — le bois vendu qui la tient (`lumberFor`) ou le panneau et son épaisseur (« épaisseur non
  vendue » le dit) ; une pièce imprimée ou achetée n'y est pas ;
- **la liste d'achat** (shopping list) : le bois d'œuvre rangé dans des longueurs de **8 pi d'abord** (la plus vendue ; plus long seulement
  pour une pièce plus longue), le plus long d'abord, un **trait de scie de 3,2 mm** après chaque pièce, puis chaque planche ramenée à la
  longueur vendue la plus courte qui la tient — la chute dite ; les panneaux rangés en bandes en travers d'une feuille de 4 × 8 pi, **le fil
  d'une pièce qui le dit gardé le long de la feuille**, la dernière feuille ramenée à une demi-feuille ou un quart quand elle y tient —
  chaque feuille dessinée, sa chute en % ; une pièce découpée au laser compte 0,2 mm de trait ; **la quincaillerie** des assemblages du
  bois (`hardware` de l'assemblage) et des pièces de la Quincaillerie (`library.mech` d'une famille `wood`), en **paquets d'usage**
  (`PACKS` : 100 vis ou clous, 50 tourillons…) et la colle en bouteilles ; **N exemplaires** multiplient tout.

**Un prix seulement tapé** : chaque ligne a son champ, le coût et le total suivent ; une ligne sans prix est dite. Exemplaires et prix sont
gardés dans `project.woodBuy` (ils voyagent avec le produit, `EXCHANGE_KEYS`), une étape annulable chaque fois. Aucun magasin, aucun prix de
magasin, aucune marque. **Ce qui sort** : la liste de débit et la liste d'achat en CSV, les deux en Word et en PDF au gabarit des documents
(`core/wood_lists_doc.js`).

**Ce que la liste ne promet pas** : le rangement est une heuristique d'usage — une bonne liste, pas l'optimum, et c'est écrit sur la liste ;
les bouts d'usine ne sont pas recoupés ; les longueurs, feuilles et paquets sont d'usage, ce que le magasin vend fait foi. **Pas fait** : une
pièce de bois massif coupée dans une planche plus large qu'elle (deux pièces côte à côte dans un 1 × 12) ; le sens d'une pièce de MDF tournée
pour mieux ranger est permis, celui d'un contreplaqué qui ne dit pas son fil aussi (« libre ») ; la quincaillerie d'un assemblage collé seul
(colle) sans joint d'interface n'est pas comptée.

## 7. Deux exemples du Bricoleur (v0.366.0)

Sur l'accueil du Bricoleur, dans « Bois et découpe laser » (`web/js/demo/demo_wood_examples.js`, posés par `placeMakerExample`, retirés d'un coup
par `dropExampleKey`) :

- **la boîte à ustensiles** (`BRC-BOITE`) — 240 × 160 × 60 mm, un plateau de tiroir : cinq panneaux de contreplaqué de bouleau 6 mm découpés au
  laser ; les parois avant et arrière portent les doigts (côté A de l'assemblage `finger_joint`), les côtés les reçoivent (côté B) ; les parois
  posées sur le fond par un appui plan, collées. Montée par le solveur, cinq joints sains, **aucun volume commun** entre deux panneaux ; aucun
  avertissement DFx ; sa liste d'achat : un quart de feuille de 6 mm et une bouteille de colle à bois ;
- **le support de téléphone** (`BRC-SUPPORT-TEL`) — un bloc de 2 × 4 de pin (38 × 89 mm réels) tronçonné à 100 mm, une fente de 12 mm sciée
  en travers, **fait en 50 exemplaires** (`intent.quantity`, que la liste d'achat d'une pièce seule multiplie) : 23 blocs par longueur de
  8 pi, trait de scie compris — **trois longueurs de 8 pi** ; aucun avertissement DFx (le mouvement du pin en travers, 0,75 mm, est dit en info).

Chacun s'ouvre sur sa **liste d'achat** ; l'anglais de leurs dessins est fourni (`WORDS_WOOD`). Les deux sont fictifs ; les nombres sont
d'usage, et la fente se mesure sur le vrai téléphone. Essai : `tests/node/wood_examples.test.mjs`. **Pas fait** : le patron 1:1 et la notice
de la boîte (étapes 5 et 6).

**L'organisateur de grand tiroir** (v0.367.0 ; JP, 10 décembre 2026 : « un format de boîte pour un grand tiroir à ustensiles d'une cuisine
moderne avec des séparateurs faciles à faire (amovibles, déplaçables un peu en largeur) de gros ustensiles communs ») — `BRC-TIROIR`,
`web/js/demo/demo_wood_drawer.js` : 500 × 450 × 86 mm hors tout (l'intérieur d'un tiroir d'un caisson de 600 mm, d'usage : à mesurer sur le
sien) ; contreplaqué de bouleau 12 mm, fond de 6 mm, fait à la scie et à la perceuse ; **vissé, sans colle** — douze vis Ø4 × 35 sous le fond,
huit Ø4 × 45 dans les bouts des parois (assemblage `wood_screw`) : il se démonte. La paroi avant et l'arrière sont **la même pièce** : quinze
rainures de 7 mm, profondes de 4 mm, tous les 25 mm depuis le milieu, ouvertes en haut. Un séparateur de 6 mm (60 mm de haut, plus bas que les
parois pour la main) se pose sur le fond, ses bouts dans une rainure de chaque paroi, avec 1 mm de jeu : on le soulève et on le pose dans une
autre rainure — **déplacé de 25 mm en 25 mm**, et un quatrième trouve sa place. Trois séparateurs font quatre allées de 110 à 119 mm (spatules,
cuillères de bois, louches, fouets couchés de l'avant vers l'arrière). Monté par le solveur, onze joints sains, aucun volume commun, aucun
avertissement DFx, 2,4 kg ; sa liste d'achat : une demi-feuille de 6 mm, un quart de feuille de 12 mm, 12 + 8 vis. Essai :
`tests/node/wood_drawer.test.mjs`. **Pas vérifié** : la tenue d'une vis dans le chant d'un contreplaqué (l'outil dit l'avant-trou, pas
l'arrachement) ; la largeur d'une rainure faite à la main sur un contreplaqué dont l'épaisseur réelle varie.

## Ce que le bois ne promet pas

Hors du bricolage, et dit (WOOD-12) : une pièce de bois qui transmet un mouvement dans un mécanisme, qui porte le secteur (120 V), ou qui
tient la sécurité d'une personne (échelle, siège, jouet d'enfant, charge au-dessus de la tête). L'outil ne vérifie que ce qu'il lit de la
pièce.

## 6. La notice de montage illustrée (v0.368.0)

JP, 9 décembre 2026 : « la notice de montage illustrée, une étape par image, comme celle d'un meuble en kit » ; par menu, le 10 décembre :
« Étape 6 : notice illustrée ». L'usage suivi : la notice d'un meuble en kit — ce qu'il vous faut d'abord, puis une étape numérotée par
image, les pièces nouvelles montrées pendant qu'elles arrivent, le reste déjà en place. Aucune marque de magasin ni de meuble.

- **Où** : sous la liste d'achat d'un assemblage (`#/buy/asm:<id>`), la section « Notice de montage » — les étapes à lire, et
  « Notice (PDF) », « Notice (Word) » (`modules/assembly_notice_ui.js`).
- **Ce qui la fait** (`web/js/core/assembly_notice.js`, pur) : **l'ordre est celui où le solveur pose les pièces** — la pièce de base, puis
  chaque accouplement qui tient à ce qui est déjà posé, dans l'ordre des accouplements de l'assemblage (`placingOrder`) ; une pièce qui ne
  tient à rien est dite, jamais posée au hasard. **Une étape regroupe les accouplements qui se suivent et font la même chose** (le même genre
  d'assemblage, la même pièce posée sur la même pièce) ; **sa quincaillerie est celle de ses accouplements** (`hardware` de
  `core/assembly_logic.js`) — leur somme est celle de l'assemblage, un essai le tient ; **les trous d'une vis à bois** (passage, fraisure,
  avant-trou et sa profondeur) viennent de `screwHoles` (Wood Handbook, chap. 8, lu) ; la colle là où l'assemblage est collé ; les outils
  d'après les assemblages (`NOTICE_JOINTS`).
- **Les images** : prises hors de l'écran, comme celles du rapport — le produit monté en couverture, puis une par étape, cadrées comme le
  produit fini ; ce qui est déjà posé dans son apparence, **les pièces nouvelles en orange, soulevées dans le sens où elles arrivent**, un trait
  tireté jusqu'à leur place. Une étape par page, au gabarit des documents.
- **Ce que la notice ne dit pas, et le dit** : le temps de séchage d'une colle, le couple de serrage, ce qui n'est pas un accouplement du
  modèle ; un autre ordre peut être plus commode à la main.
- **Les exemples** : l'organisateur de tiroir en quatre étapes (les parois sur le fond, les côtés sur le fond, les côtés vissés dans les bouts
  des parois, les trois séparateurs) ; la boîte à ustensiles en cinq. Essai : `tests/node/assembly_notice.test.mjs`. **Pas vérifié** :
  l'impression sur une vraie imprimante, Firefox et Safari, une personne qui monte un produit avec la notice seule.

## 8. Les vis à bois posées d'un clic (v0.373.0)

JP, 10 décembre 2026 : « Can I add screws or bolt or nails onscreen easily right now or not? » ; par menu : « Les deux, dans cet ordre ».
L'usage suivi : la commande « Poser les vis » qui existait pour un motif de vis (Smart Fasteners de SolidWorks, Content Center d'Inventor).

- **Où** : la fiche d'un joint « Wood screw » (Assemblage › Mates) — « Poser les vis », puis « Retirer les vis ». Une étape annulable chacune.
- **Ce que cela fait** (`screwPlan`, `applyScrews` de `web/js/core/mech_place.js`, le même chemin que les vis à métaux) : la vis que le joint
  compte déjà — Ø et longueur (épaisseur traversée + 7 × d, la longueur vendue suivante) — devient la **vis à bois fraisée de la Quincaillerie**
  (`woodScrew` de `cad/mech_parts_wood.js`), **au même numéro** (`WOODSCREW-4x35`) ; une dans chaque avant-trou, **sa tête affleurante dans sa
  fraisure**, tenue par deux mates géométriques (sa tige Concentric avec le trou de passage, le dessus de sa tête Coincident avec la face) ;
  elle tourne sur son axe, rien d'autre.
- **Comptée une fois** : le joint est marqué `placed` — la nomenclature compte les vis comme pièces achetées, plus comme quincaillerie du joint ;
  la liste d'achat les range au même numéro (un joint posé et un joint qui ne l'est pas s'additionnent) ; **la notice de montage** les remet
  dans l'étape de leur joint (`unplaced` de `core/assembly_notice.js`) : ni pièce à couper, ni pièce flottante.
- **Ce qui ne se pose pas, et le dit** : une tête cylindrique (`head: "pan"`) — la Quincaillerie n'a que la tête fraisée ; un tourillon, une
  rainure, des doigts n'ont pas de vis.
- **Ailleurs qu'un joint** (v0.374.0) : « Fixation » dans les outils de la vue pose une vis à bois, un clou ou un boulon là où l'on touche un
  trou ou une face — voir [PIECES_DU_COMMERCE.md](PIECES_DU_COMMERCE.md) (« Poser une fixation en touchant un trou »). Un clou se pose ainsi :
  il n'y a pas d'assemblage cloué.
- Essai : `tests/node/wood_screws_place.test.mjs` — les vingt vis de l'organisateur de tiroir, construites par le noyau, résolues, rien dans la
  pièce qu'elles traversent. **Pas vérifié** : le filet (non dessiné) ; la vis dans le chant d'un contreplaqué (l'arrachement).

## 9. L'assemblage cloué (v0.377.0)

JP, 10 décembre 2026 : « Can I add screws or bolt or nails onscreen easily right now or not? » — la suite : un assemblage cloué.

- **L'interface `nail`** (`cad/interfaces_wood.js`) : A = la pièce que le clou traverse, B = celle qui tient la pointe. **Aucun trou n'est
  dessiné** : dans un résineux, on cloue sans percer ; dans un bois dur ou près d'un bout, un avant-trou d'environ 3/4 du diamètre du clou
  évite de fendre — **d'usage**, dit sur la fiche du joint et dans la notice. Le motif comme celui d'un motif de vis ; `kind` : `common`
  (d'office) ou `box` (plus mince, fend moins).
- **Le clou** (`nailFor`) : le plus court vendu qui fait **au moins 3 × l'épaisseur traversée** (environ deux tiers du clou dans la pièce
  qui tient la pointe) — une règle **d'usage**, non lue dans le *Wood Handbook* ; ses cotes (longueur, diamètre) sont celles des Tables 8–1
  et 8–2, lues. Son numéro est celui de la pièce de la Quincaillerie (`NAIL-COMMON-8d`).
- **« Poser les clous »** sur la fiche du joint (le même chemin que « Poser les vis », `core/mech_place.js`) : un clou à chaque point, **la
  tête sur la face** de la pièce traversée, **tenu par un seul Coincident** — sans trou, il peut encore glisser sur la face, et c'est dit ;
  « Retirer les clous ». La nomenclature et la liste d'achat le comptent une fois ; la notice dit **« Clouer »** (marteau, chasse-clou).
- Où : la fiche Bois d'une pièce (« Clous »), la vue du joint (`core/mate_view_wood.js`). Essai : `tests/node/nail_joint.test.mjs`. **Pas
  vérifié** : la tenue d'un clou (l'arrachement, la Table 8–4 n'est pas lue) ; un clou en biais (en « toe-nail »).

## 10. La finition du bois (v0.382.0)

JP, 12 décembre 2026 : « Tu peux faire le décompte des matériaux dans l'outil et faire une analyse de prix dans la page DFX ? » — la première étape :
une finition que l'outil compte. Une pièce de bois dit sa finition dans `woodFinish` (`web/js/cad/wood_finish.js`) :

| Champ | Ce qu'il dit |
|---|---|
| `kind` | `paint` (Paint, peinture — un apprêt dessous, compté à part) · `stain` (Stain, teinture — elle ne protège pas) · `clear` (Clear coat, vernis) · `oil` (Oil finish, huile) |
| `color` | un **nom** de couleur (« noir », « crème »), jamais une marque ni la référence d'un fabricant |
| `coats` | 1 à 6, la valeur d'usage du genre d'office |
| `faces` | `all` (toutes les faces : la surface de la pièce construite, lue par le noyau) · `show` (la face vue et ses chants) · `top` (la grande face seule) — ces deux-là lues sur l'enveloppe |

**Ce qui est d'usage, et dit** : le rendement par couche (peinture 9 m²/L, teinture 10, vernis 11, huile 12), la perte de 10 %, les contenants
(236 mL à 3,78 L) — non lus ; l'étiquette du contenant fait foi. Le papier abrasif, les pinceaux et les rouleaux ne sont pas comptés.

Elle va **sur le dessin** (la note « Finish » et le cartouche, en anglais : « paint, black, 2 coats, all faces, over primer »), **dans la gamme**
(une phase « Finition » à l'atelier, pas chez un sous-traitant), **dans la liste d'achat** (le rayon « Peinture et finition » : une ligne par genre
et par couleur, les litres et le contenant, un prix tapé), **dans la notice** (une dernière étape « Finir », les pièces finies en couleur) et
**au guide** (une peinture ou une teinture sans couleur). Elle se choisit dans la section « Bois » de la fiche d'une pièce : une tuile par genre,
son pictogramme et sa couleur. `finish`, le texte libre, reste lu quand une pièce n'a pas de finition structurée.

**En couches** (v0.392.0) : `woodFinish` est une couche (un objet, comme avant) ou une **liste de couches**, la première posée d'abord — une
peinture puis un vernis, une teinture puis un vernis (`finishLayers`, `finishValue` : une couche s'écrit toujours en objet, un ancien fichier
se relit tel quel). Chaque couche a sa surface, ses litres et sa ligne dans la liste d'achat ; l'apprêt va sous une peinture posée sur le bois nu
(une fois) ; le dessin, la gamme et la notice disent les couches dans l'ordre (« … ; puis … ») ; la DFE compte chacune (`finishLines` de
`core/lca_wood.js`) ; une teinture sous un vernis n'est plus dite « sans protection ». Dans la fiche : « + Une couche par-dessus ».

## 11. Le bois franc au pied-planche, le panneau collé (v0.383.0)

Un bois franc (une essence `hardwood` de `cad/wood.js` : érable, chêne, cerisier, frêne, bouleau jaune, tilleul) ne se vend pas comme le bois
de charpente : il se vend **brut, par quarts de pouce** (4/4, 5/4, 8/4…), en largeurs et longueurs variables, et se compte en **pieds-planche**
(« pmp », board foot : 1 po × 12 po × 1 pi = 144 po³, sur le brut — la définition de l'unité). `web/js/core/wood_hardwood.js` :

- **L'épaisseur** : le plus mince quart qui, raboté deux faces, donne l'épaisseur finie (*Wood Handbook*, Table 6–4, lue : un 6/4 brut de 38 mm
  fait 33 mm) ; plus épais que le 16/4, la pièce se colle **en épaisseurs** (`quarterFor`).
- **La largeur** : plus large que les planches que l'on trouve (140 mm nets d'office, la personne la change dans la liste d'achat), la pièce
  est un **panneau collé** de lames égales, ses joints et sa colle comptés (`hardwoodPiece`).
- **L'achat** : une ligne par essence et par quart, en pmp sur le brut (la lame + 5 mm de dressage, la longueur + 50 mm), plus **25 % de perte**
  pour les défauts ; la colle des joints (200 mL/m²) s'ajoute à la bouteille ; **un prix se tape par pied-planche** (`hardwoodLines`).

Tout ce qui n'est pas la Table 6–4 ou la définition du pmp est **d'usage, et dit** : la largeur des planches, les surépaisseurs, la perte, la
colle. Le bois de charpente (résineux, `lumberFor`) ne change pas.

## 12. Le coût : Design for Cost, faire ou acheter (v0.387.0)

**L'écran « Coût »** (`#/cost/<asm:ID | part:ID>`, `web/js/modules/cost.js` ; Produit › DFx, dont il partage la tuile et qui y mène par son onglet « Coût
(Design for Cost) » ; en Bricoleur, « ça coûte ? » à côté de « ça tient ? ») lit **la liste d'achat** du produit (`core/wood_lists.js`) et la
range par nature — **Bois** (longueurs, feuilles, pieds-planche), **Finition**, **Quincaillerie** — chaque ligne avec sa quantité vendue, son prix
et son état (`core/dfc.js`) :

| État | Ce qu'il dit |
|---|---|
| tapé | le prix que la personne a tapé (ici ou dans la liste d'achat : la même valeur, `project.woodBuy.prices`) |
| à confirmer | un exemple, avec sa source, sa date et sa lecture (`woodBuy.notes`) — ce qu'une réponse d'IA donne ; « Confirmer » le fait sien |
| sans prix | dit, compté nulle part ; le guide le demande |

**Le temps d'atelier** est estimé d'usage (`SHOP_MINUTES` : préparer 30 min une fois, 6 min par pièce sciée et poncée, 2 min au laser, 15 min
par joint de panneau collé, 1 min par vis ou clou, 12 min par m² et par couche) et **valorisé seulement au taux que la personne tape**
(`woodBuy.rate` ; vide : dit, pas compté). **Acheter plutôt** : le prix d'un produit semblable du commerce, pour un exemplaire, avec sa source,
sa date et sa lecture (`woodBuy.buy`) ; l'écart « faire − acheter », dit **partiel** quand une ligne n'a pas de prix ou que le temps n'est pas
valorisé. Aucun magasin, aucun prix de magasin dans le dépôt : un prix est celui de la personne.

**Le format acheté** (v0.394.0) : un prix se rapporte au paquet ou au contenant qu'il achète. À côté du prix d'une ligne qui compte des pièces ou
des millilitres (quincaillerie, colle, finition), la personne tape ce format — « par paquet » ou « mL » (`woodBuy.formats[clé] = { per }`) — et
la liste d'achat comme le Coût comptent dans ce format-là (« paquet de 100 (tapé) » ; 120 tourillons : deux paquets) ; vide, le format d'usage.
La clé d'une ligne de finition ne dépend plus du contenant (`finish:<genre>:<couleur>`) : un prix tapé ne se perd pas quand le contenant change.
Une réponse d'IA donne le format que son prix achète (`per`), toujours « à confirmer ».

**Lié à la DFE** (v0.395.0) : « Acheter plutôt » se relie à une ligne « faire ou acheter » de la DFE (`woodBuy.buy.lca` = son id, `BUY-n` de
`project.lca[0].buy`) par le menu « Lié à la DFE » ; l'écran Coût montre le nom de cette ligne, ou dit qu'elle n'existe plus — la DFE est lue,
jamais écrite (`lcaBuys`, `lcaBuyOf` de `core/dfc.js`) ; l'aller-retour IA garde le lien tel quel.

**Ce qui sort** : CSV, Word et PDF au gabarit (`core/dfc_doc.js`) ; une section du rapport (les lignes lues sans construire) ; le guide ;
**l'aller-retour IA** (`cost:all`, document `cost/1`, `core/ai_more.js`) — chaque prix rendu devient « à confirmer » avec sa source, le taux
horaire reste celui de la personne, la réponse appliquée entre au journal (`woodBuy`).

## 13. Corrections vues sur un meuble en bois franc (v0.389.0)

- **Le quart qu'on trouve** : le 14/4 et le 16/4 se trouvent rarement ; d'office, le plus épais est le **8/4** (d'usage), la personne le change
  dans la liste d'achat (`woodBuy.hwThick`) ; au-delà, la pièce se colle **en épaisseurs** (une patte de 80 mm : deux 8/4). Une pièce dit
  elle-même qu'elle est collée de n épaisseurs par `glueUp: { layers: n }` (`quarterFor` de `core/wood_hardwood.js`).
- **WD-03** n'avertit plus que quand un assemblage de la pièce la tient **raide en travers du fil** — vis, clous, tourillons, doigts collés ou
  rainure dont les points s'étalent sur au moins la moitié de la largeur ; sinon, une **information** (« elle peut bouger : gardez-la libre »).
  Lu sur les interfaces de la pièce, dit tel (`rigidAcross` de `analysis/dfx_rules_wood.js`).
- **DFA-09** compte les **tourillons** comme éléments de positionnement (deux tourillons = deux, comme des goupilles), les doigts collés pour
  deux et une rainure pour un ; le résumé de l'assemblage compte les tourillons et les clous parmi les types de fixation.
- **Les modèles analytiques** : un bois n'a pas de limite élastique ; son critère se lit contre son **module de rupture** (MOR, donné pour Rm :
  bois sans défaut à 12 %, le long du fil, Table 5–3a), dit comme une valeur de rupture, et le coefficient de sécurité demandé est porté à au
  moins **4** (d'usage, non lu : nœuds, fil tranché et durée de la charge l'abaissent) — `mediaValues` de `analysis/physics/media.js`,
  `WOOD_SF` de `analysis/physics/index.js`. Avant, le modèle gardait Re = 276 MPa (l'aluminium d'office) et donnait un FS faux.
- **Les attaches de plateau posées d'un toucher** (v0.390.0) : « Fixation » pose l'attache en 8 sur la face touchée (le chant du haut de la
  ceinture, ou le dessous du plateau) et l'attache en Z sous le plateau, sa patte vissée contre la face, sa patte du trait vers la ceinture —
  comme la patère, un Coincident sur la face, leurs vis ensuite ; la creusure et le trait de scie ne sont pas dessinés. L'équerre de table et
  la vis à double filet entrent en biais dans l'angle : elles sont dans `NOT_TOUCHED` (à poser à la main, « Mate »).

## 14. Le tenon et la mortaise (v0.396.0)

Le coin d'une table ou d'un cadre de bois franc : le **tenon** au bout d'une traverse entre dans une **mortaise** du pied, collé — l'interface
`mortise_tenon` de `cad/interfaces_wood.js` (« Tenon et mortaise » dans la fiche Bois d'une pièce).

- **A, la pièce mortaisée** : une poche de (w − 2 sh + jeu) × (t + jeu), profonde de L + 1 mm (la colle a où aller), centrée sur `offset`.
- **B, la pièce à tenon** : ses deux joues enlevées sur la longueur L, et un épaulement de `sh` de chaque côté ; son repère entre de L dans
  sa traverse (`shift`) : les épaulements s'appuient contre la face du pied. Collé (la colle sur les joues et les chants du tenon).
- **Les proportions sont d'usage, non lues** (`tenonFor`) : le tenon d'environ un tiers de l'épaisseur de la traverse (au moins 6 mm), long
  de 25 mm ou de 60 % du côté du pied (au plus 30), des épaulements d'environ 15 % de la largeur (au plus 12 mm).
- **WD-09** (`analysis/dfx_rules_wood.js`) : une paroi de mortaise de moins de **6 mm** (`MORTISE_WALL`, d'usage) jusqu'à la face du pied,
  ou un fond de moins de 3 mm, avertit ; **deux mortaises qui se rencontrent dans un pied** (les deux traverses d'un coin) avertissent, ou
  sont dites en information quand les deux tenons portent `mitre: true` (leurs bouts coupés en onglet se partagent la place).
- **Ce qui suit** : la notice (« Emmancher le tenon dans la mortaise », collé ; mortaiseuse ou ciseau à bois, scie à tenon, serre-joints —
  `NOTICE_JOINTS`), DFA-09 (un tenon guide pour deux), WD-03 (un tenon collé tient la traverse raide sur sa largeur), la fiche du joint et
  sa coupe, et **le temps d'atelier du Coût** : 30 min par tenon et mortaise taillés à la main, par exemplaire (d'usage ; `jointCounts` de
  `core/assembly_notice.js` compte les joints de l'assemblage). Un STEP ne le propose pas (`WOOD_JOINT_FACTS`).
- **Les axes** (v0.398.0) : « w » court le long du u de la face, « T » le long de son v (`FACES` de `cad/vec.js`). Sur une face de côté
  (±X, ±Y), u est horizontal et v vertical : pour une traverse dont la hauteur est verticale, `rot: 90` des deux côtés.
- **WD-04 ne la juge pas** (v0.398.0) : une mortaise se fait à la mortaiseuse ou au ciseau, les joues d'un tenon par des coupes ouvertes —
  ce ne sont pas des poches de défonceuse, comme les doigts et la rainure.
- **WD-03 et le tenon** (v0.398.0) : une traverse tenue par un tenon collé reste jugée par l'Éq. 13–3 seule ; la largeur de tenon que
  l'usage d'atelier tient pour acceptable (environ 100 mm, dit-on) n'est donnée par aucune source lue — elle n'entre pas dans la règle,
  et le message le dit.
- **Ce qui n'est pas fait** : la cheville qui traverse (drawbore), le tenon traversant et coincé, la résistance du joint (aucune source lue).

## À venir

5. Le patron 1:1 en mosaïque.
