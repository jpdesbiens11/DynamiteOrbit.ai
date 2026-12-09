# DynamiteOrbit.ai <sub>by DynamiteAgile™</sub>

**De l'intention à la pièce, de la pièce au système — la conception mécatronique réinventée, ouverte.**

L'objectif : **commander en quelques jours des pièces faisables, prototyper la physique d'un produit, l'essayer au
laboratoire** — et fermer la boucle de conception avant de lancer la production. Une pièce ne naît pas d'une esquisse
extrudée : elle naît de son **intention** — ses interfaces, sa matière, sa matière première — comme dans l'atelier
d'un artisan, aidé par l'IA. Les règles DFM, DFA, DFx et d'isolation s'appliquent dès la première minute.

Libre sous **licence MIT**. Tout tourne dans le navigateur ; vos fichiers restent chez vous.

> Trois cent cinquante-quatrième itération (v0.354.0 : le bois, premier procédé du bricolage — neuf essences de bois massif et trois panneaux (contreplaqué de bouleau, de résineux, MDF), leurs valeurs lues dans le Wood Handbook du Forest Products Laboratory (2021), chaque nombre avec son tableau ; le procédé « Woodworking » (scie, perceuse, défonceuse) et le laser pour le contreplaqué et le MDF ; le fil d'une pièce, son mouvement saisonnier (Éq. 13–3), les trous d'une vis à bois ; les règles WD-01 à WD-08 et le skill « woodworking » ; v0.353.0 : une coupe ferme ce qu'elle coupe, hachurée — dans toute vue 3D, la matière que le plan de coupe traverse est remplie d'une face plane à la couleur de la pièce, hachurée à 45° de la même couleur en plus foncé, le sens alterné d'une pièce à l'autre, l'écart des traits gardé à l'écran au zoom, et bordée d'un trait, comme dans la vue en coupe des modeleurs mécaniques et sur un dessin en coupe ; un vide reste ouvert ; la face suit le curseur, l'inversion, la vue éclatée, les rayons X et la couleur ; seule une pièce dont le maillage se ferme la reçoit (technique au tampon stencil de three.js, compte par parité) ; v0.352.0 : le fluide dans la Simulation — un réseau 1D d'un liquide dans des passages en série, rectangulaires ou ronds, sa perte de charge en kPa et en psi par Darcy-Weisbach (Shah & London en laminaire, Colebrook en turbulent, Σ K), le h de ses parois et l'échauffement du liquide ; couplé à la Thermique par la condition « Eau du canal », une face refroidie par l'eau n'étant plus dans l'air ; un quatrième exemple de validation, une plaque froide percée d'un canal de 10 × 4 mm, 3,43 kPa attendus, Orbit 3,418 kPa, CalculiX qui rend le débit à 0,0013 % ; v0.351.0 : le modal dans la Simulation — les fréquences propres, les formes propres et la masse effective selon X, Y, Z par LOBPCG sur la masse cohérente, les appuis seuls comptant, recoupé à la main par Euler-Bernoulli ; un troisième exemple de validation, une barre d'aluminium en console, 40,83 Hz attendus, Orbit 40,9956 Hz, CalculiX 40,9959 Hz au même maillage ; son code en APDL, CalculiX et Nastran (SOL 103) ; le gradient conjugué de la structure préconditionné par une multigrille géométrique, environ quatre fois plus vite, le même résultat ; v0.350.0 : la thermo-mécanique quitte la Simulation — la physique de la dilatation α ΔT, son exemple du busbar bridé et ses deux autres exemples, sa charge au solveur, ses mots du script et ses cartes des fichiers APDL, CalculiX et Nastran ; il reste Structure et Thermique ; un cas gardé avant s'ouvre en Thermique, et l'écran le dit ; v0.349.0 : la chaîne cinématique d'un moteur — une pièce qui entraîne déclare sa sortie (interface « Drive coupling » : arbre, pignon, poulie, sortie cannelée) et ce qu'elle doit entraîner, à confirmer par une personne ; l'Assemblage la suit à travers les joints, les ajustements qui tiennent le couple et les relations d'engrenage ou de courroie avec leur rapport (Gear relation), et dit une sortie qui n'entraîne rien, bloquée, qui n'atteint pas son but, ou ce qui est « à vérifier » — au guide, en DFx (DFA-12) et en règle MUST du skill assembly (ASM-71) ; v0.348.0 : une pièce à deux corps dans la Simulation — les corps qui se touchent ou se recouvrent (un arbre emmanché dans un bloc dessiné plein) sont liés dans le maillage, chacun avec sa matière, le plus petit gardant les cubes communs ; un morceau du maillage qu'aucun appui ne tient est laissé de côté cube par cube, jamais tout le corps, et le résultat le dit ; s'il porte un effort ou une source, le calcul est refusé avec une phrase ; un appui ou un effort dont l'endroit ne porte aucun nœud est dit « à corriger » avant le lancement ; une face extrême dit sur quel corps elle tombe ; v0.347.0 : dans le menu Produit, l'Historique prend l'icône de la branche et l'Écosystème une icône à lui — le produit au centre, relié à ses artéfacts ; v0.346.0 : une entrée de mémoire rejouée garde son heure — le fichier d'entrées d'une itération dit son `when` (ou `--when` de `mate.mjs` et de `memory.mjs add`), sinon l'outil dit qu'il date de l'exécution ; une entrée qui en nomme une par son numéro, son genre et son titre la modifie, une fermeture la ferme sans copie, même rejouée sur un autre fichier ; « Depuis Drive… » ne copie plus la même entrée datée autrement ; ce qui ne correspond pas est dit ; v0.345.0 : la réponse d'une IA revient en fichier, partout — le bouton « IA » de chaque studio lit un .dwiz, un .json ou un .zip de plusieurs artéfacts, choisi ou déposé sur la fenêtre, comme la porte de l'Atelier : une seule lecture pour toutes les portes, l'aperçu artéfact par artéfact, une étape annulable au journal ; un paquet d'échange complet va à sa lecture en trois voies ; la consigne demande un fichier en retour, le texte collé reste accepté ; un élément verrouillé n'est jamais écrasé par une réponse, ce qu'elle apporte porte l'origine « ia »  ; v0.344.0 : les outils de Claude lisent et écrivent l'expérience — `memory.mjs brief` dit les leçons à confirmer, `memory.mjs lessons` les liste ou donne le bloc de quelques skills, `mate.mjs --team` donne au script `ctx.experience`, une leçon d'une séance de Claude arrive proposée ; chaque skill exporté et chaque pack de `.claude/skills` porte les leçons de son métier ; l'écran Skills les montre ; v0.343.0 : l'expérience d'équipe — chaque membre garde son fichier de leçons confirmées et de règles maison dans son Drive, les autres le lisent, fusionné par identifiant et lu par tous les projets ; une leçon confirmée est partagée, reprise elle est retirée ; v0.342.0 : la mémoire de base livrée avec la plateforme — des leçons génériques, en français, chacune avec sa source et sa lecture, tirées d'abord du Rover fictif, en lecture seule (Off ou bonifiée dans un projet) — et chaque consigne d'IA qui porte des skills porte aussi les leçons de ces skills ; v0.341.0 : le plan à plat d'un harnais se lit avec des branches courtes — le nom de chaque connecteur, embranchement, segment et gaine, et chaque cote vont où la feuille est blanche, à côté de ce qu'ils nomment ou au bout d'une ligne de repère qui ne croise ni une autre ni un toron, aucune cote à travers un nom, et la rangée des faces se resserre pour les montrer toutes ; DFA-01 ne dit plus « flottante » l'occurrence routée d'un harnais, à aucun niveau — un harnais dont aucun bout n'est branché, HRN-16 le dit ; v0.340.0 : les leçons d'un projet — une entrée de la mémoire qui vaut au-delà de lui dit où elle se range (vérification de l'outil, règle maison d'un skill, entrée de bibliothèque, ce projet seulement), Orbit la propose quand une décision cite une règle ou qu'une réponse d'IA est défaite, une personne la confirme ; Produit › Expérience les montre par domaine ; l'intégration d'un lot a sa vérification « Capitaliser » ; v0.339.0 : un bout de harnais posé sur un bornier à vis d'une carte prend un embout de câblage isolé par fil — sa section, une longueur dénudée d'usage dite telle —, ni boîtier ni contact, dans la nomenclature comme sur le plan à plat ; v0.338.0 : un harnais se lit à travers les niveaux de son assemblage — un boîtier accouplé à une carte ou à un module rangé dans un sous-assemblage est dit branché (HRN-16), le guide de l'assemblage connaît les « Raccordement » CN_ nés à la construction du jumeau d'une carte ou d'un module, et ne demande plus d'accoupler l'occurrence routée d'un harnais ; v0.337.0 : un jumeau de carte écrit avant v0.335.0 reçoit à l'ouverture du projet les connecteurs de sa carte, dessinés par leur série — ses interfaces, ses paramètres et un jumeau verrouillé ne bougent pas ; v0.336.0 : la façade d'un marquage faite pièce tombe sur son marquage — la pièce qui la porte reçoit, dans la même étape, la face qui l'accueille (interface collée, même clé), et l'assemblage l'y accouple, posée et tournée comme l'impression ; un paramètre de bloc PCBA laissé vide qui retombe sur sa valeur d'office est dit au bloc et au guide, et la fiche d'un bloc dit quand un texte vide est une valeur ; v0.335.0 : les connecteurs branchés — le jumeau d'une carte dessine chaque connecteur d'une série par son modèle, chaque broche sur sa pastille, et le bout d'un harnais porte le boîtier d'en face, une pièce à part accouplée sur l'embase de la carte ou d'un module du commerce ; le guide vérifie la série, les pôles, le détrompage, l'accès pour débrancher et l'état branché ; l'exemple du harnais est branché).
> la [vision](docs/VISION.md) et le [format de fichier `.dwiz`](docs/FORMAT.md).
> *English summary at the [end of this page](#english-summary).*

## Aperçu

| | |
|---|---|
| ![Atelier : la pièce naît de son intention](docs/img/atelier.png) | ![Commander le prototype : verdict, délai, dossier](docs/img/commande.png) |
| **Atelier** (*Shop*) — intention, interfaces par leur forme, matière première : la pièce se construit, avec sa gamme | **Commander** — prête à commander ? en combien de jours ? Le dossier pour l'atelier en un clic |
| ![Physique : modèles analytiques](docs/img/physique.png) | ![Assemblage éclaté avec ses mates d'interface](docs/img/assemblage.png) |
| **Physique** — 21 modèles simples et reconnus : 80 % de la réponse en une seconde | **Assemblage** — les pièces s'accouplent par leurs interfaces et restent liées |
| ![Isolation : chemins clearance et creepage](docs/img/isolation-demo-hvb.png) | ![Thème Spatial](docs/img/brand/theme-spatial.png) |
| **Isolation** — distances requises et chemins mesurés sur l'assemblage | **Thèmes** — Le.Carnet, Mécanique, Aéronautique, Spatial |

![Dessin généré avec références, GD&T et cartouche](docs/img/dessin.png)

Une pièce, dans le format de la plateforme (`.dwiz`) — une instruction par ligne, lisible par l'ingénieur, l'atelier
et l'IA :

```text
dwiz part/1 PN-0042 "Plaque d'adaptation"
function "Porte le capteur sur le bâti."
interface IF1 bolt_pattern side=A face=-Z at=[L/2, W/2] key=frame_mount partner=Bâti
  params screw=M5 pattern={type: rect, nx: 2, ny: 2, dx: 80, dy: 50}
material AL6061-T6
stock plate L=L W=W t=t
param L 105 min=105 max=400 unit=mm label=Longueur
param W = 75
param t = 5
do outline profile={rect: [0, 0, L, W], r: 4}
do interfaces
do deburr
```

## Démarrer en deux minutes

Il faut Python 3.9 ou plus récent (bibliothèque standard seulement) et un navigateur récent (essayé sous Chrome et
Edge ; Firefox et Safari restent à essayer).

```bash
git clone https://github.com/jpdesbiens11/DynamiteOrbit.ai.git
```

```bash
cd DynamiteOrbit.ai
```

```bash
python designwizard.py
```

Le navigateur s'ouvre sur `http://127.0.0.1:8070`. Cliquez **« Charger la démonstration Variateur 400 V »**.
Rien n'est installé, rien n'est téléchargé : le noyau CAO (OpenCascade en WebAssembly) et la vue 3D sont dans le dépôt.

Sans Python, le dossier `web/` fonctionne aussi tel quel derrière n'importe quel serveur de fichiers statiques
(les projets restent alors dans le navigateur, et l'envoi vers Onshape n'est pas disponible).

## Le parcours

| Onglet | Ce que vous y faites |
|---|---|
| **Atelier** (*Shop*) | Vous dites l'**intention** : à quoi sert la pièce, ses interfaces (par leur forme : « je me visse sur… », « je reçois un arbre »…), sa matière, ce que l'on prend **sur l'étagère** (plaque, tôle, rond, cornière…). La pièce se construit sous vos yeux : plus petite enveloppe, épaisseur du commerce, **gamme de fabrication**, verdict DFx et délai de prototype. **Pièce moulée** : vous donnez le volume à contenir et ce qui se fixe dedans ; la coque se dessine seule avec les règles du mouleur — paroi unique choisie pour la matière et la longueur d'écoulement, rayons, bossages détachés et noyautés, goussets, nervures, inserts (plastique) ou taraudages repris (métal), **dépouille réelle dans le modèle** ; trois pièces — la coque qui contient, le **couvercle assorti** qui la ferme (par vis ou par **clips**), la **platine nervurée** qui porte ; injection, fonderie sous pression ou par gravité selon la matière ([MOULAGE.md](docs/MOULAGE.md)). Sous-onglets : **entrevue avec Claude** (prompt générique, réponse collée) et registre des interfaces. Un **profilé extrudé** se dessine autour de ce qu'il contient (cartes glissées, modules posés) : chaque glissière est une interface que la pièce glissée reprend ([EXTRUSION.md](docs/EXTRUSION.md)). |
| **Pièces** | Studio de pièce : curseurs sur chaque paramètre (reconstruction en direct), arbre de construction avec **verbes d'atelier** (percer, tarauder, lamer, épauler, charioter…), « Trou ici » / « Interface ici » en cliquant une face, DFM en direct avec **correctifs en un clic**. Onglets **Gamme** (brut, opérations, outils), **Artéfacts** (STEP, STL, DXF, PDF, FeatureScript, **dossier de commande**) et **Fichier** (`.dwiz`). **Tout se fait aussi à la souris sur le modèle** : un clic sélectionne une face, une arête ou un point (Ctrl + clic pour plusieurs) et en donne la mesure ; le clic droit ouvre le menu de ce qui se fait là (trou, poche, bossage, interface, congé, chanfrein, coupe à ce niveau…) ; les raccourcis usuels font de même (H, P, B, I, R, C, N, Échap). Une face nommée dans un dialogue s'allume, et se choisit d'un clic dans la vue. |
| **Atelier → Procédés spéciaux** | Les cinq procédés où la matière décide du dessin — **moulage**, **extrusion**, **découpe laser de précision**, **tôlerie pliée**, **impression 3D** : ce que chacun demande, matière par matière, d'où viennent les valeurs (lu ou non), et « Concevoir » qui ouvre l'Atelier avec la matière et le procédé. Une feuille (papier aramide, film, FR-4, tôle) prend une épaisseur du commerce de sa matière ; une pièce imprimée en titane ou en alliage de nickel porte dans sa gamme la détente, la compaction isostatique et la reprise d'usinage. Une tôle pliée se décrit par sa base et ses bords : développé à plat, DXF avec lignes de pliage, règles de pliage mesurées ([docs/TOLERIE.md](docs/TOLERIE.md)). Voir [docs/PROCEDES.md](docs/PROCEDES.md). |
| **Atelier → Profilés extrudés** | Profilés aluminium ou plastique : vous listez ce qui va *dedans* et *dehors*, Claude propose la section, la plateforme l'extrude et vérifie parois, gorges, cavités et cercle circonscrit. (C'était l'onglet « Extrusion » ; c'est un procédé spécial de l'Atelier, comme le moulage.) |
| **PCB** | Cartes : composants avec leurs hauteurs, zones de cuivre HV / LV, nets. La carte se fixe par ses interfaces comme une autre pièce. |
| **Assemblage** | Ajoutez les pièces : les interfaces identiques (côté A et côté B) **se matent seules** et restent **liées** — changez un côté, l'autre pièce s'adapte. Chaque liaison est un **joint numéroté** (boulonné, collé, encliqueté…) avec ce qui le tient — vis, inserts ou colle, tirés des interfaces ; une interface peut être **externe** (le contrat avec l'extérieur du produit) ; les interférences sont cherchées après chaque montage ([JOINTS.md](docs/JOINTS.md)). Vue éclatée, BOM avec la visserie déduite, interférences, pièce complémentaire générée d'une interface libre. Chaque joint porte sa **santé** — sain, à vérifier, rompu — avec ses raisons en clair, et la touche N place la vue **normale à la face** choisie (N encore : l'autre côté). |
| **PCBA** | Une **carte électronique conçue à partir de ses fonctions** : chaque fonction reçoit un bloc de circuit pris dans la bibliothèque du métier (206 composants, 45 blocs dimensionnés : USB-C, alimentations, moteurs, relais, entrées protégées ou isolées, mémoires, liaisons série…), l'outil en tire composants et nets, propose l'implantation conceptuelle (une zone par bloc) puis le layout détaillé (placement, routage 2 ou 4 couches, **tracé de piste à la main** avec contrôle des règles en direct ; **un bloc se glisse d'une pièce : ses pistes internes le suivent et ses liaisons avec le reste se refont seules**), vérifie 40 règles (électriques, conception, DFM / DFA / DFT) et sort le dossier de fabrication : Gerber, perçage, placement, nomenclature, vernis de tropicalisation. Rapports de revue préliminaire et détaillée en Word et PDF. Un diagramme montre où l'on en est ; les vues d'un outil ECAD classique restent à un clic. Voir [docs/PCBA.md](docs/PCBA.md). |
| **Labo** | Le **laboratoire d'électronique virtuel**, après le PCBA : chaque bloc de la carte passe sur un banc simulé — alimentation de laboratoire, générateur, charge, oscilloscope. Les pistes et les composants **s'allument avec le courant** (orange, puis rouge), deux oscilloscopes montrent le signal injecté et le signal de sortie, une fonction de transfert se trace, une DEL ou une mémoire montre son changement d'état. 92 essais pour les 45 blocs de la bibliothèque, et deux essais de **la carte entière**, ses blocs simulés ensemble. Le **plan de test fonctionnel** sort en Word ou en PDF : pour chaque essai, pourquoi on le fait et à quoi s'attendre, puis le montage (sur quelle patte de quel composant), les réglages de chaque instrument, les étapes une à une et le tableau des relevés. Ce que l'on mesure ensuite au vrai laboratoire se tape à côté de l'attendu. **« Manipulation en labo »** déroule un essai au vrai banc, une étape par écran : le branchement pointé sur la carte, l'appareil dessiné avec son réglage, des verrous qui protègent la carte, relevés et notes gardés. Les circuits intégrés sont simulés par leur comportement typique — voir [LABO.md](docs/LABO.md). |
| **Gammes** (onglet « Gamme » des pièces et des assemblages, étape « Fabrication » du PCBA) | **Fabrication pas à pas** pour parler avec le fournisseur — phases, prise de pièce, opérations, outils, contrôles, caractéristiques à tenir, questions à poser ; un clic montre la pièce telle qu'elle est après chaque phase. **Assemblage pas à pas** pour parler avec le prototypage — une étape par pièce, vis, couples, clés, ordre modifiable, le produit montré à chaque étape ; et la gamme d'assemblage de la carte. Notes par phase gardées dans l'artéfact ; sorties Word, PDF et texte. Voir [docs/GAMMES.md](docs/GAMMES.md). |
| **Aller-retour IA** (étincelle, barre du haut) | Tout artéfact — pièce, assemblage, carte, projet entier — s'exporte en `.dwiz` avec une demande formulée comme à un technicien ; la réponse se réimporte, l'écran liste chaque changement et ce que les vérifications refusent, l'humain applique ou non, en une étape annulable. Voir [docs/IA.md](docs/IA.md). Mêmes garde-fous que la plateforme DynamiteAgile : ce qu'une IA ajoute à l'arbre fonctionnel d'une carte arrive en **« Brouillon IA »** jusqu'à confirmation par un humain, une norme qu'elle cite attend son édition et sa clause, un numéro de fonction n'est jamais réutilisé ; l'arbre des fonctions et la structure fonctionnelle s'exportent en **draw.io** modifiable. |
| **Physique → Simulation** | Éléments finis **volontairement simples**, structure et thermique : la pièce ou l'assemblage est maillé en cubes identiques, tenu et chargé par ses faces ou ses interfaces. Trois physiques : structure, thermique, et **thermo-mécanique** (la dilatation d'une pièce tenue). **Avant de calculer**, l'écran écrit le calcul à la main du modèle simple équivalent (poutre, barre, conduction, bilan de convection, dilatation libre et borne de bridage) ; **après**, il compare les deux. Appuis, efforts et sources se posent sur **toute face, arête ou point de la pièce** — la vue montre la vraie géométrie —, un effort dans la direction qu'on lui donne, un appui sur les directions qu'on coche. Une **zone de raffinement** — un cylindre ou un prisme posé dans le modèle — met des cubes 2 à 4 fois plus petits là où l'on regarde, résolus avec le reste comme un seul maillage. Voir [docs/SIMULATION.md](docs/SIMULATION.md). **Instruments** : capteurs de température et jauges de déformation (uniaxiales ou rosettes) posés sur le produit et lus sur le résultat gardé, sans relancer ; **vue infrarouge** d'un résultat thermique (Iron, White hot), pour la comparer à l'image du banc. |
| **Physique** | 21 modèles analytiques — poutres, flambage, torsion, plaque, assemblage boulonné, emmanchement, écoulement en conduite, conduction, dissipateur, busbar, piste de PCB… Les cotes sont reprises de la pièce ; le calcul est montré pas à pas, avec ses hypothèses, son domaine de validité et sa source. |
| **Isolation** | Creepage et clearance mesurés sur **l'assemblage complet**, comparés aux distances requises par IEC 60664-1 (pollution degree, altitude, OVC, system IT). Chemins tracés en rouge. Clic droit sur un corps : le masquer (il reste dans l'arbre, d'où on le ramène), lui donner son rôle et son potentiel — plusieurs niveaux (3,3 V, 5 V, 12 V, 48 V, HV) cohabitent dans un même assemblage. |
| **Revue** | La **revue de conception** de tout le projet : chaque pièce, assemblage, carte et analyse avec son état (« Brouillon IA », « À réviser », « Revu », « Modifié depuis la revue »), sa révision, ce que l'outil y constate et votre note. Une IA écrit le **premier design complet** après une entrevue (Accueil → « Premier design avec une IA… ») ; vous révisez une pièce à la fois ou relancez une **itération complète**, avec la liste des changements avant d'appliquer ([IA.md](docs/IA.md)). Les **itérations MVP** s'y tiennent aussi : chaque MVP est gelé, passé en revue (dossier détaillé pour une IA, ou devant les collègues) et clos avant le suivant, et la convergence se mesure d'une itération à l'autre ([ITERATIONS.md](docs/ITERATIONS.md)). L'onglet **Équipe** fait travailler plusieurs comptes sur le même projet, **en miroir** : chacun garde sa copie entière dans son propre Drive, **synchronise** avec celles des autres (aperçu, puis une étape annulable), tranche les conflits, et écrit aux membres par `@nom` sur chaque artéfact ([EQUIPE.md](docs/EQUIPE.md)). |
| **DFx** | Bilan DFM de chaque pièce, DFA de chaque assemblage, livre des règles imprimable (133 règles, dont celles de la fonderie). |
| **Dessins** | Dessin 2D généré : vues à arêtes cachées, tableau des trous, références A / B / C et **GD&T calculé depuis les interfaces**, cartouche, notes — en PDF vectoriel. Feuille **tabloïd** (11 × 17 po) : notes en bas à gauche, vues centrées, isométrique en haut à droite ; chaque cote porte sa **bulle**, et le volet de gauche la classe — normale, référence ( ), **SC**, **CSC** ; un **assemblage** a ses repères et sa nomenclature au-dessus du cartouche ([DESSINS.md](docs/DESSINS.md)). |
| **Rapport** | Le dossier de revue de conception : images, BOM, interfaces, physique, isolation, constats, matière première, verdict de commande, dessins, décisions et actions. |
| **Compte** (menu) | Connexion Google : en ligne, **votre Google Drive est le stockage de l'application** — un dossier par produit, rangé par numéro (pièces, assemblages, analyses, rapports, commandes). Thèmes. Pour l'administrateur : comptes approuvés de la démo en ligne. Voir [docs/GOOGLE.md](docs/GOOGLE.md). |
| **Onshape** (menu) | Connexion du compte, choix du document, puis envoi : STEP converti en Part Studios et assemblage natifs, dessin PDF et dessin natif Onshape de chaque pièce. |

Partout : **Ctrl + K** ouvre *la baguette* (« 4 trous M4 aux coins à 8 mm », « congé 3 vertical », « longueur 150 »…),
**Ctrl + Z** annule, et **Ctrl + V** hors d'un champ importe ce que vous collez (fichier `.dwiz`, réponse d'entrevue, pièce, profil, STEP).

## Ce qui est vérifié, et comment

- **1056 tests Node** (`node --test tests/node/*.test.mjs`) : noyau CAO réel, matière première et verbes d'atelier,
  synthèse de pièce depuis l'intention, format `.dwiz` (aller-retour sans perte sur toutes les pièces), 21 modèles de
  physique contre des valeurs de manuel, exports STL / DXF / FeatureScript, commande et délais, règles IEC 60664-1,
  moteur de chemins, moteur DFx, dessins PDF, connexion Google et Drive (contre des doubles, sans réseau).
  **20 tests Python** (`python -m unittest discover -s tests/py -t .`) : serveur, proxy Onshape.
- **Physique** : modèles analytiques à solution exacte ; propriétés de matériaux **typiques**, à confirmer avec la
  fiche de la nuance. Ils disent si la physique fonctionne ; l'essai en laboratoire le confirme.
- **Délais de commande** : ordres de grandeur d'ateliers de prototypage rapide ; le devis de l'atelier fait foi.
- **FeatureScript** : généré et vérifié par une émulation des opérations sur le noyau, **jamais exécuté dans Onshape**.
- **Google** : connexion, Drive comme stockage de l'application en ligne et porte d'accès vérifiés contre un Google
  simulé ; **à confirmer sur le site publié**. L'identifiant client est en place (celui du projet Google du
  propriétaire, voir [docs/GOOGLE.md](docs/GOOGLE.md)).
- **Isolation** : le moteur de chemins reproduit le produit d'exemple DEMO-HVB de la formation Creepage & Clearance,
  dont les distances sont connues par construction (clearance 16,56 mm et creepage 26 mm entre HV+ et HV−, etc.).
  Chargez « DEMO-HVB » depuis l'accueil pour le voir.
- **Onshape** : l'envoi est testé contre un serveur Onshape simulé. **Il n'a pas encore été exécuté sur un vrai compte** :
  faites le premier essai sur un document de test. Voir [docs/ONSHAPE.md](docs/ONSHAPE.md).
- **Tables IEC 60664-1** : saisies d'après les tables publiées ; à vérifier contre votre copie de la norme avant toute
  décision de certification.

## Vos commentaires

Cette version existe pour être critiquée. Ce qui nous aide le plus :

1. Ce que vous vouliez faire, ce que vous avez fait, ce qui s'est passé.
2. Le projet exporté (menu **Projet → Exporter**) et une image de la vue (bouton appareil photo).
3. Ce qui vous a surpris — en bien ou en mal — dans le parcours « interfaces d'abord ».

Ouvrez un ticket : [Retour d'essai, bogue ou idée](https://github.com/jpdesbiens11/DynamiteOrbit.ai/issues/new/choose).
L'essai pilote d'une heure est dans [docs/ESSAI_PILOTE.md](docs/ESSAI_PILOTE.md) ; installer l'outil et donner son avis : [docs/GUIDE_COLLABORATEURS.md](docs/GUIDE_COLLABORATEURS.md).

## Documentation

- [docs/VISION.md](docs/VISION.md) — l'objectif, le principe « intention d'abord », les briques technologiques, le « modèle Linux ».
- [docs/FORMAT.md](docs/FORMAT.md) — le format `.dwiz` : notation, genres de document, noms réservés aux modules à venir.
- [docs/ESSAI_PILOTE.md](docs/ESSAI_PILOTE.md) — l'essai pilote : une heure, onze stations sur la démonstration, et sa fiche de retour.
- [docs/GUIDE_COLLABORATEURS.md](docs/GUIDE_COLLABORATEURS.md) — installer l'outil, les autres exemples, comment donner son avis.
- [docs/PART_LANGUAGE.md](docs/PART_LANGUAGE.md) — le vocabulaire d'une pièce : ce que Claude écrit et que la plateforme construit.
- [docs/SIMULATION.md](docs/SIMULATION.md) — la simulation par éléments finis simplifiés : démarche, maillage, solveur, validation, limites.
- [docs/GOOGLE.md](docs/GOOGLE.md) — connexion Google, projet dans Google Drive, comptes approuvés de la démo en ligne.
- [docs/REA.md](docs/REA.md) — la méthode REA (*Reverse Engineer Anything*) appliquée au projet, et les fiches de comportement.
- [docs/BRAND.md](docs/BRAND.md) — logo, thèmes, icônes, voix.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — comment c'est fait, où se trouve quoi, limites et suite prévue.
- [docs/ONSHAPE.md](docs/ONSHAPE.md) — clés d'API, ce qui est envoyé, ce qui est confirmé ou non.
- [docs/IMPORT_STEP.md](docs/IMPORT_STEP.md) — une pièce faite ailleurs (Onshape, Inventor, un fournisseur) : le STEP déposé sur l'Assemblage, ses interfaces lues et confirmées, glissée devant une interface compatible pour s'y emboîter.
- [docs/SOUS_ASSEMBLAGES.md](docs/SOUS_ASSEMBLAGES.md) — un assemblage dans un assemblage : porté d'un seul bloc, joints entre niveaux, nomenclature par niveaux ou à plat, ce qui suit et ce qui ne suit pas encore.
- [docs/SKILLS.md](docs/SKILLS.md) — **les Skills** : les règles du métier que l'IA suit, module par module — le bouton « Skill » de chaque studio, les règles de l'industrie avec leurs sources, les règles maison, l'export en skill d'agent et l'import.
- [.claude/skills/ORBIT.md](.claude/skills/ORBIT.md) — les quinze skills d'agent de la plateforme (`orbit-…/SKILL.md`), là où Claude Code les lit tout seul ; à copier dans `~/.claude/skills/` ou à donner à votre propre agent.
- [skills/README.md](skills/README.md) — **ce que le projet prête aux autres** : le skill `ergonomie-ui` et sa version anglaise `ui-ergonomics` (ergonomie d'interface et façon de travailler avec un agent), en dossier et en un seul fichier à joindre à une conversation.

## Composants tiers

Le noyau géométrique est [Open CASCADE Technology](https://dev.opencascade.org/) (LGPL 2.1 avec exception), compilé en
WebAssembly par opencascade.js / replicad (`web/vendor/occ/`, voir `NOTICE.md`). La vue 3D utilise
[three.js](https://threejs.org/) (MIT, `web/vendor/three/`). Aucune ressource n'est chargée d'Internet à l'exécution,
sauf le service de connexion de Google si vous choisissez de vous connecter.

## Licence

Le code de DynamiteOrbit.ai est publié sous **licence MIT** (voir [LICENSE](LICENSE)) : vous pouvez l'utiliser, le
modifier et le redistribuer, y compris dans un produit commercial, en gardant la mention de droit d'auteur. Les
composants tiers gardent leur propre licence (ci-dessus) ; le noyau Open CASCADE est en LGPL 2.1, livré tel quel et
remplaçable. La politique d'ouverture du projet (réimplémentation « salle blanche », formats ouverts d'abord) est
décrite dans [docs/VISION.md](docs/VISION.md).

---

## English summary

DynamiteOrbit.ai is an open-source (MIT), browser-based platform that rethinks mechatronic product design. Its goal:
**order manufacturable parts within days, prototype the physics of a product, test it in the lab — and close the
design loop before production starts.**

- **The Shop** (« Atelier »): a part is not a sketch you extrude. You state its **design intent** — what it is for,
  its interfaces with its neighbours, its material and the raw stock taken from the rack — and the platform writes
  the part: smallest envelope, commercial thickness, routing sheet, DFx verdict and prototype lead time. A **moulded part**
  (plastic or metal) draws itself from the volume it must hold and the moulder's rules of thumb. A **first complete
  design** can be asked from an AI through an interview, then reviewed piece by piece in the **Review** screen. An interview
  with Claude (generic prompt, pasted answer) goes further.
- **Skills**: every studio has a « Skill » button — the rule book of its trade the AI follows (PCBA circuit and layout, part DFM,
  assembly, drawings and GD&T, analysis, isolation, lab bring-up, HIL, embedded software, verification, requirements, reviews,
  life-cycle assessment), each rule with its level (MUST · SHOULD · TIP), why, its sources and how each was read. A team adds and
  bonifies its own **house rules**, exports the skill as an agent skill (`SKILL.md`) and imports it back.
- **One file format, `.dwiz`**: one instruction per line, read the same way by an engineer, a shop and an AI;
  lossless twin of the JSON model; its vocabulary grows module by module (`part`, `assembly`, `project` today;
  `order`, `test`, `board`, `harness`, `firmware`… reserved). See [docs/FORMAT.md](docs/FORMAT.md).
- **Order**: ready-to-order verdict, typical lead time and what slows it down, and a one-click package for the shop
  (request for quotation, STEP, PDF drawing, DXF, STL, routing sheet).
- **Physics**: 21 recognised analytical models (beams, buckling, bolted joint, pipe flow, heat sink, busbar…) that
  give 80 % of the answer in a second, with every step, assumption and reference shown.
- **Assembly**: matching interfaces mate automatically and stay linked. **Isolation**: creepage / clearance on the
  full assembly (IEC 60664-1). **DFx**: 133 rules with one-click fixes. **Drawings**: PDF with GD&T derived from the
  interfaces. **Exchange**: STEP, DXF, STL, PDF, experimental Onshape FeatureScript, your own Google Drive.

Run it locally with `python designwizard.py` (Python standard library only; the OpenCascade kernel and three.js are
vendored). The UI is in French with English technical terms. Not yet verified: Onshape and Google against real
accounts, the IEC tables against the standard, Firefox and Safari.
