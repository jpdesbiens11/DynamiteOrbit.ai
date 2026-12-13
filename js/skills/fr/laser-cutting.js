/* DynamiteOrbit.ai — skill « laser-cutting » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — the French of the rules moved from mech-parts on 2026-12-06, the technical terms
   kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce plate découpée au laser ou au waterjet dans une tôle ou une plaque : profils débouchants, trous et webs minimaux, le fichier DXF, matériaux interdits, qualité de bord et ce qui demande un usinage après.",
  sections: { "cutting": "Découpe laser et waterjet" },
  rules: {
    "LZR-01": ["Concevoir les pièces au laser ou au waterjet comme des profils débouchants dans du brut plat ; poches, trous borgnes et countersinks demandent une opération d'usinage à part.", "Une découpe de profil ne fait aucune feature en profondeur ; la pièce serait soumissionnée incomplète."],
    "LZR-02": ["Garder les trous découpés au laser ≥ 0,5 × t dans les métaux (et ≥ le minimum de l'atelier), les slots ≥ t et ≥ 1 mm ; percer ou aléser les trous qui demandent de la précision.", "Un petit trou dans une plaque épaisse sort conique, brûlé ou incomplet."],
    "LZR-03": ["Fournir une pièce par DXF à l'échelle 1:1 en mm (la quantité dans la commande), contours fermés sur un seul layer, texte converti en contours (outlines), îlots flottants reliés par des ponts.", "Contours ouverts, erreurs d'échelle et texte non converti : ce sont les premières raisons pour lesquelles un fichier de découpe est renvoyé."],
    "LZR-04": ["Dessiner la géométrie nominale et laisser la compensation du kerf à l'atelier ; pour un slip fit, dire quelle pièce porte le jeu.", "Un kerf déjà dessiné dans le fichier est compensé deux fois et les pièces sortent sous la cote (undersize)."],
    "LZR-05": ["S'attendre à ce que les micro-joints (tabs d'environ 0,4 à 0,8 mm de large) restent sur les bords découpés si leur retrait n'est pas spécifié ; les tenir loin des bords fonctionnels et visibles.", "Un reste de tab sur un bord de positionnement ou cosmétique fait rejeter la pièce pour l'assemblage ou l'apparence."],
    "LZR-06": ["Ne jamais couper au laser du PVC, du PTFE ou d'autres plastiques chlorés ou fluorés ; passer au waterjet ou au router CNC.", "Ils dégagent des gaz toxiques et corrosifs qui nuisent aux opérateurs et aux machines ; les ateliers les refusent."],
    "LZR-07": ["Tenir compte du bord oxydé et affecté thermiquement que laisse le laser sur l'acier (coupe à l'azote, ou enlever le bord avant soudage, peinture ou chargement en fatigue) ; prendre le waterjet là où aucune HAZ n'est permise.", "La calamine gâche la peinture et les soudures ; un bord durci fissure en fatigue."],
    "LZR-08": ["Au waterjet, garder les trous ≥ 1,8 mm et les rayons de coins intérieurs ≥ 0,8 mm (diamètre du jet), et s'attendre à un taper du bord sur une plaque épaisse.", "Plus petit, c'est sous la taille du jet ; le taper gâche les fits sur les pièces épaisses."],
  },
  review: [
    "Profils débouchants seulement, features en profondeur prévues en usinage ?",
    "Trous ≥ 50 % de l'épaisseur, webs et fentes au minimum de l'atelier ?",
    "Une pièce par DXF 1:1 en mm, contours fermés, texte en contours, îlots reliés ?",
    "Matériau permis au laser (pas de PVC, pas de polycarbonate), ou waterjet choisi ?",
    "Bords, ZAT (HAZ) et dépouille acceptables pour la fonction ?",
  ],
  deliverables: [
    "DXF 1:1 en mm, une pièce par fichier",
    "Matériau, épaisseur et quantité",
    "Note des opérations après découpe (taraudage, fraisures, pliage)",
  ],
  gaps: [
    "MP-48 le DXF : écrit par l'outil, non jugé par le moteur DFx.",
    "Valeurs de kerf laser, de HAZ et de taper au waterjet absentes des pages lues ; règles gardées qualitatives.",
  ],
};
