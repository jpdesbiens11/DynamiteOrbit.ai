# DFE — Design for Environment

*Produit › 2 DFE* (`#/dfe`), la tuile qui suit DFx. Demande de JP, 28 novembre 2026 : « une page DFE (design for environment)… commencer une
analyse du cycle de vie du produit afin de montrer les évidences au niveau écologique du produit dans le projet en cours (… ses pièces, ses
cellules, busbars, PCB's, casing, cover, etc.) ». Puis : « la possibilité de générer un rapport .docx / pdf, un pptx de l'analyse et
des main findings / recommandations, la vue des golden nuggets ou highlights ».

Le menu des quatre choix de méthode a été fermé par ce message : l'outil a pris les choix conseillés, annoncés à JP et faciles à changer —
ISO 14067 et les modules EN 15804+A2 ; l'assemblage analysé seul (sans la phase d'utilisation) ; d'office, les cells fabriquées en Asie et
l'assemblage au Québec (des réglages du volet de gauche) ; le silicone et l'epoxy comparés.

## 1. Ce que l'écran montre

- **Analyse du cycle de vie** — le **tableau de synthèse d'abord** (une ligne par étape : kg CO2e, part, kg CO2e par kWh, principaux
  contributeurs, tags, sources citées), sa figure, puis chaque étape avec ses lignes, les **alternatives**, et les **références** en
  dernière section. Chaque nombre d'un tableau cite sa source **[n]** ; un clic sur [n] mène à la référence.
- **Key findings & hotspots** — ce qu'on retient : le total par module, par kWh et par kg ; les **hotspots** (le mot du métier, ISO 14044 :
  les lignes qui pèsent le plus, feu rouge ≥ 20 %, orange 5 à 20 %, vert < 5 %) ; les key findings ; les recommandations d'aujourd'hui et
  de dans 2 à 3 ans, chiffrées sur le même produit ; les postes tagués.
- **Les tags** — la feuille **eco** (favorable), la poubelle **waste** (néfaste : déchet, perte, matière non récupérée), le biohazard
  **toxic** (nocif ou toxique : classement CLP / GHS, phrases H). Chaque ligne dit pourquoi elle porte ses tags.
