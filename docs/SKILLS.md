# Skills — les règles du métier que l'IA suit, module par module

Demande de JP (1er décembre 2026) : « un bouton "Skill" pour chaque module de DynamiteOrbit.ai, pour voir et lire les règles que
l'IA doit suivre pour bâtir les artéfacts automatiquement… et même ajouter des règles si on trouve, pour le PCBA par exemple,
que des guidelines ne sont pas connues de l'expérience, pour les bonifier et traduire notre expertise dans nos propres designs
IA + humain. Commence par les pratiques de l'industrie de toutes les sources possibles » ; puis « there needs to be an
export/import or EDIT functions to manage the skill content ». Choix par menu : les règles maison vivent **dans le projet, avec un
fichier skill** pour les reprendre ailleurs ; les règles s'écrivent **en anglais** (la langue des normes, des experts et des
agents), l'écran autour reste en français.

## 1. Ce qu'est un skill

Un **skill** est le livre de règles d'un métier : ce qu'une IA suit quand elle écrit un artéfact de ce module, et ce qu'un expert
relit en revue.

**Deux familles** (JP, 6 décembre 2026 : « réorganiser les skills par procédés, incluant impression 3D plastique et métal, PCB,
assemblage PCBA, etc. et le reste par sujet clé de l'industrie (test HIL, SW design embarqué, écriture des requis, etc.) » ; v0.313.0) :

- **Procédés** — un skill par procédé de l'outil (`PROCESS_PLAN` de `web/js/skills/catalog.js`, chaque procédé de `PROCESSES` de
  `cad/materials.js` y a le sien ; un essai le tient) : ce que le procédé demande à la conception. Groupés par nature — usinage, tôle,
  découpe, extrusion (`cnc-machining`, `sheet-metal`, `laser-cutting`, `extrusion`) ; moulage et fonderie (`injection-molding`, `hpdc`,
  `sand-casting`, `lpdc`, `permanent-mold`) ; fabrication additive (`am-polymer`, `am-metal`) ; carte électronique (`pcb-fab`,
  `pcba-assembly`). Deux procédés voisins partagent un skill quand leurs règles se recouvrent presque toutes (fraisage et tournage,
  extrusion aluminium et plastique, FDM / SLA / SLS-MJF). Un skill de procédé dont les règles ne sont pas encore écrites est listé
  « à venir » (`ready: false`) : aucun artéfact ne le suit.
- **Sujets** — les sujets clés de l'industrie, quel que soit le procédé ; les quinze skills d'avant, groupés par discipline :

| Discipline | Skill | Préfixe | Écrans |
|---|---|---|---|
| Mécanique | `mech-parts` — Pièces et procédés (DFM, gamme) | MP | Atelier, Pièces, Interfaces, procédés, Atelier de fab, DFx |
| Mécanique | `assembly` — Assemblage (DFA, visserie, empilements) | ASM | Assemblage, étiquettes, photo, DFx |
| Mécanique | `drawings` — Dessins et GD&T | DWG | Dessins |
| Mécanique | `simulation` — Calcul et simulation | SIM | Physique, Simulation, Médias |
| Électronique | `pcba-circuit` — Schéma et circuit | PCC | PCBA |
| Électronique | `pcba-layout` — Layout, fabrication et commande | PCL | PCB, PCBA, DFx |
| Électronique | `isolation` — Isolation (creepage, clearance) | ISO | Isolation |
| Électronique | `lab-bringup` — Labo et mise en route | LAB | Labo, Table du labo |
| Électronique | `hil` — HIL rig et banc système | HIL | HIL rig, Table du labo |
| Logiciel | `embedded-sw` — Logiciel embarqué | SW | Interfaces, Architecture, Conception, Code, Références, Export |
| Logiciel | `sw-verification` — Vérification du logiciel | SWV | Missions, Banc HIL, Constats, Vérification, Export |
| Produit | `requirements` — Exigences | REQ | les quatre pages Exigences |
| Produit | `design-review` — Revues et révisions | REV | Revue, Rapport, Révisions, MVP |
| Produit | `dfe-lca` — DFE · cycle de vie | LCA | DFE |
| Produit | `co-design` — Co-conception IA + humain | CD | Historique, Mémoire, Écosystème, Sauvegarde, Équipe |

