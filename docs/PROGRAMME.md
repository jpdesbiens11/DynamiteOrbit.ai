# Le programme : le cadre, les sources, les lots

Demande de JP (5 décembre 2026) : « orchestrer des projets plus complexes dans Orbit en s'appuyant sur les skills et d'autres sources
d'informations afin de donner à Claude les bons intrants pour vraiment créer des produits complets avec moins de flou… des
sous-composantes relativement complexes gérables par une startup de 5 personnes associée à un OEM en mode ultra-rapide ». Le 6 décembre,
par menu : « Orchestrer un produit complet ». Ce document décrit les trois écrans de la tuile **Produit › Programme**, qui se passent
la main par leurs onglets : **Cadre** (`#/program`), **Sources** (`#/sources`), **Lots** (`#/lots`).

## 1. Le cadre de programme (`#/program`)

**L'usage suivi** : le *program charter* de la gestion de projet (ce dont un programme part : coût cible, volumes, délai, contraintes)
et les *technical budgets* de l'ingénierie système (une masse, une puissance, un coût tenus au niveau du produit, partagés entre les
lots de travail, leur marge suivie). Repris de mémoire : aucun gabarit publié n'a été relu (registre des sources, « program-charter »).

Le cadre est à côté de l'ICD : l'ICD dit l'interface avec l'OEM, le cadre dit ce dont le produit part. Il porte une ligne par valeur,
de huit natures, chacune avec son pictogramme et sa couleur :

| Nature | Ce qu'elle dit |
|---|---|
| Target cost | le coût unitaire visé — un budget (`limit`, en $) |
| Volumes | les quantités, la montée en cadence, les échantillons |
| Processes & suppliers | les procédés visés, les fournisseurs pressentis |
| Applicable standards | les normes que le produit doit tenir |
| Schedule | les dates : échantillons, essais, revue de l'OEM |
| Mass budget | la masse du produit — un budget (kg) |
| Power budget | la puissance consommée — un budget (W) |
| Thermal budget | la chaleur à évacuer — un budget (W) |

- **Chaque ligne a sa source** ; elle reste un **exemple** tant qu'une personne ne l'a pas confirmée ; **une réponse d'IA ne confirme
  jamais** (une valeur qu'elle change redevient un exemple).
- **Gelé en révision, comme l'ICD** : « Geler la révision A » demande qui gèle, refuse tant qu'une ligne est un exemple ; le prochain
  changement ouvre la lettre suivante ; une révision gelée ne change plus. La mémoire du projet l'écrit seule (« Cadre de programme
  rév. A gelé », `program-freeze` de `core/memory_auto.js`).
- **Relié aux exigences** : chaque ligne nomme les clés qui la portent ; une clé absente est dite au guide.
- **La marge se lit contre le produit** : la masse lue du noyau (« Lire la masse du produit » : les pièces de l'assemblage que la DFE
  analyse, une pièce achetée par la masse de sa bibliothèque ; le rapport la lit des pièces qu'il construit déjà) ; le coût des
  composants des cartes du produit, par les prix indicatifs de leur bibliothèque (la mécanique n'est pas comptée, et c'est dit).
  La puissance et la chaleur **ne se lisent pas du produit** : l'écran le dit. Une marge sous 10 % du budget est « faible » (un choix
  maison) ; un dépassement est « à corriger » au guide ; des lots qui se partagent plus que le budget aussi.
- Au **guide**, au **rapport** (les lignes et la table des budgets), au bouton **« IA »** (`program:all`, `core/ai_more.js`), dans le
  **paquet d'échange** (`programme/cadre.dwiz`, genre `program/1`, une ligne `line` par ligne, relu exactement) et dans les mots
  `.dwiz` (`core/dwiz_names.js`).
- **Exemple : le Rover** (fictif) se charge et se retire (`core/examples.js`, `roverProgram`).

Pur : `web/js/core/program.js` ; écran : `web/js/modules/program.js` ; exemple : `web/js/demo/demo_rover_program.js` ; essai :
`tests/node/program.test.mjs`.

## 2. La bibliothèque de sources du projet (`#/sources`)

**L'usage suivi** : la liste de références d'un projet — chaque document avec sa désignation, sa révision, jusqu'où il a été lu, par qui
et quand. La plateforme a son propre registre des sources (`core/methods.js` : ce sur quoi l'OUTIL s'appuie) ; celle-ci est celle du
PROJET : ce sur quoi sa conception repose.

- **Six natures** : Datasheet, Standard, OEM document, Design guide, Test report, Other — chacune son pictogramme et sa couleur.
- **Sa lecture, dans les mots du registre** : lu, page lue, extrait, à vérifier, non lu (`SOURCE_HOW`, `METHOD_HOW`) ; « lu » demande
  par qui et quand (au guide) ; « extrait » et « à vérifier » sont à relire avant de s'y fier ; une norme que le projet possède et que
  personne n'a lue est dite.
- **Confidentielle, au projet** : elle vit dans le `.dwiz` du projet et son Drive, jamais dans la plateforme. **Un fichier est cité, jamais
  recopié** : « Citer le fichier… » calcule son nom, sa taille et son SHA-256 dans le navigateur ; son contenu n'entre pas dans le projet.
  Le lien du Drive du projet se colle à côté.