- **Volet de gauche** (ce que l'on entre) : l'unité fonctionnelle et l'assemblage analysé, l'électricité des cells, des procédés et de l'assemblage, les wirebonds et
  leur encapsulant, la filière de recyclage des cells, le second use, le transport. **Volet de droite** (ce que l'on obtient) : les
  documents, l'aller-retour avec l'IA, la ligne choisie (quantité, facteur, source — « Confirmer », « Valeur de l'outil »), la validation
  par une personne, la légende.

## 2. La méthode

- Cadre ISO 14040 / 14044 ; empreinte carbone ISO 14067 ; un seul indicateur, le **GWP100 de l'IPCC AR6**, en kg CO2e ; calcul en SI.
- Unité fonctionnelle : **un produit** — l'assemblage choisi, un exemplaire (v0.381.0 ; avant : toujours « un module »). Un produit qui
  assemble lui-même ses cells reste **un module** ; une personne peut nommer l'unité (« une étagère » : le bilan se dit « par étagère »,
  `settings.unit`, `unitOf` de `core/lca.js`). La lecture **par kWh** de capacité nominale, l'électricité des cells, les wirebonds, la fin de
  vie des cells et le second use ne viennent que pour un produit qui porte des cells. Phase d'utilisation exclue.
- Étapes, nommées par les modules d'information de **EN 15804+A2** (une norme de produits de construction, reprise ici pour ses noms : un
  choix de l'outil) : **A1** matières premières et composants achetés (du berceau à la porte du fournisseur) ; **A2** transport jusqu'à
  l'usine ; **A3** fabrication, en deux — les pièces (procédés spéciaux compris) et l'assemblage du module ; **C1–C4** fin de vie, jusqu'à la
  fin du déchet (démontage, broyage, incinération) ; **D** au-delà des frontières : le second use et le recyclage, **déclarés à part et
  jamais soustraits du total**.
- **Les masses** sont lues du modèle 3D de chaque pièce par le noyau. Une pièce usinée sans brut déclaré part de sa **boîte englobante** :
  un exemple, dit sur la ligne. Une carte du produit qui n'est pas montée dans l'assemblage est comptée une fois ; un volume réservé lui
  cède la place.
- **Le CO2 d'un plastique incinéré** est calculé par l'outil : le carbone de sa formule × 44/12 (une charge minérale déduite) — tenu par
  un essai sur les formules.
- **Les cells** : 82 kg CO2e/kWh (batterie NCA, chaîne d'approvisionnement mondiale, Llamas-Orozco et al. 2023) ; la part de
  l'électricité (≈ 40 %, même source) suit le mix de l'usine de cells — un calcul de l'outil.

## 3. Les données et leur lecture

Chaque facteur est dans `web/js/core/lca_data.js` avec sa source (`web/js/core/lca_refs.js`, la table ou la page où le nombre a été vu) et
sa lecture (les mots du registre des sources : lu, page lue, extrait, usage, non lu). Lu le 28 novembre 2026 : IPCC AR6 (Table 7.15),
règlement (UE) 2023/1542 (art. 3, 7, annexe II), ICA (cuivre), IAI et European Aluminium, worldsteel, PlasticsEurope (ABS), ISOPA (MDI,
polyols), Llamas-Orozco 2023, Mohr 2020, Furushima 2017 (cartes peuplées), Gutowski 2006 et US DOE 2017 (procédés), EverBatt, JRC SASLAB
(second life), Hydro-Québec et Ember (électricité), CLP annexe VI et REACH 2024/1328 (substances).

**Pas de source lue — valeur d'usage ou d'exemple, à confirmer** : PC, PA66 et époxy (les eco-profiles de PlasticsEurope existent mais n'ont
pas pu être ouverts), inox, PET, aramide, transport, soudage laser, énergie d'assemblage, crédit du cuivre recyclé, procédés de tôlerie et
de fonderie, quantités des wirebonds et de l'encapsulant. L'électronique est la plus grande incertitude (100 à 250 kg CO2e/kg pour une carte
peuplée chez Furushima, 29 pour un BMS entier chez Llamas-Orozco).

**La base ICE n'est pas utilisée** : sa licence gratuite l'interdit dans un calcul ou un outil, et les licences v4.1 ont pris fin le
30 septembre 2026 (annonce de Circular Ecology, lue).

## 3 bis. Le bois (v0.382.0)

Demande de JP, 12 décembre 2026 : savoir s'il vaut mieux acheter un meuble ou le faire soi-même en bois franc. Une pièce dont la matière est
du bois (`cls: "wood"`, `cad/wood.js`) passe par `core/lca_wood.js` :

- **A1** — le bois acheté, pièce + 15 % de chute (un exemple : la liste de débit dit la vraie chute). Facteurs **lus**, du berceau à la porte de
  la scierie (récolte, transport des billes, sciage, séchage, rabotage ou pressage compris) : bois de **résineux** 63,12 kg CO2e/m³ pour 460 kg
  (EPD AWC/CWC, Table 9 p. 15) ; **contreplaqué de résineux** 219,32/m³ pour 484 kg (EPD AWC/CWC, Table 8 p. 12) — le contreplaqué de
  bouleau le prend faute de mieux, à confirmer ; **MDF** 469,36/m³ pour 727,10 kg et **panneau de particules** 315,81/m³ pour 663,29 kg
  (EPD 639 et 638 de la CPA, Table 6 p. 15) ; **bois franc** : aucune EPD lue — l'inventaire de la scierie de Bergman & Bowe (USDA FPL, Table 1 :
  139 kg CO2 fossile et 0,273 kg CH4 par m³) plus la récolte (11 kg CO2e par m³ de bois rond, Zhao et al. 2024, au rendement de 43,7 %),
  une somme de l'outil, rapportée au kg par la masse volumique de l'essence. Une EPD sectorielle australienne, lue (FWPA, S-P-00561, Table 3 p. 9), donne 610 kg CO2e par m³ sur un réseau au
  charbon : citée comme borne, elle ne remplace pas le facteur d'office. Par kg : un calcul de l'outil, dit sur la ligne.
- **A2** — le transport du bois de la scierie au magasin, en camion : distance d'exemple (800 km), à confirmer.
- **A3** — scie, perceuse, défonceuse : énergie d'exemple (0,1 kWh/kg).
- **A3 — assemblage** (v0.391.0) : un produit de bois s'assemble « vissage, collage, ponçage à la main », 0,3 kWh d'exemple par produit ;
  un autre produit sans cells, « vissage, câblage, contrôle », 2 kWh d'exemple ; les mots d'un module de batterie (soudage laser des languettes,
  essai de fin de ligne, seconde vie) seulement quand le produit assemble ses cells — un essai le tient sur l'écran, les figures, les documents et la consigne.
- **C1–C4 et D** — la fin de vie au choix (« Le bois » du volet de gauche) : d'office **82 % enfoui, 18 % brûlé** avec récupération
  d'énergie (la moyenne nord-américaine que les EPD de la CPA impriment, Table 9), ou tout enfoui, tout brûlé, tout réemployé. Transport et
  traitement par kg d'après les scénarios des EPD (Tables 10 à 12) ; le bois massif prend le gaz d'enfouissement de l'EPD du résineux et, pour
  le reste, les lignes du panneau de particules (à confirmer). Le **module D** — la chaleur récupérée, le bois neuf évité par un réemploi — reste à part.
- **Le carbone biogénique** (GWP-biogenic) : le CO2 que le bois a pris à l'air (50 % de carbone dans la masse anhydre, × 44/12, comme les EPD
  l'impriment) est **négatif en A1**, ce que la fin de vie rend est positif en C ; il est **montré à part** — un indicateur, une table sous la
  synthèse, une phrase des documents — et **jamais soustrait du total** fossile. EN 16485 (les règles du bois) n'a pas été lue.
- **La colle** : un facteur lu (1,36 kg CO2e/kg, EPD modèle d'adhésifs en dispersion de FEICA, au pire cas — une colle de sol, pas une colle
  à bois) ; elle n'est pas encore comptée d'office (le projet ne dit pas combien il en met) : à ajouter en ligne.
- **La finition** (v0.386.0) : `spec.woodFinish` d'une pièce (`cad/wood_finish.js` : peinture, teinture, vernis, huile ; ses couches, ses
  faces) — la surface lue sur la pièce construite (ou sur son enveloppe pour « la face vue » et « la grande face »), × les couches ÷ le
  rendement + 10 % de perte (d'usage) = des litres, × la masse volumique (d'usage) = des kg, × le facteur. Une peinture porte son apprêt.
  **Aucune EPD moyenne de finition n'a été lue** (seules des EPD de produits de fabricants existent, non ouvertes) : peinture 2,5, apprêt 2,0,
  teinture 2,5, vernis polyuréthane 3,0, huile siccative 1,5 kg CO2e/kg sont des **exemples**, en pointillé, à remplacer par l'EPD du contenant
  acheté. Aucun classement CLP lu : aucun tag toxic. Le film suit le bois en fin de vie, sans ligne à part.
- Le formaldéhyde des résines des panneaux : son classement CLP n'a pas été relu ici, aucun tag toxic.

## 3 ter. Faire ou acheter (v0.388.0)

À côté du produit fait, la personne ajoute (marge de droite, groupe « Faire ou acheter ») ce qu'on achèterait à sa place —
`project.lca[0].buy`, `core/lca_buy.js`, écran `modules/dfe_buy.js` :

- un **genre de produit**, jamais une marque ni un magasin : « meuble en kit du commerce » (panneau de particules plaqué, pattes en acier ou en
  bois), « meuble en bois massif venu de loin » ; ses **masses par matière** (panneau de particules, MDF, contreplaqué, résineux, bois franc,
  acier, plastique) — d'usage, tirées de la masse du produit fait, en pointillé jusqu'à ce que la personne les entre d'après la fiche du
  produit ; son **transport** par mer et par route (distances et facteurs d'exemple) ; son **emballage** (carton, facteur d'exemple) ; sa
  fabrication à l'usine de meubles (énergie d'exemple, au mix mondial) ;