**Le skill d'un artéfact suit son procédé** : une pièce porte le skill de son procédé (`part.process`) puis `mech-parts` ; une carte,
`pcba-circuit` et `pcba-layout` puis `pcb-fab` et `pcba-assembly` (`skillsOfTarget(clé, projet)`, `processSkillsOf`). Le bouton « Skill »
d'un écran qui nomme une pièce ou une carte (`ARTEFACT_SCREENS`) ouvre d'abord le skill de son procédé.

**L'essentiel, et des vérifications** (JP, 6 décembre 2026, par menu : « L'essentiel + vérifications ») : il n'y a plus de plancher de
règles. Un skill garde les MUST et les nombres qui comptent, chacun avec sa source **lue** ; les conseils génériques de manuel ne restent
que s'ils servent à décider. **Chaque MUST d'un skill de procédé est tenu par une vérification de l'outil** (`check` : une fonction pure
du moteur DFx du procédé, avec son essai) **ou dit pourquoi il ne peut pas l'être** (`nocheck` : la géométrie n'est pas lue, ou le
jugement est humain), et la raison va aussi dans « ce qui n'est pas vérifié » — un essai le tient. La valeur durable d'un skill, ce sont
les vérifications déterministes, qui jugent le travail de n'importe quel modèle, les nombres liés à des sources lues et aux capacités
des fournisseurs, et les règles maison. L'écran Skills dit, sous le menu, combien de MUST l'outil vérifie lui-même (`mustChecks`).

Chaque règle a un **id** (`PCL-12`), un **niveau** — **MUST** (une revue d'expert le relève, ou la fonction, la sécurité ou la
fabrication en dépend), **SHOULD** (bonne pratique : un commentaire de revue si elle manque), **TIP** (conseil) —, son texte, son
**why** (la panne ou le commentaire de revue qu'elle évite), ses **sources** et, quand l'outil la tient déjà par une
vérification automatique, l'id de cette vérification (`check` : `PCBA-02`, `ERC-07`, `CNC-01`… — pastille « Vérifiée »). Un skill
porte aussi la **revue d'un expert** (les questions qu'il pose), les **livrables** et **ce qui n'est pas vérifié**.

**Les sources disent comment elles ont été lues**, avec les mots du registre des sources (`core/methods.js`) : `read` (le
document lui-même, ouvert et lu), `page` (seule la page de présentation d'une norme payante), `excerpt` (vu par une page
secondaire, elle-même listée), `unread` (citée par sa désignation), `usual` (usage courant, la source « practice »). Aucun texte
de norme n'est recopié : les règles sont écrites dans nos mots, les nombres avec l'endroit d'où ils viennent (`at`).

## 2. Où on le voit

- **Le bouton « Skill »**, en tête du volet de gauche de chaque studio, après « IA » et « Partager » (posé une fois :
  `core/skill_ui.js`). Il ouvre le skill de l'écran ; un écran qui en suit deux (le PCBA) ouvre un petit menu.
- **Produit › Skills** (`#/skills/<skill>/<écran d'où l'on vient>`, `modules/skills.js`) — les trois places de tout studio :
  - à gauche : le skill (le menu sous « Tour »), « Ajouter une règle maison », le filtre (niveau, origine, mots), l'export et
    l'import, le guide ;
  - au centre : les règles par section, une carte chacune — niveau en couleur et en pictogramme, origine (maison en violet),
    « Vérifiée · PCBA-11 », sources cliquables (`modules/skills_cards.js`) ;
  - à droite : les sources et leur lecture, la revue d'un expert, les livrables, ce qui n'est pas vérifié.
- La marche vers le haut ramène à l'écran d'où l'on vient ; le bouton « IA » de l'écran confie le skill à une IA.