- **Ce qui la cite est trouvé** : une ligne de l'ICD, du cadre, une exigence, une règle maison, une pièce, une carte, un logiciel, un lot,
  une entrée de la mémoire — par son id (`SRC-004`) ou par sa référence (« ICD-RVR-001 », cinq caractères au moins) ; un `SRC-…` cité
  que la bibliothèque n'a pas est « à corriger » (`danglingCites`).
- **Toute consigne d'IA dit ce que le projet a lu** : le bloc que chaque consigne porte déjà (`aiBlock` de `core/memory.js`) ajoute
  les sources et leur lecture (`sourcesBlock`). **Une réponse d'IA ne dit jamais qu'une source a été lue** : sa lecture, qui, quand,
  la copie possédée et le fichier restent ceux qu'une personne a écrits ; une source qu'elle ajoute naît « non lue ».
- Au guide, au rapport, au bouton « IA » (`sources:all`), dans le paquet d'échange (`programme/sources.dwiz`, genre `sources/1`).
- **Exemple : le Rover** (fictif) : la fiche publique de son microcontrôleur, l'ICD de l'intégrateur fictif, le plan de cours fictif,
  la norme d'émissions (page lue seulement).

Pur : `web/js/core/project_sources.js` ; écran : `web/js/modules/sources.js` ; exemple : `web/js/demo/demo_rover_sources.js` ; essai :
`tests/node/project_sources.test.mjs`.

## 3. Les lots de travail (`#/lots`)

**L'usage suivi** : la *work breakdown structure* de la gestion de projet (le produit découpé en lots de travail, chacun son périmètre,
son responsable, ses critères d'acceptation et sa part des budgets), montrée en **tableau Kanban** — les colonnes du flux lean :
**Backlog** (à faire), **Ready** (intrants complets), **Doing** (en cours), **Review** (revenu : à intégrer), **Done** (intégré et
revu). Repris de mémoire (registre des sources, « work-packages »).

- **Un lot porte** : ses artéfacts (`part:`, `assembly:`, `board:`, `software:`), ses skills (proposés d'après ses artéfacts — le skill
  du procédé d'abord, puis les sujets, avec `requirements` et `co-design` —, fixés dès qu'on en ajoute ou retire un), sa tranche de
  l'ICD (cochée ligne par ligne) et des exigences (clés), ses **critères d'acceptation chiffrés** (texte, sens, valeur, unité), sa **part
  des budgets** du cadre (masse, coût, puissance, chaleur : la somme des lots est lue contre le cadre, au guide et sur les jauges du
  Cadre), son **responsable** (une personne ou une session Claude) et son état. Une carte se déplace d'une colonne à l'autre par ← →
  (ou les flèches du clavier sur la carte).
- **« Prêt »** se lit (`readiness`) : artéfacts, responsable, tranche de l'ICD ou des exigences, un critère chiffré, des liens qui
  tiennent. Un lot sorti du Backlog sans ses intrants est « à entrer » au guide.
- **La consigne de la session** (`lotBrief`, « Copier la consigne » ou `.md`) : le titre de la session 📐 DSG (`📐 DSG MM-JJ · <Projet> ·
  <lot>`), le but, les artéfacts, la tranche de l'ICD et des exigences, les critères, la part des budgets, le cadre de programme, les
  règles MUST de ses skills (`skillsBlock` de `core/skills_prompt.js`, règles maison d'abord), la mémoire et les sources du projet
  (`aiBlock`), et **comment rendre le travail** : lire le projet dans le Drive de son propriétaire, `tools/mate.mjs … --branch "<la
  branche du lot>"`, déposer l'itération, écrire ses entrées de mémoire, dire critère par critère ce qui tient.
- **L'intégration, au retour de la branche** (`integrationChecks`) : fusion dans MAIN, ce que cela dérange, l'isolation (carte ou
  assemblage), la table du labo (carte), la campagne HIL (logiciel), la DFE, la revue de chaque skill, chaque critère — **cochés par une
  personne** (son nom et la date) ; **une réponse d'IA ne coche jamais** (`lotsApply` garde les coches).
- **Les jalons lean** (`milestones`) : exigences et ICD gelés → architecture et budgets (cadre gelé, lots dans les budgets) → chaque
  lot vérifié et revu → échantillons commandés → labo et HIL réels → revue de l'OEM. L'outil lit les trois premiers ; une personne
  coche les autres.
- **Les mesures** (`measures`) : la part des exigences prouvées par essai dont un oracle est confirmé, les itérations (points) sur la
  branche de chaque lot, la part des MUST des skills des lots que l'outil vérifie lui-même. Les commentaires par revue ne se lisent pas
  encore : la revue de conception ne les compte pas par lot.
- Au guide, au rapport (les lots et les jalons), au bouton « IA » (`lots:all`), dans le paquet d'échange (`programme/lots.dwiz`,
  genre `lots/1`). **Exemple : le Rover** (fictif) : quatre lots — plateau électronique, carte d'interface, logiciel, châssis roulant —,
  leurs budgets dans ceux du cadre ; les responsables sont des rôles, jamais des personnes.

Pur : `web/js/core/lots.js` ; écran : `web/js/modules/lots.js` ; exemple : `web/js/demo/demo_rover_lots.js` ; essai :
`tests/node/lots.test.mjs`.
