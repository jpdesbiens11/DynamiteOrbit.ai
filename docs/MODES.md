# Deux modes, un interrupteur : Bricoleur et Concepteur

> JP, 9 décembre 2026 : « On doit avoir un mode "Bricoleur" avec un visuel simplifié de l'interface et des exemples de la
> première page d'Accueil et on peut agglutiner les fonctions experts dans un autre mode "Concepteur"… éventuellement, on
> recombinera les 2. » Le nom : **Bricoleur** — JP : « allons avec "Bricoleur" pour avoir un terme international » ; le
> même mot en anglais, en face de *Designer*. « Débrouillard » a été écarté :
> c'est la marque d'un magazine québécois de science pour les jeunes ; un essai tient que ce mot n'apparaît nulle part dans `web/`.

## Ce qu'un mode fait, et ce qu'il ne fait pas

- **Un seul moteur, un seul `.dwiz`, rien d'effacé.** Un mode ne fait que choisir ce que l'accueil et la barre du haut
  montrent. Un projet commencé en Bricoleur s'ouvre tel quel en Concepteur, et l'inverse.
- **Bricoleur** est le mode d'office. **Concepteur** est la plateforme d'avant le virage, inchangée.
- Le mode est gardé par le navigateur de chaque personne (`dw.mode`) : un jeune et l'adulte qui l'accompagne regardent le
  même projet, chacun dans son mode. Un navigateur qui ne garde rien garde le mode jusqu'à ce qu'on quitte la page.
- Il n'y a jamais de seconde version à recombiner : la version détaillée revient en mettant fin au gel, pas en fusionnant.

## L'interrupteur

En haut de la fenêtre, à gauche de la baguette : « Bricoleur · Concepteur ». L'usage suivi : un contrôle segmenté, comme
les bascules « Simple / Advanced » des logiciels — un groupe radio (`role="radiogroup"`), ← → choisissent, le mode choisi
est dans l'ordre de tabulation. Sous 1800 px de large, le mode qui n'est pas choisi ne montre que son pictogramme.

## La barre du Bricoleur

| Onglet | Écran du moteur | Pourquoi |
|---|---|---|
| Atelier | `#/shop` | ce qu'on veut faire, et les pièces du projet |
| Pièces | `#/parts` | la pièce, ses cotes, ses vérifications |
| Assemblage | `#/assembly` | les pièces ensemble |
| Dessins | `#/drawings` | le plan à imprimer |
| ça tient ? | `#/check` | se fabrique-t-elle ? tient-elle ? dit en clair (la Simulation `#/fea` derrière, l'onglet allumé sur elle) |
| Fabriquer | `#/make` | les fichiers pour faire la pièce (l'atelier de fab `#/fab` derrière, l'onglet allumé sur lui) |
| Produit › Historique, Sauvegarde | `#/history`, `#/backup` | ce qu'on a fait, et sa sauvegarde |

La baguette (« Que voulez-vous faire ? », Ctrl + K), le menu « Onshape » et le bouton « Mémoire » ne sont pas dans la barre du Bricoleur (ils restent dans le Concepteur) ; la
fenêtre « Reprendre » ne s'ouvre pas en Bricoleur (JP, 10 décembre 2026 : « mettre la mémoire dans l'écran du concepteur
seulement »). La mémoire du projet reste tenue et gardée dans le `.dwiz`.

## L'accueil du Bricoleur

`#/home` en mode Bricoleur (`web/js/modules/home_maker.js`) ; l'accueil du Concepteur ne change pas, et l'adresse reste
la même : le portail d'accueil que le code QR ouvre (`LINKS.home`) marche dans les deux modes, avec la vidéo et la
présentation guidée.

- **La promesse** : une pièce, ou quelques-unes, qui marche du premier coup avec ce qu'on a sous la main — imprimante 3D,
  découpe laser, scie et perceuse (`AT_HAND`). « Commencer une pièce » ouvre « Nouvelle pièce » pas à pas, « La décrire à
  une IA… » la porte « Avec l'IA » de l'Atelier ; sans projet ouvert, le nom du projet est demandé d'abord.
- **Les exemples** en tuiles, groupés par ce avec quoi ils se font (`MAKER_NATURES` : imprimé en 3D, vérifié sous l'effort,
  bois et découpe laser, en classe), chaque groupe sa couleur, chaque tuile son pictogramme. Tous **fictifs** ; un
  exemple qui n'est pas encore là est **« à venir »**, dit qui l'apporte, et ne se charge pas (`ready: false`, aucun
  chargeur — un essai le tient). Un support de jeu se nomme par ce qu'il tient, jamais par la marque d'une console.
- **Ce que l'outil ne promet pas**, en une ligne (`OUTSIDE`) : les mécanismes qui transmettent un mouvement, ce qui se
  branche sur le 120 V, ce qui touche la sécurité des personnes ; et « Un adulte tient le compte d'un jeune » (`YOUTH`).
