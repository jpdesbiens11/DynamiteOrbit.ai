# L'ICD — l'interface avec l'OEM

Demande de JP (5 décembre 2026, programme du jour) : « l'interface avec l'OEM — enveloppe (STEP), fixations, connecteurs
et brochage, alimentation, bus, environnement, CEM, sécurité ; chaque ligne avec sa source, gelée et versionnée comme une
révision, reliée aux exigences, aux interfaces et aux connecteurs des cartes ».

Produit › **ICD** (`#/icd`, la tuile 5 de Produit, après le Rapport — les tuiles 1 à 4 du parcours pilote ne bougent pas). Pur : `web/js/core/icd.js` ; l'écran : `modules/icd.js`.

## Ce que c'est

Un **document de contrôle d'interface** (Interface Control Document) est l'accord entre le produit et celui qui l'intègre :
une ligne par valeur convenue, avec le document d'où elle vient, gelé sous une lettre de révision. L'usage suivi est celui
des programmes aéronautiques et automobiles, repris de mémoire : aucun gabarit d'ICD publié n'a été relu (registre des
sources, « icd ») ; les huit natures sont un choix de l'outil.

| Nature (`kind`) | Nom du métier | Ce qu'une ligne y porte |
|---|---|---|
| `envelope` | Envelope | le volume réservé par l'OEM, sa géométrie STEP (une pièce importée), masse et centre de gravité |
| `mount` | Mounting | les points de fixation, la visserie, les couples — lié à une pièce et à son interface |
| `connector` | Connectors & pinout | le connecteur d'une carte et son brochage, broche par broche (signal, net) |
| `power` | Power | tensions, courants, protections, séquences |
| `bus` | Data bus | CAN, RS-485, UART, Ethernet : débit, trames, terminaison |
| `env` | Environment | températures, vibrations, chocs, étanchéité |
| `emc` | EMC | émissions, immunité |
| `safety` | Safety | fonctions de sécurité, états sûrs |

## Une ligne

`{ id (ICD-001), kind, title, value, unit, source, sure, reqs: [clés d'exigences], link: { part, iface, board, ref, pins:
[{ n, signal, net }] }, off, note, uid }`. **Une valeur que personne n'a confirmée avec l'OEM est un exemple** (`sure`
false : « exemple » à l'écran, au guide) ; une réponse d'IA ne la confirme jamais (`icdCheck`, `icdApply`). Une ligne se
met à Off et se copie (la copie naît à Off).

**Ce qu'elle relie** se vérifie à chaque lecture (`icdLinks`) : l'exigence existe dans la liste du produit, la pièce et son
interface existent, la carte a ce connecteur, et le net de chaque broche passe bien par elle. « Brochage lu de la carte »
remplit les broches à partir des nets de la carte. Un lien qui ne tient plus est rouge à l'écran, « à corriger » au guide,
« ✗ » dans le rapport.

## Geler, versionner

« Geler la révision A » demande un nom, et refuse tant qu'une ligne est encore un exemple. Le gel copie chaque ligne sous
sa lettre (`revisions`) ; la lettre suivante s'ouvre. Une ligne changée depuis le gel est marquée « changée depuis A », et
l'ICD passe « Modifiée depuis le gel » ; la révision gelée, elle, ne change plus (`freezeIcd`, `icdState`).

## Partout ailleurs

- **Le guide** : valeur ou source manquante, valeur d'exemple, lien rompu, natures attendues absentes (enveloppe,
  fixations, connecteurs, alimentation), ICD non gelée ou modifiée depuis le gel (`icdGuide`).
- **Le rapport** : une section, une ligne par ligne d'ICD (`icdRows`).
- **L'aller-retour IA** : le bouton « IA » de l'écran confie l'ICD (`icd/1`, `core/ai_more.js`) ; la réponse est relue,
  ses valeurs reviennent à confirmer, ses révisions gelées ne changent pas ; une étape au journal des réponses d'IA.
- **Le paquet d'échange** : `icd/icd.dwiz`, une ligne `line` par ligne, une ligne `pin` par broche (`core/dwiz_names.js`) ;
  ses lignes portent un uid (`TRACKED.icd`).
- **L'exemple** : « Exemple : le Rover » pose une ICD fictive entre la carte d'interface RVR-PCBA, sa plaque, et le
  véhicule qui l'intègre (`web/js/demo/demo_rover_icd.js`) ; « Retirer l'exemple » l'enlève (`core/examples.js`).

## L'enveloppe de l'OEM, en STEP

Sur une ligne `envelope`, « Importer l'enveloppe (STEP)… » fait du fichier de l'OEM une pièce du projet — achetée, sa forme
jamais modifiée (`stepSpec` de `core/importer.js`) — et la relie à la ligne, **en une seule étape annulable**. Elle se pose
ensuite dans l'assemblage comme toute pièce faite ailleurs (docs/IMPORT_STEP.md). Un format que le noyau ne lit pas est dit.

