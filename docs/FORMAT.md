# Le format `.dwiz` — un seul format pour tout le produit mécatronique

`.dwiz` (prononcé « di-wiz », pour **D**esign**Wiz**ard) est le format de fichier de la plateforme. Il a été conçu
pour trois lecteurs à la fois : **l'ingénieur ou le technicien** qui conçoit, **l'atelier** qui fabrique, et
**l'IA** qui aide l'un et l'autre. Un fichier `.dwiz` se lit de haut en bas comme une fiche d'atelier : pourquoi la
pièce existe, à quoi elle se raccorde, de quoi elle est faite, comment elle se fait, ce qu'il faut savoir.

Le nom et l'extension sont une proposition : ils tiennent dans deux constantes (`web/js/core/dwiz_names.js`).

## 1. Un exemple complet

```text
dwiz part/1 PN-0042 "Plaque d'adaptation"

# Pourquoi — l'intention de conception
function "Porte le capteur sur le bâti."
intent loads="5 N en bout" quantity=10
order quantity=4 need_by=2026-12-01

# À quoi elle se raccorde — ses interfaces, le contrat avec les pièces voisines
interface IF1 bolt_pattern side=A face=-Z at=[L/2, W/2] key=frame_mount partner=Bâti name="Fixation au bâti"
  params screw=M5 pattern={type: rect, nx: 2, ny: 2, dx: 80, dy: 50}
interface IF2 bolt_pattern side=B face=+Z at=[L/2, W/2] key=sensor_mount partner=Capteur name="Fixation du capteur"
  params screw=M3 pattern={type: rect, nx: 2, ny: 2, dx: 24, dy: 18}
  opts depth=through

# De quoi elle est faite — matière, procédé, matière première
material AL6061-T6
process cnc_milling
stock plate L=L W=W t=t

# Ses poignées — les paramètres que l'on règle
param L 105 min=105 max=400 step=1 unit=mm label=Longueur group=Enveloppe
param W 75 min=75 max=300 step=1 unit=mm label=Largeur group=Enveloppe
param t 5 min=3 max=50 step=0.5 unit=mm label=Épaisseur group=Enveloppe
param r 4 min=0 max=20 step=0.5 unit=mm label="Rayon des coins" group=Détails

# Comment elle se fait — les opérations, dans l'ordre de l'atelier
do outline id=contour profile={rect: [0, 0, L, W], r: r}
do interfaces
do deburr id=ebavurage

# Ce qu'il faut savoir — notes du dessin, révision, hypothèses
note "Casser les angles vifs 0,2 à 0,5 mm"
interview
  assume "Épaisseur 5 mm : taraudage M3, 1,5 × d = 4,5 mm en prise → taille du commerce suivante."
```

Rien n'y est caché : pas de binaire, pas d'identifiant opaque, pas d'esquisse à deviner. La géométrie est une
conséquence de ce texte ; la plateforme la construit avec un noyau B-Rep exact.

## 2. Les règles de la notation

| Règle | Exemple |
|---|---|
| La première ligne dit ce qu'est le fichier : genre/version, numéro, nom | `dwiz part/1 PN-0042 "Plaque"` |
| **Une instruction par ligne** : un mot, puis sa valeur | `material AL6061-T6` |
| Un bloc : le mot, puis des `nom=valeur` | `intent loads="5 N" quantity=10` |
| Les valeurs les plus parlantes s'écrivent sans leur nom, en premier | `stock plate L=L W=W t=t` · `do drill …` · `interface IF1 bolt_pattern …` |
| Une ligne **en retrait** précise la ligne du dessus | `  params screw=M5 …` sous `interface …` |
| Une ligne en retrait qui commence par `nom=valeur` continue la ligne du dessus | pour couper une ligne longue |
| `#` commence un commentaire | `# Pourquoi — l'intention` |
| `mot = valeur` écrit une valeur brute, telle quelle | `param wall = 3` · `parts = []` |

**Valeurs.**

| Forme | Exemple | Lu comme |
|---|---|---|
| Nombre | `12` · `-0.5` · `1e-3` | un nombre |
| Mot nu | `AL6061-T6` · `+Z` · `M5` · `L/2` | un texte (ou une formule simple) |
| Texte entre guillemets | `"Rayon des coins"` · `« Ébavurer »` | un texte |
| Formule entre parenthèses | `(L - 2*inset)` · `(max(t, 2))` | une formule des paramètres |
| Liste | `[L/2 - 30, W/2]` | les formules s'y écrivent nues, séparées par des virgules |
| Bloc en ligne | `{rect: [0, 0, L, W], r: r}` | des `nom: valeur` |
| Texte long | `step <<<` … lignes … `>>>` | un texte de plusieurs lignes, tel quel |
| `true` · `false` · `null` | | vrai, faux, vide |

Unités : millimètres, degrés, grammes. Axes : X à droite, Y vers l'arrière, Z vers le haut.

## 3. Sans perte, et jumeau du JSON

