# L'échange d'un projet entier, sans perte

Demande de JP (5 décembre 2026) : « raffiner la fonction échange avec AI pour un projet afin de permettre l'exportation et
l'importation de tous les artéfacts de conception à la source… Tout ce qui peut être regénéré automatiquement ne doit pas y
figurer, mais tout ce qui est au cœur des ICD, requis, géométries, etc. pour aider Claude à m'aider à itérer doit y être. »
Et, de la « marche technologique » : « une retouche faite à la main ailleurs ne doit jamais être écrasée par une
régénération ».

Ce document dit ce qu'un projet porte, clé par clé (§ 1), comment chaque artéfact et chaque élément est suivi d'un échange à
l'autre (§ 2), et comment on fusionne ce qui revient (§ 3). Le paquet d'échange lui-même et son réimport en trois voies
suivent dans les étapes 2 et 3 du programme du 5 décembre.

## 1. Ce que porte un projet, clé par clé

Une seule table : `EXCHANGE_KEYS` de `web/js/core/exchange_kinds.js`. Chaque clé d'un projet y a sa ligne et sa classe.

| Classe | Dans le paquet | Ce que fait le réimport | Clés |
|---|---|---|---|
| **Source** | oui, un fichier par artéfact | ce qui revient changé s'applique, aperçu d'abord, en une étape annulable | `name`, `author`, `description`, `memoryAuto` (le produit), `reqs`, `icd`, `parts`, `assemblies`, `boards`, `software`, `cases`, `lca`, `drawing`, `labTable`, `hilRig`, `skills`, `frame`, `memory`, `brief` |
| **Lecture seule** | oui, pour être lu | jamais appliqué ; un changement est dit et refusé | `physics` (calculs gardés), `review`, `mvp`, `plm` (révisions gelées), `swLab` (carnet de l'essai sur la vraie carte) |
| **Régénérable** | non | l'outil le refait à partir des sources | `simulations` (résultats gardés de la Simulation) |
| **Propre à cette copie** | non | reste dans le projet | `history`, `log`, `aiJournal`, `team`, `talk`, `onshape`, `created`, `updated` |
| **Manifeste** | dans le manifeste | — | `dw`, `id` |

Dans un artéfact, un champ peut être **gardé du projet** quoi qui revienne (`keep` : le carnet du Labo d'une carte `lab`,
les relevés du vrai HIL rig `runs`, la validation d'une étude DFE `validated` — une IA n'écrit jamais un relevé ni une
signature), **laissé dehors** parce que l'outil le refait (`drop` : le résumé d'isolation d'une carte), ou **porté dans un
fichier à lui** (`file` : la géométrie d'une pièce importée en STEP, citée par son empreinte).

Une clé qu'aucune ligne ne déclare n'est jamais perdue : elle voyage comme une source à part (« autres »). Un essai refuse
une telle clé dans la plateforme (`tests/node/exchange_kinds.test.mjs` : les démonstrations, un projet vierge, le schéma
`.dwiz` d'un projet, et toute clé que les écrans lisent par `store.project.<clé>`). **Une nouvelle clé de projet a sa
ligne dans `EXCHANGE_KEYS`.**

Ce que l'outil refait (`REGENERATED`) : maillages et vues 3D ; STEP et STL des pièces construites et des assemblages ;
Gerber, perçage, nomenclature et pick-and-place ; dessins PDF et DXF, gammes, rapports, présentations ; code C du logiciel ;
résultats de la Simulation, des modèles analytiques et de l'isolation ; campagne HIL virtuelle et ses constats ; rendus ;
lignes de l'analyse du cycle de vie ; l'historique, qui reste dans le `.project.dwiz`.

## 2. Identifiant stable, origine, verrou

`web/js/core/uid.js`. Rien n'est à déclarer pour un écran : ce qui suit un élément passe par ces fonctions.

- **`uid`** — sur chaque artéfact d'une liste (pièce, assemblage, carte, logiciel, cas de charge, étude DFE) et sur les
  éléments que les allers-retours suivent (`TRACKED`) : opérations et interfaces d'une pièce ; instances et
  accouplements d'un assemblage ; fonctions, blocs, composants, nets, pistes, vias et plans d'une carte ; objets et fils
  du logiciel ; lignes des exigences et de l'ICD. Un élément qui n'en a pas encore en reçoit un **dérivé de l'endroit où il
  est** (`uidFor("part:PN-0042/features:contour")`) : le même à chaque lecture, si bien qu'un `.dwiz` gardé avant se lit
  sans changement et retrouve les uid du projet d'où il vient. `ensureUids(project)` les écrit, une fois — ensuite ils
  restent quand on renomme. Forme d'un UUID de version 8 (RFC 9562, non relue : voir le registre des sources).
- **`origin`** — qui l'a fait : `auto` (l'outil : Placer, Router, blocs, jumeau ; une piste du Router, marquée
  `auto: true`, se lit `auto`), `ia`, `humain`, `externe:<outil>` (`externe:KiCad`, `externe:Onshape`…). `asOrigin`
  lit ce qu'une personne ou un fichier dit (« KiCad » seul veut dire un outil externe).
- **`locked`** — ce qu'une régénération ne déplace ni ne change. C'est le champ que le PCBA donnait déjà à une piste ou à
  un via verrouillé à la main. **Verrouillé d'office : `humain` et `externe:*`** ; `locked: true` verrouille tout,
  `locked: false` déverrouille. Un élément sans origine (gardé avant v0.290.0) n'est pas verrouillé : ce que l'outil
  faisait continue.

Ce qui régénère respecte le verrou : le Router n'efface que son propre cuivre non verrouillé (`clearRoutes`), un
déplacement de bloc ne tire pas une piste verrouillée (`pcba/move.js`), le Placer laisse un composant verrouillé à sa
place et le dit dans ses notes (`placeParts`), et le jumeau mécanique d'une carte, verrouillé, ne suit plus la carte —
`syncTwins` le dit (`held`, `why`). `keepLocked(avant, après, clé)` fait la même chose pour toute autre liste régénérée :
les éléments verrouillés reviennent tels quels, et chaque changement que l'outil voulait leur faire est un **conflit dit
en mots**.

`uid`, `origin` et `locked` ne sont pas la conception : la signature de revue et celle d'une révision gelée les ignorent
(`VOLATILE` de `core/review.js`). **`ext`** non plus : les identifiants d'un élément dans les outils d'où il vient, une clé par outil
(`ext.kicad` posé par l'import KiCad, `ext.odb`, `ext.altium`) — une donnée source qui voyage dans le paquet, gardée telle quelle, hors
de l'empreinte du contenu, de `designOf` et de la signature de revue.

Une carte porte aussi la **copie** des composants de la bibliothèque du projet qu'elle emploie (`board.library[id]` marqué
`from: "project"`) : régénérable, elle sort de son fichier dans le paquet et de son empreinte ; le crochet `syncBoardLibraries` la
refait dans l'étape du réimport.

## 3. Trois voies

`threeWay(base, eux, moi)` dit l'état d'une chose vue des trois côtés, à partir de leurs empreintes : inchangé, changé par
eux, changé ici seulement, même changement des deux côtés, **changé des deux côtés** (conflit), ajouté, retiré, retiré
d'un côté et changé de l'autre. `merge3(base, eux, moi, { key, choose })` fusionne une liste par uid : ce qui n'a changé
que d'un côté est pris de ce côté, un conflit se choisit (`choose`), sinon ce qui est ici reste ; un élément renommé ici
garde son uid. Le réimport du paquet d'échange et celui d'une carte venue de KiCad s'en servent.

L'empreinte est le SHA-256 du **texte canonique** (`canonical` de `core/sha256.js` : JSON aux clés triées) — synchrone,
comparé par un essai au SHA-256 de Node.

## 4. Le paquet d'échange `dynamiteorbit/exchange@1`

Produit ▸ Écosystème, « Paquet d'échange (.zip) » — ou « Dans Drive », un dossier daté dans Google Drive › Backup.
`web/js/core/exchange.js` (pur) ; l'écran : `modules/eco_exchange.js`. Il **remplace** le seul `projet.dwiz` de l'ancien
paquet de l'Écosystème : le même .zip, chaque artéfact dans son fichier. Avant qu'il parte, les uid qui manquent sont
écrits dans le projet, en une étape (« Identifiants stables posés ») — un renommage après l'export garde le lien.

| Fichier | Ce qu'il porte |
|---|---|
| `manifest.json` | le format, la version de l'outil, le projet (id, nom), le **point de départ** (`base` : point, nom, branche), `returned_by` (à remplir au retour), une ligne par artéfact — `key`, `kind`, `id`, `uid`, `name`, `file`, **`sha256` de son contenu canonique** (la base des trois voies), `class` (source ou lecture seule), `origin`, `locked`, `keep` (les champs gardés du projet), `depends` (ce dont il dépend, de `ecoMap`), `attached` (un STEP à part : chemin, SHA-256, taille) —, `removed`, `left_out` et `regenerated` |
| `produit.dwiz` | nom, auteur, description du produit |
| `exigences/exigences.dwiz` | les exigences, une ligne `req` par exigence, toutes les colonnes de DynamiteAgile |
| `icd/icd.dwiz` | l'interface avec l'OEM |
| `pieces/<id>.part.dwiz`, `pieces/<id>.step` | une pièce ; la géométrie d'une pièce importée en STEP, à part, citée par son SHA-256 |
| `assemblages/`, `cartes/`, `logiciel/`, `cas-de-charge/`, `dfe/` | un fichier par assemblage, carte, logiciel (une ligne `object` par bloc, `wire` par liaison), cas de charge, étude DFE |
| `dessins/`, `labo/`, `skills/`, `cadre/`, `memoire/`, `contexte/entrevue.dwiz` | les réglages des dessins, la table du labo et le HIL rig, les règles maison, les règles du projet, la mémoire, l'entrevue du premier design |
| `lecture-seule/` | révisions gelées, registre de revue, itérations MVP, calculs gardés, carnet de l'essai sur la vraie carte |
| `autres/<clé>.dwiz` | une clé qu'aucune ligne ne déclare (jamais perdue) |
| `README.md` | comment changer, ajouter, retirer — **un retrait est une ligne du manifeste (`"remove": true`), jamais un fichier manquant** |
| `consigne.md` | la demande (l'entrevue de l'écran), ce que l'artéfact visé dérange, la mémoire (`aiBlock`), les **règles MUST** des skills des disciplines allouées par les exigences (M · E · L ; sinon ce que le projet porte) avec `requirements` et `co-design` |
| `EXCLUDED.md` | ce qui n'est pas là, et comment l'outil le refait |
| `contexte/`, `skills-metier/` | ce qui dépend de quoi, les vérifications, le cadre, l'état, le langage d'une pièce (de `core/eco.js`) ; les skills entiers |

Chaque fichier `.dwiz` se relit **exactement** : un essai tient, sur les cinq démonstrations, que chaque artéfact relu
redonne sa valeur et l'empreinte du manifeste (`tests/node/exchange.test.mjs`). Le Rover pèse environ 280 ko sans les
skills, 830 ko avec. Les genres du paquet ont leurs mots `.dwiz` (`core/dwiz_names.js` : `software`, `reqs`, `case`,
`physics`, `memory`, `skills`) — une ligne par bloc, par exigence, par effort, par calcul.

## 5. Le retour : « Rapporter un paquet »

Produit ▸ Écosystème, « Rapporter un paquet ». `web/js/core/exchange_read.js` (pur) ; l'écran :
`modules/eco_import.js`. On y dépose le .zip, un dossier, ou les seuls fichiers changés avec leur `manifest.json`.

Chaque artéfact est vu trois fois — la **base** (le SHA-256 du manifeste), **leur** version (retrouvée par son chemin, son
uid, puis sa clé), la **mienne** (retrouvée par son uid — un renommage depuis l'export est suivi —, puis sa clé) :

| État | Groupe | Ce que fait l'outil |
|---|---|---|
| changé par eux seulement, créé par eux, retiré par eux (ligne du manifeste) | **À appliquer** | leur version entre ; chaque ligne a son On / Off |
| changé des deux côtés ; retiré d'un côté, changé de l'autre ; sans manifeste, toute différence | **Conflits** | les deux `.dwiz` côte à côte, les lignes qui diffèrent marquées ; « Garder la mienne » d'office, « Prendre la leur » au choix |
| un artéfact en lecture seule qu'ils ont changé, un genre inconnu, un artéfact sans id, donné deux fois | **Refusé** | jamais réécrit ; dit |
| changé ici seulement, ajouté ici, fichier absent du retour | **Gardé tel quel** | rien ne bouge |
| le même partout, ou le même changement des deux côtés | **Inchangé** | — |

Sous chaque ligne, **ce que cela dérange** (`disturbs` de `core/ai_disturb.js`). Ce qui est pris d'eux porte leur
origine — **qui a fait ces changements** : IA, une personne, un outil (`externe:KiCad`…), lu de `returned_by` et
réglable ; le travail d'une personne ou d'un outil arrive **verrouillé**. Ce que le projet garde quoi qui revienne
(`keep`) reste, la géométrie STEP revient de son fichier sans changer, la mémoire se **fusionne par numéro**
(`mergeMemory`) au lieu d'être remplacée. Les uid perdus sont rendus par la clé de l'élément.

« Appliquer » est **une seule étape annulable**, écrite au journal des réponses d'IA (`journalChange` — il garde
maintenant aussi les exigences, l'ICD, la table du labo, le cadre, l'entrevue et le produit, si bien que « Revenir à
avant » défait tout le paquet), la mémoire s'écrit seule (`autoNote`), et un point de restauration « Après l'IA » suit.
Un paquet d'un autre projet est dit avant d'appliquer.

## 6. Fusionner un conflit, élément par élément

Un artéfact changé des deux côtés se choisit entier — la vôtre d'office, la leur au choix — ou, quand l'historique garde sa
**base**, se **fusionne élément par élément** (`web/js/core/exchange_merge.js`). Quand le paquet part, l'écran pose un point de
restauration « Paquet d'échange » (`POINT_KINDS.export`) ; au retour, l'artéfact tel que ce point le garde est la base, si son
empreinte est celle du manifeste (`baseOf`). Chaque élément suivi (`TRACKED` : opérations, interfaces, instances,
accouplements, composants, nets, pistes, vias, plans, blocs et liaisons du logiciel, lignes des exigences et de l'ICD) passe
par `merge3`, par son uid ; chaque autre champ de l'artéfact, en entier, par `threeWay`. Ce qui n'a changé que d'un côté est
pris de ce côté ; ce que les deux ont changé reste le vôtre, et est compté (`mergeWords` : « 1 changement d'eux, 1 changement
d'ici, 1 conflit (le vôtre gardé) »). Sans base, la fusion n'est pas offerte. Un essai la tient sur le Rover : leur nom d'une
opération, le vôtre d'une autre, les deux gardés ; vérifiée dans Chromium.