- ou **l'empreinte publiée** d'un produit précis : un nombre, sa source et sa lecture, entrés par la personne.

Les **mêmes facteurs** (`core/lca_wood.js`, `lca_data.js`), les **mêmes étapes**, le même scénario de fin de vie du bois : la comparaison est
de même à même ; le module D et le carbone biogénique restent à part. La **durée de vie** est un rapport que la personne entre (« le meuble
fait dure n fois celui-ci », d'office 1) : la colonne « par service rendu » multiplie l'empreinte du produit acheté par ce rapport. **Pas
couvert, et dit** : la phase d'utilisation, le déplacement au magasin et la livraison, les masses d'usage d'un produit acheté. Une figure côte
à côte (une barre par produit, ses étapes) ; une section du rapport Word / PDF et une diapositive ; au guide (les masses à entrer, ce qu'une
IA a apporté) ; dans l'aller-retour `dynamiteorbit/lca@1` (champ `buy`, lu, montré, appliqué « à confirmer » : une réponse d'IA ne confirme
jamais ; « Valider l'analyse » le confirme). L'étude voyage sous la clé `lca` du paquet d'échange : aucune nouvelle clé de projet.

**Le prix** (v0.397.0) : quand l'écran Coût lie « Acheter plutôt » à une ligne (`project.woodBuy.buy.lca = "BUY-n"`, `core/dfc.js`), la DFE montre
ce prix sur la ligne liée — dans la marge de droite, le tableau, le rapport et la diapositive —, avec sa source et s'il est à confirmer ; elle le lit,
ne l'écrit jamais, et une liaison vers une ligne retirée ne montre rien.

## 4. Ce que la personne et l'IA changent

L'analyse se **recalcule** à chaque changement du produit. Le projet ne garde que l'**étude** (`project.lca[0]`) : les réglages, ce
qu'une personne ou une IA a changé sur une ligne (par sa clé, `A1:mat:RVR-2210-01`), les lignes ajoutées, les findings et recommandations
rapportés, la validation. Un point de l'historique garde donc l'étude de son moment ; l'étude voyage dans le `.dwiz`.

**Aller-retour avec l'IA** (bouton « IA » en tête du volet, ou « Avec l'IA » à droite) :

