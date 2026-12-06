# Le marquage d'une pièce

> JP, 6 décembre 2026 : « tu pourras mettre le logo DynamiteOrbit.ai sur le couvercle du Rover dans les bonnes couleurs » ; « le PCBA a les LED
> et est vissé dans le fond du couvercle et on voit les LED par une fenêtre transparente ou une étiquette transparente avec les indications des
> LED (on, off, error, standby) ».

Un **marquage** est un dessin en couleurs posé sur une face d'une pièce : la marque de la plateforme dans ses couleurs, des légendes, des
pictogrammes, et des **fenêtres claires** par lesquelles on voit ce qu'il y a dessous (une DEL, un afficheur). Contrairement à l'apparence d'une
pièce à l'écran (`look`), c'est une **finition du produit** : il va sur le dessin, et l'outil dit comment il se fait.

## 1. Poser, régler

Studio **Pièces** : clic droit sur une face plane, « Poser le logo ici », « Poser une façade des témoins ici » ou « Poser un texte ici » ;
le groupe **Marquage** du volet de gauche le règle — procédé, largeur, hauteur, rotation, motif, texte, encre, fond, légendes, pictogrammes,
fenêtres — et le glisse de millimètre en millimètre sur sa face. Chaque changement est une étape annulable ; un marquage se met à Off.

## 2. Comment il se fait

| Procédé | Ce qu'il est | Texte le plus petit | Fenêtres |
| --- | --- | --- | --- |
| Pad printing (tampographie) | un tampon de silicone pose l'encre ; suit une face galbée | 1 mm | non |
| Screen printing (sérigraphie) | l'encre passe à travers un écran ; aplats, une couleur par passage | 1,5 mm | non |
| Printed label (étiquette) | un film adhésif imprimé | 1,2 mm | oui |
| Graphic overlay (façade imprimée au verso) | un film de polycarbonate imprimé au verso, ses fenêtres claires ou teintées | 1,2 mm | oui |
| Laser marking (marquage laser) | une seule teinte, permanente, sans épaisseur | 0,8 mm | non |

**Ces nombres sont d'usage** : les pages Wikipédia « Pad printing » et « Screen printing », ouvertes, n'en donnent aucun, et aucune page
d'imprimeur ni de fabricant de façades n'a pu être lue (registre des sources : `marking-usage`). À confirmer avec l'imprimeur.

Une façade (`overlay`) se fait **pièce du commerce à part** d'un clic (« En faire une pièce ») : un film de 0,18 mm (d'usage), ses couches
d'impression et ses fenêtres dans ses notes, son propre marquage. **Le film suit la rotation du marquage** (`turn`) : à 90° ou 270°, sa
longueur et sa largeur s'échangent (à un autre angle, la boîte qui enveloppe l'impression tournée) ; l'impression est centrée sur le film,
les découpes des fenêtres (à Off) sont posées dans le repère tourné. **Son dos porte un appui adhésif** : une interface « bond » (ruban
transfert) sur la face −Z, à la taille du film, de clé `overlay_<repère>` — la face qui reçoit la façade porte la même clé, côté B, et
l'accouplement se fait sans retouche. Un essai le tient à 0°, 90°, 180° et 270° (`tests/node/marking.test.mjs`). **La face qui la reçoit
est posée par le même clic** (v0.336.0, `overlaySeat`) : sur la pièce qui porte le marquage, l'interface « bond » côté B, de même clé et de
mêmes paramètres, au point du marquage, sur sa face, tournée comme son repère — une seule étape annulable avec la nouvelle pièce. Dans un
assemblage, l'accouplement automatique la trouve par sa clé et **la façade tombe sur son marquage, sa place et sa rotation gardées** (avant,
elle revenait à l'origine : 14 mm de décalage sur le couvercle du Rover). Le ruban transfert n'ajoute aucune géométrie du côté B. Un
marquage qui n'est pas posé à plat sur une face d'équerre à un axe n'a pas de face d'accueil : la façade se place à la main, et c'est dit.
Essai, dans le noyau, sur cinq faces et cinq angles : `tests/node/board_under_lid.test.mjs`.

## 3. Où il se voit

- Dans la vue 3D de la pièce, de tout assemblage qui la monte, et au **studio photo** : une image posée sur la face, épaisse de ce que son
  procédé pose (un film dépasse, un marquage laser non) ; les fenêtres se voient claires.
- Sur le **dessin** : une note par marquage (procédé, taille, place, couleurs, légendes, fenêtres) et son contour en trait mixte sur la vue qui
  regarde sa face, son repère à côté.
- Au **guide** : un marquage à poser, qui déborde de la pièce, une légende plus petite que ce que son procédé tient, des fenêtres sur un procédé
  sans film, la marque en couleurs demandée au laser.

## 4. Ce qu'il n'est pas

- Aucune image n'entre dans le dépôt : le logo (`core/brand.js`) et les pictogrammes sont dessinés par l'outil ; une image apportée par le
  projet reste dans le projet.
- Un marquage se pose à plat, sur une face plane ; il ne s'enroule pas sur un cylindre (les étiquettes d'un assemblage le font).
- Les couleurs sont celles de l'écran : les teintes d'encre (Pantone, RAL) se donnent à l'imprimeur.

Pur : `web/js/core/marking.js` ; écran : `web/js/modules/part_marking.js` ; image : `rasterMarking` et `showMarkings` de
`web/js/core/label_raster.js` ; dessin : `draw/part_drawing.js`.
