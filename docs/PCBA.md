# PCBA — une carte électronique conçue à partir de ses fonctions

La brique **PCBA** (onglet PCBA) mène une carte de ce qu'elle doit faire jusqu'au dossier qu'on envoie à l'atelier :
fonctions, blocs de circuit, implantation conceptuelle, layout détaillé, vérifications, fichiers de fabrication,
rapport de revue. Elle vise le prototype rapide d'une carte sur mesure — une carte de contrôle, un petit étage de
puissance — pas la carte dense à quinze couches.

## 1. Le parcours

L'écran dessine le parcours en haut de page ; chaque case dit où en est la carte, et se clique.

| Étape | Ce que l'on décide | Ce que l'outil en tire |
|---|---|---|
| 1. **Fonctions** | ce que la carte doit faire, avec ses critères | l'arbre fonctionnel ; chaque fonction reçoit un bloc |
| 2. **Architecture** | les paramètres de chaque bloc, les nets qui les relient | composants, nets nommés, dimensionnement écrit, contrôle électrique, nomenclature |
| 3. **Implantation** | contour, trous, couches, vernis ; une zone par bloc | empilage, classes de nets, zones sans conflit |
| ◇ Revue préliminaire | le concept est-il le bon ? | rapport Word et PDF |
| 4. **Layout** | où va chaque composant, quel cuivre le relie | placement et routage automatiques, que l'on retouche |
| 5. **Vérifications** | — | règles électriques, règles de conception, DFM / DFA / DFT |
| 6. **Fabrication** | — | Gerber, perçage, placement, nomenclature, netlist, notes ; délai |
| ◇ Revue détaillée | la carte peut-elle partir ? | rapport Word et PDF |

## 2. Fonctions, blocs et bibliothèque du métier

Une **fonction** dit le besoin (« abaisser 24 V vers 5 V, 1 A »), son type (principale, contrainte, technique) et ses
critères avec leur flexibilité (F0 impératif … F3 libre). Un **bloc** est le petit circuit éprouvé qui la remplit. Les
45 blocs fournis couvrent la plupart des sous-circuits d'une carte de commande mécatronique basse tension :

- **Raccorder** : bornier d'alimentation, connecteur d'entrées-sorties, liaison carte à carte, embase USB-C,
  connecteur fil à carte ;
- **Protéger** : fusible, MOSFET contre l'inversion, diode TVS, réservoir ; surveillance de l'alimentation ;
- **Alimenter** : régulateur abaisseur, régulateur linéaire, régulateur élévateur, alimentation isolée 1 W,
  référence de tension ;
- **Calculer** : microcontrôleur 32 bits (découplage, quartz, remise à zéro), mémoire de paramètres (EEPROM I²C),
  mémoire flash SPI, horloge temps réel avec pile ;
- **Mesurer** : température par CTN ou par capteur sur la carte, courant par shunt ou par effet Hall (isolé),
  tension du bus, centrale inertielle, entrée tout-ou-rien protégée, entrée isolée par optocoupleur, amplificateur
  et filtre, détection de seuil, entrées de codeur ou de capteurs Hall ;
- **Commander** : demi-pont de puissance, commande de charge côté bas, relais, pont en H pour moteur à courant
  continu, pilote de moteur pas à pas ;
- **Communiquer** : CAN, RS-485, RS-232, LIN, pont USB vers liaison série, isolation de signaux numériques,
  translation de niveaux I²C ;
- **Signaler** : témoin, bouton-poussoir, avertisseur sonore ; **Tester** : connecteur de programmation, points de
  test et mires.

Les blocs **s'agencent comme des briques** : chacun apporte ses nets (`+5V`, `I2C_SCL`, `USB_DP`…) et se raccorde à
ceux qui portent le même nom ; une entrée ou une sortie prend la prochaine broche libre du microcontrôleur
(`AIN0…6`, `DIN0…2`, `DOUT0…3`). Deux blocs qui réclament la même ressource (deux liaisons sur le même port série)
sont signalés par le contrôle électrique.

Chaque bloc **se dimensionne lui-même et l'écrit** comme un calcul à la main : inductance et pont de contre-réaction
du régulateur (séries E6 / E96), résistance de la DEL, shunt et sa puissance, calibre du fusible, échauffement du
régulateur linéaire — qui change de boîtier quand il chaufferait trop.

La **bibliothèque** tient 206 composants génériques (passifs, diodes, transistors, circuits intégrés, capteurs,
relais, connecteurs) sur 65 empreintes : des *classes* de composants au brochage usuel, sans marque ni référence. La
référence exacte se saisit dans la nomenclature ; sa fiche technique fait foi. La bibliothèque **s'enrichit** : un
composant se crée à partir d'un nom de boîtier et d'une liste de broches, et se range dans la carte (`library`).

Un microcontrôleur offre ses broches *à la demande* : la broche CAN_TX ne rejoint un net que lorsqu'un bloc apporte
ce net. Une mesure prend la première entrée analogique libre (AIN0, AIN1…) ; le boîtier 32 broches en offre moins
que le 48 broches (pas de SPI ni de second port série).

### Arbre des fonctions et structure fonctionnelle, à la façon d'une analyse fonctionnelle

- Chaque fonction garde son **numéro pour toujours** (F1, F1.2…) : retirée, elle ne le rend pas.
- L'**arbre** se lit vers la droite « comment ? », vers la gauche « pourquoi ? », de haut en bas « quand ? » ; une
  fonction sans solution y est marquée en rouge.
- La **structure fonctionnelle** se tire de la carte : un bloc est un sous-système, un connecteur est la frontière
  (ce qui entre à gauche, ce qui sort à droite), un net partagé par deux blocs est un **flux** — d'énergie pour une
  alimentation, d'information pour un signal — orienté de la broche qui le pilote vers celles qui l'écoutent.
- Sorties (étape Revue) : fichier **draw.io** modifiable (deux pages), tableau des flux, tableur, texte, JSON, et les
  rapports Word et PDF.

### Nomenclature des nets

| Forme | Exemple | Sens |
|---|---|---|
| `+<tension>V` | `+24V`, `+3V3` | rail d'alimentation ; le V tient lieu de virgule |
| `GND`, `PGND`, `AGND`, `CHASSIS` | `GND` | masses |
| `<FONCTION>_<SIGNAL>` | `CAN_TX`, `I2C_SCL` | signal entre blocs |
| `…_N` | `RESET_N` | actif à l'état bas |
| `…_H / …_L` | `CAN_H / CAN_L` | paire différentielle |
| `<bloc>_<NOM>` | `B3_SW` | net interne à un bloc |

## 3. Implantation conceptuelle, puis layout détaillé

**Conceptuel** : une zone par bloc. Les blocs qui partagent des nets sont voisins ; un bloc qui porte un composant
imposé par la mécanique reste autour de lui ; les connecteurs vont au bord. Les zones se glissent et se
redimensionnent à la souris.

**Détaillé** : dans chaque zone, le composant principal d'abord, puis ses condensateurs de découplage contre la
broche d'alimentation qu'ils servent, puis le reste ; mires aux coins. Un composant CMS ne tient que sa face ; **un composant
traversant tient les deux** (v0.333.0) : ses pastilles percées — la couronne et la broche qui dépasse — traversent la carte, et aucun
composant de l'autre face ne se pose sur elles (`thruAt` de `web/js/pcba/place.js`) ; le guide dit celui qui y est (`placementProblems`).
L'exemple : une embase SWD traversante fixée au verso, un régulateur posé au recto sur ses pastilles (le Rover, lot WP-01). Le **routeur** est un routeur en labyrinthe
sur grille de 0,25 mm (A*), sur 2, 4, 6, 8, 10 ou 12 couches (v0.199.0 : `copperLayers`, `LAYER_COUNTS` de `web/js/pcba/model.js` ; un
nombre impair monte au pair suivant ; au choix du nombre, la masse va sur l'interne 1 et le plus gros rail sur la dernière interne, les autres
internes portent des pistes — `defaultPlanes` ; empilage, Gerber `.G1` à `.G10` et couleurs de la vue suivent), à vias traversants :

- largeur et isolement de la classe du net, élargis d'après IPC-2221 pour son courant et IPC-2221B pour sa tension ;
- une piste se rétrécit pour entrer dans une petite pastille ;
- un net qui possède un **plan** (masse, alimentation) ne reçoit qu'un court tronçon et un via par pastille ;
- quand une liaison est bloquée, il défait ce qui gêne et le refait (« rip-up ») ;
- **chaque liaison est vérifiée au micron contre tout le cuivre avant d'être posée** ;
- le cuivre verrouillé à la main est conservé.

- ce que la grille n'a pas pu passer est repris par une **passe de finition** sur une grille deux fois plus fine,
  libre de défaire et de refaire ce que les premières passes ont mis en travers.