## 3. Les règles maison — l'expertise de l'équipe

Elles sont **au projet** (`project.skills[<skill>] = { own, off }`, `core/skills.js`) et voyagent dans le `.dwiz` :

- **ajouter** une règle (id `PCL-H1`, `PCL-H2`…), dans une section du skill ou dans « House rules » ;
- **bonifier** une règle de l'industrie : votre version la remplace ; l'originale reste, à Off, marquée « Remplacée par » ;
- **réécrire** une règle maison, la **copier** (la copie naît à Off, pour comparer deux tournures), la **retirer** (la règle de
  l'industrie qu'elle remplaçait revient On) ;
- mettre une règle de l'industrie **à Off** pour ce projet (gardée, elle ne part plus vers une IA).

Chaque changement est une étape annulable. **Les règles maison sont hors des points de restauration** (`SKIP` de
`core/history.js`, comme la mémoire) : revenir à un point n'enlève aucune règle — l'expertise s'accumule. Elles se **fusionnent**
quand on lit le fichier d'un coéquipier, son miroir ou une itération de Claude (`mergeSkills` : une règle nouvelle entre,
renumérotée si son id est pris ; la plus récente l'emporte ; rien ne s'efface). Le rapport du projet en porte une section.

## 4. Exporter, importer

- **SKILL.md (.zip)** : le dossier `orbit-<skill>/` d'un **skill d'agent** — `SKILL.md` (l'en-tête `name` / `description` qu'un
  agent charge, la façon d'appliquer, les règles par section, ce qui n'est pas appliqué dans ce projet), `references/review.md`,
  `references/sources.md` et `rules.json`. Pour Claude Code : copier le dossier dans `.claude/skills/` d'un dépôt ou dans
  `~/.claude/skills/`.
- **Un fichier (.md)** : tout le skill en un seul fichier, à joindre à une conversation.
- **rules.json** (`dynamiteorbit/skill@1`) : les règles pour un outil, avec la couche maison.
- **Tous les skills (.zip)** : un dossier par métier et un README.
- **Importer…** : un SKILL.md, un rules.json ou un .zip — exporté d'un autre projet, écrit à la main ou par une IA. Il est lu
  (`readSkillText`), montré règle par règle — ajoutée, réécrite, bonifiée, mise à Off, écartée et pourquoi (`importPlan`) — puis
  appliqué en une étape annulable (`applyImport`). Une ligne de règle s'écrit :
  `- **PCL-H3** [MUST, house, replaces PCL-12] The rule — Why: the reason · Sources: practice`. Une ligne sans id dans une section
  (`- [SHOULD, house] …`) ou sous « House rules » est une règle nouvelle ; une règle de l'industrie rendue avec d'autres mots est
  une bonification ; « ## Not applied in this project » liste ce qui passe à Off.

Tout fichier exporté porte la note de la plateforme (`core/brand.js` : en pied de page d'un .md, `_mark` d'un .json).

## 5. Ce que l'IA reçoit

- Le **bouton « IA »** de chaque écran : la consigne porte le skill de l'artéfact (`skillsOfTarget` : une pièce → `mech-parts`,
  une carte → `pcba-circuit` et `pcba-layout`, une feuille → `drawings`, un cas de charge → `simulation`…) — les règles maison
  d'abord, elles l'emportent, puis celles de l'industrie qui sont On, et la revue d'un expert (`skillBrief`). La fenêtre le dit
  et mène au skill.
- Le **paquet de l'Écosystème** porte `skill-<id>.md` pour l'artéfact visé, et la consigne dit de le lire.
- Le **Logiciel** : le prompt des exigences porte `requirements`, « tout le logiciel » porte `embedded-sw` et `sw-verification`.
- **Les consignes qui ouvrent ou couvrent un projet transversal** (v0.324.0, § 5 bis) portent les skills des métiers qui s'appliquent.
- Sur l'écran Skills, le bouton « IA » confie **le skill lui-même** (« bonifie-le avec nos leçons apprises », « relis-le contre
  IPC-7351 ») ; la réponse revient par le même aperçu et entre **au journal des réponses d'IA** : « Revenir à avant » la défait.