`.dwiz` est une **notation** du modèle de données de la plateforme, pas un second modèle. Tout document a un jumeau
JSON exact : `fromDwiz(toDwiz(x))` redonne `x`, pour toute pièce, tout assemblage et tout projet — c'est vérifié par
les tests sur tous les gabarits et les deux projets de démonstration. Le JSON reste accepté partout (collage, dépôt,
import, réponse d'une IA).

Ce qu'un module ne connaît pas encore n'est jamais perdu : une clé inconnue est écrite `clé valeur`, relue telle
quelle, et rangée sous « Autres données ». Un fichier écrit par une version plus récente reste lisible par une plus
ancienne, et inversement.

## 4. Les genres de document, et les noms à venir

Le genre est le premier mot après `dwiz`. Il donne l'ordre de lecture du document et les mots de ses listes.

| Genre | Fichier | Contenu | Mots propres |
|---|---|---|---|
| `part` | `PN-0042.part.dwiz` | une pièce : intention, interfaces, matière, opérations | `interface`, `param`, `do`, `note`, `assume`, `asked`, `component`, `zone`, `net`, `inside`, `outside`, `body` |
| `assembly` | `DRV-ASM.assembly.dwiz` | pièces posées, interfaces accouplées, isolation | `place`, `mate`, `net` |
| `project` | `variateur.project.dwiz` | le produit ; ses pièces et assemblages suivent, un document après l'autre | `physics`, `log` |
| `software` | `RVR-SW.software.dwiz` | un logiciel embarqué : ses objets, ses liaisons, ses exigences, ses essais, son banc | `object`, `wire`, `requirement`, `test` |
| `reqs` | `exigences.dwiz` | les exigences du produit, toutes les colonnes de DynamiteAgile | `req`, `alloc`, `load` |
| `icd` | `icd.dwiz` | l'interface avec l'OEM, gelée en révision ([ICD.md](ICD.md)) | `line`, `pin`, `revision` |
| `case` | `RVR-2200-04.case.dwiz` | les cas de charge d'une pièce ou d'un assemblage | `load`, `source`, `held_t`, `sensor`, `cut`, `zone`, `other_case` |
| `physics`, `memory`, `skills` | `calculs.dwiz`, `memoire.dwiz`, `skills.dwiz` | les calculs gardés, la mémoire, les règles maison — fichiers du paquet d'échange | `run`, `entry`, `skill`, `rule` |

### Carte électronique (`board`)

Une carte est un document du genre `board` (brique PCBA, voir [PCBA.md](PCBA.md)) ; un projet porte ses cartes à la
suite de ses pièces et de ses assemblages. Elle se lit dans l'ordre où on la conçoit :

```
dwiz board/1 DRV-CTRL-PCBA "Carte de contrôle du variateur"
function F1 parent=null kind=principale name="Alimenter la logique à partir du 24 V"
  criterion name="Tension d'entrée" level="18 à 30 V" flex=F0
function F1.2 parent=F1 kind=technique name="Abaisser 24 V vers 5 V, 1 A" block=B3
block B3 buck name="Régulateur abaisseur" function=F1.2 zone=[1.5, 58.5, 27.5, 24]
  params vin=24 vout=5 iout=1 ripple=30
part U1 U-BUCK-SOT23-6 block=B3 at=[14.5, 71] rot=180
net +5V class=power voltage=5 current=1 pins=[L1.2, C5.1, C6.1, R2.1]
board size=[60, 90] r=2 t=1.6 layers=4 copper=35 finish=ENIG
  coating type=AR thickness=50 sides=both
plane GND in1
track +5V top w=0.5 pts=[[14.5, 66.2], [14.5, 64]]
via GND at=[16, 70.25] d=0.8 drill=0.4
```

| Mot | Sens |
|---|---|
| `function` | une fonction de l'arbre fonctionnel ; `criterion` ses critères ; `block` le bloc qui la remplit |
| `block` | un bloc de circuit : gabarit, paramètres, zone d'implantation, raccordements |
| `part` | un composant : repère, composant de la bibliothèque, valeur, position, rotation, face |
| `net` | un net : classe, tension, courant, broches |
| `board` | la carte nue : contour, épaisseur, couches, finition, `coating` (vernis), `hole` (trous) |
| `plane`, `track`, `via` | le cuivre |
| `lab` | ce que le Labo garde ([LABO.md](LABO.md)) : `reading` (un relevé mesuré : essai `bloc/essai`, `what`, `value` en SI), `skip` (un essai mis de côté), `note` (une remarque sur un essai) |
| `component` | un composant ajouté à la bibliothèque du métier, avec ses `pin` et ses `pad` |

Noms réservés aux modules à venir — le format s'étend, la notation ne change pas (`reqs/1` est la liste des exigences d'un produit ; `requirement` reste réservé au document d'une seule exigence, `review` au document d'une décision de revue) :

