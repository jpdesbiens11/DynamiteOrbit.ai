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
(`VOLATILE` de `core/review.js`).

## 3. Trois voies

`threeWay(base, eux, moi)` dit l'état d'une chose vue des trois côtés, à partir de leurs empreintes : inchangé, changé par
eux, changé ici seulement, même changement des deux côtés, **changé des deux côtés** (conflit), ajouté, retiré, retiré
d'un côté et changé de l'autre. `merge3(base, eux, moi, { key, choose })` fusionne une liste par uid : ce qui n'a changé
que d'un côté est pris de ce côté, un conflit se choisit (`choose`), sinon ce qui est ici reste ; un élément renommé ici
garde son uid. Le réimport du paquet d'échange et celui d'une carte venue de KiCad s'en servent.

L'empreinte est le SHA-256 du **texte canonique** (`canonical` de `core/sha256.js` : JSON aux clés triées) — synchrone,
comparé par un essai au SHA-256 de Node.