## 5 bis. Les skills dans les consignes transversales (v0.324.0)

Demande de JP (5 décembre 2026 : « donner à Claude les bons intrants pour vraiment créer des produits complets avec moins de flou » ; 6 décembre,
par menu : « Orchestrer un produit complet », en commençant par les skills dans les consignes). **Une seule façon**, `web/js/core/skills_prompt.js` :

- **Quels skills** — `promptSkillIds(genre, projet)` : le cœur de conception de chaque discipline (M : `mech-parts`, `assembly` ; E :
  `pcba-circuit`, `pcba-layout` ; L : `embedded-sw`, `sw-verification`), **le skill du procédé de chaque pièce** (une pièce suit son procédé ;
  le jumeau d'une carte et un modèle simplifié laissés de côté) et, pour une carte, `pcb-fab` puis `pcba-assembly` ; `requirements` et
  `co-design` toujours. Le paquet de tout le projet prend les groupes entiers des disciplines allouées (M · E · L des exigences, sinon ce que
  le projet porte), leurs procédés, et `dfe-lca` quand une étude existe — `exchangeSkillIds` est cette même liste (il ne portait pas les procédés).
- **Dans le texte** — `skillsBlock` : chaque skill nommé (`orbit-<id>`), **ses règles maison d'abord** (toutes celles qui sont On, quel que
  soit leur niveau : elles l'emportent), puis ses **règles MUST** ; ensuite un **index court des autres skills**, non joints, que la personne
  exporte de Produit › Skills si l'IA le demande. Les SHOULD, les TIP, la revue d'un expert et les livrables restent dans le skill entier.
- **Dans un .zip** — `skillFilesOf` : les skills entiers en `skill-<id>.md` (le paquet d'échange, la boucle du Logiciel et le paquet DFE :
  `skills-metier/` ; le dossier de la porte « Avec l'IA » et le paquet de l'Écosystème : à la racine), et le texte dit où ils sont.

| Consigne | Où | Skills (Rover) | Poids de la consigne | dont les skills |
|---|---|---|---|---|
| door | Atelier › « Avec l'IA » (`doorPrompt`) | mech-parts, assembly, laser-cutting, am-polymer, requirements, co-design | ~12 800 tokens | ~5 100 |
| first | « Premier design avec une IA » (`firstDesignPrompt`) | mech-parts, assembly, pcba-circuit, pcba-layout, pcb-fab, pcba-assembly, requirements, co-design | ~19 600 tokens | ~10 500 |
| reqs : mech | Exigences › « Concevoir avec l'IA » (`designPrompt`) | comme door | ~6 100 tokens | ~5 100 |
| reqs : elec | idem | pcba-circuit, pcba-layout, pcb-fab, pcba-assembly, requirements, co-design | ~10 100 tokens | ~8 200 |
| reqs : sw | idem | embedded-sw, sw-verification, requirements, co-design | ~10 100 tokens | ~6 400 |
| dfe | DFE › « Copier la consigne », `consigne_acv.md` (`lcaPrompt`) | dfe-lca, requirements, co-design | ~4 900 tokens | ~4 300 |
| hil | HIL rig › IA (`hilPrompt`) | hil, sw-verification, requirements, co-design | ~5 200 tokens | ~4 700 |
| loop | Logiciel › Boucle IA, `PROMPT.md` (`loopPrompt`) | embedded-sw, sw-verification, requirements, co-design | ~7 300 tokens | ~6 400 |
| project | Paquet d'échange, Écosystème « tout le projet » (`consigne.md`) | les 18 skills des trois disciplines du Rover et de ses procédés | ~23 000 tokens | ~22 200 |

Mesuré sur le Rover de la démonstration, avec une règle maison, à quatre caractères par token (**une estimation**, pas le compte d'un
tokenizer) ; l'essai `tests/node/skills_prompt.test.mjs` refait la mesure et tient ce tableau à 25 % près (`SKILL_WEIGHTS=1 node --test tests/node/skills_prompt.test.mjs` l'imprime). Pour comparer : tous les skills
entiers pèsent aujourd'hui environ **155 000 tokens** (le catalogue a grandi depuis les 46 000 du 4 décembre), toutes les règles MUST
environ 26 700 — d'où un texte qui ne porte que les MUST de ce qui s'applique. Le paquet de tout le projet reste le plus lourd : il part
en .zip, avec les skills entiers à côté. Un essai tient, pour chaque consigne, qu'elle nomme chacun de ses skills, porte chacune de leurs
règles MUST, met la règle maison avant elles et liste les autres skills ; et que chaque écran lit sa liste par `promptSkillIds`.

