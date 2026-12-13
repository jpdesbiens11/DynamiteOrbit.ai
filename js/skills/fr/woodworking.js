/* DynamiteOrbit.ai — skill « woodworking » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — the technical terms kept in English as the trade says them, the same numbers.
   The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce de bois massif ou de panneau (contreplaqué, MDF) sciée, percée ou défoncée par un bricoleur à la maison, à l'école ou dans un petit atelier : le grain, le mouvement saisonnier, les vis et leurs trous, les angles de la défonceuse (router), les épaisseurs vendues, et ce que ce skill ne promet pas.",
  sections: { grain: "Le fil (grain) et l'humidité", fastening: "Vis et trous", cutting: "Scie, défonceuse et panneaux", joints: "Assemblages", scope: "Ce que ce skill ne promet pas" },
  rules: {
    "WOOD-01": ["Déclarer le sens du fil (grain) de chaque pièce de bois massif (et le fil des faces d'une pièce de contreplaqué) ; dimensionner et orienter la pièce selon lui.", "En travers du fil, le bois est bien plus faible et plus souple, et il bouge ; une pièce sans son fil ne se juge pas."],
    "WOOD-02": ["Prévoir le mouvement saisonnier en travers du fil : ΔD = D · C · ΔM avec le coefficient de l'essence, sur la plage intérieure de 6 à 10 % d'humidité ; au-delà d'environ 1 mm, ne jamais coller ni visser rigidement en travers du fil — trous oblongs, taquets (buttons) ou panneau flottant dans sa rainure.", "Une large planche tenue rigidement en travers de son fil fend ou arrache son assemblage quand les saisons changent."],
    "WOOD-03": ["Mettre le fil le long de la grande dimension ; une pièce plus de 2 fois plus longue en travers du fil que le long du fil est à fibres courtes (short grain) — prendre du contreplaqué.", "Une pièce à fibres courtes casse le long des fibres au premier choc."],
    "WOOD-04": ["Construire à l'humidité de service : environ 8 % à l'intérieur (6 à 10 % pour une pièce seule) dans la plupart des États-Unis ; laisser le bois s'acclimater dans la pièce avant de le couper à la cote finale.", "Un bois coupé humide et utilisé sec rétrécit, ouvre ses joints et se déforme."],
    "WOOD-05": ["Les tables de résistance valent pour du bois sans défaut, droit de fil, à 12 % d'humidité ; une vraie planche avec nœuds, gerces ou fil tranché est plus faible — dimensionner avec de la marge et éprouver la pièce par un essai.", "Les valeurs du handbook sont des moyennes d'éprouvettes sans défaut, pas celles de la planche achetée."],
    "WOOD-06": ["Percer un avant-trou (lead hole) pour chaque vis à bois : environ 70 % du diamètre à fond de filet (root diameter) dans un résineux, environ 90 % dans un feuillu ; un trou de passage (clearance hole) dans la pièce que la vis traverse ; une pénétration du filet d'au moins 7 × le diamètre de la tige dans la pièce qui tient la pointe.", "Sans avant-trou le bois fend ; avec un trou trop grand la vis ne tient pas."],
    "WOOD-07": ["Tenir une vis à au moins l'épaisseur de la pièce qu'elle traverse du bout (le long du fil), et à au moins la moitié de cette épaisseur d'un bord.", "Plus près, le bois fend sous la vis."],
    "WOOD-08": ["Ne pas compter sur une vis dans le bois de bout (environ 75 % du côté du fil) ni dans le chant d'un MDF (environ 77 % de sa face) : ajouter des vis, un tourillon (dowel) en travers du fil, une vis pour panneaux ou un insert.", "Le bois de bout et le chant d'un panneau de fibres tiennent moins et fendent près d'une face."],
    "WOOD-09": ["Donner aux angles rentrants des poches et des rainures fermées le rayon de la fraise de la défonceuse (R3 pour une fraise de 6 mm), ou prévoir de les équarrir au ciseau.", "Une fraise ronde laisse son rayon dans l'angle."],
    "WOOD-10": ["Prendre le contreplaqué et le MDF dans une épaisseur vendue (contreplaqué de bouleau 3 à 18 mm, MDF 3 à 19 mm) ; compter le trait de scie (kerf, environ 3 mm) entre les pièces imbriquées sur un panneau.", "Une épaisseur qui n'existe pas oblige à raboter un panneau plus épais ; un kerf oublié rend la dernière pièce trop courte."],
    "WOOD-11": ["Découper au laser le contreplaqué et le MDF jusqu'à environ 6 mm sur un laser CO2 d'atelier ; dessiner les cotes nominales, essayer un joint à doigts (finger joint) dans une chute pour le kerf (environ 0,2 mm), poncer le bord carbonisé avant de coller.", "Le kerf décide si un joint à doigts est lâche ou serré ; un bord carbonisé colle mal."],
    "WOOD-13": ["Assembler les pièces de bois par les assemblages que l'outil connaît (wood screw, dowel, finger joint, dado), chacun une interface avec son côté A et son côté B, pour que les trous, les entailles, l'accouplement et la nomenclature viennent d'une seule définition.", "Un assemblage dessiné à la main sur chaque pièce se décale ; une seule définition garde les deux côtés et la quincaillerie ensemble."],
    "WOOD-14": ["Donner à un joint à doigts (finger joint) un nombre impair de doigts, pour que les deux doigts du bord soient sur la même planche, et un jeu d'environ 0,1 mm par doigt au laser (un kerf) ou pour la colle.", "Un nombre pair laisse un doigt court et fragile à un bord ; sans jeu, le joint ne ferme pas."],
    "WOOD-15": ["Creuser une rainure (dado) au tiers ou à la moitié de l'épaisseur de la planche rainurée, et prendre un tourillon (dowel) du tiers à la moitié de l'épaisseur qu'il assemble, ses trous profonds de la moitié de sa longueur plus 1 mm pour la colle.", "Plus profond affaiblit la planche rainurée ; un tourillon trop gros fend le chant où il entre."],
    "WOOD-12": ["Dire hors du champ, et ne pas dimensionner, une pièce de bois qui transmet un mouvement dans un mécanisme, porte le secteur (120 V), ou tient la sécurité d'une personne (une échelle, un siège, un jouet d'enfant, une charge au-dessus de la tête).", "L'outil ne vérifie que ce qu'il lit de la pièce ; ces usages demandent une conception qualifiée et des essais."],
  },
  review: [
    "Le fil déclaré sur chaque pièce de bois massif, et le long de la grande dimension ?",
    "Chaque assemblage une interface de l'outil (vis à bois, tourillons, doigts, rainure), côté A et côté B ?",
    "Le mouvement saisonnier lu pour chaque pièce large ; rien de rigide en travers du fil au-delà de 1 mm ?",
    "Avant-trous, trous de passage et pénétration pour chaque vis ; distances au bout et au bord tenues ?",
    "Angles de la défonceuse au rayon de la fraise, épaisseurs de panneau vendues, kerf compté ?",
    "Hors du champ dit : mouvement, secteur, sécurité des personnes ?",
  ],
  deliverables: [
    "Liste de débit (cut list) : pièce, quantité, épaisseur × largeur × longueur, fil, matière",
    "Dessin ou gabarit 1:1 avec la flèche du fil et les trous",
    "Ordre de montage avec les vis, les tourillons et la colle de chaque étape",
  ],
  gaps: [
    "WOOD-04 l'humidité du bois : mesurée à l'atelier, pas lue de la conception.",
    "WOOD-12 l'usage d'une pièce : il n'est pas dans sa géométrie.",
    "Les valeurs des panneaux (contreplaqué, MDF) et du laser sont d'usage, non lues : le chapitre des composites lu ne donne aucun nombre.",
  ],
};
