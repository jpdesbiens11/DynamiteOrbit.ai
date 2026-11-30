# Les exigences du produit, dans les trois branches

> Demande de JP, 25 novembre 2026 : « une page Exigences 1. dans Mécanique et Électronique… concevoir l'IA à partir des requis de
> DynamiteAgile, au format de DynamiteAgile ». 27 novembre : « une section requis à chacune des branches : mécanique, hardware puis
> logiciel… la même base des trois métiers, qui vient directement de la structure de DynamiteAgile… je vais loader en mode brouillon au
> début ; après, des itérations, on les envoie dans DynamiteAgile ; une fois terminés, on les exporte, on les ramène pour vraiment faire la
> structure du produit ».

## Une seule liste, trois pages

Le projet garde **une** liste d'exigences (`project.reqs`, `web/js/core/reqs.js`). Trois pages la montrent, chacune en tête de son groupe
de la barre du haut :

| Branche | Page | Ce qu'elle montre |
|---|---|---|
| Mécanique | `#/mreq` | les exigences allouées à la mécanique (M) |
| Électronique | `#/ereq` | celles de l'électronique (E) |
| Logiciel | `#/lreq` | celles du logiciel (L) — puis l'étape 1 du V, « Exigences du logiciel » (`#/swreq`) |

Une exigence peut être allouée à une, deux ou trois branches. Ce qui change sur une page change sur les deux autres : c'est la même liste.

## Le format : celui de DynamiteAgile

La liste se lit de l'export de Goldmine (« Exporter (.csv) ») **tel quel** : ses 28 colonnes, dans leur ordre (`AGILE_COLUMNS`). Elle
repart vers DynamiteAgile avec les mêmes colonnes ; l'outil ne remplit que « allocation » (`toAgileCsv`).

Une ligne sans `key` est **créée** par l'import de Goldmine, qui lui donne sa clé (le préfixe du Space, puis un numéro) ; à la relecture,
l'outil la retrouve par son `external_id`. Goldmine exige qu'une exigence nomme un essai de la Test Base du Space (`test_ref`) : une base
d'exigences nouvelle nomme ceux de la Test Base dont chaque Space part (TST-FUN-01, TST-SW-01…).

## Brouillon, itérations, version finale

La maturité d'une ligne est son statut dans le « Requirement Workflow » de Goldmine (`maturityOf`) :

| Statut | Ici |
|---|---|
| Received, In Analysis, Customer Clarification (ou aucun statut) | **brouillon** |
| Accepted, Allocated, Implemented, In Verification, Verified | **acceptée** |
| Rejected, Obsolete | **écartée** — elle ne compte pour aucune branche |

La liste est un **brouillon** tant qu'une ligne en vigueur l'est (`stageOf`). En tête de chaque page, les trois temps :

1. **Brouillon ici** — la liste se lit, chaque métier y voit les siennes ; « Ébauche avec l'IA » donne une consigne qui l'*éprouve* (ce qui
   manque, ce qui se contredit, une valeur pour chaque TBD), sans fixer la structure du produit.
2. **Itérations dans DynamiteAgile** — « Vers DynamiteAgile (.csv) », puis Goldmine → Importer ; revue avec le client jusqu'à « Accepted ».
3. **Version finale** — exportée de Goldmine, relue ici : « Concevoir avec l'IA » conçoit la branche à partir de ses exigences.

Une valeur que personne n'a fixée s'écrit **TBD** (ou TBC) : la carte le montre, le guide la demande.

## Relire l'export de DynamiteAgile

« Relire l'export de DynamiteAgile… » ne remplace rien d'office : l'aperçu (`mergePlan`, `modules/reqs_merge_ui.js`) dit les lignes
ajoutées, modifiées colonne par colonne, retirées, et les clés données par DynamiteAgile ; « Appliquer » est une seule étape annulable
(`mergeReqs`). Une allocation confirmée ici est gardée quand le fichier n'en dit pas. L'heure, le tampon et `test_source` (écrit par
Goldmine) ne sont pas des changements. Chaque lecture s'inscrit dans « Les lectures de la liste » (`loads`).

## Du produit au logiciel

