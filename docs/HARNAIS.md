# Harnais de fils — une pièce à part entière

> JP, 6 décembre 2026 : « mettre les harnais entre les connecteurs et les sensors et le PCBA dans le ROVER et attaché le routing des harnais
> évidemment. Ils seront des pièces à part entière comme mes employés font habituellement » ; par menu : routage 3D attaché, plan à plat
> (formboard), liste des fils, nomenclature du harnais.

**L'usage suivi** : les modules de câblage des modeleurs — SolidWorks Routing / Electrical 3D, Creo Cabling : un harnais est une pièce de
l'assemblage, ses bouts dans les connecteurs, son chemin par les clips — et les documents des fabricants de harnais : le plan à plat
(formboard), la liste des fils (from-to), la nomenclature.

## 1. Ce qu'est un harnais dans Orbit

Une pièce de procédé `harness` (Atelier › **Wire harness**, studio `#/harness/<pièce>`), un numéro de pièce comme les autres. Elle porte un
bloc `harness` (`web/js/core/harness.js`) :

| Élément | Ce qu'il dit |
| --- | --- |
| `ends` | Un connecteur par bout : son repère, son nombre de pôles, le boîtier de l'assemblage d'où partent ses fils (`inst`), la carte et la référence où lire les nets de ses broches (`board`, `ref`). |
| `nodes` | Les embranchements (breakouts). |
| `segments` | Les tronçons du toron, d'un bout ou d'un embranchement à un autre ; leurs points de passage (`via`) : un point tapé, ou un **clip de l'assemblage** (`{ inst }`). |
| `wires` | Les fils, de broche à broche (`P1.2` → `P2.1`) : section AWG, couleur IEC 60757 (`WH/RD` : blanc rayé de rouge), net, courant. |
| `coverings` | Les gaines : tressée, annelée, ruban, thermorétractable, sur des segments. |

Ses opérations (un `sweep` par segment) sont **réécrites du bloc** dans l'étape même qui le change (`syncHarnesses`, crochet du store) : un
fichier ou une réponse d'IA qui ne change que le bloc suffit.

## 2. Le routage attaché

Le chemin s'écrit dans le repère de l'assemblage `asm` ; l'occurrence du harnais y reste à l'origine (`routed` : ni le sol ni une pièce
flottante pour le solveur). `core/harness_attach.js` relit l'assemblage résolu :

- un bout attaché part de la **sortie des fils du boîtier** (le dessus du corps « wires » d'un boîtier d'en face, `core/elec_mating.js`),
  dans l'axe du boîtier, tout droit sur 2 × le diamètre du toron avant le premier coude (soulagement : NASA-STD-8739.4A 7.2.20, 7.2.28) ;
- un point de passage « clip » passe par le centre du collier (`library.hold` des attaches de la bibliothèque : collier en P, embase à vis) ;
- quand un boîtier ou un clip bouge, l'Assemblage relit le harnais à sa construction et écrit le nouveau chemin en **une étape annulable**.

