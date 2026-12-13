# Les Magasins du Bricoleur

JP, 10 décembre 2026 : « tu peux ajouter des composantes de quincailleries… et des compos pouvant être achetées [en ligne] dans une autre
section du "magasins" de matériel qu'un citoyen bricoleur pourrait avoir besoin pour monter un projet chez lui pour un usage domestique ou
dans ses loisirs pour améliorer sa qualité de vie ». Par menu : **« Atelier et garage »** d'abord (v0.369.0), puis **« Loisirs »** (v0.370.0 : sport, jardin, musique), puis **« Rangement maison »** (v0.372.0).

## Où

En mode **Bricoleur**, la Bibliothèque s'appelle la **Quincaillerie** (`#/library`). Sous le bois du magasin et la quincaillerie du bois, la
section **« Magasins »** montre deux rayons, chacun avec sa couleur et son pictogramme (dessinés par l'outil : `store`, `parcel` de
`tools/sketch_icons.py`) :

| Rayon | Groupe | Ce qu'il porte (v0.369.0) |
|---|---|---|
| **Quincaillerie et rénovation** (*Hardware and home-improvement store*) | `shop` | tige filetée, écrou de raccord, écrou à griffes, boulon à carrosserie, panneau perforé, crochet droit de panneau perforé ; et pour les loisirs (v0.370.0) : crochet à vélo à visser, piton à œil, pince à ressort pour manche d'outil, support mural de guitare ; et le rangement de la maison (v0.372.0) : roulette pivotante à platine, glissière de tiroir à billes (par paire), patin de meuble adhésif, patère, serre-câble en nylon |
| **Commande en ligne** (*Online order*) | `online` | profilé d'aluminium 20 × 20 à rainure de 6, son équerre, l'écrou de rainure, aimant disque, et l'insert posé à chaud (pour l'impression 3D, déjà dans « Inserts et entretoises » : `also`) ; et pour les loisirs (v0.370.0) : mousqueton de rangement (pas pour l'escalade), attache auto-agrippante ; et le clip à câble adhésif (v0.372.0) |

En mode **Concepteur**, les mêmes familles sont dans « Mécanique du commerce », sous ces deux groupes.

## Les règles

- **Aucun magasin nommé** : un rayon dit le genre de commerce. Un essai le tient sur tout le dépôt, sauf CLAUDE.md, qui cite JP ; les noms
  cherchés n'y sont pas écrits, seulement leurs empreintes (`tests/node/stores.test.mjs`).
- **Aucun lien, aucun prix** : la désignation de la pièce donne les mots à chercher ; un prix est celui que la personne tape dans la liste
  d'achat (`project.woodBuy`).
- **Faits par l'outil** (`web/js/cad/mech_parts_store.js`) : chaque famille a son `build`, sa désignation (`desig`), son numéro (`idPrefix`),
  sa matière et son paquet (`pack`). **Aucune page de fabricant n'a été lue** : les cotes sont d'usage, dites telles (`dims: "typical"`) ;
  le boulon à carrosserie porte les cotes de DIN 603 saisies de mémoire (`typed`, « cotes à vérifier ») ; une norme nommée et non lue le dit
  (DIN 976-1, DIN 6334). Le filet n'est pas dessiné.
- **Hors du bricolage** : rien qui se branche sur le 120 V, rien qui transmet un mouvement, rien qui porte une personne. L'aimant dit de le
  tenir hors de portée des jeunes enfants ; le mousqueton de rangement dit qu'il n'est pas un mousqueton d'escalade ; le crochet à vélo se
  visse dans un montant, jamais dans le seul gypse ; le piton ne lève aucune charge.
- **Ce qui n'est pas fidèle, et c'est dit sur la pièce** : le panneau perforé prend la masse du MDF de la base (le panneau de fibres dures
  n'y est pas) ; l'aimant prend celle de l'acier (le néodyme n'y est pas) ; les ailes intérieures de la rainure du profilé sont droites ;
  l'écrou de rainure est deux blocs, sans pivot ni ressort ; l'œil d'un piton est un anneau de section carrée ; les bras de la pince
  à manche sont droits ; le doigt du mousqueton n'est pas dessiné ; la mousse du support de guitare non plus ; l'attache est à plat.

## La liste d'achat range par rayon

`hardwareToBuy` de `web/js/core/wood_lists.js` compte la quincaillerie du bois **et** les articles des Magasins posés dans le produit
(`aisleOf`) ; chaque ligne porte son rayon (`aisle`, `aisleSay`), dans l'ordre `AISLE_ORDER` : quincaillerie du bois, quincaillerie et
rénovation, commande en ligne. Les paquets d'usage sont dans `PACKS` (écrous, boulons, crochets, équerres, aimants, pitons, pinces, mousquetons, attaches, roulettes par 4, patins par 16, serre-câbles par 100, clips à câble par 20) ; une glissière de tiroir se compte par paire (`pair`) ;
une tige, un panneau, un profilé, un crochet à vélo, un support de guitare, une patère s'achètent à l'unité (`unit`). L'écran (`#/buy`), le CSV, le Word et le PDF ont une colonne « Rayon ».

## Posés à l'écran : dans un trou, sur une face (v0.378.0)

JP, 10 décembre 2026, par menu : « Écrou et pièces vissées ». Assemblage › « Fixation » pose les articles des Magasins là où l'on touche
(`core/fasten.js`, `FASTEN_FAMILIES`), leurs appuis lus sur l'article tel que le noyau le construit, jamais devinés :

| Article | Se pose | Tenu par | Pourquoi |
|---|---|---|---|
| Boulon à carrosserie, crochet à vélo, écrou à griffes, insert, taquet | dans un trou | Concentric + Coincident | une tige sous un appui plan à z = 0 |
| Écrou hexagonal (ISO 4032), rondelle (ISO 7089) | dans l'axe d'un boulon, de l'autre côté | Concentric (alésage) + Coincident | seulement si un boulon est dans l'axe et dépasse assez (`boltReach`) |
| Piton à œil | dans un avant-trou | Concentric seul — il peut glisser dans l'axe, et c'est dit | sa tige se lit ; son œil n'a aucune face d'appui |
| Patère, pince pour manche, support de guitare, roulette, patin, clip à câble | sur une face | Coincident de la semelle — il peut glisser et tourner, et c'est dit | une semelle plane, pas de tige ; ses vis ensuite dans les trous de la semelle |
| Glissière de tiroir, crochet de panneau perforé | — (à la main) | — | une paire de rails ; deux pattes dans deux trous (`NOT_TOUCHED`) |

L'écrou et la rondelle d'un boulon entrent au rayon « Quincaillerie et rénovation » (`also` de `STORE_AISLES`) : les familles ISO 4032 et
ISO 7089, leur lecture de cotes telle quelle, en paquets de 10 d'usage dans la liste d'achat.

## Ajouter une famille

Sa ligne dans `STORE_HARDWARE` avec `build`, `desig`, `idPrefix`, `pack`, sa matière, `dims` et `basis` (d'où viennent ses cotes) ; son paquet
dans `PACKS` s'il se vend en paquet ; elle se construit dans `tests/node/mech_parts.test.mjs` (chaque taille) et passe
`tests/node/stores.test.mjs`. Ses deux noms vont au glossaire d'eux-mêmes (`label`, `fr`).

## Ce que la pose demande (v0.393.0)

Une famille des Magasins dit les vis que sa pose demande (`comes`) : la roulette pivotante, quatre vis à bois Ø 4 × 16 ; la patère, deux Ø 4 × 30 ;
la pince pour manche d'outil, une Ø 4 × 20 ; le support de guitare, deux Ø 4 × 40. D'usage, vendues à part : la liste d'achat les compte avec la
quincaillerie du bois (`comesOf`, `hardwareToBuy` de `core/wood_lists.js`), la notice les dit à l'étape qui pose la pièce ; quand la boîte les
fournit, on les raye. **Une nouvelle famille dit ce que sa pose demande, ou rien.**

## Reste

Les rayons du rangement de la maison et de la cuisine ; des cotes lues sur une page publique ; la force d'un
aimant ; un crochet courbe ; les vraies ailes de la rainure.