| Genre | Module | Contenu prévu |
|---|---|---|
| `order` | Commande | lot de pièces à fabriquer : quantités, date voulue, atelier, prix et délai reçus |
| `test` | Essai | plan d'essai de laboratoire : mesure, valeur prévue par la physique, valeur mesurée |
| `schematic` | Schéma | schéma électrique dessiné à la main, feuille par feuille |
| `harness` | Faisceau | câbles, connecteurs, longueurs, cheminement entre interfaces électriques |
| `firmware` | Micrologiciel | brochage, périphériques, paramètres du CPU liés aux interfaces de la carte |
| `requirement` | Exigence | ce que le produit doit faire, relié aux pièces, analyses et essais qui le prouvent |
| `review` | Revue | décision de revue de conception : verdicts, réserves, signatures |

Une pièce, un assemblage et une carte portent aussi, sous `plan`, ce que l'humain ajoute à leur **gamme** — une note
par phase (`notes`), des points à discuter (`point`), l'ordre de montage (`order`) ; la gamme elle-même se recalcule
du modèle. Voir [GAMMES.md](GAMMES.md).

Un projet porte aussi son **historique**, sous `history` : `v`, `head` (le point « vous êtes ici »), `objects`
(chaque artéfact rangé une fois, en texte JSON, sous l'empreinte de son contenu) et `points` (pour chacun : `id`, `n`,
`parent`, `branch`, `at`, `by`, `kind` — `manual`, `ai`, `before`, `merge`, `import`, `fea` ou `export` (posé quand le paquet d'échange part : la base de son retour) —, `label`, `note`, `journal`, `context`
et `tree`, la liste « artéfact → empreinte » ; `merged` pour un point de fusion, `demo` — la date de l'ajout — pour un
point venu d'une démonstration après la copie). Un point d'une démonstration est reconnu par son `at` et son `by`. Le
`created` du projet n'entre pas dans `tree`. Il ne part ni vers une IA ni dans un miroir d'équipe. Voir [HISTORIQUE.md](HISTORIQUE.md).

**Ajouter un genre ou un mot** se fait dans un seul fichier, `web/js/core/dwiz_names.js` : l'ordre des sections, et
pour chaque liste le mot de ses lignes et les valeurs écrites sans leur nom. Le lecteur et l'écrivain
(`web/js/core/dwiz.js`) sont génériques et ne changent pas.

## 5. Le vocabulaire d'une pièce

Le vocabulaire complet (familles, procédés, matériaux, types d'interface, formes de matière première, verbes
d'atelier, opérations du noyau) est dans [PART_LANGUAGE.md](PART_LANGUAGE.md). En bref :

- **`intent`** — `loads`, `environment`, `quantity`, `priority` : pourquoi la pièce existe.
- **`memory`** (projet) — la mémoire du projet : une ligne `entry` par entrée (`entry M-024 decided title=… why=… at=… by=… links=[…]`),
  juste après la description, ses comptes et son mini-scrum en commentaire ; **hors des points de l'historique**, fusionnée par
  numéro avec le fichier d'un coéquipier. Genres : `next`, `waiting`, `question`, `decided`, `rejected`, `parked`, `session`.
  Voir [MEMOIRE.md](MEMOIRE.md).
- **`aiJournal`** (projet) — les réponses d'IA appliquées par la porte « Avec l'IA » de l'Atelier, la plus récente en
  tête, vingt au plus : `id`, `when`, `ask` (la phrase), `created` (`kind`, `id`), `modified` (`kind`, `id`, `before` —
  l'artéfact tel qu'il était). C'est ce qui permet de revenir à avant une réponse ; voir `docs/IA.md`.
- **Dossiers** — `folder: "nom"` sur une opération d'une pièce ou sur une instance d'un assemblage : le dossier où la
  ligne est rangée dans la liste, rien de plus. Un dossier range, il ne change rien : l'ordre des opérations reste celui
  de la construction, les instances gardent leur place et leurs accouplements, et la signature d'un artéfact l'ignore
  (une pièce libérée n'est pas « modifiée » parce qu'on a rangé ses opérations). Voir `web/js/core/folders.js`.
- **On / Off** — `suppressed: true` sur une opération (elle n'est pas faite), `alts: [valeur, …]` dans un paramètre (les
  autres valeurs gardées à côté de `value`), `off: true` sur une instance d'assemblage (elle ne compte pour rien, ses
  accouplements attendent). **`variants`** (pièce) — les cousines gardées sous un nom : `name`, `off` (les opérations
  mises de côté), `params` (la valeur de chaque paramètre) ; **`variantOn`** (pièce et assemblage) — le nom de la variante
  en cours, qui suit l'arbre. **`variants`** (assemblage) — `name`, `off` (les instances
  mises de côté). **Sous-assemblage** — une instance d'assemblage nomme une pièce (`part`) ou un assemblage (`asm`) ; un
  accouplement nomme une pièce d'un sous-assemblage par son chemin (`s5~i1`). Voir
  [SOUS_ASSEMBLAGES.md](SOUS_ASSEMBLAGES.md). **`cases`** (projet) — les cas de charge de la Simulation de chaque pièce ou assemblage, une entrée sous son
  `id`. L'entrée porte le cas **en cours** : `kind` (structure · thermal · modal · fluid), `modes` (modal : combien de modes, 1 à 20, 6 d'office), `net` (fluide : le réseau 1D — `fluid`, `T` °C d'entrée, `Q` L/min, `P` W pris par le liquide, `segs: [{ id, name, shape rect · round, a, b ou d (mm), L (mm), eps (µm), K, n, heated, off? }]`), `coolant` (thermique : les parois d'un canal refroidies par ce réseau, `[{ region, off? }]`), `cells`, `fsTarget`, `fixed`, `loads`, `power`, `fixedT`, `conv`,
  `cuts`, `zones`, `places`, `placeSeq`, `sensors` (ce qui y est à Off porte `off: true`) — `sensors` : les
  instruments posés sur le produit, `{ id (TC1, SG2), kind (temp | gauge), at [x, y, z], name?, body?, n (la normale de
  la face d'une jauge), angle (son axe, en degrés dans ce plan), rosette?, ask? }`, lus sur le résultat sans rien changer
  au calcul ; une simulation gardée (`simulations`) porte leurs lectures sous `sensors` — et, quand la pièce en garde
  plusieurs : `name` (le nom du cas en cours, « Cas 1 » par défaut), `others: [{ name, …les mêmes clés }]` (les cas rangés)
  et `at` (la place du cas en cours dans la liste). Voir [VARIANTES.md](VARIANTES.md).