Les clips et les embases se posent comme toute pièce du commerce (Bibliothèque › Mécanique du commerce › **Attaches de harnais**), tenus par
des mates géométriques ; leurs cotes sont typiques (aucune page de fabricant n'a pu être lue), et c'est dit.

## 3. Les nombres, et d'où ils viennent

| Nombre | Valeur | Source |
| --- | --- | --- |
| Diamètre et section d'un conducteur | d = 0,127 mm × 92^((36 − n)/39) | Wikipedia « American wire gauge » (page lue) |
| Intensité admissible | colonne 60 °C du même tableau (un fil seul, à l'air) ; aucun déclassement dans un toron | idem |
| Diamètre d'un fil isolé | conducteur toronné (× 1,15) + 2 × l'isolant PVC (0,4 mm ; 0,8 mm de AWG 10 à 14) | usage ; la fiche du fil fait foi (`od` sur le fil) |
| Diamètre du toron | √(Σ dᵢ² / 0,75) — 0,9069 est l'empilement le plus dense de cercles égaux | usage (le remplissage), géométrie |
| Rayon de courbure | ≥ 3 × le diamètre du toron (6 × avec coaxial ou AWG 8, 10 × au polyimide) ; 10 × de préférence | NASA-STD-8739.4A, tableau 7-1 (lu) |
| Colliers le long du toron | 19,1 mm jusqu'à 6,4 mm de toron ; 38,1 à 12,7 ; 50,8 à 25,4 ; 76,2 au-delà ; un de chaque côté d'un embranchement | NASA-STD-8739.4A, tableau 9-1 et 9.6.2 (lus) |
| Portée sans support | 150 mm au plus | usage |
| Réserve à chaque bout | 30 mm | usage |

**IPC/WHMA-A-620**, la norme du métier, est payante et **n'est pas lue** : rien dans l'outil n'en vient. L'IEC 60757 (codes de couleur) n'est
pas lue : les lettres sont celles que la page « Electronic color code » donne pour l'IEC 60062.

## 4. Ce que le guide dit (règles HRN-, moteur DFx)

| Règle | Ce qu'elle vérifie |
| --- | --- |
| HRN-01 | Chaque bout de fil nomme une broche existante d'un connecteur du harnais. |
| HRN-02 | Une broche, un fil (une épissure se dessine à part). |
| HRN-03 | Le net d'un fil est celui de la broche de la carte (ou du pôle du boîtier). |
| HRN-04 | Chaque coude au rayon de courbure du toron. |
| HRN-05 | Pas plus de 150 mm sans support. |
| HRN-06 | Le courant d'un fil sous l'intensité admissible de sa section ; au-delà de 80 % : à regarder. |
| HRN-07 | Chaque fil a un chemin ; chaque segment porte un fil. |
| HRN-08 | Chaque fil a sa couleur. |
| HRN-09 | Les broches libres sont dites (bouchon d'un boîtier scellé). |
| HRN-10 | Chaque bout est attaché à un boîtier de l'assemblage. |
| HRN-11 | Le harnais ne traverse aucune pièce : il entre dans la vérification d'interférence de l'assemblage comme toute pièce. |

Le skill de procédé **`wire-harness`** (Produit › Skills) porte ces règles, chaque MUST tenue par une vérification HRN- ou disant pourquoi
pas.

## 5. Ce qui sort

- **Le plan à plat** (formboard) : Dessins, ou l'onglet « Plan à plat » du studio — chaque branche à sa vraie longueur, cotée, la face de
  chaque connecteur côté fils avec ses broches numérotées, la couleur et le numéro du fil sur chacune, les gaines, la liste des fils et la
  nomenclature sur la feuille ; en anglais, comme tout dessin (`web/js/draw/formboard.js`).
- **La liste des fils** : CSV, Word, PDF (au gabarit des documents) — `core/harness_doc.js`.
- **La nomenclature du harnais** : boîtiers, contacts, fil par section et couleur (longueurs coupées sommées), gaines, colliers (espacés selon
  le tableau 9-1), repères ; CSV.
- **Au gel d'une révision** : STEP, STL, le plan à plat en PDF, la liste des fils et la nomenclature en CSV.
- **Dans un assemblage** : le harnais est une pièce de la nomenclature, du STEP et du STL ; il entre dans l'Écosystème (« relie » : ses
  boîtiers, ses clips, sa carte) et « ce que cela dérange » le nomme quand un boîtier ou un clip qu'il suit change.

## 6. Ce qui n'est pas fait

- Le toron est un tube plein par segment ; les fils un à un ne sont pas dessinés, ni la torsion du toron.
- Pas de déclassement de l'intensité dans un toron ni à température ambiante plus haute.
- Le chemin ne se dessine pas à la souris dans la vue 3D : points tapés et clips de l'assemblage.
- Aucun harnais n'a été fabriqué à partir de ces documents.