Mesuré : la carte de démonstration (63 composants, 35 nets, 60 × 90 mm, 4 couches) se route à **137 liaisons sur
137** en 7 s, 955 mm de pistes, 114 vias, aucun constat au-dessus de la simple remarque. Sur des cartes faites des
nouveaux blocs (90 × 70 mm, 4 couches) : carte USB de 51 composants, 137 liaisons sur 137 ; carte moteur de
65 composants, 138 sur 138 ; carte pas à pas de 42 composants, 102 sur 104 ; cartes de 94 et 106 composants
(150 × 120 mm), 219 sur 222 et 236 sur 250. Ce que le routeur pose est toujours sans défaut d'isolement ; ce qu'il
laisse reste affiché en chevelu, et se termine à la main.

### Tracer à la main

Le routeur propose, le concepteur termine. Dans le layout détaillé, l'outil **« tracer une piste »** :

- un clic sur une pastille (ou sur du cuivre) commence une piste de **son net**, à la largeur de sa classe ;
- chaque clic pose un angle, à 0, 45 ou 90°, accroché au cuivre du net ou à une grille de 0,125 mm ;
- le tronçon sous le curseur est **vert** s'il respecte les règles du net, **rouge** sinon — et ce qui est rouge
  n'est pas posé : la raison s'affiche (« 0,07 mm de la pastille Q1.2 : il en faut 0,2 ») ;
- **V** pose un via et change de couche ; un clic sur du cuivre du même net termine ; Échap annule ; Retour arrière
  retire le dernier point ; la couche et la largeur se changent en cours de tracé ;
- une piste terminée est **une étape annulable**. Le cuivre tracé à la main n'est jamais retiré par le routeur.

Un clic sur une piste ou un via (hors outil de tracé) le sélectionne : net, couche, largeur, longueur, origine
(routeur ou main) ; on le **supprime**, on le **garde** (le routeur n'y touche plus) ou on le rend au routeur ; les
sommets d'une piste sélectionnée se **glissent**, le déplacement étant refusé s'il enfreint une règle. Sur un net
qui a des liaisons ouvertes, « Router ce net » relance le routeur pour lui seul.

### Déplacer un bloc : les pistes suivent

Dans le layout détaillé, on glisse **un composant** ou **un bloc entier** (bascule « Glisser déplace »), et un bloc
se tourne d'un quart de tour depuis le panneau de droite. Le sous-circuit se déplace comme une brique :

- ses pistes et ses vias **internes** — ses propres nets, sa descente vers un plan — le suivent d'une pièce ;
- ce qui le reliait au reste de la carte est retiré jusqu'à la dernière jonction qui sert encore aux autres, puis
  **reposé automatiquement** : seules les liaisons manquantes sont routées, autour du cuivre resté en place ;
- le cuivre d'autres nets sur lequel il se pose est repris de la même façon ; les tronçons devenus inutiles
  (antennes, vias isolés) sont retirés ;
- une position imposée (verrouillée) ne bouge pas ; un déplacement qui sortirait de la carte est refusé ;
- le tout est **une seule étape annulable** (Ctrl+Z).

Mesuré sur la carte de démonstration : le bloc CAN (7 composants) déplacé de 1 mm — 12 pistes et 8 vias suivent,
9 liaisons sont refaites, aucune liaison ouverte, aucune erreur de règle, en moins d'une demi-seconde de calcul.
« Reconnecter » repose les liaisons manquantes sans toucher au reste.

## 4. Vérifications

- **Contrôle électrique** (11 règles) : fonction sans solution, broche en l'air, alimentation sans source, deux
  sorties reliées, circuit intégré sans découplage, tenue en tension insuffisante.
- **Règles de conception** (29 règles) : court-circuit, isolement, largeur, bord de carte, perçage, couronne, trous
  trop proches, via dans une pastille, liaisons ouvertes, composants superposés ou sous une tête de vis, pont de
  vernis épargne, mires, composants des deux côtés, découplage éloigné, accès de test, haute tension avec ou sans
  vernis. Chaque constat donne la mesure, la limite et l'endroit.

## 5. Dossier de fabrication

| Fichier | Contenu |
|---|---|
| `.GTL` `.G1` `.G2` `.GBL` | cuivre, dessus → dessous (Gerber RS-274X avec attributs X2, nets compris) |
| `.GTS` `.GBS` | ouvertures du vernis épargne |
| `.GTO` `.GBO` | sérigraphie (repères, broche 1, numéro et révision) |
| `.GTP` `.GBP` | pâte à braser |
| `.GKO` | contour |
| `-vernis-*.gbr` | **vernis de tropicalisation** : la zone à vernir, connecteurs, points de test et appuis de vis épargnés |
| `-assemblage-*.gbr` | plan d'assemblage |
| `-PTH.DRL` `-NPTH.DRL` | perçages métallisés et non métallisés (Excellon) |
| `-placement.csv` | pick-and-place |
| `-nomenclature.csv` | nomenclature |
| `-netlist.ipc` `-netlist.csv` | netlist d'essai de la carte nue (IPC-D-356A) et liste des nets |
| `-fabrication.txt` | empilage, finition, perçages, consignes d'assemblage et de vernissage |

**Depuis la v0.112, le jumeau suit la carte de lui-même.** La pièce « pcb » naît au premier composant placé (son
identifiant : celui de la carte suivi de `-PCB`), et reçoit les composants et les nets à chaque changement de la carte,
dans la même étape annulable (`syncTwins` de `web/js/pcba/twin.js`, un crochet du magasin). Elle garde ce qui est à elle :
son contour, son épaisseur, ses zones d'isolation, ses interfaces. Une carte liée à la main à une pièce d'une autre
famille est laissée telle quelle. De la pièce on descend au PCBA, du PCBA on remonte à la pièce (les marches du volet de
gauche). Le bouton ci-dessous reste, pour forcer le report.

Le **jumeau mécanique** reporte les composants (encombrements, hauteurs) et les nets sur la pièce « pcb » de la carte :
elle apparaît telle quelle dans l'assemblage, l'analyse d'isolation et la simulation.

## 6. Revue de conception

Deux rapports, en **Word** (modifiable) et en **PDF** : la revue **préliminaire** (objet, arbre fonctionnel,
architecture et dimensionnement, implantation conceptuelle, nomenclature préliminaire, risques, liste de
vérification) et la revue **détaillée** (en plus : layout, constats des vérifications, matrice de conformité
fonctions → solutions → vérifications, dossier de fabrication). La liste de vérification se remplit d'après les
données. La **structure fonctionnelle** s'exporte seule, en tableur, en texte ou en JSON.

## 7. Si vous venez d'un outil de schéma et de routage classique

Le parcours part des fonctions, mais tout ce qu'un habitué d'un outil ECAD classique (Altium Designer, KiCad…)
cherche est à un clic, dans la barre « Vues classiques » :

| Vous cherchez | Ici |
|---|---|
| l'éditeur de schéma, les feuilles hiérarchiques | **Schéma** : une feuille par bloc, chaque broche avec l'étiquette de son net |
| l'éditeur de carte, le panneau des couches | **Carte et couches** (étape Layout) |
| le gestionnaire d'empilage | **Empilage** |
| les règles de conception, le contrôle des règles | **Règles**, puis Vérifications |
| les classes de nets | **Classes de nets** |
| la nomenclature | **Nomenclature** |
| les sorties de fabrication | **Sorties de fabrication** (étape Fabrication) |

Les fichiers sortent aux extensions que ces outils et les ateliers reconnaissent, et s'y rouvrent pour contrôle.

### Le guide

Le bouton « Guide » de la barre du haut dit ce que la carte demande encore, en quatre niveaux — à corriger, à entrer, à
vérifier, conseil : une fonction sans solution, un brouillon d'IA à relire, des composants à placer, des liaisons à
router, les erreurs du contrôle électrique et des règles de conception. Un clic sur une ligne ouvre l'étape où cela se
règle. Ce que la carte montre d'elle-même se lit depuis n'importe quel écran (« Ailleurs dans le projet ») ; ce que
ses vérifications trouvent, sur son écran (`web/js/pcba/guide.js` ; voir [GUIDAGE.md](GUIDAGE.md)).

### Unités : le mil et le pouce

Avec le système impérial (bouton des préférences), la carte se lit comme le métier la lit en Amérique du Nord :
en **mil** — un millième de pouce, 0,0254 mm — pour les pistes, les isolements, les perçages, les vias, l'empilage et le
vernis, et en **pouces** dès un pouce (le contour, la longueur de cuivre posée). Une piste de 0,15 mm se lit 5,91 mil,
une carte de 60 × 90 mm 2,36 × 3,54 in, une feuille de 35 µm « 1 oz (1,38 mil) ». Les champs suivent : le contour se
tape en pouces ; la largeur d'une piste, l'isolement d'une classe, la position d'un composant et l'épaisseur du vernis
en mil. Constats, livre de règles, gamme de la carte et rapport de revue (aperçu, Word, PDF) disent la même chose.

Ce qui ne change pas : la carte elle-même, gardée en millimètres ; sa **grille** (un composant se cale sur 0,25 mm,
soit 9,84 mil — taper 500 mil pose à 502 mil) ; et tout le **dossier de fabrication** — Gerber, perçage, placement,
netlist, notes — qui part à l'atelier en millimètres. Fonctions : `web/js/pcba/board_units.js` ; voir
[UNITES.md](UNITES.md).

## 8. Aller-retour avec une IA

Le bouton « Confier à l'IA » (étape Revue, et barre du haut sur tout écran) exporte la carte en `.dwiz` avec votre
demande, formulée comme à un technicien. La réponse se colle ; l'écran liste chaque changement ; vous appliquez ou
non, en une étape annulable. Changer les paramètres d'un bloc suffit : ses composants et ses nets sont reconstruits.
Si la réponse **déplace des composants** (seules leurs positions changent), leurs pistes les suivent et leurs
liaisons sont refaites avant l'aperçu : on peut demander « écarte le bloc CAN de 2 mm du connecteur » comme à un
technicien.
Le geste et ses garde-fous sont décrits dans [IA.md](IA.md).

### Et ensuite : le Labo

Le bouton « Labo » de l'en-tête ouvre le laboratoire d'électronique de la carte : chaque bloc sur un banc simulé —
pistes et composants qui s'allument, deux oscilloscopes, fonction de transfert —, et le **plan de test fonctionnel**
à dérouler à la réception de la carte, écrit pour quelqu'un qui apprend. Voir [LABO.md](LABO.md).

## Domaines d'isolation (DRC, placement, routage, plans)

Une carte qui porte un isolateur a plusieurs **domaines galvaniques** : des nets reliés par le cuivre ou par un composant qui conduit
(résistance, diode, régulateur, microcontrôleur…), nommés par leur masse (`GND`, `GND_ISO`, `GND_CISO`…). Une **barrière** est un composant
qui franchit l'isolation — convertisseur isolé, isolateur numérique, optocoupleur, pilote de grille isolé, capteur de courant à effet Hall —
dont chaque broche appartient à un côté (`BARRIERS` de `web/js/pcba/domains.js` ; un composant de la carte peut porter son propre champ
`barrier: { sides: [[noms du côté 1], [noms du côté 2]] }`). Un connecteur, un point de test et un condensateur entre deux masses (un
condensateur Y, posé exprès) ne relient pas deux domaines.

- **La distance entre deux domaines** suit IPC-2221B, Table 6-1, à la **tension de travail** entre eux — B2 sur une couche externe d'une
  carte nue, A5 sur une carte vernie, B1 sur une couche interne. Les deux masses lisent 0 V : la tension de travail ne se lit sur aucun net,
  la carte la déclare dans `rules.isolation: { V, sure: true, pairs: [{ a, b, V }] }`. Sans elle, l'outil suppose **50 V** — un exemple à
  confirmer, que le contrôle dit (PCBA-09) : 0,6 mm en externe nu, 0,1 mm en interne. La table vient de `analysis/dfx_rules_pcb.js`
  (lecture consignée au registre des sources, ligne `ipc-2221b`).
- **`bare: true`** dans `rules.isolation` : les barrières entre domaines se jugent **à nu** (B2 en externe) même sur une carte déclarée
  vernie — un échantillon commandé sans vernis (JP, 29 novembre 2026, par menu : « Tenir 0,6 mm à nu ») ; les nets d'un même domaine gardent
  le jugement de la carte vernie (`netRules`, A5). Placement, routage et contrôle lisent la même règle ; `orderReady` juge déjà à nu.
- **PCBA-06** (erreur) : deux cuivres de deux domaines plus près que cette distance. **PCBA-07** (erreur) : une piste, un via ou une pastille
  dans la **bande** sous une barrière — l'espace entre ses deux rangées de broches, aussi large que le boîtier, sur toutes les couches.
  **PCBA-08** (avertissement) : un composant d'un autre domaine posé dans l'**îlot** d'un domaine isolé (la boîte de ses composants et de
  son côté de la barrière). **PCBA-09** : la tension de travail, déclarée ou supposée.