- **`order`** — `quantity`, `need_by`, `note` : la commande du prototype.
- **`look`** — `color` (`"#rrggbb"`), `opacity` (0,2 à 1), `pattern` (un motif : `camo-forest`, `camo-jungle`,
  `camo-desert`, `camo-snow`, `camo-urban`, `camo-navy`), `sheen` (`matte`, `gloss`, `metallic` — `satin`, la vue
  ordinaire, ne s'écrit pas) : l'apparence de la pièce **à l'écran**, choisie par son concepteur. Ce n'est pas une
  finition ; absente, la pièce a la couleur de sa matière. Elle n'entre pas dans la signature de la pièce (revue,
  révision). **Une occurrence d'un assemblage porte le même bloc** (`instances[].look`) : l'apparence de cette pièce
  — ou de tout ce sous-assemblage — dans cet assemblage ; elle l'emporte sur celle de la pièce, et l'assemblage du
  dehors sur celui du dedans. Voir [ERGONOMIE.md](ERGONOMIE.md).
- **`interface`** — `bolt_pattern`, `planar`, `fit`, `cutout`, `rail`, `pins` ; côté `A` ou `B`, même `key` et mêmes
  `params` sur la pièce voisine.
- **`brief`** et **`review`** (projet) — ce que l'IA a retenu de l'entrevue d'un premier design (réponses, hypothèses,
  questions ouvertes), et le registre de la revue de conception : l'état, la note, la révision et l'historique de chaque
  artéfact. Voir [IA.md](IA.md).
- **`team`** et **`talk`** (projet) — le travail à plusieurs en miroir : à qui est ce miroir, les membres, le tampon et la
  lignée de chaque artéfact, les conflits en attente ; puis les messages, chacun sur le projet ou sur un artéfact. Voir
  [EQUIPE.md](EQUIPE.md).
- **`plm`** (projet), **`pn`** et **`derivedFrom`** (pièce, assemblage, carte) — les révisions libérées : le numéro de
  l'article, celui dont il dérive, et chaque révision figée avec son contenu entier ; celle d'un assemblage note ses
  pièces (`uses`) et ses sous-assemblages (`subs`). Voir [REVISIONS.md](REVISIONS.md).
- **`drawing.asmBom`** (projet) — `flat` : le dessin d'un assemblage qui porte des sous-assemblages liste toutes les
  pièces ; absent : il liste son niveau, un sous-assemblage par ligne. Voir [DESSINS.md](DESSINS.md).
