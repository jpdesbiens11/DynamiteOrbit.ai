# L'expérience — ce qu'un projet apprend, et que le suivant reprend

*JP, 6 décembre 2026, après trois itérations du Rover : « qu'est-ce qui va nous permettre de repartir pour un projet x et aller
un peu plus vite dans le développement des requis, par l'architecture, mec, PCBA… le AI LLM sera en mesure d'avoir appris via son
prompt de ce qu'on fait actuellement ou il repart de presque zéro avec ses raccourcis par défaut de conception physique ? » ;
« je veux m'assurer qu'on fait quelque chose qui sera utile pour d'autres ingénieurs ». Par menu, « Maintenant, en parallèle » :
« ça va en mémoire automatique déjà incluse dans la plateforme et les users se prêtent cette mémoire, qui est l'expérience
d'équipe en quelque sorte. Sûrement que la première installation de la plateforme viendrait avec une mémoire de base ».*

Écran : **Produit › Expérience** (`#/experience`), après la Mémoire. Logique pure : `web/js/core/lessons.js`
(les mots : `core/lesson_bits.js`).

## 0. Le constat

Un modèle d'IA n'apprend rien d'une séance à l'autre. Ne reste que **ce qui est écrit et relu** : les vérifications de
l'outil, les skills (règles de l'industrie et règles maison), les bibliothèques, les exemples et la mémoire. Une leçon qui
reste dans la conversation est perdue ; une leçon écrite au bon endroit est relue par la prochaine consigne.

**L'usage suivi** : le **registre des leçons apprises** d'un projet (*lessons learned register*, de la gestion de projet), le
**retour d'expérience** (REX) d'un bureau d'études — ce qu'un projet rend à l'équipe en le terminant —, et la **gestion des
connaissances d'ingénierie** (*knowledge management*). Repris de mémoire : aucun guide publié de *lessons learned* n'a été
relu pour l'outil (registre des sources, `lessons-learned`).

## 1. La leçon

Une leçon est **une entrée de la mémoire** (`project.memory`, voir `docs/MEMOIRE.md`) qui porte un champ `lesson` :

| Champ | Ce qu'il dit |
|---|---|
| `to` | **où elle se range** : `check` (une vérification de l'outil), `skill` (une règle maison), `library` (une entrée de bibliothèque), `project` (ce projet seulement) |
| `domain` | le skill qu'elle touche (`wire-harness`, `assembly`, `pcba-layout`…) |
| `context` | dans quelle situation |
| `happened` | ce qui est arrivé, ce qu'on a mesuré |
| `now` | **ce qu'on fait maintenant** — la phrase que le prochain projet lira |
| `state` | `proposed` (proposée) ou `confirmed` (confirmée, avec `by` et `at`) |
| `from` | le moment qui l'a proposée |
| `off` | gardée, mais elle ne part nulle part |
| `rule` | la règle maison qu'elle est devenue |

Elle vit dans le `.dwiz`, dans la section de la mémoire, hors des points de restauration, fusionnée par numéro avec l'entrée.

**Orbit propose, une personne confirme.** Une leçon se confirme par une personne qui tape son nom ; une **réponse d'IA ne
confirme jamais** — une leçon qu'elle apporte ou réécrit arrive « proposée » (`unconfirmed`, dans `answerPlan` de
`core/memory_ai.js`), une leçon confirmée qu'elle répète telle quelle reste confirmée.

### Les moments où Orbit propose (`LESSON_MOMENTS`)

| Moment | Ce qu'Orbit prépare | Où |
|---|---|---|
| Une décision ou une idée écartée cite une règle ou une vérification (`PCL-12`, `HRN-03`, `MLD-12`…) | la leçon rangée en **règle maison** du skill de ce préfixe, ou en **vérification de l'outil** pour une règle du guide | `autoNote` (`core/memory_auto.js`), « Écrire dans la mémoire » (`modules/memory.js`) |
| Une réponse d'IA défaite (« Revenir à avant ») | la leçon rangée en **ce projet seulement** — à relire | `autoNote` |
| L'intégration d'un lot : **« Capitaliser »** | la vérification de l'intégration lit les leçons de sa branche ; cochée, Orbit écrit « WP-… capitalisé » | `integrationChecks` (`core/lots.js`), `modules/lots.js` |
| Une séance de Claude (`tools/mate.mjs --memory`) | les leçons de ses entrées, toujours proposées | `readEntries` de `tools/memory.mjs` |

