# Deux modes, un interrupteur : Bricoleur et Concepteur

> JP, 9 décembre 2026 : « On doit avoir un mode "Bricoleur" avec un visuel simplifié de l'interface et des exemples de la
> première page d'Accueil et on peut agglutiner les fonctions experts dans un autre mode "Concepteur"… éventuellement, on
> recombinera les 2. » Le nom : **Bricoleur** — JP : « allons avec "Bricoleur" pour avoir un terme international », après
> « Patenteux » choisi par menu puis remplacé ; le même mot en anglais, en face de *Designer*. « Débrouillard » a été écarté :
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
| ça tient ? | `#/fea` | la Simulation — dite en clair à l'étape 3 du chantier |
| Fabriquer | `#/fab` | l'Atelier de fab : les étapes, de la matière à la pièce |
| Produit › Historique, Sauvegarde | `#/history`, `#/backup` | ce qu'on a fait, et sa sauvegarde |

Le menu « Onshape » n'est pas dans la barre du Bricoleur (il reste dans le Concepteur).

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
