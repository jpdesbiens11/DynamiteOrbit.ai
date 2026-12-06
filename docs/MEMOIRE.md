# La mémoire d'un projet — ce qu'un stagiaire retiendrait

*Demande de JP, 29 novembre 2026 : « un log de mémoire extensif qui permet à Claude de relire ce qui a été fait, décidé,
écarté, mis de côté temporairement dans une file de travail… comme un stagiaire se rappellerait du projet au fil du temps.
On loaderait cette mémoire avec un petit résumé exécutif comme un mini scrum en début de session. » Choix par menu : la
mémoire vit **dans le `.dwiz`**, une **maquette** d'abord, la file de travail d'un projet **quitte le dépôt** (elle vit dans
son fichier) ; la carte du mini-scrum s'ouvre **à chaque reprise**, l'écran
s'ouvre **par genre**, le bouton de la barre du haut montre **la mémoire de l'écran**. Puis : « assure-toi du format
visuel du sommaire mini-scrum le plus possible… tableau, diagramme et/ou label visuelles » et « que ce soit facile à
naviguer même si c'est seulement dans le .wiz ».*

Écran : **Produit › Mémoire** (`#/memory`) ; le bouton **« Mémoire »** de la barre du haut, sur tout écran ; la fenêtre
**« Reprendre »** à l'ouverture d'un projet. Logique pure : `web/js/core/memory.js` ; la carte : `web/js/core/memory_card.js`.

## 1. Les entrées

| Genre | Ce qu'il garde | Se ferme par |
|---|---|---|
| **À faire** (Next) | la prochaine chose concrète, dans l'ordre de la file | « Fait » |
| **En attente** (Waiting) | ce qu'une autre personne doit rendre : de qui, pour quand | « Reçu » |
| **Question ouverte** | ce qui reste à trancher ; une **jauge** quand elle a des nombres (on tient · demandé) | « Répondue » |
| **Décidé** | le choix, **les options vues**, la retenue, **pourquoi**, qui (et si c'était par menu) | « Remettre en question » |
| **Écarté** | l'idée laissée et **pourquoi** — elle ne se repropose pas | « Remettre en question » |
| **Mis de côté** (Someday) | ce qu'on garde pour plus tard, **et quand le rouvrir** | « Rouvrir » |
| **Séance** | où l'on s'est arrêté | — |

**« Fait » n'est pas une entrée** : c'est l'Historique — ses points, leur titre et leur note. La mémoire les montre et les
relie, sans les recopier.

Une entrée a un numéro (`M-024`), un titre court, une date, un auteur, et se rattache à des pièces, des assemblages, des
cartes, le logiciel, des exigences, un point ou une branche. **Rien ne s'efface** : une entrée se ferme, elle reste lisible,
elle se rouvre. Chaque changement est une étape annulable. Le guide de l'écran dit ce qui manque : une attente sans
personne, une attente dépassée, une question sans lien, une décision sans pourquoi, une entrée mise de côté sans condition.

Les mots sont ceux de l'usage : les listes de **Getting Things Done** (David Allen : Next actions, Waiting for, Someday /
Maybe), le **journal des décisions** d'un projet d'ingénierie, le **stand-up** d'une équipe Scrum. Le livre n'a pas été relu
pour cet outil (registre des sources : `memory`).

## 2. Où elle vit : dans le `.dwiz`, juste après la description — une ligne `entry` par entrée

```text
# Mémoire du projet — ce qui a été décidé, écarté, mis de côté, la file de travail (Next, Waiting), …
# 3 à faire · 1 en attente · 2 questions · 8 décidés · 2 écartés · 1 de côté
# Mini-scrum : ici P6 (plaque en PMMA) · prochaine : Commander la plaque porte-modules découpée au laser
entry M-012 next title="Commander la plaque porte-modules découpée au laser" at="2026-11-29T12:31:00.000Z" by=JP order=1
  links=["part:RVR-2200-04"]
entry M-007 decided title="Boîtier électronique imprimé en ABS plutôt qu'en tôle pliée" at="2026-11-29T12:16:00.000Z" by=JP how=menu
  branch="plaque en PMMA" links=["part:RVR-2210-01"] options=["Tôle d'aluminium pliée", "Impression 3D en ABS"] chosen=2
  why="Une seule pièce, les bossages des cartes compris ; le prototype se refait en une nuit."
```