- **`stock`** — `plate`, `sheet`, `block`, `bar_flat`, `bar_round`, `tube_round`, `tube_rect`, `angle`, `profile`,
  `print`, `molded` : ce que l'on prend sur l'étagère. Une pièce moulée porte aussi une ligne **`mold`** (procédé, sens de
  démoulage, plan de joint, paroi, dépouilles, tiroirs, surépaisseur d'usinage) : voir [MOULAGE.md](MOULAGE.md).
- **`folded`** — une tôle pliée : `base` (longueur, largeur), `t`, `r` (rayon intérieur de tous les plis), puis une ligne
  **`flange`** par bord plié (`+X`, `-X`, `+Y`, `-Y` ; `h` hauteur extérieure ; `dir` `up` ou `down`) ; `relief` et `k` au
  besoin. Le bloc remplace `stock` : le brut est le flan développé. Voir [TOLERIE.md](TOLERIE.md).
- **`print`** — `dir` : le côté de la pièce qui regarde vers le haut de la machine quand elle est imprimée (`+Z`, `-Z`,
  `+X`, `-X`, `+Y`, `-Y`). Voir [PROCEDES.md](PROCEDES.md).
- **`do`** — verbes d'atelier `drill`, `tap`, `cbore`, `csink`, `ream`, `mill`, `groove`, `face`, `step`, `outline`,
  `turn`, `bore`, `break_edges`, `deburr`, `finish` ; opérations du noyau `box`, `cylinder`, `extrude`, `revolve`,
  `hole`, `pocket`, `pad`, `slot`, `boss`, `shell`, `fillet`, `chamfer` ; `do interfaces` marque l'endroit où la
  géométrie des interfaces est taillée.

## 6. Pourquoi ce format aide l'IA

- **L'ordre est celui du raisonnement** : intention, interfaces, matière, opérations. Une IA qui lit le début sait
  déjà à quoi sert la pièce avant de voir une cote.
- **Les mots sont ceux du métier** (`stock plate`, `do tap`), pas ceux d'un logiciel (`Sketch3`, `Extrude7`).
- **Tout est nommé** : une cote est un paramètre avec son libellé, ses bornes et son unité ; une formule dit d'où
  vient une position.
- **Une ligne = une décision** : un `diff` Git montre exactement ce qui a changé entre deux révisions.
- **Les erreurs nomment leur ligne** : « Ligne 12 : valeur sans nom après « do » : écrivez nom=valeur ».

## 7. Lire et écrire `.dwiz` dans un programme

```js
import { toDwiz, fromDwiz } from "./web/js/core/dwiz.js";

const text = toDwiz(part);        // pièce, assemblage, projet, ou liste de documents
const again = fromDwiz(text);     // l'objet d'origine, à l'identique
```

Les deux fonctions sont pures (aucune dépendance, aucun accès réseau) et fonctionnent dans le navigateur comme dans
Node.

## 8. Tous les genres de document

Une seule référence, la même que la page de l'Aide « Les formats » (`#/help/format`, lue de `web/js/core/format_ref.js`) ; un
essai tient ce document et elle ensemble (`tests/node/format_ref.test.mjs`).

**Les documents de la conception**

| Genre | Fichier | Ce qu'il porte | Où on le lit |
|---|---|---|---|
| `project/1` | `<Projet>.project.dwiz` | le produit entier : ses clés (`core/exchange_kinds.js`), puis ses pièces, ses assemblages et ses cartes, un document après l'autre ; son historique et sa mémoire compris | la sauvegarde, Google Drive, un coéquipier, Claude en coéquipier (`tools/mate.mjs`) |
| `part/1` | `<id>.part.dwiz` | une pièce : intention, interfaces, matière, procédé, matière première, paramètres, opérations, notes, apparence, gamme annotée ([PART_LANGUAGE.md](PART_LANGUAGE.md)) | Pièces, Atelier, la porte « Avec l'IA », le paquet d'échange |
| `assembly/1` | `<id>.assembly.dwiz` | un assemblage : instances (pièce ou sous-assemblage, `placement`), accouplements sur les interfaces, isolation, étiquettes, photo, gamme | Assemblage, la porte « Avec l'IA », le paquet d'échange |
| `board/1` | `<id>.board.dwiz` | une carte (PCBA) : fonctions, blocs, composants, nets, carte nue, règles, cuivre, carnet du Labo | PCBA, le bouton « IA », le paquet d'échange, l'import KiCad |
| `software/1` | `<id>.software.dwiz` | un logiciel embarqué : CPU, période, objets (`object`, un bloc par ligne) et liaisons (`wire`), exigences, essais, missions, le banc | Logiciel, le paquet d'échange |
| `reqs/1` | `exigences.dwiz` | les exigences du produit, toutes les colonnes de DynamiteAgile (`req`, une par ligne), leurs disciplines (`alloc`), oracles et décisions | Exigences, le paquet d'échange ; vers DynamiteAgile en .csv |
| `cost/1` | (aller-retour) | les prix du coût de revient : une ligne par article de la liste d'achat (`key`, quantité, `price`, `source`, `at`, `how`) et `buy`, le produit du commerce ; un prix que rend une IA reste « à confirmer » ([BOIS.md](BOIS.md)) | Coût, le bouton « IA » |
| `icd/1` | `icd.dwiz` | l'ICD, l'interface avec l'OEM : une `line` par valeur convenue, ses broches `pin`, ses révisions gelées `revision` ([ICD.md](ICD.md)) | Produit › ICD, le bouton « IA », le paquet d'échange |
| `program/1` | `programme/cadre.dwiz` | le cadre de programme : une `line` par valeur — coût cible, volumes, procédés, normes, délai, budgets (`limit`) —, ses révisions gelées `revision` ([PROGRAMME.md](PROGRAMME.md)) | Produit › Programme, le bouton « IA », le paquet d'échange |
| `sources/1` | `programme/sources.dwiz` | la bibliothèque de sources du projet : une `source` par document — référence, lecture `how`, par qui, quand, ce qu'il couvre, son fichier cité par son nom et son SHA-256 ([PROGRAMME.md](PROGRAMME.md)) | Produit › Programme › Sources, le bouton « IA », le paquet d'échange |
| `lots/1` | `programme/lots.dwiz` | les lots de travail : un `lot` par ligne — but, responsable, état, artéfacts, skills, tranche de l'ICD et des exigences, budgets —, ses critères `criterion` chiffrés, les jalons cochés ([PROGRAMME.md](PROGRAMME.md)) | Produit › Programme › Lots, le bouton « IA », le paquet d'échange |
| `experience/1` | `Expérience d'équipe — @<nom>.dwiz` | l'expérience d'un membre : une `lesson` par leçon confirmée — domaine, rangement, ce qu'on fait maintenant, qui l'a confirmée, de quel projet, retirée ou non —, ses règles maison skill par skill ; dans SON Drive, lue par les autres ([EXPERIENCE.md](EXPERIENCE.md)) | Produit › Expérience › « Expérience d'équipe » |
| `case/1` | `<id>.case.dwiz` | les cas de charge de la Simulation d'une pièce ou d'un assemblage : `load`, `source`, `held_t`, `sensor`, les autres cas `other_case` | le paquet d'échange |

**Les documents d'un aller-retour avec une IA**

| Genre | Fichier | Ce qu'il porte | Où on le lit |
|---|---|---|---|
| `drawing/1` | JSON ou .dwiz | la feuille d'un dessin : le cartouche du projet, l'anglais des textes, les notes, la coupe, les classes de cotes, les vues de détail (`core/ai_more.js`) | le bouton « IA » des Dessins |
| `loadcase/1` | JSON ou .dwiz | les cas de charge d'une pièce ou d'un assemblage, tels que la Simulation les confie | le bouton « IA » de la Simulation |
| `isolation/1` | JSON ou .dwiz | les réglages d'isolation d'un assemblage ou d'une carte | le bouton « IA » de l'Isolation |
| `dynamiteorbit/exchange@1` | `manifest.json` + un .dwiz par artéfact | le paquet d'échange de tout le projet ([ECHANGE.md](ECHANGE.md)) | Produit › Écosystème |

**Les autres fichiers du paquet d'échange** — chacun porte une seule clé du projet, écrite mot à mot : `product/1`
(`produit.dwiz` : nom, auteur, description), `drawings/1` (`dessins/dessins.dwiz` : cartouche, bloc de tolérances, anglais
des dessins), `lca/1` (`dfe/<id>.lca.dwiz`), `labtable/1` et `hilrig/1` (`labo/`), `pcba-library/1` (`bibliotheque/`),
`skills/1` (`skills/skills.dwiz`, une `rule` par règle maison), `frame/1` (`cadre/cadre.dwiz`), `memory/1`
(`memoire/memoire.dwiz`, une `entry` par entrée), `brief/1` (`contexte/entrevue.dwiz`), et en lecture seule `physics/1`
(`lecture-seule/calculs.dwiz`, un `run` par calcul gardé), `review/1`, `mvp/1`, `plm/1`, `swlab/1` ; `other/1` pour une
clé qu'aucune ligne ne déclare (`autres/<clé>.dwiz`).

## 9. Les conventions

| Sujet | Convention |
|---|---|
| Unités | Millimètres, degrés et grammes dans une pièce et un assemblage ; SI dans les calculs ; une carte en millimètres, ses fichiers de fabrication aussi. Un fichier ne contient jamais de pouces : les écrans convertissent. |
| Axes | Une pièce : X à droite, Y vers l'arrière, Z vers le haut. Une carte : origine au coin bas-gauche, X à droite, Y vers le haut, vue de dessus (`pcba/model.js`). |
| rot — un composant d'une carte | Degrés, sens antihoraire vu de dessus, multiples de 90. Un composant dessous (`side: bottom`) est d'abord mis en miroir autour de son axe Y local, puis tourné, puis posé à `at`. Dans un fichier de carte importé (KiCad), l'angle d'une pastille est son orientation absolue ([IMPORT_PCB.md](IMPORT_PCB.md)). |
| rot — une interface | La rotation du motif autour de la normale de sa face, en degrés (`cad/interfaces.js` : `rotateFrame`). |
| placement — une instance d'assemblage | `placement: { t: [x, y, z] (mm), r: [rx, ry, rz] (degrés) }` : le vecteur tourne d'abord autour de X, puis de Y, puis de Z (axes fixes, sens direct), puis se translate de `t` (`cad/vec.js` : `matFromPlacement`). Une instance accouplée prend sa place de ses accouplements ; `fixed` garde la sienne. |
| holes | Une carte : `board.holes: [{ at: [x, y], d, plated, land, kind: mount \| tooling }]` (land : 2 × d d'office). Le jumeau d'une carte : `pcb.holes: [{ at, d }]` ; un contour dessiné : `pcb.outline` et ses découpes en `holes`. Une pièce : les trous sont des opérations (`do drill`, `do tap`, `do hole`) ou viennent de ses interfaces (`do interfaces`). |
| Où vivent les blocs | Un bloc d'une carte nomme un gabarit (`template`) de la bibliothèque du métier (`pcba/blocks*.js`), avec ses paramètres et sa zone ; les composants que le projet ajoute vivent dans la bibliothèque du projet (`project.library`), chaque carte en garde une copie ; un bloc du logiciel est un objet d'un genre (`sw/sw_objects.js`). Un gabarit inconnu est refusé à l'import. |
| Identifiants | `id` : lisible, choisi ; `uid` : un UUID de version 8, dérivé de l'endroit tant qu'il n'est pas écrit, gardé ensuite à travers les renommages ; `origin` : `auto` · `ia` · `humain` · `externe:<outil>` ; `locked` : ce qu'une régénération ne touche pas — d'office pour `humain` et `externe` ([ECHANGE.md](ECHANGE.md) § 2) ; `ext` : ses identifiants dans les outils d'où il vient, une clé par outil (`ext.kicad`, `ext.odb`, `ext.altium`), gardés tels quels, hors des empreintes et de la signature de revue. |
| Formules et mots réservés | Une valeur entre parenthèses est une formule des paramètres ; ses fonctions et constantes sont des noms réservés — `min`, `max`, `abs`, `sqrt`, `floor`, `ceil`, `round`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `hypot`, `pow`, `clamp`, `if`, `pi`, `PI` (`RESERVED` de `cad/expr.js`) : un paramètre ne s'appelle pas ainsi, et l'outil dit pourquoi ([PART_LANGUAGE.md](PART_LANGUAGE.md)). |
| Chaîne cinématique | Ce qui fait tourner : une pièce qui entraîne déclare sa sortie, une interface `drive` côté A (`params.kind` : shaft · pinion · pulley · spline ; `drives` : [{ `part`, `iface`, `n`, `sure` }], ce qu'elle doit entraîner, un exemple tant qu'une personne ne l'a pas confirmé) ; un engrenage ou une courroie est une ligne `relation` de `relations` (id dans la suite des joints, `kind` gear · belt, `a` et `b` : `{ inst, iface }`, `ratio` : tours de a pour un tour de b, `off`) ; un ajustement `fit` transmet le couple par serrage (lettre de l'arbre p à zc) ou par `params.torque` (key · flat · setscrew · spline · pin · press). La chaîne se lit par `core/drive_chain.js` (DFA-12) ; voir [JOINTS.md](JOINTS.md) (« La chaîne cinématique »). |
| Mates géométriques | Un assemblage peut aussi placer une pièce par sa géométrie — une face, une arête, un point — dans `geomates` (une ligne `geomate`), à côté de ses accouplements par interfaces ; leur forme est dans [JOINTS.md](JOINTS.md) (« Les mates géométriques »). |
| Connecteurs branchés | Sur le jumeau d'une carte, chaque connecteur d'une série porte `model` dans `pcb.components` (`series`, `n`, `d`, `key`, `nets`), réécrit de la carte ; son interface « Raccordement » `CN_<repère>` (clé `pcb_<carte>_<repère>`) naît à la construction. Un module du commerce déclare les siens dans `connectors` (`ref`, `series`, `poles`, `at`, `face`, `rot`, `nets`, `draw`) : l'outil dessine l'embase et écrit son interface (clé `mod_<pièce>_<repère>`). Le boîtier d'en face est une pièce dont `library.mates` est cette clé ; le bout d'un harnais le nomme par `inst`. |
| Harnais | Une pièce de procédé `harness` porte son bloc `harness` : connecteurs (`end`), embranchements (`breakout`), segments (`via` : un point ou un clip `{ inst }`), fils (« P1.2 » → « P2.1 », `awg`, couleur IEC 60757, `net`, `amps`), gaines (`cover`). Le chemin s'écrit dans le repère de l'assemblage `asm` ; ses opérations `sweep` sont réécrites de ce bloc ([HARNAIS.md](HARNAIS.md)). |
| Marquage | Une pièce porte son marquage dans `marking` : une ligne `mark` par dessin posé sur une face (procédé `pad_print` · `screen_print` · `label` · `overlay` · `laser`, `w`, `h`, `turn`, `on` : un point et la normale de la face), son motif, ses légendes, ses pictogrammes et ses fenêtres claires. Une finition : il va sur le dessin ([MARQUAGE.md](MARQUAGE.md)). |
| Fil du bois | Une pièce de bois massif (et de contreplaqué) dit l'axe de ses fibres dans `grain` : `x`, `y` ou `z`, dans le repère de la pièce. Le mouvement saisonnier se lit en travers du fil ; un MDF n'a pas de fil ; une pièce de bois sans fil est dite au guide (WD-01) ([BOIS.md](BOIS.md)). |
| Finition du bois | Une pièce de bois dit sa finition dans `woodFinish` — une couche (un objet) ou une liste de couches, la première posée d'abord ; chaque couche : `kind` (`paint` · `stain` · `clear` · `oil`), `color` (un nom, jamais une marque), `coats` (1 à 6), `faces` (`all` · `show` · `top`). Elle va sur le dessin (« Finish »), dans la gamme, la liste d'achat et la notice ; `finish`, texte libre, reste lu quand elle manque ([BOIS.md](BOIS.md)). |
| Assemblages du bois | Six interfaces : `wood_screw` (A : trou de passage ; B : avant-trou d'après le bois de B, 7 × d), `nail` (aucun trou dessiné ; le clou ≥ 3 × l'épaisseur de A, d'usage), `dowel` (deux trous borgnes), `finger_joint` (A : le bout qui se voit ; B : la face qui le reçoit ; un nombre impair de doigts), `dado` (A : la planche qui entre ; B : la rainure), `mortise_tenon` (A : la mortaise du pied ; B : le tenon de la traverse, ses joues et ses épaulements ; collé ; « w » le long du u de la face, « T » le long de son v — sur une face de côté, `rot: 90` pour une hauteur verticale ; proportions d'usage, `tenonFor`). Pour un assemblage d'angle, le repère de A entre dans la pièce de l'épaisseur de B, celui d'un tenon de sa longueur dans sa traverse : les deux repères se rencontrent où les pièces se touchent ([BOIS.md](BOIS.md)). |
| Exemples et confirmations | Une valeur que l'outil ou une IA propose est un exemple (`sure: false`, `example`) jusqu'à ce qu'une personne l'entre ou la confirme ; une réponse d'IA ne confirme jamais. Un relevé du Labo ou du HIL rig n'est jamais écrit par une IA. |

## 10. Ce que l'import accepte, refuse, met à jour

**Il accepte** — le .dwiz et son jumeau JSON, partout (collage, dépôt, import, réponse d'une IA) ; une clé inconnue,
écrite et relue telle quelle (« Autres données » ; « autres » dans un paquet d'échange) ; un fichier d'une version plus
récente ou plus ancienne ; un STEP (AP203, AP214, AP242) pour une pièce faite ailleurs ; un .zip de .dwiz / .json ; un
paquet d'échange entier, un dossier ou ses seuls fichiers changés avec leur manifeste ; l'export .csv de DynamiteAgile.
**Une seule lecture de la réponse d'une IA** pour toutes les portes (`core/ai_answer.js`) — le bouton « IA » de chaque
studio, la porte « Avec l'IA » de l'Atelier, « Rapporter un paquet » : le texte collé, un .dwiz ou un .json, un .zip de
plusieurs artéfacts (un .dwiz chacun, nommés `<id>.part.dwiz`, `<id>.board.dwiz`… ; ses notes .md dites, pas appliquées),
choisis ou déposés sur la fenêtre ; un paquet d'échange complet (son `manifest.json` dit `exchange@1`) va à la lecture en
trois voies, jamais lu comme une simple réponse. Un élément verrouillé n'est pas écrasé, ce qu'une réponse apporte porte
`origin: "ia"`, les relevés, les révisions, l'historique et le journal d'un projet ne sont jamais réécrits
(`core/ai_guard.js`). La consigne demande un fichier en retour (`answerAsFile`, `core/ai_return.js`).

**Il refuse, et dit pourquoi** — une pièce qui ne se valide pas ; un assemblage qui nomme une pièce absente ; une carte
dont un bloc n'est pas un gabarit de la bibliothèque ; IGES, STL, OBJ, 3MF, Parasolid et formats natifs pour une pièce
(exportez-la en STEP) ; dans un paquet d'échange, un genre inconnu, un artéfact sans id ou donné deux fois, un changement
d'un artéfact en lecture seule ; une valeur qu'une réponse d'IA dit confirmée revient à confirmer ; dans une réponse
d'IA, un fichier qui n'est ni .dwiz, ni .json, ni .zip, ni texte, et un STEP (il s'importe par l'Assemblage) — une
réponse illisible ne change rien.

**Il met à jour** — à l'ouverture, les chargeurs du store (`store.loaders`) mettent un document d'une version plus
ancienne à ce qu'une plus récente attend (la variante en cours suit son arbre ; une carte reçoit la copie des composants
de la bibliothèque du projet) ; les uid manquants sont dérivés de l'endroit (un ancien .dwiz se lit sans changement) et
écrits au premier paquet d'échange ; un relevé du banc HIL d'un ancien en-tête se relit ; une copie gardée d'une
démonstration reçoit, aperçu d'abord, les points que la démonstration a gagnés.
