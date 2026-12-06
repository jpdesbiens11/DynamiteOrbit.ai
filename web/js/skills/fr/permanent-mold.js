/* DynamiteOrbit.ai — skill « permanent-mold » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes
   techniques et les termes "skill" en anglais pour faciliter la revue ») — translated on 2026-12-06 from skills/data/permanent-mold.js, the
   technical terms kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce d'aluminium coulée par gravité dans un moule métallique permanent (coulée statique ou tilt pour, semi-permanent avec cores en sable) : walls, draft selon la profondeur, fillets, trous venus de core, attaques et risers, enduits, tolérances, surépaisseur d'usinage et ce dont la fonderie a besoin.",
  sections: { "geometry": "Walls, fillets et ribs", "draft": "Draft, cores et trous", "pouring": "Attaques, risers et enduits", "tolerances": "Tolérances, usinage et fini", "package": "Ce dont la fonderie a besoin" },
  rules: {
    "PMC-01": ["Garder des walls de 4,6 mm (0,180 in) ou plus, dans la plage de l'alliage, et éviter les sections minces ou épaisses isolées.", "Un wall plus mince fait une malvenue dans un moule métallique ; une section isolée fait du retrait."],
    "PMC-02": ["Ne jamais mettre une bride ou un boss lourd contre un wall mince sans transition progressive ; ne laisser aucune masse de plus d'environ 2 × le wall — prendre des ribs et des goussets à la place.", "Une solidification inégale déchire la pièce à chaud à la jonction et laisse du retrait dans la masse."],
    "PMC-03": ["Mettre un fillet à chaque coin de 0,76 mm (0,030 in) ou plus, et de ≥ 0,5 × le wall à l'intérieur ; faire une arête vive à 90° par usinage.", "Les coins vifs fissurent et déchirent la pièce et le moule."],
    "PMC-04": ["Faire les ribs plus minces que les walls qu'elles raidissent mais assez épaisses pour se remplir, en nombre impair et décalées ; s'en servir pour nourrir les bosses.", "Une rib aussi épaisse que son wall fait une jonction chaude ; une rib trop mince ne se remplit pas."],
    "PMC-05": ["Mettre le draft selon la profondeur de démoulage : jusqu'à 3,2 mm 10°, jusqu'à 12,7 mm 7°, jusqu'à 25,4 mm 5°, jusqu'à 127 mm 3°, jusqu'à 305 mm 2°, en s'éloignant du plan de joint, plus sur les trous et les fenêtres.", "Une feature peu profonde dans un moule métallique demande un angle raide pour sortir ; trous et fenêtres agrippent le plus."],
    "PMC-06": ["Faire venir les trous par des cores métalliques seulement dans la table (Ø6,35 jusqu'à 6,35 mm de profondeur à 10°, Ø12,7 jusqu'à 25,4 mm à 7°, Ø25,4 jusqu'à 50,8 mm à 5°), rien sous Ø6,35 ; un trou sans draft ou plus profond demande un core en sable ou un perçage.", "Un core métallique doit être retiré : trop profond ou trop petit, il grippe ou casse."],
    "PMC-07": ["Ouvrir les features latérales vers le plan de joint, ou prendre un core en sable (moule semi-permanent) ou un tiroir ; chacun ajoute du coût et de la tolérance.", "Un moule métallique s'ouvre dans une seule direction ; une feature latérale demande un core mobile ou perdu."],
    "PMC-08": ["Donner à un boss autour d'un trou taraudé un diamètre extérieur ≥ 2 × le trou, nourri par une rib.", "Un anneau mince éclate au serrage."],
    "PMC-09": ["Disposer la pièce pour que risers et descente figent en dernier : sections lourdes près des risers, walls qui s'épaississent vers eux, et l'attaque qui nourrit sans turbulence (attaque sous environ 0,5 m/s, descente : canal : attaques environ 1:2:5).", "Une attaque rapide ou turbulente emprisonne des films d'oxyde ; une section coupée de son riser fait du retrait."],
    "PMC-10": ["S'attendre à ce que la fonderie règle la solidification par les enduits et le refroidissement du moule : un enduit plus rugueux et plus isolant contre les malvenues, plus mince contre le retrait interne.", "Les enduits fixent combien de temps les sections minces restent liquides et où la pièce fige en dernier."],
    "PMC-11": ["Prendre les tolérances de la fonderie : d'un même côté du moule environ ±0,38 mm pour les premiers 25 mm plus 0,076 mm par 25 mm de plus, davantage à travers le plan de joint ou un core ; mettre les features critiques d'un seul côté du plan de joint.", "À travers le plan de joint ou un core en sable, le moule ajoute son propre décalage."],
    "PMC-12": ["Ajouter une surépaisseur d'usinage par face usinée selon la plus grande dimension (jusqu'à 152 mm : 1,14 mm ; jusqu'à 305 mm : 1,52 mm ; jusqu'à 457 mm : 1,91 mm ; jusqu'à 610 mm : 2,29 mm), en usinant depuis un seul posage.", "Trop peu laisse de la peau brute sur une face d'appui ; trop ouvre la porosité."],
    "PMC-13": ["S'attendre à un fini brut d'environ Ra 1,6 à 3,2 µm, mettre les logos en relief plutôt qu'en creux, et admettre les marques d'ejector pins (polies sur une face de classe A, dit sur le dessin).", "Un logo en creux coûte en outillage et use le moule ; des marques d'éjection non prévues se découvrent à l'inspection."],
    "PMC-14": ["Choisir un alliage qui convient au moule (319, 356, A356, 413, 535 — A356 pour la résistance après traitement thermique) et dire son état.", "Les alliages à long intervalle de solidification se déchirent à chaud dans un moule métallique rigide."],
    "PMC-15": ["Donner à la fonderie le modèle 3D avec le plan de joint et les faces d'aspect, l'alliage et son état, le volume annuel, les faces usinées et les datums, les features venues de core (métal ou sable), et répondre à sa revue DFM et de méthode.", "Attaques, risers et cores sont la conception de la fonderie ; une pièce dessinée sans eux force des changements tardifs au moule."],
  },
  review: [
    "Walls ≥ 4,6 mm, aucune section lourde contre un wall mince ?",
    "Fillets ≥ 0,76 mm et ≥ 0,5 × wall ; ribs plus minces que les walls ?",
    "Draft selon la profondeur de démoulage (10° à 2°), plus sur les trous et les fenêtres ?",
    "Trous venus de core dans la table des cores métalliques, ou cores en sable / perçage ?",
    "Risers et descente qui figent en dernier, attaque sans turbulence ?",
    "Surépaisseur par face selon la taille ; features critiques d'un seul côté du plan de joint ?",
    "La revue DFM et de méthode de la fonderie a-t-elle reçu réponse ?",
  ],
  deliverables: [
    "Modèle 3D (STEP) à la cote finie, avec le plan de joint et les faces d'aspect",
    "Dessin de pièce coulée : alliage et état, surépaisseur d'usinage, tolérances, features venues de core, fini",
    "Revue DFM et de méthode de la fonderie répondue (attaques, risers, cores, enduits)",
  ],
  gaps: [
    "PMC-06 la table des cores métalliques n'est pas codée : CST-06 ne tient que les limites de core pin du HPDC.",
    "PMC-09 attaques et solidification : l'outil ne modélise ni l'un ni l'autre.",
    "PMC-15 le dossier de la fonderie : un jugement du relecteur et de la fonderie.",
    "Les nombres sont ceux d'une fonderie (Batesville, 2024) ; son ancienne page web diffère sur le draft, la tolérance par pouce et la surépaisseur.",
    "Les normes de tolérances de l'Aluminum Association et ASTM B108 n'ont pas été lues.",
    "CST-02 demande au moins 2° dehors et 3° dedans ; la table de PMC-05 demande plus sur les features peu profondes et n'est pas codée.",
  ],
};
