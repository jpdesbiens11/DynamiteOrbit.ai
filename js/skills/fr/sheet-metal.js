/* DynamiteOrbit.ai — skill « sheet-metal » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — the French of the rules moved from mech-parts on 2026-12-06, the technical terms
   kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce de tôle découpée et pliée : épaisseur, rayon de pliage et relief, flanges, distance trou-pli, ourlets, tolérances à travers les plis, hardware autosertissant et ordre de finition.",
  sections: { "sheet": "Tôle (découpée et pliée)" },
  rules: {
    "SHT-01": ["Utiliser une seule épaisseur de tôle, prise dans la liste des gauges standard de l'atelier, pour toute la pièce.", "Une pièce pliée dans un seul flan ne peut pas changer d'épaisseur ; une gauge hors standard ajoute du lead time."],
    "SHT-02": ["Mettre le bend radius intérieur ≥ le minimum du matériau (≈ 1 × t pour le 5052-H32, l'acier doux, le cuivre), sur un rayon d'outil standard (0,76/1,52/2,29/3,05 mm), le même sur tous les plis.", "Sous le minimum, la fibre extérieure fissure ; des rayons mélangés ou hors standard demandent des changements d'outils et un outillage spécial."],
    "SHT-03": ["Faire des flanges d'une longueur ≥ 4 × t pour que la matrice de la presse plieuse les supporte des deux côtés.", "Un flange trop court glisse dans la matrice et plie mal, ou pas du tout."],
    "SHT-04": ["Garder les trous et les slots à ≥ 2,5 × t + R d'un pli ; une feature à moins d'environ 4 × t d'une ligne de pli risque de se déformer.", "Un trou trop près d'un pli s'ovalise et sort de sa position."],
    "SHT-05": ["Ajouter un bend relief là où un pli finit sur un bord ou rencontre un autre pli : largeur ≈ t (≥ 0,8 mm), qui dépasse juste la zone de pliage.", "Sans relief, le coin déchire et gonfle, et les flanges interfèrent."],
    "SHT-06": ["Garder les trous à ≥ 2 × t des bords de la pièce et à ≥ 2 × t l'un de l'autre ; au minimum 1,6 mm pour t ≤ 0,9 mm et 3,2 mm pour une tôle plus épaisse.", "Une bande de matière (web) trop étroite se déforme au poinçonnage ou déchire en service."],
    "SHT-07": ["Faire les trous poinçonnés ou découpés d'un diamètre ≥ t ; plus petits, ils se font seulement au laser, ou percés.", "Un poinçon plus petit que l'épaisseur de la tôle casse ; un très petit trou au laser sort conique et sale."],
    "SHT-08": ["Faire les notches d'une largeur ≥ max(t, 1,0 mm) et d'une longueur ≤ 5 × leur largeur ; les tabs d'une largeur ≥ max(2 t, 3,2 mm) et d'une longueur ≤ 5 × leur largeur.", "Une notch ou une tab étroite se déforme à la découpe et au pliage."],
    "SHT-09": ["Déplier avec le K-factor de l'atelier (≈ 0,33 en air bend pour R < t, qui monte vers 0,5 aux grands rayons) et laisser l'atelier responsable du flat pattern.", "Un mauvais K-factor décale toutes les cotes pliées ; l'atelier recalcule le flat pattern avec son outillage."],
    "SHT-10": ["Placer les plis serrés en travers du sens de laminage, et noter « bend across grain » sur les tempers durs.", "Plier parallèlement au grain fait fissurer une tôle dure ou épaisse au pli."],
    "SHT-11": ["Garder les features critiques sur une seule face plane ; compter ±1° sur les angles de pli et environ ±0,38 à 0,76 mm à travers 2 à 3 plis ou plus (t < 3,3 mm).", "Les tolérances s'additionnent d'un pli à l'autre ; une cote serrée à travers les plis est impossible à tenir."],
    "SHT-12": ["Choisir du hardware self-clinching plus dur que la tôle : S/SS pour l'acier ou l'aluminium ≤ HRB 80, SP pour l'inox ≤ HRB 90 ; trou et distance au bord selon la datasheet PEM.", "Un écrou clinch dans une tôle aussi dure que lui ne fait pas son flow-lock : il tourne ou ressort."],
    "SHT-13": ["Convenir si le hardware press-in se pose avant ou après le placage ou le powder coat ; masquer, ou repasser (chase), les trous et les filets qui reçoivent le revêtement.", "Le revêtement bouche les filets et change le diamètre des trous : le hardware s'arrache ou les vis coincent."],
  },
  review: [
    "Une seule épaisseur, le même rayon standard à tous les plis ?",
    "Flange ≥ 4 × t, trous à ≥ 2,5 t + R des plis, reliefs présents ?",
    "Rien de critique à travers les plis ; tolérances de pliage acceptées ?",
    "Hardware autosertissant adapté à la dureté de la tôle, posé avant ou après la finition selon le cas ?",
    "Le flat pattern et la table de pliage concordent avec le K-factor de l'atelier ?",
  ],
  deliverables: [
    "Modèle 3D (STEP) et DXF du flat pattern",
    "Table de pliage (angle, rayon, sens)",
    "Dessin avec le hardware (MPN) et la finition",
  ],
  gaps: [
    "MP-43 tolérances à travers les plis et MP-44 hardware : sur le dessin ou la fiche technique, pas dans le modèle de la pièce.",
    "Rayon de pliage minimal par alliage et par temper : aucune table primaire lue (les données de l'Aluminum Association sont payantes) ; les valeurs publiées pour le 6061-T6 vont d'environ 1,5 à 6 t selon la source.",
    "Fiches PEM (Ø de trou, tôle minimale, distance au bord selon la taille) bloquées ; seules les limites de dureté de tôle ont été lues sur la page du catalogue.",
    "La règle du sens du laminage vient de la pratique ; aucune source ouverte.",
  ],
};