Dans `#/lreq`, « Vers les exigences du logiciel (V) » fait passer les exigences du produit allouées au logiciel à l'étape 1 du V, sous
leurs clés (la même lecture que l'import de DynamiteAgile du Logiciel, `agileReqs`) : l'aperçu des blocs, puis « Poser les blocs ». Le même
geste existe dans l'étape 1 du V : « Depuis le produit (n) ». « Concevoir avec l'IA » y donne la consigne au format du Logiciel
(`dynamiteorbit/sw-requirements@1`) ; « Coller la réponse… » la relit.

## L'exemple : le Rover, et une liste qui se retire

L'exemple de la plateforme est **fictif** : la liste du Rover (`web/examples/exemple_exigences_rover.csv`), au format de l'export de Goldmine —
des besoins d'étudiants et d'enseignants, puis les exigences qui en dérivent ; l'outil propose leurs disciplines (M · E · L), à confirmer. « Exemple : le Rover »
la lit dans le projet ouvert, marquée comme exemple (`reqs.example`).

**Une liste se retire** (v0.281.0 ; JP, 30 novembre 2026 : « j'ai loadé exemple requis… je ne peux pas m'en départir une fois chargée ») :
« Retirer l'exemple » quand le vrai produit arrive, « Retirer la liste… » pour une liste lue par erreur — toute la liste quitte le produit, avec
ses allocations, ses oracles et ses décisions, en une étape annulable ; les trois pages Exigences redeviennent libres.

Une liste chargée fait partie de la définition du produit, donc de chaque point de son historique. Le projet d'un utilisateur, ses exigences
comprises, vit chez lui (son Drive, sa sauvegarde) : aucune liste d'un projet réel n'entre au dépôt.

## Lue par la machine : ce que le banc doit montrer (v0.205.0)

> JP, 27 novembre 2026, par menu : « Requis lisibles + pointillés » ; « des missions tirées des requis » ; le cycle en V gardé au niveau
> Expert, rempli automatiquement.

Une exigence prouvée par **essai** (lettre T) qui parle d'une grandeur que le banc relève devient un **oracle** (`web/js/core/req_oracle.js`) :

| Genre | Ce qu'il dit | Exemple |
|---|---|---|
| **bound** | la grandeur reste entre deux bornes tant que le contactor est fermé | la tension d'un cell block entre sa borne basse et sa borne haute |
| **envelope** | ce que les missions doivent atteindre — l'enveloppe à couvrir | un courant de décharge que le produit doit pouvoir donner |
| **reaction** | la condition tient `hold`, la réponse vient avant `within` | une tension trop haute pendant `hold` ⇒ contactor ouvert avant `within` |

L'outil **lit les tournures courantes** de l'énoncé (« dépasse… pendant plus de… », « , ou N °C en charge », « en N ms au plus », le critère
d'acceptation « en moins de 3 s » ou « entre 100 et 150 ms ») et **propose** ; une personne **confirme**, ou corrige les nombres, dans la marge
de droite (« Lue par la machine ») — une étape annulable. Ce qu'il ne sait pas lire est dit : prouvée autrement que par essai, valeur TBD,
ou aucune grandeur que le banc relève (la chaîne muette, le contact auxiliaire : à écrire quand le banc les enregistrera). Une lecture
confirmée suit son exigence quand DynamiteAgile lui donne sa clé ; si l'énoncé change, elle est proposée de nouveau.

**Sur la vue Mission** (Logiciel › Essayer), chaque limite d'une exigence est un **pointillé tagué de sa clé**, coloré par son verdict sur le
profil joué — vert tenue, rouge échoue, gris non exercée, ambre enveloppe non couverte ; trait fin : lecture à confirmer. Les seuils du
logiciel restent en jaune et rouge. Dessous, **le constat des exigences** de ce profil.

**Le verdict** se lit sur l'enregistrement du banc, **une ligne par seconde** : un dépassement de moins d'une seconde n'est pas jugé, et une
réponse est attendue au plus une ligne après son délai — le constat le dit. Le jugement suit l'exigence, pas le logiciel : c'est l'idée des
essais fondés sur les exigences (les normes elles-mêmes n'ont pas été lues).

**Le constat** d'un profil dit, exigence par exigence, ce qui tient, ce qui échoue (une exigence que le logiciel ne tient pas, ou deux exigences
qui ne s'accordent pas — à trancher dans DynamiteAgile), ce qui n'est pas exercé à une ligne par seconde et l'enveloppe que le profil ne couvre
pas.

## Aligner avec Orbit : les exigences du client et celles de la conception (v0.238.0)

> JP, 28 novembre 2026 : « les requis complets de DynamiteAgile ne sont pas encore gelés, on peut les influencer selon nos findings here and
> even put Orbit requirements (mec, HW, SW) directly along customer initial requirements and make sure they align ASAP ».

Le bouton **« Aligner avec Orbit (n) »** de chaque page Exigences (`#/mreq`, `#/ereq`, `#/lreq`) ouvre une fenêtre en deux parties
(`web/js/core/req_align.js`, pur ; `web/js/modules/reqs_align_ui.js`). **Rien ne change sans un clic**, et chaque clic est une étape annulable.

**1. Changer une exigence du client.** Ce que le banc HIL et la conception ont appris, écrit comme un nouveau texte pour une colonne :
le texte d'aujourd'hui (barré), le texte proposé (modifiable), pourquoi. Trois genres :

| Genre | D'où il vient |
|---|---|
| **Conception** | une décision du projet, **gardée avec ses exigences** (`reqs.decided`, lue par `decidedOf`) — jamais dans le code ; proposée tant que la colonne dit encore mot pour mot ce contre quoi elle a été écrite |
| **Deux exigences en désaccord** | une borne « au plus a » et une réaction qui n'ouvre le contactor qu'au-delà de b > a, lues par la machine ; l'outil dit le désaccord, une personne écrit le texte |
| **Impossible à tenir** | un critère « N A pendant T » qui demande plus d'ampères-heures que le module n'en stocke (son modèle au banc) |

Appliquée, la ligne **garde sa clé**, prend le texte, et « last_change » et « rationale » disent quoi, quand et pourquoi ; sa lecture par la
machine est refaite. « Écarter » ne la propose plus.

**2. Les exigences d'Orbit, à côté de celles du client**, dans la même liste et les mêmes colonnes, par discipline (M · E · L, leurs couleurs) :

- celles du **logiciel** viennent de ses blocs qui lisent le module : chaque seuil est relié à l'exigence du client dont la lecture a **la même
  grandeur et la même valeur** (à 1 %), et dit ce que le logiciel fait (ouvrir le contactor et retenir le défaut, passer à Derated, commander
  une sortie). Un bloc qu'aucune exigence ne demande se montre **« sans exigence du client »** : à rattacher, ou à demander au client ;
- celles de la **conception** viennent des décisions du projet, gardées avec ses exigences (`reqs.decided`), chacune avec ses parents.

Ajoutée, une exigence d'Orbit est une ligne de DynamiteAgile : `external_id` ORB-M-001, ORB-E-001, ORB-S-001… et **sans clé** (DynamiteAgile la
donne), `stakeholder` et `source` « DynamiteOrbit.ai », `derived_from` ses parents, statut « Received » (un brouillon), son allocation
confirmée. **« Vers DynamiteAgile (.csv) » la renvoie avec les exigences du client** ; relue, elle est retrouvée par son `external_id`. Sur sa
carte, une pastille **« Orbit »**.

**Une exigence écrite à partir d'un bloc du logiciel est jugée sur le banc, mais ne fait jamais de mission** (`fromSoftware` de
`web/js/core/reqs.js`, lu par `reqOracles`) : les missions viennent des exigences, jamais du logiciel ; sinon le logiciel s'éprouverait
lui-même. Les exigences d'Orbit tirées des décisions de conception, elles, font leurs missions comme celles du client.

Ce qui n'est pas vérifié : l'import dans DynamiteAgile d'une ligne sans clé (une liste avec ses clés l'a été) ; l'usage des exigences
dérivées et des demandes de changement est écrit de mémoire — ISO/IEC/IEEE 29148 n'a pas été lue.
