# Harnais de fils — une pièce à part entière

> JP, 6 décembre 2026 : « mettre les harnais entre les connecteurs et les sensors et le PCBA dans le ROVER et attaché le routing des harnais
> évidemment. Ils seront des pièces à part entière comme mes employés font habituellement » ; par menu : routage 3D attaché, plan à plat
> (formboard), liste des fils, nomenclature du harnais.

**L'usage suivi** : les modules de câblage des modeleurs — SolidWorks Routing / Electrical 3D, Creo Cabling : un harnais est une pièce de
l'assemblage, ses bouts dans les connecteurs, son chemin par les clips — et les documents des fabricants de harnais : le plan à plat
(formboard), la liste des fils (from-to), la nomenclature.

## 1. Ce qu'est un harnais dans Orbit

Une pièce de procédé `harness` (Atelier › **Wire harness**, studio `#/harness/<pièce>`), un numéro de pièce comme les autres. Elle porte un
bloc `harness` (`web/js/core/harness.js`) :

| Élément | Ce qu'il dit |
| --- | --- |
| `ends` | Un connecteur par bout : son repère, son nombre de pôles, le boîtier de l'assemblage d'où partent ses fils (`inst`), la carte et la référence où lire les nets de ses broches (`board`, `ref`). |
| `nodes` | Les embranchements (breakouts). |
| `segments` | Les tronçons du toron, d'un bout ou d'un embranchement à un autre ; leurs points de passage (`via`) : un point tapé, ou un **clip de l'assemblage** (`{ inst }`). |
| `wires` | Les fils, de broche à broche (`P1.2` → `P2.1`) : section AWG, couleur IEC 60757 (`WH/RD` : blanc rayé de rouge), net, courant. |
| `coverings` | Les gaines : tressée, annelée, ruban, thermorétractable, sur des segments. |

Ses opérations (un `sweep` par segment) sont **réécrites du bloc** dans l'étape même qui le change (`syncHarnesses`, crochet du store) : un
fichier ou une réponse d'IA qui ne change que le bloc suffit.

## 2. Le routage attaché

Le chemin s'écrit dans le repère de l'assemblage `asm` ; l'occurrence du harnais y reste à l'origine (`routed` : ni le sol ni une pièce
flottante pour le solveur, ni une pièce à accoupler pour le guide de l'assemblage — v0.338.0 ; ni la base ni une instance flottante pour DFA-01,
à tous les niveaux, « plateau~hr » compris — v0.341.0 : un harnais dont aucun bout n'est branché, c'est HRN-16 qui le dit, pas DFA-01). Les « Raccordement » `CN_<repère>` du jumeau
d'une carte naissent à sa construction : le guide les connaît (`builtInterfaceIds` de `core/guide_checks.js`). `core/harness_attach.js` relit l'assemblage résolu :

- un bout attaché part de la **sortie des fils du boîtier** (le dessus du corps « wires » d'un boîtier d'en face, `core/elec_mating.js`),
  dans l'axe du boîtier, tout droit sur 2 × le diamètre du toron avant le premier coude (soulagement : NASA-STD-8739.4A 7.2.20, 7.2.28) ;
- un point de passage « clip » passe par le centre du collier (`library.hold` des attaches de la bibliothèque : collier en P, embase à vis) ;
- quand un boîtier ou un clip bouge, l'Assemblage relit le harnais à sa construction et écrit le nouveau chemin en **une étape annulable**.