Les clés des exigences du projet, les numéros de la mémoire (`M-024`), des lots (`WP-01`) et de l'ICD ne sont pas des règles
(`citedRules`).

### Ce qu'une leçon devient

- **Vérification de l'outil** : « Carte 🛠 PF » copie la tâche d'une session de plateforme, écrite **des seules phrases de
  la leçon** (`checkCard`) — l'outil avertit quand elles semblent nommer un artéfact ou un fichier du projet : la plateforme
  ne porte aucun projet, le cas se refait sur un exemple fictif.
- **Règle maison** : « En faire une règle maison » écrit la phrase « ce qu'on fait maintenant » dans le skill de son domaine
  (`ruleOf` → `addOwn` de `core/skills.js`, SHOULD) ; toute consigne d'IA de ce domaine la porte en premier.
- **Bibliothèque** : la donnée corrigée (un composant, une empreinte, une série) se met dans la bibliothèque du projet.
- **Ce projet seulement** : elle reste dans sa mémoire.

## 1 bis. La mémoire de base (v0.342.0)

*JP, par menu : « Français seulement ».* La plateforme arrive avec une **mémoire de base** : `web/js/experience/base.js`
(`BASE_LESSONS`), des leçons **génériques et publiques**, **en français** (comme la mémoire d'un projet : l'IA les lit telles
quelles). Chacune : un identifiant `XP-…` jamais réutilisé, son domaine (un skill), son rangement, ses trois phrases,
**l'exemple fictif qui l'a montrée** (le Rover d'abord), **sa source et comment elle a été lue** (les mots du registre :
lu, usage, choix maison…). Une leçon déjà devenue une vérification de l'outil le dit, avec sa version (`check`) : elle est
rangée « Vérification de l'outil ».

**En lecture seule**, comme les règles de l'industrie : un projet la met à **Off** (`project.experience.off`, une ligne de
`EXCHANGE_KEYS`) ou la **bonifie** — une leçon du projet qui la remplace (`lesson.replaces`), proposée jusqu'à ce qu'une
personne la confirme ; l'originale reste, à Off (`bonifyLesson` de `web/js/core/experience.js`). Aucun projet d'utilisateur
n'y entre : `tests/node/no_project_anywhere.test.mjs` le tient.

