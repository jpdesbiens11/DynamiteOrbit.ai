/* DynamiteOrbit.ai — skill « cnc-machining » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — the French of the rules moved from mech-parts on 2026-12-06, the technical terms
   kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce usinée sur une fraiseuse ou un tour CNC : rayons intérieurs, profondeur de poche, walls, trous et filets, petites features, montages (setups), diamètres tournés, épaulements et filets.",
  sections: { "milling": "Fraisage CNC (milling)", "turning": "Tournage CNC (turning)" },
  rules: {
    "MCH-01": ["Donner aux coins intérieurs verticaux un rayon ≥ profondeur / 6 (L/D de l'outil ≤ 3) et ≥ 0,5 mm ; viser plutôt ≥ profondeur / 3, un peu au-dessus d'un rayon de fraise standard.", "Un coin intérieur vif ne se fraise pas ; un rayon égal à celui de l'outil fait du chatter et coûte du temps.", "Rayon de coin = max(0,5 mm, profondeur/6), arrondi au rayon de fraise standard suivant + ~0,1 mm."],
    "MCH-02": ["Limiter la profondeur d'une poche à 4 × sa plus petite largeur ; au-delà de 6 × le diamètre de l'outil, c'est une cavité profonde qui demande des outils longs.", "Une fraise longue et mince fléchit et fait du chatter, dégrade le fini et multiplie le cycle time."],
    "MCH-03": ["Garder les walls ≥ 0,8 mm en métal (limite 0,5 mm) et ≥ 1,5 mm en plastique (limite 1,0 mm).", "Un wall mince vibre, fléchit et gauchit à la coupe : on perd les tolérances et le fini."],
    "MCH-04": ["Garder la profondeur d'un trou ≤ 4 × Ø si possible et ≤ 10 × Ø comme maximum pratique ; plus profond, il faut des gun drills.", "Un trou profond dévie, casse les forets et demande des peck cycles ou un outillage spécial."],
    "MCH-05": ["Percer l'avant-trou au diamètre de tap drill ISO du filetage (p. ex. M4 → 3,3 mm, M5 → 4,2 mm).", "Un mauvais avant-trou donne des filets trop peu profonds ou des tarauds cassés."],
    "MCH-06": ["Spécifier une profondeur de filetage de 1,5 × d à 3 × d ; dans un trou borgne, percer plus creux que le filetage (Hubs : + 1,5 × d sous M6) pour l'entrée du taraud.", "Au-delà de 3 × d, le filet n'ajoute aucune résistance ; sans dégagement pour le taraud (run-out), les derniers filets au fond sont incomplets."],
    "MCH-07": ["Ne pas modéliser l'hélice des filets ; spécifier les filetages au dessin par désignation, classe et profondeur (p. ex. M5×0.8-6H, 10 deep).", "Des filets modélisés mêlent la CAM et l'inspection ; c'est le callout que l'atelier exécute."],
    "MCH-08": ["Aligner les features sur les six directions principales et viser ≤ 2 setups ; usiner dans le même setup les features liées par une tolérance serrée.", "Chaque setup de plus ajoute du temps de fixturing et une erreur de repositionnement entre les features liées."],
    "MCH-09": ["Éviter les undercuts ; au besoin, prendre des fraises T-slot ou dovetail de taille standard (45° ou 60°) et laisser ≥ 4 × la profondeur de l'undercut jusqu'aux autres walls.", "Une fraise d'undercut sur mesure coûte du lead time ; un dégagement trop serré bloque l'accès de l'outil."],
    "MCH-10": ["Garder les pièces tournées axisymétriques ; ne mettre des trous hors axe, des méplats et des slots que là où du live tooling ou une opération de fraisage est prévu, parallèles ou perpendiculaires à l'axe.", "Une feature hors axe impose une deuxième machine ou du 5 axes ; les métaux durs ne se font pas toujours en live tooling."],
    "MCH-11": ["Garder la longueur en porte-à-faux ≤ 4 × le diamètre ; au-delà, prévoir une contre-pointe (tailstock), une lunette (steady rest) ou un tour sliding-head.", "Une barre élancée fléchit sous l'outil : taper, chatter et diamètres hors tolérance."],
    "MCH-12": ["Donner aux épaulements intérieurs un rayon ≥ 0,4 mm (nose radius de l'insert) ou une relief groove là où un coin vif doit asseoir une pièce.", "Un coin intérieur vraiment vif est impossible au tour ; la pièce qui s'y accouple ne s'assoit pas."],
    "MCH-13": ["Ajouter une gorge de dégagement (thread relief) au bout des filetages extérieurs et un chanfrein à 45° à leur entrée.", "Sans dégagement, les derniers filets sont incomplets ; sans chanfrein, l'entrée fait une bavure et la vis s'engage de travers (cross-thread)."],
  },
  review: [
    "Rayons intérieurs selon l'outil, poche ≤ 4 × largeur, walls ≥ 0,8 mm (métal) / 1,5 mm (plastique) ?",
    "Trous de forets standard, limites de profondeur, profondeur de filet 1,5 à 3 × d ?",
    "Peu de setups, features accessibles ?",
    "Tourné : axisymétrique, L/D ≤ 4 ou soutenu, rayons d'épaulement, dégagement de filet, barre standard ?",
    "Texte, petites features et tolérances dans la capacité de l'atelier ?",
  ],
  deliverables: [
    "Modèle 3D (STEP) au nominal",
    "Dessin avec datums, tolérance générale, ajustements et fini",
    "Hypothèse de montage et de brut (barre, plaque) pour la soumission",
  ],
  gaps: [
    "Élancement en tournage (L/D ≤ 4) et dégagement de filet tirés de la pratique ; la page de tournage de Protolabs ne donne aucun L/D.",
    "ISO 2768 vue seulement à travers les pages de Protolabs et de Hubs.",
  ],
};