Les clips et les embases se posent comme toute pièce du commerce (Bibliothèque › Mécanique du commerce › **Attaches de harnais**), tenus par
des mates géométriques ; leurs cotes sont typiques (aucune page de fabricant n'a pu être lue), et c'est dit.

## 3. Les nombres, et d'où ils viennent

| Nombre | Valeur | Source |
| --- | --- | --- |
| Diamètre et section d'un conducteur | d = 0,127 mm × 92^((36 − n)/39) | Wikipedia « American wire gauge » (page lue) |
| Intensité admissible | colonne 60 °C du même tableau (un fil seul, à l'air) ; aucun déclassement dans un toron | idem |
| Diamètre d'un fil isolé | conducteur toronné (× 1,15) + 2 × l'isolant PVC (0,4 mm ; 0,8 mm de AWG 10 à 14) | usage ; la fiche du fil fait foi (`od` sur le fil) |
| Diamètre du toron | √(Σ dᵢ² / 0,75) — 0,9069 est l'empilement le plus dense de cercles égaux | usage (le remplissage), géométrie |
| Rayon de courbure | ≥ 3 × le diamètre du toron (6 × avec coaxial ou AWG 8, 10 × au polyimide) ; 10 × de préférence | NASA-STD-8739.4A, tableau 7-1 (lu) |
| Colliers le long du toron | 19,1 mm jusqu'à 6,4 mm de toron ; 38,1 à 12,7 ; 50,8 à 25,4 ; 76,2 au-delà ; un de chaque côté d'un embranchement | NASA-STD-8739.4A, tableau 9-1 et 9.6.2 (lus) |
| Portée sans support | 150 mm au plus | usage |
| Réserve à chaque bout | 30 mm | usage |

**IPC/WHMA-A-620**, la norme du métier, est payante et **n'est pas lue** : rien dans l'outil n'en vient. L'IEC 60757 (codes de couleur) n'est
pas lue : les lettres sont celles que la page « Electronic color code » donne pour l'IEC 60062.

## 4. Ce que le guide dit (règles HRN-, moteur DFx)

| Règle | Ce qu'elle vérifie |
| --- | --- |
| HRN-01 | Chaque bout de fil nomme une broche existante d'un connecteur du harnais. |
| HRN-02 | Une broche, un fil (une épissure se dessine à part). |
| HRN-03 | Le net d'un fil est celui de la broche de la carte (ou du pôle du boîtier). |
| HRN-04 | Chaque coude au rayon de courbure du toron. |
| HRN-05 | Pas plus de 150 mm sans support. |
| HRN-06 | Le courant d'un fil sous l'intensité admissible de sa section ; au-delà de 80 % : à regarder. |
| HRN-07 | Chaque fil a un chemin ; chaque segment porte un fil. |
| HRN-08 | Chaque fil a sa couleur. |
| HRN-09 | Les broches libres sont dites (bouchon d'un boîtier scellé). |
| HRN-10 | Chaque bout est attaché à un boîtier de l'assemblage. |
| HRN-11 | Le harnais ne traverse aucune pièce : il entre dans la vérification d'interférence de l'assemblage comme toute pièce. |
| HRN-12 | Le boîtier d'un bout est de la série du connecteur où il se branche et en a le nombre de pôles ; un bornier à vis reçoit des embouts. |
| HRN-13 | Détrompage et broche 1 : tenus par construction pour un boîtier fait par l'outil ; « à vérifier » pour tout autre. |
| HRN-14 | Chaque connecteur de la carte prévu pour un harnais a son bout ; chaque bout arrive sur un connecteur qui existe et qui reçoit un harnais. |
| HRN-15 | Accès pour débrancher : la course de la prise plus 5 mm dans son axe, 8 mm autour pour les doigts — d'usage, sur les boîtes englobantes. |
| HRN-16 | Le boîtier de chaque bout est branché (accouplé) sur son connecteur dans l'assemblage du harnais, à n'importe quel niveau : un connecteur dans un sous-assemblage (« plateau~carte ») compte (`flatAsm`, v0.338.0). |

Le skill de procédé **`wire-harness`** (Produit › Skills) porte ces règles, chaque MUST tenue par une vérification HRN- ou disant pourquoi
pas.

## 4 bis. Les connecteurs branchés (v0.335.0)

Demande de JP (6 décembre 2026) : « vas-t'on voir des connecteurs au bout des harnais de type mâle et le même connecteur femelle en 3D sur la
carte ou les sub-PCBA sous la carte principale ? difficile de s'imaginer ces interfaces s'ils ne sont pas connectés et dur à vérifier aussi » ;
par menu : « PF « branchés » d'abord ». L'usage suivi : le raccordement **fil à carte** des grandes séries — une embase à broches **mâles** sur la
carte (header), un boîtier à contacts **femelles** sertis sur le harnais (receptacle housing) ; une barrette de picots reçoit une barrette
femelle ; un bornier à vis reçoit le fil dans un embout — et la mise en plan des modeleurs (SolidWorks Electrical 3D, Creo Cabling) : le
connecteur de la carte et le connecteur du câble, **chacun un composant, accouplés** (« mated »). Registre : `connector-mated` (usage).

- **Sur le jumeau d'une carte**, chaque connecteur dont le motif appartient à une série est dessiné par le modèle de sa série, chaque broche
  sur la pastille de même numéro, à sa rotation, sur sa face (`pcba/board_connectors.js` : `boardConnectors`, `fitOnPads`, `modelFrame`). Les
  motifs génériques liés à une série : `WTB-n-2.0` → JST PH, `HDR-1xn-2.54` → barrette 2,54 (une correspondance de pas, d'usage ; la série de
  la pièce achetée fait foi). Un bornier à vis, un connecteur de programmation, une embase USB, un joint de flex restent des boîtes, et c'est dit.
  Chaque connecteur dessiné reçoit à la construction une interface « Raccordement » `CN_<repère>`, clé `pcb_<carte>_<repère>`.
- **Le boîtier d'en face est une pièce à part** (l'usage des modeleurs) : une pièce du commerce reconstruite des cotes de la série
  (`core/board_mating.js` : `boardHousing`, `housingFor`), son interface de la clé du connecteur pour lequel il est fait — et d'aucun autre —,
  ses contacts sur les nets des broches. Posé dans l'assemblage, il s'accouple seul, à son siège, sans volume commun (essai dans le noyau). Le
  bout du harnais le nomme (`inst`, et `board` + `ref` sur une carte) ; la sortie de ses fils est le départ du toron. La nomenclature de
  l'assemblage le compte ; celle du harnais compte ses contacts à sertir, par série.
- **Un bout sur un bornier à vis** d'une carte (`end: "ferrule"` de `boardConnectors`, « embouts sur bornier » de `pluggedState`) ne prend
  **aucun boîtier ni contact** : la nomenclature du harnais compte un **embout de câblage isolé par fil**, à la section du fil, avec une
  longueur dénudée **d'usage** (8 mm jusqu'à 1,5 mm², 10 mm au-delà — `FERRULE` de `core/harness_data.js` ; DIN 46228-4 n'est pas lue, la
  fiche du bornier et de l'embout font foi) ; le plan à plat dessine ce bout en **fils à embouts** (`ferruleEnds` de `core/harness_doc.js`,
  v0.339.0). La nomenclature le sait quand elle reçoit le projet (`bomRows(def, parts, { project })`).
- **Un module du commerce** (un capteur sur sa carte, un ordinateur de bord, un variateur, un servo) déclare ses connecteurs :
  `connectors: [{ ref, series, poles, at, face, rot, nets, draw }]` — l'outil dessine l'embase (sauf un STEP ou `draw: false`) et écrit son
  « Raccordement », clé `mod_<pièce>_<repère>` (`syncModuleConnectors`, crochet du magasin).
- **Dans le studio**, la ligne de chaque bout dit « branché · RVR-PCBA J5 », « non branché » ou « sans boîtier » ; « Poser le boîtier
  d'en face… » le fait de la série du connecteur choisi, le pose dans l'assemblage accouplé sur lui et le bout le nomme, en une étape.
- **L'exemple** (« Exemple : un harnais ») est branché : une petite carte fictive, un capteur et un motoréducteur du commerce fictifs, le
  boîtier d'en face sur chaque embase, le harnais entre eux (`core/harness_example.js`) ; « Retirer l'exemple » enlève tout.

## 5. Ce qui sort

- **Le plan à plat** (formboard) : Dessins, ou l'onglet « Plan à plat » du studio — chaque branche à sa vraie longueur, cotée, la face de
  chaque connecteur côté fils avec ses broches numérotées, la couleur et le numéro du fil sur chacune, les gaines, la liste des fils et la
  nomenclature sur la feuille ; en anglais, comme tout dessin (`web/js/draw/formboard.js`). **Le nom de chaque connecteur et de chaque
  embranchement, de chaque segment et de chaque gaine, et chaque cote vont où la feuille est blanche** (la grille de `draw/sheet_room.js`,
  v0.341.0) : le nom d'un connecteur juste à côté de son boîtier quand il y a la place, hors des couloirs des lignes d'attache de ses cotes ;
  puis les cotes, la plus courte d'abord, chacune repesée contre toutes les autres jusqu'à ce qu'aucune ne bouge — son texte sur du blanc,
  aucune de ses lignes à travers un texte ; puis les autres noms à côté de ce qu'ils nomment, sinon sur du blanc avec une ligne de repère
  qui ne croise ni une autre ligne de repère ni un toron. La rangée des faces se resserre quand elles ne tiennent pas toutes ; ce qui ne
  tient toujours pas est dit (la liste des fils le donne). Un essai le tient sur un harnais fictif de 7 connecteurs et 9 segments de 20 à
  104 mm à 1:2 : aucun texte sur un autre, aucun sur un trait (`tests/node/formboard_labels.test.mjs`).
- **La liste des fils** : CSV, Word, PDF (au gabarit des documents) — `core/harness_doc.js`.
- **La nomenclature du harnais** : boîtiers, contacts, fil par section et couleur (longueurs coupées sommées), gaines, colliers (espacés selon
  le tableau 9-1), repères ; CSV.
- **Au gel d'une révision** : STEP, STL, le plan à plat en PDF, la liste des fils et la nomenclature en CSV.
- **Dans un assemblage** : le harnais est une pièce de la nomenclature, du STEP et du STL ; il entre dans l'Écosystème (« relie » : ses
  boîtiers, ses clips, sa carte) et « ce que cela dérange » le nomme quand un boîtier ou un clip qu'il suit change.

## 6. Ce qui n'est pas fait

- Le toron est un tube plein par segment ; les fils un à un ne sont pas dessinés, ni la torsion du toron.
- Pas de déclassement de l'intensité dans un toron ni à température ambiante plus haute.
- Le chemin ne se dessine pas à la souris dans la vue 3D : points tapés et clips de l'assemblage.
- Aucun harnais n'a été fabriqué à partir de ces documents.
- Les connecteurs branchés : seules les embases à picots (JST PH, XH, GH, PicoBlade, Micro-Fit, Mini-Fit, Nano-Fit, DF13) et les barrettes ont
  un boîtier d'en face ; pas encore les borniers, le D-sub, les mezzanines ni les boîtiers de faisceau scellés. Un module ne déclare ses
  connecteurs que sur une face de ses axes. L'accès pour débrancher se lit sur des boîtes englobantes ; il n'est calculé que dans le studio du
  harnais, après « Suivre l'assemblage ».