**Dans chaque consigne d'IA** : `skillsBlock` de `core/skills_prompt.js` — la seule façon dont une consigne porte des skills —
porte aussi **les leçons de ces skills** (`experienceBlock` : la base, l'équipe, ce projet confirmé), une ligne chacune, puis
l'index des autres par domaine. La porte « Avec l'IA », le premier design, les Exigences, le paquet d'échange, la DFE, le HIL
rig, la boucle du Logiciel et la consigne d'un lot en héritent.

**Une nouvelle leçon de base** : son identifiant, son domaine, son rangement, ses trois phrases en français, son exemple fictif,
sa source et sa lecture ; une vérification de l'outil dit sa version. L'essai `tests/node/experience.test.mjs` la tient.

## 1 ter. L'expérience d'équipe (v0.343.0)

*JP, par menu : « Confirmée = partagée ».* **L'usage suivi est celui du miroir d'équipe** (`docs/EQUIPE.md`) : aucune copie centrale.
**Chaque membre garde SON fichier dans son Drive** — `DynamiteOrbit.ai › Expérience d'équipe — @nom.dwiz` (genre `experience/1`, rôle
`experience`) — et le donne à lire aux autres ; chacun désigne **une fois** le fichier d'un coéquipier par le sélecteur de Google
(la permission reste `drive.file` : on n'écrit jamais le fichier d'un autre), puis le relit seul à chaque synchronisation.

- **Ce qui part** (`publishInto` de `web/js/core/team_experience.js`) : les leçons **confirmées** du projet ouvert, On, rangées
  ailleurs que « Ce projet seulement » — chacune sous un identifiant stable `T-…` (le projet et l'entrée, plié : `teamId`) —, et
  les règles maison du projet (`mergeSkills`). Une leçon que le projet reprend (remise à relire, à Off, retirée, rangée « Ce projet
  seulement ») est **retirée** de l'équipe : gardée, marquée `retired`, pour que chaque copie suive ; rien ne s'efface.
- **Ce qui revient** : les fichiers des coéquipiers, **fusionnés par identifiant**, la date la plus récente l'emporte
  (`mergeExperience`, `teamOf`). Le navigateur garde ce qu'il a lu (`dw.experience.*`) : **tous les projets** de ce navigateur
  le lisent (`setTeamExperience`), et chaque consigne d'IA qui porte des skills en porte les leçons (`experienceBlock`, origine
  « l'équipe »). Une leçon du projet ouvert, revenue de l'équipe, ne se montre qu'une fois, comme celle du projet.
- **Les règles maison partagées entre projets** (la bibliothèque de skills maison mise de côté le 1er décembre) : « Prendre les
  règles maison de l'équipe » les fusionne dans le projet, en une étape annulable (`takeTeamRules`).
- **Sans Drive** : « Télécharger mon expérience » et « Lire un fichier… ».
- **Hors de ce dépôt** : l'expérience d'une équipe vit chez elle ; la plateforme ne porte que la mémoire de base.

## 1 quater. Les outils de Claude (v0.344.0)

```bash
node tools/memory.mjs brief "<Projet>.project.dwiz" [--team "Expérience d'équipe — @nom.dwiz"] --png carte.png
node tools/memory.mjs lessons "<Projet>.project.dwiz" [--team …] [--skills wire-harness,assembly]
node tools/mate.mjs <le sien> <le mien> --script it.mjs --memory entrees.mjs [--team …]
node tools/gen_skill_packs.mjs --to <dépôt privé>/.claude/skills --project "<Projet>.project.dwiz" [--team …]
```

- **`memory.mjs brief`** ajoute au mini-scrum la ligne des leçons : celles **à confirmer** (avec leur id), puis ce dont le projet
  part — ce projet, l'équipe, la base — et ce qui est à Off. **`memory.mjs lessons`** les liste toutes ; avec `--skills`, il
  imprime le bloc qu'une consigne d'IA de ces skills porte (`experienceBlock`).
- **Une séance de Claude** écrit ses leçons dans ses entrées (`lesson` : `to`, `domain`, `context`, `happened`, `now`) ; `readEntries`
  (`memory.mjs add`, `mate.mjs --memory`) les fait arriver **proposées**, `from: "session"` — jamais confirmées : JP les confirme
  dans Produit › Expérience ou à « Capitaliser ».
- **`mate.mjs --team`** lit l'expérience d'équipe ; le script d'une itération reçoit `ctx.experience` (les leçons On : base, équipe,
  projet confirmé).
- **Les packs** (`gen_skill_packs.mjs`) : chaque `SKILL.md` porte la section **« Lessons learned »** de son métier — la mémoire de
  base dans ce dépôt (`.claude/skills/`, Claude Code la lit tout seul) ; avec `--project`, les leçons confirmées du projet ; avec
  `--team`, celles de l'équipe — **refusé vers ce dépôt public**, comme les règles maison. Un skill exporté de l'écran Skills et
  les skills joints aux paquets d'une IA (`skillFilesOf`) portent la même section.

## 2. Où on la voit

- **Produit › Mémoire**, une entrée choisie : la section « Leçon — au-delà de ce projet » (`modules/lesson_card.js`) — les
  quatre rangements en pastilles de couleur, le domaine, les trois phrases, « Confirmer », On / Off, une copie (née à Off).
- **Produit › Expérience** : les leçons — ce projet, l'équipe, la base (filtres à gauche) — groupées par domaine (les groupes des skills, leur couleur et leur pictogramme),
  chacune son rangement et son état ; les entrées qui pourraient en devenir une ; le guide.
- **Produit › Skills** : « Les leçons de ce métier », dans le volet de droite.
- **Le rapport** : la section « Leçons du projet ».
- **Le guide** : une leçon proposée à relire, une leçon confirmée sans « ce qu'on fait maintenant », une règle maison sans
  domaine.
- **Le bouton « IA »** de l'écran : l'aller-retour de la mémoire (une leçon est une entrée), au journal des réponses d'IA.

## 3. Ce qui la tient

`tests/node/lessons.test.mjs` : les règles citées, les moments où Orbit propose, la confirmation par une personne et jamais
par une IA, On / Off et la copie, le `.dwiz`, la fusion, la règle maison et la carte PF, le guide, « Capitaliser ».
