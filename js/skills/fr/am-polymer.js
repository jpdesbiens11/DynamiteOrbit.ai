/* DynamiteOrbit.ai — skill « am-polymer » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — the French of the rules moved from mech-parts on 2026-12-06, the technical terms
   kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce plastique imprimée en FDM, SLA, SLS ou MJF : choix du procédé, walls, trous et pions, surplombs et supports, orientation, trous d'évacuation, jeux, sections épaisses.",
  sections: { "print": "Impression 3D polymère" },
  rules: {
    "AMP-01": ["Choisir le procédé AM selon le besoin : FDM pour les gros fixtures pas chers, SLA pour le détail fin et lisse, SLS/MJF pour du nylon fonctionnel sans supports, LPBF pour le métal complexe.", "Un procédé mal choisi donne des pièces faibles, rugueuses ou chères."],
    "AMP-02": ["Garder les walls au-dessus du minimum du procédé : FDM 1,0 mm, SLA 0,4 à 0,6 mm, SLS 0,76 mm, MJF 0,5 mm (0,9 mm conseillé), LPBF 0,4 mm (1 mm conseillé).", "Plus mince, le wall ne s'imprime pas, gauchit, ou casse au dépoudrage ou au retrait des supports."],
    "AMP-03": ["Garder trous et pins au-dessus du minimum du procédé : FDM trous 2 mm et pins 3 mm, SLA trous 0,8 mm, SLS trous 1,5 mm.", "Les petits trous se referment et les pins minces cassent ; aléser ou percer les trous critiques après l'impression."],
    "AMP-04": ["Respecter les limites d'overhang : FDM ≤ 45° de la verticale, SLA ≥ 19° de l'horizontale et ≤ 3 mm sans support, LPBF ≥ 45° avec des bridges ≤ 2 mm et des canaux ≤ 8 mm (teardrop).", "Un overhang sans support s'affaisse ou rate ; les supports marquent la surface et coûtent du temps à enlever."],
    "AMP-05": ["Fixer et écrire la build orientation : charges principales dans le plan des couches (le FDM est le plus faible à travers les couches), faces critiques vers le haut ou à l'horizontale, supports hors des faces fonctionnelles.", "Une pièce en couches est anisotrope ; une charge à travers les couches la fend."],
    "AMP-06": ["Donner des escape holes aux cavités fermées : en SLA, drain holes ≥ 3,5 mm ; en procédé poudre, au moins deux ouvertures sur des côtés opposés.", "La résine ou la poudre piégée ajoute de la masse, fissure la pièce ou contamine le produit."],
    "AMP-07": ["Laisser du jeu entre les pièces imprimées qui s'accouplent : FDM 0,5 mm, SLA 0,5 mm, SLS 0,3 mm ; garder les gaps ≥ 0,76 mm en SLS/MJF pour que les features ne fusionnent pas.", "Plus serré, les pièces mobiles fusionnent ou demandent un ajustement à la main."],
    "AMP-08": ["Évider (shell) les sections épaisses en nylon à des walls uniformes d'environ 2,5 à 3,2 mm ; s'attendre à du warp sur les pièces SLS/MJF de plus d'environ 180 mm.", "Une section épaisse garde la chaleur, se déforme et coûte de la poudre et du temps."],
  },
  review: [
    "Procédé adapté au besoin (FDM, SLA, SLS / MJF) ?",
    "Walls, trous et pions au-dessus du minimum du procédé ?",
    "Surplombs dans les limites, orientation dite (charges dans le plan des couches) ?",
    "Trous d'évacuation pour chaque cavité fermée ?",
    "Jeux entre pièces imprimées ; sections épaisses évidées ?",
  ],
  deliverables: [
    "Modèle 3D (STL ou 3MF de l'outil, et STEP)",
    "Procédé, matériau, couleur et orientation de fabrication",
    "Post-traitement (retrait des supports, cuisson, inserts, usinage)",
  ],
  gaps: [
    "Les valeurs AM dépendent de la machine et de la résine (les données Formlabs sont pour la Form 2 ; les imprimantes récentes diffèrent) ; l'anisotropie du FDM n'est pas chiffrée.",
  ],
};
