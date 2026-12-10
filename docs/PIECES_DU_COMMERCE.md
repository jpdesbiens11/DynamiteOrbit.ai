# Les pièces mécaniques du commerce

Demande de JP (5 décembre 2026) : « improve commercial part libraries mec, passive electronics, and all ». La visserie, les
roulements, les joints et les petites pièces achetées se prennent dans la **Bibliothèque** (`#/library`, section « Mécanique
du commerce ») ou depuis « Ajouter » de l'Assemblage (« Pièces du commerce »). Une vis d'un joint de motif de vis se pose aussi
**d'un clic** depuis la fiche du joint.

## Faites par la plateforme, d'après les cotes de la norme

Aucun dessin ni modèle de fabricant n'entre dans le dépôt : chaque pièce est reconstruite (`web/js/cad/mech_parts.js`) par la
révolution de son profil autour de Z — un prisme pour un six pans —, avec ses cotes par taille. **Le filet n'est pas dessiné** :
une tige, le trou d'un écrou ou d'un insert sont au diamètre nominal. Chaque famille dit **comment ses cotes ont été vérifiées** :

| Niveau | Sens |
|---|---|
| cotes lues | la table de la norme a été comparée à une page publique ouverte et lue (son adresse est dans la note de la pièce) |
| cotes à vérifier | cotes de la norme saisies de mémoire : à comparer à la fiche du fournisseur avant de commander |
| valeurs typiques | une pièce sans norme de cotes : l'ordre de grandeur courant de ce genre de pièce |

| Famille | Norme | Cotes | Page comparée |
|---|---|---|---|
| Socket head cap screw — vis CHC | ISO 4762 | lues (M2 à M12) | fasten.it |
| Button head socket screw — vis à tête bombée | ISO 7380-1 | lues (M3 à M12) | fasten.it |
| Countersunk socket screw — vis fraisée | ISO 10642 | lues (M3 à M12) | westfieldfasteners.co.uk |
| Countersunk / pan head hexalobular screw | ISO 14581, ISO 14583 | à vérifier | — |
| Hex nut, hex thin nut | ISO 4032, ISO 4035 | lues | wermac.org, fasten.it |
| Plain washer, small series | ISO 7089, ISO 7092 | lues | fasten.it |
| Plain washer, chamfered | ISO 7090 | à vérifier (cotes d'ISO 7089, chanfrein de mémoire) | — |
| Heat-set insert | — | valeurs typiques | — |
| Hex standoff, male-female / female-female (M2.5, M3) | — | valeurs typiques | — |
| Dowel pin, hardened | ISO 8734 | diamètres lus ; tolérance m6 non lue | fasten.it |
| External / internal retaining ring | DIN 471, DIN 472 | d2 et s lus ; largeur radiale approchée | fasten.it |
| Deep groove ball bearing (623 à 6201) | ISO 15 | lues (d × D × B) | igus.co.uk |
| O-ring | ISO 3601-1 | à vérifier | — |
| Cable gland M12, M16, M20 | IEC 62444 (filetage) | valeurs typiques | — |
| Rubber foot, 4 mm banana jack | — | valeurs typiques | — |

Les pages lues sont celles de fournisseurs ou de références techniques, **pas le texte des normes** (payant, non lu) ; une
autre page lue imprime 10,0 pour le d1 d'une rondelle ISO 7089 M10, 10,5 est retenu. Registre des sources : `mech-parts`.

Chaque pièce est **une pièce achetée** du projet (`family` et `process` : `purchased`), son numéro celui de la visserie des
joints (`ISO4762-M3x12`, `ISO4032-M3`, `INSERT-M3`) : la nomenclature n'en fait qu'une ligne. Sa note dit son repère (la face
d'appui sous la tête à z = 0, la tige vers −Z…). Matière par défaut : inox A2 (304), laiton, polyamide ou silicone — à changer
pour celle achetée (classe de qualité, revêtement). Elle se mate par sa géométrie ([JOINTS.md](JOINTS.md)).

## Poser les vis d'un joint, d'un clic

Sur la fiche d'un joint de motif de vis (onglet **Mates** de l'Assemblage), **« Poser les vis »** (`web/js/core/mech_place.js`) :

1. reprend la vis que le joint demande déjà — ISO 4762, ou ISO 10642 pour une tête fraisée ; sa longueur tirée de l'épaisseur
   serrée et de la prise de filet (`screwLength`) ;
2. en fait une pièce du projet si elle n'y est pas ;
3. en pose une **dans chaque trou du côté A**, la tête sur la face opposée au joint (ou au fond de son lamage, ou affleurante
   pour une tête fraisée), comme la fiche du joint la dessine ; chacune tenue par **deux mates géométriques** — sa tige
   Concentric avec le trou, sa face d'appui sur la face — et libre de tourner sur son axe ;
4. marque le joint (`placed`) : la nomenclature compte les vis comme pièces, plus comme visserie du joint ; la recherche
   d'interférences ne compte pas le filet d'une vis dans le taraudage de son propre joint.

**Un joint de vis à bois** (v0.373.0) reçoit de même la vis à bois fraisée de la Quincaillerie, au numéro de sa quincaillerie, affleurante
dans sa fraisure ; voir [BOIS.md](BOIS.md) § 8.

**Une seule étape annulable** ; « Retirer les vis » les enlève, avec leurs mates. Les écrous, les inserts et les rondelles
d'un joint restent des lignes de la nomenclature, non posés.

**Pas fait** : le filet ; les écrous et les inserts posés d'un clic ; la gorge d'un joint torique (ISO 3601-2) ; un lamage ou une
fraisure du côté A est aujourd'hui taillé sur la face du joint (`cad/interfaces.js`) alors que la tête est posée sur la face
opposée — à reprendre (signalé). **Vérifié** : chaque taille de chaque famille se construit dans le noyau
(`tests/node/mech_parts.test.mjs`), les vis posées dans un couvercle sur son socle (`tests/node/mech_place.test.mjs`), dans
Chromium la bibliothèque, la fiche et « Poser les vis ».

## Attaches de harnais (v0.328.0)

Deux familles de plus, le groupe « Harness clips » : le **collier de fixation en P** (`pclip`, Ø 4 à 16 mm de toron) et l'**embase de collier
à visser** (`tiemount`, M3 et M4). Aucune norme de cotes, et aucune page de fabricant n'a pu être lue : leurs cotes sont **typiques**, dites
comme telles. Chacune porte `library.hold`, le point où elle tient le toron : un segment d'un harnais qui passe « par un clip » passe là, et
suit le clip quand il bouge ([HARNAIS.md](HARNAIS.md)).