- Puis les projets, la même liste que dans le Concepteur.

**Un nouvel exemple du Bricoleur a sa ligne dans `MAKER_EXAMPLES`**, sa nature, et son chargeur quand il existe.

## Le parcours « Une pièce »

Quatre étapes, une bande de quatre cartes numérotées en tête de leurs écrans, en Bricoleur seulement
(`web/js/modules/maker_path_ui.js`, pur : `web/js/core/maker_path.js`) — l'usage d'un *stepper* :

| Étape | Écran | Ce qui s'y fait |
|---|---|---|
| 1 Décrire | `#/shop/new` (ou `#/shop/ai`) | « Nouvelle pièce » pas à pas, ou la porte « Avec l'IA » |
| 2 Proposer | `#/parts/<pièce>` | la pièce construite, ses cotes aux curseurs, sa DFx en direct |
| 3 Vérifier | `#/check/<pièce>` (« ça tient ? ») | se fabrique-t-elle ? tient-elle ? dit en clair ; la Simulation derrière |
| 4 Fabriquer | `#/make/<pièce>` | les fichiers selon le procédé ; l'atelier de fab derrière |

Une étape est cochée seulement quand le projet le montre (la pièce existe ; ni erreur, ni matière ou procédé manquants ;
le dernier essai gardé tient) ; « Fabriquer » ne l'est jamais : l'outil ne sait pas si la pièce est faite.

**« ça tient ? » dit en clair** (`holdsPlain`) : sur un résultat de structure — le dernier gardé, ou celui que la
Simulation vient de calculer (l'événement `dw:fea-result` de `modules/fea.js`) —, le verdict (« Ça tient », « Ça tient,
mais juste », « Ça ne tient pas », « On ne sait pas »), la marge en mots (« elle supporterait environ 5,7 fois cet
effort avant de se déformer pour de bon ») contre la marge visée (2 d'office, celle de la Simulation sinon), le
déplacement, un recoupement à la main qui ne concorde pas, et **ce qui n'est pas vérifié, toujours** (`NOT_CHECKED`) :
la fixation, la faiblesse entre les couches d'une pièce imprimée, la fatigue, le choc et la chaleur, le maillage grossier,
la matière typique. Aucun mot du métier (MPa, von Mises) : les mots d'une personne de 16 ans.

**Fabriquer** (`makeFiles`) : imprimé (FDM, SLA, MJF, LPBF) → STL d'abord ; découpé au laser → contour de découpe
d'abord ; bois → le dessin ; sinon le dessin, le STL, les vues DXF ; la gamme toujours. Chaque fichier passe par
`makeArtifact` de `core/artifacts.js`, sous un voile qui s'annule.

## Les deux premiers exemples

`web/js/demo/demo_maker.js` — deux pièces **fictives**, imprimées en PETG **couchées sur le côté** (`print.dir: "+Y"`) :
chaque couche est le profil entier, l'effort qui fait plier la pièce suit les couches, rien ne porte à faux (AM-13 ne
demande aucun support). Chacune se construit et passe sa DFx sans erreur ni avertissement (`tests/node/maker_examples.test.mjs`).

- **Support de manette et de casque** (`BRC-SUPPORT-01`) : un pied, un montant, un berceau, un bras ; nommé par ce qu'il
  tient, jamais par la marque d'une console.
- **Crochet de vélo** (`BRC-CROCHET-01`) : une platine vissée au mur (deux vis à bois Ø5), un bras, une lèvre. Il vient
  avec son **cas de charge** (la face −X tenue, 200 N vers le bas sur l'interface IF1 : un vélo de 10 kg, ×2 pour le geste
  de l'accrocher) et **l'essai de la Simulation** (`HOOK_RUN`) qu'écrit `tools/maker_demo_fea.mjs` — la pièce construite
  par le noyau, maillée et résolue par le solveur de la plateforme comme la page le fait — : 2,66 MPa au pire endroit pour
  les 50 MPa du PETG, **facteur de sécurité 18,8 pour 2 visé**, 0,17 mm de déplacement. Un essai relance le solveur et
  retrouve ces nombres à 2 % près. **La fixation au mur n'est pas vérifiée**, et c'est dit (sur la pièce, dans « ça tient ? »).

Un clic sur la tuile de l'accueil les met dans le projet ouvert (ou dans un projet « Exemples du Bricoleur »), marqués
`example`, en une étape annulable (`placeMakerExample`), puis ouvre « ça tient ? » ; « Retirer l'exemple » (marge de
droite de « ça tient ? » et de « Fabriquer ») les enlève avec leur cas de charge et leur essai (`dropExample`), le travail
de la personne restant. L'anglais de leurs dessins entre avec eux.

## Un outil de luthier en bois