(Un exemple fictif, sur le Rover.)

- Les deux lignes de commentaire sont **recalculées à chaque enregistrement** (`memoryNote`) : le fichier se lit sans Orbit,
  dans l'aperçu du Drive ou n'importe quel éditeur ; un commentaire ne se relit pas, rien ne se perd. Chercher « M-007 »
  dans le fichier mène à l'entrée.
- **Hors des points de restauration** (`SKIP` de `core/history.js`, comme le journal d'activité) : revenir à un point ne défait
  aucune décision, et une décision prise après reste.
- **Fusionnée par numéro** (`mergeMemory`) : la même entrée garde sa dernière modification ; une nouvelle entre ; une entrée
  dont le numéro est déjà pris ici par une autre prend le numéro suivant (`was` garde l'ancien). **La même entrée** (`sameEntry`) :
  le même numéro avec la même date et le même auteur — ou, quelle que soit sa date, le même numéro, le même genre et le même titre (la
  même itération rejouée sur un autre fichier, v0.346.0) ; ou la même date, le même auteur, le même genre et le même titre sous un autre
  numéro. **Sa dernière modification** se lit à `touched` — la date d'une modification ou d'une fermeture, jamais celle où elle a été
  écrite : une fermeture sans `edited` ferme ; une réouverture faite ici après elle tient. L'entrée d'ici garde son numéro, sa date et son
  auteur. Une entrée modifiée ou fermée dans l'autre fichier dont le numéro est ici une autre entrée ne change rien ici : elle entre sous
  le numéro suivant, et `unmatched` le dit (« Depuis Drive… » le montre). Historique › « Depuis
  Drive… » montre les entrées qu'apporte le fichier d'un coéquipier ou une itération de Claude avant qu'elles entrent ; un
  fichier dont le produit est déjà ici n'apporte que sa mémoire. Le miroir d'équipe fait la même fusion.
- **Dans la sauvegarde** : elle est dans le `.project.dwiz`, que la sauvegarde garde seul (v0.276.0). **Dans le dossier complet** :
  `Mémoire du projet.md` et `Mémoire — mini-scrum.svg`, à côté du `.project.dwiz` (la source reste le `.dwiz`).
- **Vers une IA** : toute consigne peut porter `aiBlock` — où on en est, ce qui est décidé, **ce qui a été écarté et ne doit
  pas être reproposé**, les questions ouvertes. La mémoire a son propre aller-retour (`core/memory_ai.js`, bouton « IA » de
  l'écran) : la consigne, le format des entrées, la réponse lue, prévue entrée par entrée, appliquée en une étape au
  journal des réponses d'IA (« Revenir à avant » la défait).

## 3. La carte du mini-scrum — dessinée une fois

`scrumFigure` dessine sur une feuille (mm), comme les figures de la DFE ; la même image va à l'écran (fenêtre « Reprendre »,
tête de Produit › Mémoire, rapport), dans la sauvegarde et dans la conversation de Claude. Tout ce qu'elle montre est lu de
`scrumOf` :

- **Où on en est** : l'arbre de l'Historique en petit — une rangée par branche (les 7 dernières), les 26 derniers points,
  « ici » cerclé, une branche écartée en pointillé rouge ;
- **Ce qui attend** : une tuile par genre, son pictogramme, sa couleur, son compte ; une date d'attente devient un calendrier ;
- **Prochaines actions** : les trois premières de la file, en étapes ;
- **Décidé récemment** : un tableau — la date, la décision, qui et « menu » ;
- **Questions ouvertes** : les trois dernières, la jauge quand elles ont des nombres (le trait rouge est ce qui est demandé) ;
- **Ne pas reproposer** : les idées écartées, barrées en rouge.

Les pictogrammes sont ceux du sprite (`flag`, `ban`, `shelf`, `hourglass`, `chat`, `notebook`, avec `play`, `help`,
`check`) : `MEM_SHAPES` porte les mêmes nombres que `tools/sketch_icons.py`, un essai les tient égaux.

## 4. Jeter un œil, de n'importe où

1. **Le bouton « Mémoire »** de la barre du haut : dans la marge de droite, la mémoire de ce que l'écran montre (une pièce,
   un assemblage, une carte, le logiciel — `memoryKeysOf` d'après `aiTargetOf`) ; une entrée s'y ajoute déjà rattachée ;
   son compte dit combien d'entrées ouvertes la concernent. Sur un écran de tout le projet : la carte du mini-scrum.
2. **Produit › Mémoire**, quatre vues : **par genre** (d'office), **fil du temps** (jours × genres, une pastille par case,
   plus grosse quand il y en a plus), **par artéfact** (l'arbre du produit, un compte par genre sur chaque ligne),
   **par branche** ; et la recherche (sans accents : « boitier imprime » trouve « Boîtier … imprimé »).
3. **La fenêtre « Reprendre »** : à l'ouverture d'un projet qui a une mémoire, après deux heures sans l'ouvrir dans ce
   navigateur (`dw.memory.seen.<projet>`) — ce qui est nouveau depuis, la carte, « Continuer » vers la prochaine action,
   « Copier pour l'IA ». Un navigateur conduit par un programme (les captures du film) ne l'a pas, sauf
   `dw.memory.reprise = force`. **Le bouton « Reprendre »** l'ouvre à la demande (JP, 30 novembre 2026, par menu) : en tête de
   Produit › Mémoire et dans la marge du bouton « Mémoire » (`resumeButton` de `core/memory_ui.js`, `data-memory-resume`).

**Orbit écrit seul** (JP, 30 novembre 2026 : « est-ce que la mémoire d'un projet va s'écrire automatiquement au fil des modifications ? » ; par menu :
« Écrire seul »). Ce qui a changé reste l'Historique ; aux moments où une décision se prend dans l'outil, Orbit écrit l'entrée lui-même, datée et
signée « Orbit », **dans l'étape même qui prend la décision** (Ctrl + Z défait les deux) — `autoNote` de `web/js/core/memory_auto.js`, une ligne par
moment dans `AUTO_EVENTS` :

| Moment | Entrée | Où |
|---|---|---|
| Une réponse d'IA appliquée | Décidé — ce qui a été créé, modifié, retiré ; liée aux pièces, assemblages, cartes | `journalChange` (`core/ai_door.js`) |
| « Revenir à avant » | Écarté — et la décision d'avant se ferme, « remise en question » | `revertEntry` |
| Une branche fusionnée dans MAIN | Décidé — ce qui vient, ce que MAIN perd, ce qui revient à Off | `modules/history_branches_ui.js` |
| Une branche abandonnée / reprise | Écarté / l'entrée se ferme | `modules/history.js` |
| Une révision gelée, libérée, refusée | Décidé — l'auteur, l'approbateur, la raison, les points ouverts | `modules/plm.js`, `modules/plm_review.js` |
| Une proposition d'Orbit appliquée / écartée sur une exigence | Décidé (avant, après, pourquoi) / Écarté | `modules/reqs_align_ui.js` |
| Le retour d'une carte de KiCad, repris en trois voies | Décidé — le fichier, ce qui est repris et verrouillé, ce qui est gardé, les conflits et le choix ; liée à la carte | `takeKicadReturn` (`pcba/kicad_return.js`) |

Une réponse d'IA qui n'écrit que la mémoire n'ajoute rien. Le pourquoi qu'Orbit écrit est ce que l'outil sait ; une personne ajoute le reste sur
l'entrée. L'interrupteur **« Orbit écrit seul »** de Produit › Mémoire coupe l'écriture pour un projet (`project.memoryAuto = false`, gardé dans le
`.dwiz`) ; la case « Les entrées écrites par Orbit » les cache. Un nouveau moment a sa ligne dans `AUTO_EVENTS`, son appel et son essai
(`tests/node/memory_auto.test.mjs`).

**Jamais plus de 25 entrées à l'écran** (JP, même jour : « si c'est taggé par date, je pourrai faire le suivi de ce qui s'est passé. Ne jamais montrer plus
que 25 entrées et donner l'option de tout voir l'historique au besoin ») : chaque entrée porte sa date ; un écran montre les 25 plus récentes
(`recentFirst`, `SHOW_MAX`), une barre le dit, et « Tout voir (n) » ouvre toute l'histoire — sur Produit › Mémoire comme dans la marge.
4. **Le fichier lui-même** : la section `memory` et ses deux lignes de résumé, en haut du `.dwiz`.

Adresses : `#/memory/M-024` (une entrée), `#/memory/artefact/part:ID` (la vue par artéfact sur une pièce).

## 5. Une séance avec Claude

```bash
node tools/memory.mjs brief "<projet>.project.dwiz" --png carte.png
```

Au début : le mini-scrum en texte et la carte en image, puis un tableau à labels et un menu « Par où reprendre ». À la fin :
les entrées de la séance (décidé, écarté, mis de côté, file, questions, une « Séance ») partent avec l'itération
(`node tools/mate.mjs … --memory entrees.mjs`) ou seules (`node tools/memory.mjs add <le sien> <sortie> --entries entrees.mjs`),
déposées dans le Drive ; JP les relit à la fusion. `node tools/memory.mjs md <projet>` écrit la mémoire en Markdown. `node tools/memory.mjs lessons <projet>` liste les leçons (voir `docs/EXPERIENCE.md`).

**Une entrée rejouée garde son heure** (v0.346.0 ; vu par la session 🔀 MIX le 6 décembre 2026 en rejouant les itérations du Rover,
exemple fictif : datées à chaque exécution, les entrées d'une itération rejouée sur le fichier du propriétaire étaient d'autres entrées,
et la fermeture de M-040 et M-027 à l'itération suivante y est entrée en copie, les questions restant ouvertes). `readEntriesWith` de
`tools/memory.mjs` :

- **L'heure** d'une entrée qui ne dit pas la sienne (`at`, et `closed.at` d'une fermeture) : le `when` du fichier d'entrées
  (`export const when = "2026-12-06T14:00:00Z"` dans un module, ou `{ "when": …, "memory": [ … ] }`), sinon `--when` (celui de
  `mate.mjs` date aussi le point que l'itération pose), sinon l'heure de l'exécution — **et l'outil le dit** : un rejeu les daterait
  autrement. Une itération qui sera rejouée porte donc son `when`.
- **Une entrée qui nomme une entrée de la mémoire par son numéro** — même date, ou même genre et même titre — **la modifie** : les champs
  qu'elle donne, sur l'entrée telle qu'elle est (une fermeture n'a pas à redire le pourquoi ni les liens) ; son numéro, sa date et son
  auteur restent ; `edited` à l'heure du fichier. Numérotée autrement ici, la même entrée (date, auteur, genre, titre) est trouvée sous son
  numéro, et c'est dit. Changée ici après ce que le fichier lui apporte : gardée telle quelle, et dit.
- **Ce qui ne correspond pas est dit**, jamais avalé : un numéro qui est ici une autre entrée (elle entre sous un autre numéro, rien d'ici
  n'est fermé), la fermeture d'un numéro absent d'ici. `mate.mjs --memory` et `memory.mjs add` impriment chaque note.

```js
// entrees-iteration-5.mjs — l'itération 5 du Rover (fictif)
export const when = "2026-12-03T15:00:00Z";
export default [
  { id: "M-040", kind: "question", title: "Le pneu : TPE ou silicone ?", closed: { how: "answered", note: "TPE (P7)" } },
  { kind: "session", title: "Itération 5 : moyeu" },
];
```

## 5 bis. Les leçons

Une entrée qui vaut au-delà du projet porte une **leçon** (`lesson`) : où elle se range — une vérification de l'outil, une règle maison,
une entrée de bibliothèque, ce projet seulement —, son domaine, son contexte, ce qui est arrivé et ce qu'on fait maintenant. Orbit la propose,
une personne la confirme. Voir `docs/EXPERIENCE.md` (Produit › Expérience).

## 6. Ce qui la tient

`tests/node/memory.test.mjs` : les genres, les numéros, la file et son ordre, fermer et rouvrir ; l'aller-retour du `.dwiz`
et ses commentaires ; la mémoire hors des points ; la fusion (édition la plus récente, numéro pris, deux fois rien) ; le
mini-scrum ; la carte (ses textes, aucun script, les pictogrammes égaux au sprite) ; les vues par artéfact, par jour, par
branche, par écran, la recherche ; le guide, `aiBlock`, le Markdown ; l'aller-retour avec une IA ; l'outil de Claude.
`tests/node/memory_replay.test.mjs` : la même itération rejouée sur deux fichiers puis l'itération suivante qui ferme une question par
son numéro donnent la même mémoire ; datées à chaque exécution, la fermeture ferme quand même et l'outil le dit ; « Depuis Drive… » ne
copie pas la même entrée datée autrement ; ce qui ne correspond pas est dit ; `--when` et le `when` d'un fichier.