1. **Paquet pour l'IA (.zip)** — `consigne_acv.md` (la consigne : méthode à tenir, ce qui est demandé, une première analyse ou une **mise à
   jour** de la base existante), `inventaire_acv.json` et `.csv` (chaque ligne avec sa clé), `acv_en_cours.json` (l'étude gardée),
   `references.md`, `format_reponse.json`, et **tout le produit** comme l'Écosystème le donne (`produit/…`, sans l'historique).
2. **Ramener la réponse** — un JSON `dynamiteorbit/lca@1` (collé, dans un bloc de code ou non, ou lu d'un fichier) : l'outil le lit, écarte
   ce qui ne se lit pas en le disant, montre l'aperçu ligne par ligne (avant, après, source rendue) avec un On / Off chacune, puis applique
   en **une étape annulable**, écrite au journal des réponses d'IA ; un point de restauration se pose tout seul. Ce qu'une IA rend reste
   **« à confirmer »** jusqu'à ce qu'une personne valide. Rien du design ne change.

## 5. Ce qui sort

- **Rapport Word (.docx) et PDF**, au gabarit des documents : synthèse, key findings & hotspots, recommandations, méthode et périmètre,
  inventaire étape par étape, alternatives, qualité des données et validation, références. Figures vectorielles dans le PDF, en image dans
  Word.
- **Présentation (.pptx)**, neuf diapositives : le titre et les chiffres, la synthèse, les hotspots, les key findings, les recommandations
  d'aujourd'hui et de dans 2 à 3 ans, eco · waste · toxic, la méthode et ses limites, les références.
- **Le rapport de revue** (Produit › Rapport) porte la synthèse et l'état de validation.

## 5 bis. L'iconographie

JP, 28 novembre : « y'a pas beaucoup de visuel dans tes documents mais beaucoup de texte… des icônes… une iconographie pour tagger les étapes
du cycle de vie (raw material, transport, process, recyclage, 2nd life) ». Chaque étape a son **pictogramme**, dessiné par l'outil dans la
famille de ses icônes (aucun jeu d'icônes copié) : **matières premières** (un tas de minerai et son pic), **transport** (un camion),
**fabrication** (une usine), **assemblage du module** (deux cells reliées par leur busbar), **utilisation** (l'éclair, hors périmètre ici),
**fin de vie** (le sablier d'une vie de service), **recyclage** (trois flèches qui se suivent, la boucle d'usage du recyclage), **second
life** (une batterie et son demi-tour) ; et les trois tags : **eco** (la feuille), **waste** (la poubelle), **toxic** (le biohazard).

Les mêmes formes, aux mêmes nombres, vivent à deux endroits — `web/js/core/lca_icons.js` pour les documents et `tools/sketch_icons.py`
(`lca-…`) pour le sprite de l'écran — et un essai les compare. Les **figures** (`web/js/core/lca_figures.js`) sont dessinées une fois et
servent partout — vecteurs dans le PDF, image à l'écran, dans Word et dans PowerPoint : la **frise du cycle de vie** (les étapes, leur part,
leurs tags, l'utilisation en pointillé, la boucle du module D vers les matières premières : recyclage et second life), les **étapes** et les
**hotspots** en barres avec leur pictogramme et leurs tags, les **trois tags** et ce qu'ils tiennent, ce que les **alternatives**
économisent (vert : maintenant ; bleu : dans 2 à 3 ans), et un **bandeau** en tête de chaque étape de l'inventaire. Chaque diapositive porte
sa figure, sauf celle des références.

## 5 ter. Un produit à batterie achetée (v0.287.0)

L'audit du Rover : wirebonds, « par module » et essai de fin de ligne sur un robot. Désormais, le vocabulaire et les lignes d'un **pack** —
wirebonds et leur encapsulant, cycle de charge et de décharge en fin de ligne, « assemblage du module » — ne viennent que si le produit
assemble lui-même des cells (une pièce de cell qui n'est pas achetée) ; une batterie achetée est une pièce, comptée par son énergie
(`library.capacity` × `library.vNom`). La fabrication d'une **pièce achetée** est sa fourniture : elle passe de A3 à A1, nommée d'après sa
matière (moulage chez le fournisseur pour un polymère, mise en forme pour un métal) ; la clé de la ligne ne change pas, une valeur gardée
sur elle reste. Le PMMA a son facteur — un exemple : aucun eco-profile du PMMA n'a été ouvert.

## 6. Limites dites

Ce n'est pas une ACV vérifiée par une tierce partie ni une déclaration conforme à une norme : c'est une **ACV simplifiée** pour guider la
conception. Le règlement (UE) 2023/1542 : l'outil dit si un module est une batterie industrielle (art. 3) et, d'après sa capacité, si
l'article 7 le vise — à confirmer par un juriste ; la vue par kWh livré sur la vie n'est pas faite. Aucune source n'est propre à un format
de cell.

## 7. Le code

`web/js/core/lca.js` (inventaire, étapes, tags, totaux, synthèse, étude), `lca_findings.js` (alternatives, key findings, recommandations,
guide), `lca_data.js` (facteurs), `lca_refs.js` (références), `lca_ai.js` (paquet, consigne, lecture, aperçu, application), `lca_doc.js`
(rapport, diapositives, figures) ; écran `web/js/modules/dfe.js`, `dfe_view.js`, `dfe_out.js`, `web/css/dfe.css`. Pictogrammes `leaf` et
`biohazard` dans `tools/sketch_icons.py`. Essais : `tests/node/dfe.test.mjs`.
