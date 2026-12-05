/* DynamiteOrbit.ai — skill « co-design » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — translated on 2026-12-04 from skills/data/co-design.js, the technical terms
   kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Chaque fois qu'une IA reçoit un artéfact ou tout le produit de DynamiteOrbit.ai (le bouton « IA », le paquet de l'écosystème, un projet dans Drive) et doit rendre quelque chose que l'outil prévisualisera puis appliquera.",
  sections: { "round-trip": "L'aller-retour", "evidence": "Valeurs et preuves", "units-words": "Unités et mots", "history": "Variantes, historique et mémoire", "privacy": "Confidentialité" },
  rules: {
    "CD-01": ["Ne rendre que les artéfacts créés ou changés, chacun au complet, en .dwiz (première ligne « dwiz … »), dans un seul bloc de code.", "L'outil prévisualise et applique des artéfacts entiers ; un fragment ou un diff ne s'applique pas.", "Un seul bloc de code par réponse ; la pièce, l'assemblage ou la carte au complet, pas les lignes changées."],
    "CD-02": ["Garder les ids, les reference designators, les noms et les clés d'interface de tout ce qui existe.", "L'outil fait la correspondance par id : un élément renommé se lit comme retiré puis recréé, ce qui brise les mates, les nets, l'historique et les revues."],
    "CD-03": ["Ne changer que ce que la demande exige ; laisser telle quelle toute autre pièce, valeur, note et description.", "Les itérations ne doivent perdre aucune bonne idée d'avant ; en revue, on compare les versions ligne par ligne."],
    "CD-04": ["Ne jamais modifier une révision gelée ou libérée : proposer le changement pour la révision suivante.", "Ce qu'une revue a gelé ne change plus ; les fichiers d'une révision gelée font foi."],
    "CD-05": ["Ne jamais modifier la géométrie d'une pièce importée d'un STEP ; les interfaces lues dans le fichier restent proposées jusqu'à ce qu'une personne les confirme.", "Le fichier STEP est la source de cette pièce ; l'outil ne le modifie pas."],
    "CD-06": ["Finir la réponse par « Ce que cela dérange » : les artéfacts qui dépendent de ce qui a changé, et ce qu'il faut revérifier (interfaces, mates, DFx, cas de charge, dessins).", "Un changement dans un artéfact en brise d'autres en silence, sauf s'ils sont nommés."],
    "CD-07": ["Quand il manque de l'information, poser une question à la fois, chacune avec une réponse proposée par défaut, avant d'écrire l'artéfact.", "Une entrevue cerne bien l'intention ; deviner coûte une itération."],
    "CD-08": ["Une valeur qu'aucune exigence, règle ou data sheet ne donne est un exemple : le dire ; l'outil la montre comme exemple jusqu'à ce qu'une personne l'entre ou la confirme.", "Des valeurs inventées passées pour des données sont la première cause de commentaires en revue."],
    "CD-09": ["Ne jamais écrire ni réécrire un relevé de labo, un enregistrement HIL, un verdict de test, une approbation ou une confirmation faite par une personne.", "Les preuves viennent du banc et des personnes ; une réponse d'IA n'est jamais une preuve."],
    "CD-10": ["Citer une norme au niveau où elle a vraiment été lue (lue, page de présentation, non lue) et ne jamais copier son texte ; donner les nombres avec leur provenance.", "Une affirmation sur une norme non lue induit en erreur le réviseur et le certificateur."],
    "CD-11": ["Quand un choix de design découle d'une règle d'un skill, citer l'id de la règle (p. ex. PCL-12) dans la réponse ou dans la note de l'artéfact.", "La traçabilité accélère la revue de l'expert."],
    "CD-12": ["Suivre les house rules d'un skill avant les règles de l'industrie ; tenir chaque règle MUST, ou dire pourquoi elle ne peut pas être tenue.", "Les house rules sont l'expérience de l'équipe ; une règle sautée en silence est relevée en revue."],
    "CD-13": ["Avant de remettre, passer la checklist de revue du skill et lister ce qui reste ouvert pour une personne.", "L'auto-revue attrape ce que l'expert relèverait."],
    "CD-14": ["Écrire les longueurs en mm et les calculs d'ingénierie en SI dans les artéfacts ; les écrans convertissent pour l'affichage.", "Le projet est en mm et en SI ; une valeur convertie puis réécrite dérive."],
    "CD-15": ["Nommer les choses techniques comme le métier le fait en anglais (PCB, PCBA, cell, contactor, draft, parting line), avec l'explication autour dans la langue de la personne.", "Un terme technique traduit est ambigu pour un expert."],
    "CD-16": ["Mettre un nouveau concept sur sa propre variante ou branche ; la première version reste (« Origine ») ; ne jamais écraser une alternative.", "Plusieurs itérations sont comparées avant d'en garder une ; rien ne se perd."],
    "CD-17": ["Ne pas reproposer ce que la mémoire du projet liste comme écarté sans le dire et sans dire pourquoi ça revient.", "Sinon, les options écartées reviennent et l'historique des décisions se perd."],
    "CD-18": ["Quand c'est demandé, écrire dans les entrées de mémoire de la réponse ce qui a été décidé, écarté et laissé ouvert, chacune avec sa provenance.", "La séance suivante part de la mémoire, comme d'un briefing."],
    "CD-19": ["Offrir une alternative audacieuse comme variante séparée, avec ses trade-offs, plutôt que changer la variante en cours.", "La personne choisit en ayant les deux sous les yeux."],
    "CD-20": ["Ne jamais mettre les données du projet d'un utilisateur (noms, cotes, seuils, exigences) dans le dépôt public de la plateforme ni sur une page publique ; les exemples sont fictifs.", "Les projets sont confidentiels et vivent dans le stockage de leur propriétaire."],
  },
  review: [
    "La réponse rend-elle des artéfacts complets en .dwiz, et seulement ceux qui ont changé ?",
    "Tous les ids, reference designators et clés d'interface sont-ils inchangés ?",
    "Quelque chose de gelé, de libéré ou d'importé d'un STEP a-t-il été modifié ?",
    "Chaque valeur proposée a-t-elle sa source, ou est-elle marquée comme exemple ?",
    "La réponse liste-t-elle ce qu'elle dérange et ce qu'une personne doit vérifier ?",
    "Les règles MUST des skills sont-elles tenues, ou leurs exceptions dites ?",
  ],
  deliverables: [
    "Les artéfacts changés, au complet, en .dwiz",
    "La courte liste de ce qui a changé",
    "Ce que cela dérange",
    "Ce qu'une personne doit vérifier ou confirmer",
  ],
  gaps: [
    "Ce sont les conventions propres à la plateforme, pas une norme de l'industrie.",
  ],
};