**Une nouvelle consigne qui ouvre ou couvre un projet transversal** a sa ligne dans `PROMPT_KINDS`, sa liste dans `promptSkillIds`, son
appel à `skillsBlock` (et `skillFilesOf` si elle part en .zip) et sa place dans l'essai.

## 6. Dans le dépôt

- `web/js/skills/catalog.js` — les skills, leur place, leurs écrans ; `web/js/skills/data/<skill>.js` — les règles de
  l'industrie, une par ligne (c'est là qu'on les corrige).
- `core/skills.js` — pur : la couche maison, la vue, l'export, l'import, la fusion, le guide.
- `tools/skill_from_json.mjs` — écrit un fichier de données à partir d'une passe de recherche (JSON) et vérifie ce qu'un skill
  doit tenir (ids, niveaux, sources citées qui existent, `check` qui est une vérification réelle de l'outil).
- `tools/gen_skill_packs.mjs` — écrit `.claude/skills/orbit-<id>/`, là où Claude Code lit les skills d'un dépôt : chaque skill comme skill d'agent (règles de l'industrie seulement), et
  son README ; un essai tient qu'ils sont à jour.
- `tests/node/skills.test.mjs` — chaque écran de la barre du haut suit un skill ; chaque livre de règles tient ses règles ;
  la couche maison ; l'aller-retour SKILL.md / rules.json ; la fusion d'équipe ; le journal ; les packs.

**Un nouvel écran a sa ligne dans `screens` d'un skill** ; **un nouveau skill** arrive avec son fichier de données (des MUST, chacun
avec sa source lue et sa vérification ou la raison de son absence, sa revue et ses livrables), sa ligne dans le catalogue et dans
`skillsOfTarget` s'il a un artéfact ; **un nouveau procédé de l'outil** a sa ligne dans `PROCESS_PLAN` ;
**une nouvelle vérification de l'outil** qui tient une règle se note dans son `check`.

## 6 bis. Où les skills vivent, qui les tient à jour (v0.289.0)

Question de JP (4 décembre 2026) : « Dans Claude Code, où sont les skills qu'on vient de créer ? Je dois les soumettre moi-même et
les entretenir quand elles évolueront ? »

| Ce qui | Où | Qui le tient à jour |
|---|---|---|
| Les règles de l'industrie (la source) | `web/js/skills/data/<id>.js`, en anglais | Claude, dans une session 🛠 PF ; un essai tient chaque règle |
| Leur version française, pour lire | `web/js/skills/fr/<id>.js` | la même session PF : une règle changée dans `data/` se change dans `fr/` (un essai compare les ids et les nombres) |
| Les skills d'agent du dépôt | `.claude/skills/orbit-<id>/` — Claude Code les lit tout seul dans toute session sur ce dépôt | `node tools/gen_skill_packs.mjs` ; un essai tient qu'ils sont à jour |
| Les règles maison d'un projet | `project.skills`, dans son `.project.dwiz` (Drive du propriétaire) | la personne, sur l'écran Skills ; Claude par l'aller-retour IA, au journal |
| Les skills d'agent d'un projet, avec ses règles maison | `.claude/skills/orbit-<id>/` du **dépôt privé** du projet | une session 📐 DSG qui conçoit, au début : `node tools/gen_skill_packs.mjs --to <dépôt privé>/.claude/skills --project <Projet.project.dwiz>`, puis commit dans le dépôt privé (refusé vers ce dépôt public) |
| Sur claude.ai (les conversations) | Customize › Skills, un .zip par skill | la personne seulement (aucun outil de session ne téléverse) — facultatif : les sessions de Claude Code ont déjà les skills par leur dépôt |

## 6 ter. Les lire en français

Demande de JP (4 décembre 2026) : « mettre les règles en français avec tous les termes techniques et les termes "skill" en anglais
pour faciliter la revue… la traduction automatique, les termes ne disent rien ». L'écran Skills a « Langue des règles » —
**Français** d'office (gardé par le navigateur), English au choix : chaque règle, section, ligne de revue, livrable et manque en
français d'ingénieur, les termes techniques en anglais comme le métier les dit, les mêmes nombres (virgule décimale) ; l'original
anglais au survol de la règle et de son « pourquoi ». **L'IA, les agents, l'export SKILL.md et l'import restent en anglais** : ce
que l'on lit en français n'est pas ce que l'on envoie (`localize` de `core/skills.js` est une copie pour les yeux). La revue du
skill sort en **Word** (à annoter), **PDF** ou **.md** : chaque règle en français, l'original anglais à côté
(`core/skills_doc.js`). Une règle maison s'écrit dans la langue de son auteur ; l'IA la lit telle quelle.

## 6 quater. Une règle qui change de skill (v0.313.0)

Les règles qui existent ne se perdent pas : quand une règle quitte son skill (les règles de moulage et de fonderie de `mech-parts`
partent vers leur skill de procédé), son ancien id entre dans `RULE_MOVES` (`ancien id → [skill, nouvel id]`) et la section qui part
dans `SECTION_MOVES`. `core/skills.js` les lit (`migrateSkills`, `hasMoves`) : une règle maison d'un projet qui bonifiait l'ancien id
bonifie le nouveau, dans le nouveau skill, sous un id maison de son préfixe (`was` garde l'ancien « skill/id ») ; un ancien id mis à Off
est le nouvel id à Off ; une règle maison écrite dans une section qui est partie la suit, dans « House rules ». La lecture se fait à
chaque lecture du projet (`layerOf`, la fusion d'un coéquipier, le rapport) et s'écrit au premier changement ; un SKILL.md ou un
rules.json exporté avant le déplacement se réimporte dans le nouveau skill. Un essai tient la table : chaque ancien id nomme une règle
d'un skill écrit, et n'existe plus dans celui qu'il a quitté.

## 6 quinquies. Les skills de procédé écrits (v0.315.0)

| Skill | Préfixe | Règles | MUST vérifiés par l'outil | Sources lues | Ce qu'il a repris |
|---|---|---|---|---|---|
| `injection-molding` — Injection plastique | IM | 25 | 10 / 13 (MLD-01 à MLD-12) | Protolabs (8 pages), Xometry, Bayer, DuPont, Fictiv, Fathom, SPIROL, RJC | MP-54 à MP-66 de `mech-parts` |
| `hpdc` — Fonderie sous pression | HPDC | 19 | 7 / 11 (CST-01 à CST-08) | NADCA 4A, 6 et 3 (2021), CWM, IZA (zinc), Dynacast, Hu (magnésium), Doglione (T6) | MP-67 à MP-75 de `mech-parts` |
| `sand-casting` — Moulage au sable | SC | 14 | 6 / 9 (CST-01 à CST-08) | SFSA Red Book, Ductile Iron Society, MIT 2.008, Atlas Foundry, Penn State / SFSA, Modern Casting | — (v0.316.0) |
| `lpdc` — Fonderie basse pression | LPDC | 12 | 6 / 8 | Fictiv, OpenLearn, Ou et al. 2020, He et al. 2023, Modern Casting | — (v0.316.0) |
| `permanent-mold` — Coquille par gravité | PMC | 15 | 6 / 9 | Batesville 2024, Modern Casting (2 articles), CWRU / DOE 2004, Machine Design, OpenLearn | — (v0.316.0) |
| `cnc-machining` — Usinage CNC | MCH | 13 | 5 / 5 | Protolabs (fraisage, tournage), Hubs | MP-20 à MP-32 (v0.318.0) |
| `sheet-metal` — Tôlerie pliée | SHT | 13 | 5 / 7 | Protolabs (3 pages), SendCutSend, Xometry, PEM | MP-33 à MP-45 (v0.318.0) |
| `laser-cutting` — Découpe laser | LZR | 8 | 2 / 3 | SendCutSend (laser, waterjet, powder) | MP-46 à MP-53 (v0.318.0) |
| `extrusion` — Extrusion | XTR | 8 | 3 / 3 | Aluminium Extruders Council, Australian Aluminium Council | MP-76 à MP-83 (v0.318.0) |
| `am-polymer` — Impression 3D polymère | AMP | 8 | 2 / 2 | Hubs, Université de Zurich, Formlabs, Protolabs | MP-84 à MP-91 (v0.318.0) |
| `am-metal` — Impression 3D métal | AMM | 7 | 5 / 5 | Protolabs (DMLS) | MP-92 et six règles nouvelles tenues par AM-11 à AM-17 (v0.318.0) |
| `pcb-fab` — Fabrication du PCB | PCB | 27 | 10 / 16 | JLCPCB, PCBWay, Eurocircuits, Ucamco, TI… (celles de `pcba-layout`) | 27 règles PCL de `pcba-layout` (v0.319.0) |
| `pcba-assembly` — Assemblage du PCBA | PCA | 23 | 2 / 10 | JLCPCB, IPC-7351 (non lu)… (celles de `pcba-layout`) | 23 règles PCL de `pcba-layout` (v0.319.0) |

Depuis v0.318.0, `mech-parts` est la conception d'une pièce **sans** son procédé : intention, matière, tolérances et datums, arêtes et
features standard, traitements de surface, gamme, livrables ; sa règle MP-111 renvoie au skill du procédé. Depuis v0.319.0,
`pcba-layout` garde le placement et le routage ; la fabrication de la carte nue part dans `pcb-fab`, le montage dans `pcba-assembly`
(les anciens ids PCL dans `RULE_MOVES`). Tous les procédés de l'outil ont maintenant leur skill.

Un MUST sans vérification dit pourquoi (`nocheck`) : l'emplacement du gate, les tolérances, les datums, la porosité acceptée,
le traitement thermique et le dossier du fournisseur sont sur le dessin ou dans le jugement du fournisseur, pas dans le modèle de la
pièce que lit le moteur DFx. **MLD-12** (nouvelle) juge la paroi d'un bossage contre la paroi qui le porte (40 à 60 %, Protolabs), sans
contredire MLD-03 (Ø ext ≥ 2 × trou) ni la table d'un fabricant d'inserts (`bossWalls` de `analysis/dfx_rules_plastic.js`).
Le sable reçoit CST-08 (les ouvertures latérales demandent un core). LPDC et coquille par gravité sont **séparés** (JP, par menu) :
le LPDC se remplit par le bas et n'a qu'un riser, le tube ; la gravité se joue sur ses attaques, ses risers et ses enduits. Restent
à coder : la table des cores métalliques de la coquille (PMC-06) et son draft selon la profondeur (PMC-05).
`mech-parts` garde la section « Molded and cast parts » (MP-111), qui renvoie au skill du procédé.

## 7. Ce que ce n'est pas

Les règles d'un skill sont des **consignes** pour l'IA et pour la revue humaine. Seules celles qui portent un `check` sont tenues
par l'outil ; les autres ne sont pas vérifiées automatiquement, et l'écran le dit. Une norme non lue n'est jamais présentée
comme lue ; aucune prétention de conformité.