- **Placement** (`placeParts`) : un composant garde cette distance aux composants d'un autre domaine, des deux côtés de la carte ; chaque
  îlot se groupe donc de son côté de sa barrière. Les connecteurs de bord en sont exemptés (un faisceau porte plusieurs domaines).
- **Routage** : la distance entre domaines entre dans la clearance de chaque paire de nets (`R.rules.clearance`, `clearanceOn` par couche) ;
  la bande sous chaque barrière est un obstacle sur toutes les couches, pour les pistes et les vias.
- **Plans** : `defaultPlanes(carte, n, bibliothèque)` donne à chaque domaine isolé son plan de masse sur in1, sur son îlot ; le plan du
  domaine principal couvre la carte sauf les îlots (élargis de la distance) et les bandes. Les Gerbers les dessinent ainsi ; un via ne rejoint
  un plan que s'il tombe sur son cuivre (connectivité et routeur) ; une broche traversante d'un net de plan hors de sa région (un connecteur
  au bord) est reliée par une piste à un via posé dans la région. Au placement, la bande sous chaque barrière reste vide des deux côtés de la
  carte, et une pièce qui ne trouve pas de place n'en garde aucune (« non placé », PCBA-24).

Ce qui n'est pas fait : la ligne de fuite (creepage) le long de la surface, qui relève de l'analyse d'isolation (`#/creepage/board/…`) ; une
fente sous l'isolateur ; la tension de travail lue d'un modèle du système. La bande et l'îlot sont des rectangles : un îlot en L est vu
comme sa boîte.

## Nets haute tension : B2 hors des broches, B1 dedans (PCBA-14)

JP, 29 novembre 2026, par menu : « Corriger avant de commander ». Une carte commandée nue peut porter des nets de quelques dizaines de
volts à 0,2 mm de leurs voisins sur ses couches externes, loin des broches ; IPC-2221B (tableau 6-1, 31–50 V) demande 0,6 mm (B2) en
externe nu, 0,1 mm (B1) en interne — valeurs d'usage, norme non relue ici.

- **La classe** (`web/js/pcba/hv.js`) : un net est haute tension quand sa tension déclarée dépasse 30 V (`HV_V`), ou quand la carte le
  nomme dans `rules.hv` (sans tension : celle de `rules.isolation`, sinon 50 V). Entre lui et un autre net, la tension est la différence
  des deux tensions déclarées, sinon la sienne. Les couches externes se jugent nues sauf sur une carte vernie qui ne dit pas
  `rules.isolation.bare` (alors A5).
- **Où** : en couche interne, B1 partout ; en couche externe, B2 **hors de la courtyard** des pièces qui portent le net. Dans la courtyard,
  là où les broches sortent du boîtier, l'espacement est celui de la classe — le pas que IPC-2221B laisse au fabricant de la pièce. Sa
  colonne A6 (broche de composant, nue) vaut 0,4 mm à 31–50 V, plus que l'écart entre les pastilles d'un SOT-23-6 au pas de 0,95 mm :
  l'outil ne l'applique pas là, et le dit.
- **Le routeur** (`route_grid.js`, `route.js`) bloque B2 autour du cuivre haute tension hors des courtyards, B1 dedans, et fait coûter
  trois fois plus cher une couche externe hors des courtyards du net : il mène ces nets en couche interne et ne garde dehors que les
  sorties de broches. Un plan garde la distance du net haute tension partout (`art.js`).
- **Le contrôle** (`hv_drc.js`, règle PCBA-14, groupe « Isolation ») : une erreur hors courtyard sous B2 (ou en interne sous B1), une ligne
  d'info qui compte les approches tenues par le pas du boîtier ; « Prêt à commander » lit les mêmes erreurs.
- Une carte routée avant cette règle peut montrer des erreurs PCBA-14 ; routée de nouveau par `autoroute`, elle les perd, mais il peut rester
  des liaisons ouvertes à reprendre.

## Commander un prototype assemblé (JLCPCB)

PCBA › Fabrication, groupe « Commander un prototype assemblé » (`web/js/pcba/order_jlc.js`). L'atelier par défaut est **JLCPCB**, pièces
du catalogue **LCSC** ; PCBWay reste possible avec les mêmes Gerbers (seules les colonnes de la BOM et de la CPL changent).

