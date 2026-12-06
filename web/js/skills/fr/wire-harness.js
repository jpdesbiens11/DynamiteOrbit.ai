/* DynamiteOrbit.ai — skill « wire-harness » en français, pour le LIRE : les termes techniques gardés en anglais comme le métier les dit, les mêmes
   nombres. L'IA et les agents reçoivent l'anglais : une règle changée là se change ici. */
export default {
  when: "Quand l'IA conçoit, route, modifie ou relit un wire harness entre des connecteurs, des sensors et des cartes : ses bouts et ses contacts, ses fils (gauge, couleur, net), son chemin par les clips et les ties, son rayon de courbure, son formboard, sa wire list et sa BOM.",
  sections: { wiring: "Bouts, contacts et fils", route: "Chemin et supports", docs: "Formboard, wire list, BOM" },
  rules: {
    "WH-01": ["Nommer chaque bout de fil comme un contact d'un connecteur du harnais (bout.broche), dans le nombre de voies de son housing.", "Un fil qui ne nomme aucun contact ne se sertit nulle part ; la wire list et le formboard ne peuvent pas le montrer."],
    "WH-02": ["Sertir un fil par contact ; joindre des fils par une splice dessinée comme telle, jamais deux fils dans un même crimp barrel.", "Deux fils dans un crimp barrel font un sertissage non conforme et un défaut caché."],
    "WH-03": ["Donner à chaque fil le net de la broche de la carte où il arrive, lu des nets de la carte ; un fil croisé est une erreur de conception.", "Un fil croisé met une tension là où la carte ne l'attend pas."],
    "WH-04": ["Donner à chaque fil un chemin dans les segments du harnais, et à chaque segment au moins un fil.", "Un fil sans chemin n'a pas de longueur ; un segment vide est un toron de rien."],
    "WH-05": ["Donner une couleur à chaque fil, codes IEC 60757 à deux lettres, une rayure après la barre ; garder une couleur par fonction dans tout le produit.", "Les couleurs permettent au fabricant du harnais et au technicien de distinguer les fils."],
    "WH-06": ["Dimensionner chaque fil pour son courant : au plus l'ampacity de sa gauge (colonne 60 °C, un fil seul à l'air), et regarder de nouveau au-delà de 80 %, car un toron chauffe davantage.", "Un fil trop fin chauffe ; dans un toron, encore plus."],
    "WH-07": ["Boucher les voies libres d'un housing scellé.", "Une voie vide d'un housing scellé laisse entrer l'eau."],
    "WH-08": ["Courber le harnais terminé à au moins 3 × son diamètre extérieur (6 × avec un câble coaxial ou des fils AWG 8 et plus gros, 10 × avec des fils isolés au polyimide) ; 10 × de préférence.", "Un coude plus serré écrase l'isolant et fatigue les conducteurs."],
    "WH-09": ["Tenir le harnais sur la structure (connecteur, clip, tie fixé) au moins tous les 150 mm, et près de chaque connecteur.", "Un toron libre vibre, frotte et tire sur ses contacts."],
    "WH-10": ["Espacer les ties le long du toron selon son diamètre : 19.1 mm jusqu'à 6.4 mm, 38.1 mm à 12.7 mm, 50.8 mm à 25.4 mm, 76.2 mm au-delà ; un tie de chaque côté d'un breakout.", "Des ties trop espacés laissent les fils s'écarter et s'accrocher."],
    "WH-11": ["Faire sortir chaque connecteur droit et soulagé (stress relief) avant le premier coude.", "Un coude juste à la sortie du housing tire les contacts hors de leurs alvéoles."],
    "WH-12": ["Faire passer le harnais à l'écart de toute pièce, de toute arête vive et de toute pièce mobile ; le protéger là où il longe une arête.", "Un harnais qui traverse une pièce ne se monte pas ; sur une arête, il s'use jusqu'au cuivre."],
    "WH-13": ["Attacher chaque bout à son housing dans l'assemblage, pour que le chemin suive le connecteur quand il bouge.", "Un bout tapé à la main dérive du connecteur qu'il devrait quitter."],
    "WH-14": ["Garder les splices hors des coudes et à au moins deux diamètres de harnais d'un breakout, décalées.", "Une splice dans un coude casse ; des splices côte à côte font gonfler le toron."],
    "WH-15": ["Émettre le formboard avec les longueurs des branches entre les bouts et les breakouts, la face de chaque connecteur avec ses voies numérotées, la wire list et la BOM du harnais, tirés de la même définition.", "Le fabricant du harnais bâtit sur le formboard : une longueur ou une broche qui diffère d'un document à l'autre, c'est un harnais faux."],
    "WH-16": ["Ajouter une service loop à chaque bout (environ 30 mm) à la longueur coupée de chaque fil.", "Sans réserve, un contact ne se resertit pas et le connecteur tire quand on le débranche."],
  },
  review: [
    "Chaque fil d'un contact à un contact, un fil par contact, sur le net de la carte ?",
    "Gauge selon le courant, couleurs, voies libres bouchées ?",
    "Rayon de courbure d'au moins 3 × le diamètre du toron, 10 × là où il y a la place ?",
    "Un support au moins tous les 150 mm, des sorties droites des connecteurs ?",
    "À l'écart de toute pièce et de toute arête, protégé là où il en longe une ?",
    "Formboard, wire list et BOM tirés de la même définition, longueurs avec les service loops ?",
  ],
  deliverables: [
    "Dessin du formboard : longueurs des branches, faces des connecteurs, étiquettes, wire list et BOM sur la feuille",
    "Wire list (from-to) en CSV, Word ou PDF",
    "BOM du harnais : housings, contacts, fil par gauge et couleur, gaines, ties, repères",
    "Le harnais routé dans l'assemblage, attaché à ses connecteurs et à ses clips (STEP)",
  ],
  gaps: [
    "IPC/WHMA-A-620 (classes de fabrication, acceptation des sertissages) n'a pas été lue ; citée par sa désignation.",
    "Le diamètre du toron prend un remplissage de 0.75 et un isolant PVC d'usage ; la fiche du fil choisi donne son propre diamètre.",
    "Aucun déclassement de l'ampacity dans un toron ou à température ambiante plus haute n'est calculé.",
    "La portée de 150 mm entre supports est d'usage ; un produit en vibration peut demander moins.",
  ],
};