`web/js/demo/demo_maker_wood.js` (JP, 10 décembre 2026 : « un exemple pour les luthiers directement d'outillage pratique en
bois ») — le **gabarit de fentes de frettes** (`BRC-GABARIT-FRETTES`) : une lame de contreplaqué de bouleau de 6 mm, fil
des faces le long du gabarit, procédé `woodworking` ; une entaille de 1 mm par frette, sciée, pour la goupille d'indexage
d'une boîte à onglets. **Le calcul** : le tempérament égal, d = L · (1 − 2^(−n/12)) depuis le sillet (`fretPositions`) ;
le diapason de 648 mm est un exemple (`fretJig(L)` en refait un autre). Le dessin donne les 22 positions. Il passe la DFx
du bois sans avertissement (`tests/node/maker_luthier.test.mjs`) ; la découpe laser n'est pas retenue (SM-08 refuse une
entaille plus étroite que le panneau). Fictif ; aucun outil de fabricant n'est copié.

## L'électrique hors du Bricoleur, la Quincaillerie (v0.364.0)

JP, 10 décembre 2026 : « la partie connecteur électrique de PCB peut être filtrer et mis seulement dans les écrans "Concepteur", pour le
bricoleur, c'est trop intense, on créera une quincaillerie au fil des exemples genre pour lui ».

- **Rien d'électrique à créer en Bricoleur** (`MAKER_HIDE`, `offers` de `web/js/core/modes.js`) : l'Atelier n'offre ni carte (PCB), ni
  circuit flexible, ni harnais, ni busbar — ni dans ses studios, ni dans les gabarits de « Nouvelle pièce », ni au niveau 2 d'une de ces
  natures (la liste reste, le bouton « Nouveau » dit que cela se crée en Concepteur) ; le pas à pas n'offre ni soudure ni contact à pression ;
  la Bibliothèque ne montre ni connecteurs, ni cellules, ni pad thermique, ni attaches de harnais.
- **Rien n'est effacé** : une pièce électrique déjà dans un projet reste dans sa liste et s'ouvre ; un mode ne fait que choisir ce qui est offert.
- **La Quincaillerie** (`#/library` en Bricoleur, `makerHardware`) : le bois du magasin (`woodStoreSection`), la quincaillerie du bois
  (groupe `wood` de `cad/mech_parts_wood.js`), puis **chaque famille qu'un exemple du Bricoleur emploie, qui y entre avec lui** — `uses` d'une
  ligne de `MAKER_SEEDS`, ou `library.mech` d'une de ses pièces (le crochet de vélo : la vis à bois). La porte de l'Atelier, son étagère et
  « Ajouter » de l'Assemblage y mènent. Un essai la tient (`tests/node/maker_hardware.test.mjs`).
- **Les Magasins** (v0.369.0 ; JP, 10 décembre 2026, par menu : « Atelier et garage ») : sous la quincaillerie du bois, une section
  **entière** — pas filtrée par les exemples — en deux rayons, « Quincaillerie et rénovation » et « Commande en ligne » (`STORE_AISLES` de
  `web/js/cad/mech_parts_store.js`, `mechSection({ store: true })`). Voir `docs/MAGASINS.md`.
- Les modules prêts à intégrer y reviendront par la Bricothèque, dans les mots du bricoleur.
- **Le Concepteur est inchangé** : les familles des Magasins y sont dans « Mécanique du commerce », sous leurs deux groupes.

## Les écrans gelés

PCBA, Logiciel (tout son groupe), HIL rig, Labo, Table du labo, Isolation, ICD et Programme : la version détaillée,
gelée jusqu'à ce que JP la ramène. Ils ne se montrent jamais dans la barre du Bricoleur.

## Un écran du Concepteur ouvert en Bricoleur

Un lien (une marche d'escalier, une adresse tapée, un lien partagé) vers un écran du Concepteur s'ouvre **quand même** :
une bande en tête de l'écran le dit, avec « Passer en Concepteur ». Jamais une page refusée. Les écrans hors de la barre
(Interfaces, Bibliothèque, Révisions…) n'appartiennent à aucun mode : aucune bande.

## Où c'est écrit

- `web/js/core/modes.js` — pur : les deux modes, leurs mots, `MAKER_BAR`, `MAKER_PRODUCT`, `FROZEN`, `shownKeys`,
  `outOfMode`, `readMode` / `writeMode`.
- `web/js/core/modes_ui.js` — l'interrupteur (`modeSwitch`) et la bande (`modeBand`).
- `web/js/core/app.js` — la barre du haut lit le mode ; `route()` pose la bande.
- `tests/node/modes.test.mjs` — tout écran de `NAV` est dans le Concepteur, le Bricoleur en montre un sous-ensemble court,
  aucun écran gelé dans le Bricoleur, la bande, le mot écarté.

**Un nouvel écran de `NAV` est d'office du Concepteur** ; il n'entre au Bricoleur que par `MAKER_BAR` ou `MAKER_PRODUCT`.