- **Le paquet** (`<carte>-revX-commande-JLCPCB.zip`) : `-gerbers.zip` à téléverser tel quel pour la carte nue (cuivres, masques,
  sérigraphies, pâte, contour, perçages Excellon PTH et NPTH), la **BOM** (Comment, Designator, Footprint, puis LCSC Part #, Manufacturer, MPN),
  la **CPL** (Designator, Mid X, Mid Y en mm, Layer Top / Bottom, Rotation en degrés antihoraires, même origine que les Gerbers) et les notes
  de commande (en anglais pour l'atelier, la marche à suivre en français). La BOM et la CPL ne portent pas la note de la marque (voir
  `docs/BRAND.md`).
- **Le préréglage « JLCPCB, prix standard »** (`FAB.jlc` de `pcba/model.js`, menu « Classe de fabrication ») : piste et espace 0,1 mm,
  vias 0,6 / 0,2 mm (couronne 0,2 mm, la recommandée ; un trou de 0,2 mm sous une pastille d'au moins 0,45 mm est au prix standard), vias de
  puissance 0,8 / 0,4 mm ; `viaFor` réduit le perçage d'un via de classe pour garder la couronne. Le minimum absolu d'un trou métallisé reste
  0,15 mm (PCBA-11).
- **Les fichiers lus par l'atelier sont en ASCII et en anglais** (`ascii`, `commentOf`) : « 2,2 µF » devient « 2.2uF », « 4,7 kΩ » « 4.7k » ;
  la CPL donne le centre des pastilles (le corps d'un DPAK n'y est pas centré). Un composant `buy: false` (le joint soudé d'un flex : des
  pastilles, rien à acheter) n'est pas une ligne d'assemblage, comme les points de test et les mires.
- **Le connecteur de programmation en CMS** (`J-SWD-2x05-SMD`, empreinte `HDR-2xN-1.27-SMD`) : d'après le land pattern publié par Samtec pour
  FTSH-1XX-XX-XXX-DV (révision H, feuille 1, lue en image) — pastilles 0,74 × 2,79 mm, pas 1,27 mm, 6,86 mm hors tout, broches impaires sur la
  rangée du bas vue de dessus ; le bloc « Connecteur de programmation » le pose avec `smd: 1` (le traversant reste par défaut). La hauteur vient
  d'un résumé de la page LCSC de C5155080, à vérifier.
- **L'échantillon se juge à nu** (JP, 29 novembre 2026, par menu) : l'atelier ne vernit pas ce qu'on lui commande ; « Prêt à commander » mesure
  chaque paire de domaines isolés sans vernis (`barrierGaps` de `pcba/iso_gaps.js` : B2 en externe, B1 en interne, à la tension de travail) et
  en fait une erreur quand elle ne tient pas, au plus près nommée. Le contrôle de la carte garde le jugement du produit verni (A5) et dit, en
  information (PCBA-09), l'écart que demanderait la carte nue.
- **Une pièce porte `lcsc`** (et `mpn`, `maker`) : sur la carte (PCBA › un composant › Approvisionnement) ou sur le composant de la
  bibliothèque. Les sessions qui conçoivent une carte choisissent les références ; l'outil ne les invente pas.
- **« Prêt à commander »** (`orderReady`) dit ce qui bloque : composant sans référence LCSC, liaison à router, erreur du contrôle de la carte
  ou de l'ERC, limite de l'atelier non tenue (piste, espace, via, couronne, trou non métallisé, bord, épaisseur — `jlcChecks`), et ce qui
  coûte plus cher (vias fins).
- **Ce qui a été relevé** (29 novembre 2026, `JLC_SOURCES` — pages ouvertes et valeurs relevées par un agent de lecture, à relire sur la page) : la page des capacités (piste et espace 0,10 mm en 2 couches, 0,09 mm en
  multicouche ; via 0,15 / 0,25 mm, supplément sous 0,2 / 0,45 mm ; couronne minimale 0,18 mm en 2 couches, 0,15 mm en multicouche, 0,25 et
  0,20 mm recommandées ; trou non métallisé 0,5 mm ; cuivre à 0,2 mm du bord détouré ; épaisseurs ; finitions HASL, ENIG, OSP), l'article
  BOM (colonnes Comment, Designator, Footprint) et l'article CPL (Designator, Mid X / Mid Y en mm, Layer, Rotation antihoraire). **Pas lu** :
  l'article des Gerbers (adresse en 404), le nom de l'empilage 4 couches (absent de la page), une table de rotation (l'atelier n'en publie
  pas) — les corrections de rotation par boîtier (`ROT_OFFSET`) sont des propositions, à vérifier sur l'aperçu de placement de la commande.
- **Vérifié autrement qu'en relisant nous-mêmes** : les Gerbers et perçages de deux cartes conçues dans l'outil ont été lus par **gerbonara** (lecteur
  Python indépendant) — chaque couche s'ouvre, ses dimensions tombent dans le contour, le cuivre du dessus rendu en image est celui de la
  carte ; il a fait voir de la sérigraphie hors de la carte (corrigé : le contour d'un connecteur au bord est coupé au bord de la carte).
  Il ne reconnaît pas l'attribut « Plated » du perçage : l'atelier lit les noms PTH / NPTH. Pas fait : l'envoi à l'atelier, son DFM.

## Isolation d'une carte seule

L'écran **Isolation** analyse un assemblage, ou **une carte seule** : le menu « Ce que l'on analyse », en tête du
volet de gauche, liste les cartes (PCBA) puis les assemblages. Depuis le PCBA, la marche « Isolation » y mène ; de
l'Isolation, la marche vers le haut ramène au PCBA.

**Ce qui est mesuré.** La scène est bâtie du document de la carte, sans noyau géométrique
(`web/js/pcba/board_iso.js`) : le stratifié nu avec ses trous, et le **cuivre réel des deux couches externes** —
pastilles, pistes, vias. Le moteur est celui de l'assemblage (`analysis/cc_paths.js`) : la clearance dans l'air, le
creepage sur la surface, d'une face à l'autre par le bord ou par un trou nu.

- **Par potentiel.** Les nets sont regroupés par tension (« 24 V », « 5 V », « 0 V »…) : deux nets à la même tension
  ne se demandent aucune distance, et le verdict d'une paire de potentiels est celui de ses deux nets les plus
  proches — que le résultat nomme, avec la couche. Comparer chaque net à chaque autre demandait plus de trois cents
  paires sur la carte de démonstration ; par potentiel il y en a six, mesurées en une dizaine de secondes.
- **Une tension vient du PCBA.** Elle ne se tape pas dans l'Isolation ; un potentiel se dit seulement alternatif
  (case « AC » : la valeur est alors efficace).
- **Cuivre arrondi.** Un rond est décrit par un polygone qui l'**enveloppe** : une distance mesurée est égale à la
  vraie ou un peu plus courte (moins de 2 % du rayon), jamais plus longue. Quand le chemin est droit sur une couche,
  la distance est ensuite rendue **exacte** par le calcul entre les formes du cuivre, et l'écran le dit.
- **Pastille sans net** : un conducteur flottant, qu'un chemin peut franchir (d1 + d2).
- **« Functional » d'abord.** Sur une carte seule, les paires partent à « Functional » : entre deux nets d'un même
  circuit, aucun essai diélectrique ne fixe la clearance. C'est un **choix de l'outil**, écrit dans le calcul de la
  paire ; la paire qui sépare deux circuits (puissance ↔ commande) se monte à « Basic » ou à « Reinforced », et l'essai
  à 2 U + 1000 V la relève alors.

**Ce qui n'est pas mesuré, et que l'écran dit** (groupe « Ce que cette analyse regarde ») : les couches internes —
entre deux couches, c'est le stratifié qui isole — ; un plan de cuivre sur une couche externe ; les corps des
composants — ce qu'un composant ponte (optocoupleur, transformateur) a les distances de sa propre fiche — ; la vis
d'un trou de fixation, qui se regarde dans l'analyse de l'assemblage. Le cuivre d'une carte ne se voit pas encore
dans l'analyse d'un assemblage : un assemblage sans paire renvoie à la carte.

Le résumé de l'analyse est gardé sur la carte (`board.isolation` : conditions, niveaux, résultats), repris par le
guide du projet et par le rapport. Tests : `tests/node/board_iso.test.mjs`.

## Première carte (exemple du Labo)

Le bouton **Exemple : première carte** du PCBA (et du Labo vide) ajoute la carte la plus simple : une pile bouton CR2032,
deux boutons et deux DEL — chaque bouton allume la sienne, sans microcontrôleur. Elle est bâtie par
`tools/gen_demo_first.mjs` (50 × 34 mm, deux couches, routée, ERC et DRC sans erreur) avec les blocs **Pile** (`battery`)
et **Bouton et témoin** (`push_led`) et des points de test sur la pile et la masse. Ses essais et sa manipulation : voir
`docs/LABO.md` (« La première carte »).

## Le Rover : la carte d'interface (exemple mécatronique, v0.284.0)

> JP, 30 novembre 2026 : « montrer des exemples mécatroniques autre qu'une batterie car le marché visé de l'outil est la conception de produit
> mécatronique et les étudiants du bacc en conception » ; « on doit pouvoir montrer chaque exemple de section et aussi supprimer ces exemples ».

Le bouton **Exemple : le Rover** du PCBA (en tête, et dans le Labo vide, et sur la Table du labo) ajoute `RVR-PCBA`, la carte d'interface du
Rover, fictive, marquée `example: "roverBoard"` — **Retirer l'exemple** la fait quitter le produit avec son jumeau et sa place sur la table. Elle
est bâtie par `tools/gen_demo_rover_board.mjs` des seuls blocs de la plateforme (23 blocs, 107 composants depuis v0.286.0, 100 × 72 mm, quatre couches, classe
JLCPCB), routée à 100 %, ERC et DRC sans erreur ni avertissement ; ses données sont `web/js/demo/demo_rover_board_data.js` (la conception) et
`demo_rover_board_copper.js` (le cuivre), servies par `roverBoard()` de `web/js/demo/demo_rover_board.js`.

- **Alimenter** : la batterie 2S (6 à 8,4 V) sur un bornier, protégée (fusible, MOSFET P, TVS), abaissée à 5 V 3,5 A (v0.286.0 : 3 A pour l'ordinateur de bord — l'alimentation que la
  documentation de Raspberry Pi recommande pour un Pi 4, page « Power supply » lue le 30 novembre 2026 ; elle demande 5,1 V, la carte en donne 5,
  à vérifier contre l'ordinateur choisi — et 0,5 A pour la carte ; 70 % d'un régulateur de la classe 5 A en SOIC-8 à pastille thermique,
  `U-BUCK-SOIC8-EP`) pour l'ordinateur de bord et les capteurs, puis à 3,3 V. Le courant d'entrée reste de 3 A : 2,6 A à 7,4 V, 2,9 A à 6,8 V. Les plans : la masse en in1, **le 5 V en in2** — le rail qui porte le courant reçoit le cuivre, le 3,3 V est routé.
- **Calculer** : un MSPM0G3507 (la fiche CPU du Logiciel). Trois fonctions de broche lues pour elle dans SLASEX6C (tableau 6-2 p. 11, § 8.29 et
  tableau 8-16 p. 69–70) : **PWM_A sur PA15 et PWM_B sur PA16** — TIMA1_C0 et TIMA1_C1, les deux voies d'une même minuterie, au même 50 Hz —,
  **IMU_INT sur PA17**. DIN0, DIN1 et DIN4 (PB6, PB7, PB14) sont TIMG8_C0, TIMG8_C1 et TIMG8_IDX : le codeur de roue y va, sur l'interface de
  codeur en quadrature de TIMG8.
- **Deux blocs nés pour elle** : **Sortie servo ou ESC** (`servo_out` : barrette de 3 broches dans l'ordre des fiches de servo, 1 kΩ en série,
  47 kΩ à la masse pour qu'aucune impulsion ne sorte au démarrage ; la broche + porte le BEC de l'ESC d'une barrette à l'autre, jamais les rails
  de la carte) et **Entrée de contact sec** (`contact_in` : connecteur, rappel de 2,2 kΩ, 1 kΩ et 100 nF ; un contact NC fait d'un fil coupé un
  arrêt). L'**Amplificateur et filtre** prend un rappel de son entrée à la masse (`pd`) : le fil du capteur de distance coupé se lit 0 V.
- **Les noms des nets** : les broches du microcontrôleur gardent les noms que le Logiciel lit (PWM_A, DIN0, AIN0, UART_TX…) ; les connecteurs
  portent ceux de ce qu'ils servent (ESC_PWM, SERVO_PWM, +6V_BEC, BUMPER_IN, ESTOP_IN, DIST_IN, SHUNT_P / SHUNT_N, +7V4_IN) — la Table du labo
  y lit les appareils du système (`docs/LABO.md`, § 1 nonies).
- **Freiner, puis couper** (v0.286.0 — JP, par menu) : le second pôle de l'arrêt d'urgence arrive sur la carte (J10 : ESTOP_PWR_FEED et
  ESTOP_PWR_IN), nourri par son 5 V à travers un fusible réarmable ; le bloc **Coupure retardée** (`delay_off`) charge un condensateur de
  2,2 µF par 1 kΩ et une diode de signal (une Schottky fuirait des dizaines de microampères et raccourcirait la temporisation — le Labo l'a
  montré), le vide dans 240 kΩ et tient par un MOSFET la bobine du relais d'alimentation de l'ESC (J11 : +5V et ESC_RELAY ; le relais est dans
  le faisceau de la batterie). La coupure vient 0,41 s après l'ouverture du pôle (seuil typique de 2 V), entre 0,29 et 0,78 s selon le seuil
  du MOSFET — après le freinage du logiciel, même si le logiciel ne fait rien. Son essai du Labo relâche le pôle et mesure le temps jusqu'au
  relais tombé (simulé : 0,44 s). L'usage d'un arrêt de catégorie 1 (IEC 60204-1, non lue).
- **Le codeur** : les fils de son connecteur s'appellent ENC_RAW_A, ENC_RAW_B, ENC_RAW_Z (paramètre « Nom du codeur » du bloc `encoder_in`,
  v0.286.0) ; plus aucun net d'un connecteur ne porte le nom d'un bloc. Les nets internes d'un bloc (B3_SW, B18_TIMER…) gardent le leur.
- **Ce qui reste ouvert** est écrit dans sa revue (`review.open`) : les références exactes à choisir, ce que l'ESC et le servo choisis lisent,
  le calibre du relais de l'ESC et la temporisation mesurée sur la carte montée, la précision de l'oscillateur interne pour l'UART. Essais :
  `tests/node/rover_board.test.mjs`.

### Le jumeau s'accouple par ses trous (v0.287.0)

Le jumeau mécanique d'une carte reçoit l'interface de ses trous de fixation (`mountInterface` de `web/js/pcba/twin.js`) : un motif de vis
sous la carte, la vis tirée du diamètre des trous, la clé de la carte (`pcb_<id>`, « pcb_rvr-pcba »). Des entretoises, un emplacement sur une
plaque ou dans un boîtier, avec la même clé et le même motif, la prennent comme toute autre interface. Un jumeau né avant reçoit cette
interface une fois, s'il n'en avait aucune ; ce qu'il possède est gardé. Relus de la pièce, les trous du bloc « pcb » et ceux de l'interface
sont les mêmes trous, comptés une fois. Le Rover v2 : RVR-PCBA sur quatre entretoises M3 × 26, au-dessus du Raspberry Pi, dans son boîtier.

**Le motif est écrit dans le repère de sa face** (v0.332.0) : l'interface est sous la carte, sur la face −Z, dont le repère a u = X et
v = −Y (`FACES` de `web/js/cad/vec.js`). Un point du motif est donc (x − cx, −(y − cy)). Avant, il était écrit dans le XY de la pièce : tant
que le motif était symétrique (quatre trous aux coins), rien ne se voyait ; un motif détrompé sortait en miroir sur le jumeau (le Rover, lot
WP-01 : des trous en (4, 64) au lieu de (4, 4), et PCB-01 qui voyait un trou hors de la carte). `boardFromPart` relit de même un motif dans
le repère de sa face, sa rotation et son côté compris. Un jumeau né avant v0.332.0 avec un motif détrompé garde l'interface qu'il possède :
la retirer (le jumeau la reçoit de nouveau) ou la corriger. Essai : `tests/node/twin_mount.test.mjs`.

### Ce que porte une branche (v0.286.0)

La règle de largeur de piste demande, sur un net de puissance, la largeur du courant de tout le net (IPC-2221). Une branche qui ne nourrit que
des points de test et des résistances (un pont diviseur, un rappel) n'en porte qu'une petite part : le contrôle rejoint le cuivre du net sans
la piste ; si une moitié ne tient que des points de test et des résistances, la piste doit porter ce qu'elles laissent passer à la tension du
net (V / R, sommés) — `lightBranch` de `web/js/pcba/branch.js`, appelé par la règle PCBA-03. Un condensateur, un circuit intégré ou un
connecteur sur la branche la rend pleine ; un net qui a un plan n'a pas de branche. Un choix de l'outil, au registre des sources
(« branch-current »).

## Une carte de tout contour : ronde, polygone, profil de la pièce (v0.290.0)

Une carte n'est plus forcément un rectangle. Dans **Implantation › Contour et fixation**, le menu **Forme** :

| Forme | Ce que l'on entre | Ce que la carte garde |
|---|---|---|
| Rectangle | largeur, hauteur, rayon des coins | `size`, `r` — comme avant, rien ne change |
| Rond | le diamètre | `outline` : le disque en cordes à 0,05 mm au plus de l'arc, un sommet à 0°, 90°, 180° et 270° (le rectangle englobant vaut le diamètre) |
| Polygone | les sommets, un à un (ajouter, retirer) | `outline`, tourné dans le sens trigonométrique |
| Comme la pièce mécanique | rien : la pièce liée le donne | le profil de la pièce (`pcb.outline` : circle, poly, path, outer / holes), lu sans la construire |

Largeur et hauteur restent affichées, en lecture seule dès que le contour n'est pas un rectangle : c'est le **rectangle englobant**, celui que
l'atelier facture (`board.size`). Le contour d'une pièce est ramené pour que son rectangle englobant parte de (0, 0) ; ses trous suivent du même
vecteur, et `board.origin` garde où le (0, 0) de la carte tombe dans la pièce — le jumeau y remet ses composants et son interface de fixation.
**Les trous intérieurs du profil** : un trou rond de 6,5 mm au plus devient un perçage non métallisé ; un autre devient une **découpe**
(`board.cutouts : [{ kind: "cutout", pts }]`), détourée avec le contour. `web/js/pcba/outline.js` (pur), `boardFromPart` / `inheritFromPart` /
`twinOutline` de `web/js/pcba/twin.js`.

**Le jumeau** d'une carte qui dessine son contour (rond, polygone) reçoit `pcb.outline` (un `poly`, ses découpes en `holes`), jamais un
rectangle, et le suit ; revenue au rectangle, la carte lui reprend le polygone qu'elle lui avait donné (marqué `twin: true`) — **jamais le profil
propre d'une pièce** : une carte « Comme la pièce » laisse la pièce telle quelle.

**Tout ce qui lit la carte suit le polygone** : le placement accepte un courtyard seulement s'il est dans le contour, à 1 mm au moins du bord
(et du bord de l'atelier) et de toute découpe — un sommet rentrant d'un L qui entre dans le courtyard le refuse (`boxGap` de
`web/js/pcba/geom2d.js`) ; un connecteur de bord peut affleurer de 0,6 mm, comme sur un rectangle ; les zones des blocs se partagent la
**surface de la carte** (le polygone coupé par chaque rectangle), pas celle de son rectangle, et chaque zone se resserre sur ce qu'elle tient
de la carte. Le routage, le tracé à la main et le déplacement d'un bloc prennent les découpes pour des bords (`boardEdgeGap`) ; le contrôle
juge le cuivre au bord (PCBA-05) et les composants hors de la carte (PCBA-21, PCBA-22) sur le polygone ; un plan s'arrête au bord de chaque
découpe. **Fabrication** : le fichier du contour (`.GKO`, Edge.Cuts) porte le polygone et chaque découpe ; les notes donnent le rectangle
englobant comme dimension facturée ; la commande avertit qu'en panneau un contour non rectangulaire demande des bords techniques (rails) et des
languettes sécables (mouse bites) — `panelNote`. Une carte sans `outline` reste le rectangle `size` + `r`, comme avant (le contournement
d'avant, `size: [D, D]`, `r: D / 2`, marche toujours). Essais : `tests/node/pcb_outline.test.mjs`.

**Pas encore** : un sommet ne se glisse pas
dans la vue (il se tape) ; un contour « Comme la pièce » se relit en le choisissant de nouveau, il ne suit pas tout seul un changement de la
pièce ; la panelisation elle-même (rails, languettes) n'est pas dessinée.

## La bibliothèque du projet (v0.292.0)

Demande de JP (5 décembre 2026) : « permettre la bonification de la dB de compos et fonctions PCBA avec ce qui arrive d'un projet, car pour
l'instant on est gelés avec les trucs builtin simples ». La bibliothèque du métier (`pcba/library.js`) reste générique ; ce que le projet apprend
vit dans **`project.library`** (`pcba/project_library.js`) :

| Section | Une entrée | Clé |
|---|---|---|
| `components` | `{ id, kind, name, package, pins, desc, ratings, price, mpn, maker, lcsc, jlc, source }` — la forme de `library_parts.js` | l'id |
| `footprints` | `{ name, mount, desc, pads: [{ n, x, y, w, h, shape, drill, plated, layer, paste, mask }], body, courtyard, pin1, model, gen, source }` | le nom |
| `blocks` | un bloc écrit en données (étape 7 du programme) | l'id |

- **D'où vient une entrée** : `source = { how, by, at, file, url, note }` — `drawn` (dessinée à l'écran), `generated`, `kicad`, `json`, `board`
  (reprise d'une carte), `ai`, `import:<outil>`.
- **Une carte reste autonome** : un composant du projet qu'elle porte est **copié** dans `board.library`, marqué `from: "project"`, et suit la
  bibliothèque dans l'étape même qui change l'une ou l'autre (`syncBoardLibraries`, crochet de `main.js`). Une révision gelée, un dossier de
  fabrication, une carte envoyée à une IA gardent donc ce qu'il leur faut. Un composant que la carte définit elle-même (sans `from`) l'emporte.
- **Mettre dans la bibliothèque du projet** : un composant qu'une seule carte porte y passe d'un clic, son empreinte avec lui quand ni le projet
  ni la table intégrée ne la connaissent (`promoteComponent`).
- **Hors des points de restauration**, comme les Skills (`SKIP` de `core/history.js`) : revenir à un point n'en retire rien.
- **Fusionnée** entrée par entrée (`mergeLibrary`) dans le miroir d'équipe, « Lire le travail d'un coéquipier » et « Depuis Drive… » : une
  entrée nouvelle arrive, la plus récente (`source.at`) l'emporte, rien n'est effacé. Exporter et importer la bibliothèque en JSON :
  aperçu, puis une étape annulable.
- **Une pastille de la face opposée** (`layer: "bottom"`) : un interrupteur latéral, un contact dessous.
- **Ce qu'une carte nomme et que personne ne connaît** (`missingIn`, `completeBoardLibrary`) est listé au lieu de refuser la carte entière.
- **Écran** : PCBA › Vues classiques › **Bibliothèque** (`modules/pcba_library.js`) — à gauche, les entrées par nature ; au centre,
  l'empreinte à l'échelle (pastilles, perçages, zone d'occupation en pointillé, corps, broche 1) ; à droite, la fiche (achat, où elle sert,
  d'où elle vient) et « Poser sur la carte ». Le guide dit ce qui manque : une empreinte incohérente, un composant sans MPN ni LCSC.
- **Le savoir-faire d'un projet reste au projet** : il n'entre dans la bibliothèque de la plateforme que par une session de plateforme,
  rendu générique.

### Les empreintes : générer, dessiner, importer (v0.295.0)

Le cas tenu (JP, 5 décembre 2026) : une barrette CMS 2 × 4 au pas de 2,0 mm, rangées à 5 mm, faite en moins de deux minutes et posée
sur une carte sans quitter l'interface — Bibliothèque › « Générer une empreinte » (la barrette est la famille d'office) › rangées 2,
broches 4, pas 2, entraxe 5, pose CMS › « Ajouter et poser sur la carte » : l'empreinte `HDR-2x04-P2.00-R5.00-SMD`, son composant et
J4 sur la carte, en une étape annulable ; « Placer » lui trouve sa place.

- **Générer** (`pcba/footprint_gen.js`) : barrette (1 ou 2 rangées, tout pas, tout entraxe, CMS ou traversante, droite ou coudée), chip
  (0201 à 2512), SOIC · SSOP · TSSOP · MSOP, QFP, QFN · DFN avec pastille exposée, SOT-23 (3, 5, 6) et SOT-223, corps moulé SMA · SMB ·
  SMC, électrolytique CMS, quartz à quatre plots. Le **calcul nominal** des calculateurs du métier : Z = E + 2 × orteil,
  G = E − 2 L − 2 × talon, X = b + 2 × côté ; les **cibles de soudure** sont celles du niveau « Nominal » publiées par PCB Libraries
  (tableaux 7.01, 7.02, 7.06, 7.09, 7.10, 7.11 de leur guide, lus en image ; le fournisseur dit les tirer d'IPC J-STD-001G et d'IPC-7352).
  **IPC-7351 n'a pas été lu.** Les cotes des chips 0402 à 2512 sont **lues** sur la fiche Vishay D/CRCW e3 (document 20035, p. 11), qui
  donne aussi ses pastilles recommandées pour la refusion (choix « recommandées par Vishay ») ; le calcul reste à moins de 0,45 mm de
  l'envergure Z de Vishay (un essai le tient). Les cotes des autres boîtiers types sont **d'usage**, écrites de mémoire : la fiche du
  composant fait foi, et l'écran le dit. Un nom généré se relit (`parseName`) : une carte qui nomme `HDR-2x04-P2.00-R5.00-SMD` peut faire
  son empreinte depuis l'aperçu.
- **Dessiner** : pastille par pastille (numéro, x, y, largeur, hauteur, perçage, forme, face), le corps et la zone d'occupation ; ce qui
  cloche est dit en direct (`footprintProblems` : recouvrement, perçage plus grand que la pastille, couronne, zone d'occupation trop
  petite, pas de broche 1). Une empreinte du projet se modifie de même, et les composants et les cartes qui s'en servent suivent.
- **Importer** (`pcba/footprint_import.js`) : un `.kicad_mod` (KiCad 5 « module » à 9 « footprint ») — pastilles smd, thru_hole,
  np_thru_hole (une pastille sans numéro est nommée MP1, MP2…, comme à l'import d'une carte), formes, rotation (un quart de tour échange
  la taille ; un autre angle donne le rectangle qui la contient, son angle exact gardé dans `angle`, dit), perçage, face (`B.Cu` seule :
  `layer: "bottom"`), pâte, zone d'occupation (F.CrtYd), corps (F.Fab), modèle 3D nommé (non chargé) ; l'axe Y de KiCad, vers le bas, est
  retourné, et **l'origine est ramenée au centre de la zone d'occupation**, comme l'import d'une carte centre ses composants. **Un seul
  lecteur d'empreinte KiCad** (`kicadFootprintNode` : la géométrie dans le repère de l'empreinte, l'angle exact de chaque pastille — dans
  un `.kicad_pcb`, l'angle d'une pastille comprend la rotation de l'empreinte, qu'il retire) **et une seule conversion vers la
  bibliothèque** (`libraryFootprint`) : la même empreinte lue d'un `.kicad_mod` ou apportée par une carte (posée à 0°, 90° ou 37°) donne la
  même entrée (`tests/node/pcba_kicad_footprint.test.mjs`) ; un trou nu (non métallisé, la pastille de la taille du trou) est accepté.
  Ou une empreinte JSON :
  `{ name, kind, mount, pitch, rows, cols, pins: [{ number, x, y, pad: { shape, w, h, drill }, layer }], body: { w, h, height }, courtyard }`,
  ou le format de la bibliothèque. Ce qui a été lu, supposé et pas lu est dit avant d'ajouter.
- **Une réponse d'IA qui nomme ce que personne ne connaît** n'est plus refusée en entier (`boardAiCheck` de `modules/pcba_out.js`) :
  chaque empreinte ou composant inconnu est dit avec son bouton — générer (le nom dit ses cotes), importer, créer le composant ; le
  reste de la carte s'applique. Un composant de la carte qui ne nommait que son boîtier reçoit ses pastilles dès que le projet connaît
  l'empreinte (`syncBoardLibraries`) ; d'ici là, son contrôle électrique le signale (ERC-11).

## Quatre blocs de plus, chacun avec ses essais (v0.309.0)

Des gabarits génériques demandés par le programme du 5 décembre (`pcba/blocks_more.js`), dimensionnés comme à la main, chaque calcul
écrit ; leurs circuits intégrés sont des classes génériques de la bibliothèque — la fiche de la référence choisie fait foi :

| Bloc | Ce qu'il fait | Ports | Au Labo |
|---|---|---|---|
| `usb_pd_sink` — Puits USB-C Power Delivery | Embase USB-C, contrôleur de puits (`U-PDSINK-SOT23-6` : ses Rd sur CC, PG à drain ouvert), interrupteur P de sortie dont la grille est tenue par un pont et une Zener de 12 V, mesure de la tension obtenue | VOUT, GND, SENSE (une entrée analogique) | La tension demandée : la carte est reliée ; une autre (un chargeur sans PD) : elle reste coupée. **L'accord PD n'est pas simulé** : le banc pose la tension que le chargeur donnerait, et c'est dit |
| `buck_adj` — Abaisseur à consigne réglable | Régulateur à découpage ; une PWM filtrée (RF – CF) injecte un courant dans le nœud FB par RINJ : consigne à 0 → tension la plus haute, au maximum → la plus basse ; **RF compte dans le chemin continu** ; shunt et amplificateur de courant vers une entrée analogique — la limite est celle du logiciel, le régulateur garde la sienne cycle par cycle ; la tension **sans consigne** (broche en haute impédance au démarrage) est calculée et dite | VIN, VOUT, GND, VDD, DAC (`PWM_VSET`), ISENSE | Mise sous tension (DAC à la masse), puis la consigne de 0 au maximum : les deux bouts et la mesure du courant |
| `display_spi` — Petit écran couleur SPI | Barrette 1 × 8 au brochage d'usage des petits modules (GND, VCC, SCL, SDA, RES, DC, CS, BLK — **à vérifier sur le module acheté**), résistances série sur l'horloge et les données, rétroéclairage par PWM | VCC, GND, SCK, MOSI, CS, DC, RST, BL | L'horloge à 10 MHz au connecteur : niveau, temps de montée, fréquence |
| `encoder` — Codeur rotatif à bouton | Connecteur 5 voies du codeur de façade, rappels et filtres RC sur A, B et le bouton (valeurs d'usage) | VDD, GND, A, B, SW | A et B en quadrature (le retard d'un quart de période) ; l'appui et ses rebonds brefs gommés — un rebond plus long est l'affaire du logiciel, et c'est dit |

Leurs signaux reçoivent leur broche du microcontrôleur (`LCD_DC` est désormais une sortie logique ; un rail — « +24V_EN » — n'en est
jamais une). Le comportement de l'abaisseur au Labo suit la consigne qu'on lui injecte (`BUCK` de `pcba/lab_devices.js`), celui du
contrôleur de puits est neuf (`PDSINK`). Un essai les tient (`tests/node/pcba_more_blocks.test.mjs`).

La vue du PCBA s'appelle désormais **« Bibliothèque du projet »** (Vues classiques), pour ne plus se confondre avec l'écran Bibliothèque
de la barre du haut.

## Des blocs nés du projet (v0.306.0)

Un circuit que le projet a éprouvé devient un **bloc écrit en données** dans sa bibliothèque (`project.library.blocks`,
`pcba/data_blocks.js`) :

```
{ id, name, category, function, desc,
  params: { <clé>: { label, unit, default, min, max, options, text } },     // « {clé} » se remplace dans une valeur, un rôle, une tension
  parts:  [{ id, comp | part (une référence de fabricant), footprint, value, role, near, edge, nc }],
  nets:   [{ name, pins: ["U.1", "C1.2"], class, voltage, current }],
  ports:  { <PORT>: { net, dir, suggest, pool } },
  notes, calc, tests: [{ id, title, supply: [{ port, V, ilim }], load: [{ port, ohm }], measure: [{ label, at, unit, design, tol }] }] }
```

- **Vérifié avant d'entrer** (`blockSpecProblems`) : un identifiant qui n'est pas celui d'un gabarit du métier, une catégorie connue, des
  composants nommés une fois, chaque broche d'un net sur un composant du bloc, chaque port sur un net du bloc, son sens et son net d'office.
- **Compilé en gabarit** (`compileBlock`) et **mis au catalogue** (`registerDataBlocks`, à l'ouverture du projet et à chaque changement) :
  tout écran le voit — le choix des blocs d'une fonction, la fiche des gabarits, l'aperçu d'une réponse d'IA, le Labo (la première mise
  sous tension, et ses essais écrits en données : `dataTest` de `pcba/lab_bench.js`).
- **Un composant par sa référence** (`part`) : le composant de la bibliothèque (du projet ou du métier) qui porte ce MPN ; aucun : la
  construction le dit. Une pièce du catalogue d'achat amène son numéro LCSC et sa classe JLCPCB.
- **Une carte garde une copie** des blocs écrits en données qu'elle porte (`board.blockTemplates`, `syncBoardBlocks`) : lue seule, elle
  se construit encore.
- **Un bloc d'une carte se met dans la bibliothèque** (`captureBlock`) : son circuit tel que son gabarit l'a construit avec ses paramètres
  d'alors, les références de fabricant de ses composants comprises.
- Importer, exporter, poser, retirer : PCBA › Bibliothèque du projet › « Blocs du projet ». Un essai le tient sur des blocs fictifs
  (`tests/node/pcba_data_blocks.test.mjs`).

## Chaque signal du microcontrôleur a sa broche (v0.304.0)

Ce qu'un projet réel a montré : l'UART, l'I²C et la DEL avaient leurs broches ; le CAN, les commandes des relais et les GPIO n'en avaient
aucune. Le gabarit du microcontrôleur offre des broches fixes aux fonctions courantes (CAN_TX, AIN0…, `MCU_PORTS`) ; **au-delà**
(`pcba/mcu_pins.js`, appelé à chaque construction d'un bloc) :

- **Ce qui attend le microcontrôleur** (`mcuNets`) : tout net relié au port d'un bloc dont le net d'office est un signal de microcontrôleur
  (l'entrée d'un relais → DOUT, l'émetteur d'un CAN → CAN_TX, une sortie analogique → AIN…), quel que soit le nom que lui donne le
  concepteur (RELAY_1). Sa classe vient de ce net d'office : ADC, PWM, CAN, UART, I2C, SPI ou GPIO (`signalClass`).
- **Une broche libre capable de le porter** (`assignPins`) : une GPIO prend n'importe quelle broche libre du port A, puis B (PC13 à PC15 en
  dernier) ; un périphérique prend une broche de sa table — une instance entière libre pour un CAN, un UART, un I2C, un SPI (CAN2 → PB9 /
  PB8 sur le générique). Les tables du générique sont celles de l'usage de sa famille, écrites de mémoire (`CAPS_SURE = false`, registre
  « mcu-pins-generic ») ; le MSPM0G3507 et le STM32G0B1 n'ont que les broches que leur fiche a fait lire : au-delà, le signal est **dit sans
  broche**, jamais deviné. Les broches de débogage ne sont jamais données.
- **Gardée** : l'attribution est écrite dans `board.pinmap` (net → broche) ; un bloc reconstruit retrouve ses broches ; une broche dont le net
  n'a plus rien d'autre est rendue.
- **Montrée** : le bloc du microcontrôleur dit « Broches du microcontrôleur » — chaque broche, son signal, sa classe, « gabarit » ou
  « attribuée » — et ce qui n'a pas de broche ; le guide le dit aussi. Les cartes d'exemple ne bougent pas (un essai le tient).

## Des blocs qu'on pilote, des ports vérifiés (v0.301.0)

Ce qu'un projet réel a montré (5 décembre 2026), refait ici sur des cartes fictives (`tests/node/pcba_block_steer.test.mjs`) :

- **La fiche de chaque gabarit** (`pcba/block_sheet.js`, `blockSheet`, Aide › « Blocs de carte », `#/help/blocs`) est lue dans son code :
  ses ports (nom, sens, net d'office, série), les broches qu'offre le microcontrôleur, ses paramètres (plage, choix), les composants qu'il
  pose. Les mêmes lignes partent vers une IA avec une carte (`sheetsForAi` dans `boardAiHelp`).
- **Un port inconnu est une erreur d'import** : `connect: { VIN: … }` sur `input_protection` (ports IN, OUT, GND) est refusé, avec le plus
  proche (« VIN → IN ? », `nearest` : un alias, puis la distance d'édition) — dans `addBlock`, `connectPort`, l'aperçu d'une réponse d'IA
  (`blockProblems`) et le guide d'une carte qui en porterait. Un port que de nouveaux paramètres retirent perd sa liaison à la reconstruction.
- **Aucun paramètre réinterprété en silence** (`paramProblems`) : un paramètre inconnu, une valeur hors de la plage (`pins=64` sur un gabarit
  de 32 ou 48 broches) ou hors des choix est dit — ce qui a été demandé reste sur le bloc (`asked`), le guide et le bloc le montrent.
  **Un paramètre laissé vide** (`""`) qui retombe sur sa valeur d'office est dit de même (v0.336.0 : « fiducials est vide : le gabarit
  retient sa valeur d'office, 3 ») ; un paramètre de texte marqué `empty` (« Nets à sonder » du bloc `test`, v0.331.0) tient la chaîne vide
  pour « aucun », et la fiche du gabarit le dit (`empty: true` dans `blockSheet`, ce que lit une IA).
- **`part=` et `footprint=` sur tout bloc** (le premier composant ; `block.pick`) **et tout composant de bloc** (`block.use = { <local>: { part,
  footprint, comp } }`) : une référence écrite sur le composant (le composant de la bibliothèque qui porte ce MPN prend sa place ; une pièce
  du catalogue amène son numéro LCSC et sa classe JLCPCB) ; une empreinte de la bibliothèque, du projet, ou un nom à générer
  (`R-0603@0402` : la classe sur une autre empreinte, refusée si ses pastilles ne portent pas ses broches). Le microcontrôleur lit ses
  références connues (`g0b1`, `mspm0g3507`) ; une autre est écrite sur le générique, et il est dit que ses broches sont celles du générique.
- **`conn_io`** : `layout: "2x4"`, `pitch: 2.0`, `mount: "smd"` — la barrette générée (`J-HDR-2x04-P2.00-R4.00-SMD`), au lieu de la 1 × 8
  d'office. **`relay`** : `terminal: 0` — les contacts sortent par les broches du relais, sans bornier.

## Une nomenclature qui s'achète (v0.297.0)

Ce qu'un projet réel a montré (5 décembre 2026) : des dizaines de composants sans numéro LCSC, aucune référence de fabricant. La
bibliothèque du métier reste générique (« Résistance 0603 », la valeur sur la pièce) ; un **catalogue de pièces réelles**
(`pcba/library_buy_data.js`) se pose dessus :

- **45 pièces lues** sur leurs pages publiques JLCPCB (`jlcpcb.com/partdetail/<LCSC>`, le 5 décembre 2026, par un agent de lecture) :
  résistances 0402, 0603, 0805 (de 1 Ω à 200 kΩ), condensateurs céramiques 0402 à 1206 (de 10 pF à 10 µF, C0G, X7R, X5R, leur
  tension), perles de ferrite, DEL rouge, verte et jaune, Schottky SS34, MOSFET N, TVS, fusible réarmable, quartz 12 et 16 MHz — chacune
  avec son fabricant, son MPN, son numéro LCSC et sa classe JLCPCB **basic** ou **extended**. Dix-sept numéros essayés de mémoire étaient
  autre chose sur leur page : la page l'a emporté. Prix et stock bougent : ils ne sont pas gardés.
- **Une ligne va à une pièce** (`buyMatches`) par sa classe générique, sa valeur (« 4,7 kΩ », « 100 nF 50 V », « 4k7 »), **la tension
  du net le plus haut** où elle se trouve (un condensateur de 10 V ne va jamais sur un net de 12 V), **ce que sa classe promet** (une
  diode de 75 V ne remplace pas la classe « 100 V » ; une ferrite de 200 mA ne remplace pas la classe « 1 A ») et sa couleur pour une DEL ;
  basic d'abord. Trois classes nouvelles portent des pièces du catalogue : `FB-0805`, `F-PTC-1206`, `D-SCH-SMA-40`.
- **« Rendre achetable »** (Nomenclature, section « Achat ») : aperçu de ce qui sera écrit et de ce qui reste à choisir (avec pourquoi),
  puis une étape annulable ; un choix déjà fait n'est jamais remplacé. La classe JLCPCB (`jlc`) suit la pièce quand son bloc se
  reconstruit.
- **La commande** (`orderReady`) refuse une ligne sans MPN comme une ligne sans numéro LCSC, et compte les lignes « extended » (frais de
  chargement par ligne) et celles dont la classe n'est pas dite. La nomenclature montre le numéro LCSC (modifiable) et la classe JLCPCB.
- Une note de pièce dit ce qui compte : la DEL verte du catalogue est une InGaN (Vf 3,3 V à 20 mA — sous 3,3 V elle ne s'allume pas) ;
  un quartz dit sa capacité de charge.

## Importer une carte faite ailleurs (v0.294.0)

PCBA › « Importer une carte… » : un projet KiCad (`.kicad_pcb`, `.kicad_sch`, `.kicad_pro`, ou le dossier en `.zip`) est lu, montré
avant d'entrer (aperçu, comptes, ce qui n'est pas lu, ce qui est approché, ERC et DRC), puis ajouté en une étape annulable ; ses
empreintes vont dans la bibliothèque du projet, et tout ce qui est lu porte l'origine `externe:KiCad`, verrouillé d'office. Un modèle
ODB++ (v0.302.0), un dossier de fabrication Gerber + perçage + IPC-D-356 (v0.307.0) et un fichier IPC-2581, celui d'Altium compris
(v0.314.0), se lisent aussi ; « KiCad », en tête d'une carte, écrit son projet KiCad, et son retour se lit en trois voies — les retouches de KiCad reprises et
verrouillées, ce qu'Orbit a changé depuis gardé (v0.317.0). Tout est dit dans `docs/IMPORT_PCB.md`.

## Les connecteurs du jumeau, par leur série (v0.335.0)

Le jumeau mécanique d'une carte dessine chaque connecteur dont le motif appartient à une série de la bibliothèque par le **modèle de sa
série** (`pcba/board_connectors.js`), et non plus par une boîte : le modèle est **déplacé** sur les pastilles — sa broche 1 sur la pastille 1 —,
jamais étiré ; s'il manque une pastille de plus de 0,05 mm, le motif n'est pas celui de la série et le connecteur reste une boîte, et c'est dit.
La rotation et la face suivent la convention de la carte (une pièce au verso est retournée autour de son Y). Ses contacts sont des corps aux
nets de leurs broches ; chaque connecteur reçoit une interface « Raccordement » (`CN_<repère>`, clé `pcb_<carte>_<repère>`) où s'accouple le
boîtier d'en face fait pour lui (`core/board_mating.js`, voir `docs/HARNAIS.md` § 4 bis). Les picots traversants dépassent sous la carte de leur
queue publiée moins l'épaisseur de la carte (JST PH : 3,4 − 1,6 = 1,8 mm) : ils comptent dans l'encombrement.

## 9. Ce qui est vérifié, ce qui ne l'est pas

- **Vérifié par les tests** : bibliothèque et blocs (chaque composant, chaque broche citée), dimensionnements contre
  le calcul à la main, synthèse, placement, routage sans défaut d'isolement, chaque règle provoquée seule, relecture
  de chaque fichier Gerber et Excellon par le lecteur du dépôt, rapports Word (ouverts par une bibliothèque Word
  indépendante et par LibreOffice) et PDF.
- **Non vérifié** : les fichiers n'ont pas encore été ouverts dans un visualiseur Gerber tiers ni envoyés à un
  atelier ; la netlist IPC-D-356A suit le format à colonnes fixes mais n'a pas été validée par un outil d'essai.
  Faites relire le dossier par l'atelier avant la première commande.

## 10. Limites

- Vias traversants seulement ; pas de paires différentielles routées ensemble, pas d'égalisation de longueurs, pas
  de contrôle d'impédance.
- Plans pleins sur une couche entière, sans freins thermiques ; pas de zones de cuivre partielles.
- Composants orientés par quarts de tour.
- Le routeur donne un premier routage : sur une carte dense il laisse quelques liaisons (chiffres au § 3), à tracer
  à la main. Le tracé manuel est simple : pas de « pousser-écarter » des pistes voisines, pas d'arcs.
- Les 26 nouveaux blocs sont vérifiés par le contrôle électrique et par leurs calculs, pas encore sur une carte
  fabriquée ; les constantes propres à une classe de circuit (limite de courant d'un pont en H, gain d'un pilote
  pas à pas) sont typiques : la fiche technique de la référence choisie fait foi.
- Empreintes et prix typiques : la fiche technique et le devis font foi.
