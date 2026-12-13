/* DynamiteOrbit.ai — skill « sand-casting » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes
   techniques et les termes "skill" en anglais pour faciliter la revue ») — translated on 2026-12-06 from skills/data/sand-casting.js, the
   technical terms kept in English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce faite par sand casting (green sand ou no-bake ; aluminium, fonte ou acier) : walls et jonctions, draft, fillets, feeding et risers, cores, surépaisseurs du modèle, surépaisseur d'usinage, tolérances et ce dont la fonderie a besoin.",
  sections: { "sections": "Walls, jonctions et fillets", "draft": "Draft, cores et ouvertures", "feeding": "Solidification, feeding et risers", "allowances": "Surépaisseurs du modèle, usinage et tolérances", "package": "Ce dont la fonderie a besoin" },
  rules: {
    "SC-01": ["Garder les walls au minimum de l'alliage pour le sable ou au-dessus (les données d'alliage de l'outil ; l'acier remplit deux fois plus loin à 4 mm qu'à 3 mm), et préférer des walls aussi uniformes que la fonction le permet.", "Un wall sous le minimum fait une malvenue ; un wall épais pour rien ajoute de la masse et du retrait."],
    "SC-02": ["Garder les sections voisines dans 2:1, raccorder un écart plus grand par un biseau qui ne dépasse pas 1 pour 4, et ne laisser aucune masse isolée de plus d'environ 2 × le wall.", "Une section épaisse fige en dernier et laisse une porosité de retrait là où l'on usine."],
    "SC-03": ["Mettre un fillet à chaque jonction : rayon intérieur ≥ 0,5 × le wall, typiquement environ la moitié de la section raccordée (fonte ductile : r = 0,5 t donne un facteur de contrainte d'environ 1,40, r = 1,0 t environ 1,20) ; redessiner les jonctions en L, en T et en X pour éviter les points chauds.", "Une jonction vive est un point chaud et un concentrateur de contrainte : retrait et fissures y commencent."],
    "SC-04": ["Faire les walls intérieurs d'environ 0,9 × le wall extérieur et les ribs d'environ 80 % de la section qu'elles rejoignent.", "Un wall intérieur refroidit plus lentement qu'un wall extérieur ; une rib aussi épaisse que son wall fait une jonction chaude."],
    "SC-05": ["Mettre du draft sur chaque face perpendiculaire au plan de joint : environ 1 à 3° dehors (≈ 1,5° pour l'acier), plus à l'intérieur et sur les surfaces venues de core.", "Sans draft, le modèle arrache le moule quand on le retire."],
    "SC-06": ["Éviter les cores là où une ouverture peut faire face au plan de joint ; chaque ouverture latérale ou passage interne demande un core (core prints, évents, temps de pose).", "Un core ajoute une boîte à noyau, du temps de pose, du gaz et de la variation de cote."],
    "SC-07": ["Donner à un boss autour d'un trou taraudé un diamètre extérieur ≥ 2 × le trou, le relier à un wall ou à une rib plutôt que de laisser un bloc, et évider les gros bosses.", "Un anneau mince éclate au serrage ; un bloc plein est un point chaud."],
    "SC-08": ["Concevoir pour une solidification dirigée : les walls s'épaississent vers les futurs risers, chaque section est dans la distance de feeding d'un riser, et le riser fige après la pièce (son module V/A plus grand).", "Une section hors de la distance de feeding, ou un riser qui fige en premier, laisse une porosité de retrait."],
    "SC-09": ["Dimensionner un premier riser pour l'acier à H ≥ D avec D d'environ 3 × la section (un riser du dessus nourrit plus loin qu'un riser latéral) : un riser du dessus nourrit environ 5 × T à W/T = 2 ; une pièce étanche la raccourcit d'environ 25 %.", "Un riser trop petit affame la pièce ; trop gros, il gaspille du métal et peut faire une retassure."],
    "SC-10": ["Utiliser un refroidisseur (chill) de 1/2 à 2/3 de l'épaisseur de la section pour allonger le feeding (environ × 1,19 au bout d'une plaque).", "Un chill accélère la solidification locale et allonge la distance de feeding."],
    "SC-11": ["Faire porter au modèle (pattern) le retrait de l'alliage (aluminium environ 13 mm/m, fonte grise 8 à 13 mm/m, acier au carbone 16 à 21 mm/m) — le modèle numérique reste à la cote finie.", "Un modèle sans le bon retrait donne une pièce hors tolérance partout."],
    "SC-12": ["Ajouter une surépaisseur d'usinage sur chaque face usinée, plus du côté cope et sur les grandes pièces (non ferreux jusqu'à 76 mm : 1,6 mm ; fonte jusqu'à 152 mm : 2,4 à 4,8 mm ; acier jusqu'à 152 mm : 3,2 à 6,4 mm).", "Trop peu laisse des taches de peau de sable ; le côté cope porte les crasses."],
    "SC-13": ["Attendre des tolérances au sable d'environ ±0,7 à 2 mm, convenir avec la fonderie des tolérances brutes et des datums, et usiner ce qui doit être plus serré.", "Les moules en sable se décalent et gonflent ; des tolérances brutes serrées veulent dire du rebut."],
    "SC-14": ["Donner à la fonderie le modèle 3D fini avec les faces usinées et les datums, l'alliage et sa nuance, la quantité, le niveau de santé par zone (niveau radiographique, étanchéité) et répondre à sa revue de méthode (plan de joint, cores, attaques, risers) avant la fabrication du modèle.", "Risers, attaques et cores sont la conception de la fonderie ; un niveau de santé qui n'est pas dit n'est pas tenu là où il compte."],
  },
  review: [
    "Walls au-dessus du minimum de l'alliage, sections voisines dans 2:1, aucune masse isolée ?",
    "Fillets d'environ la moitié de la section, jonctions en L / T / X redessinées ?",
    "Draft sur chaque face perpendiculaire au plan de joint, plus à l'intérieur ?",
    "Cores seulement là où il en faut ; bosses reliés et évidés ?",
    "Chaque section dans la distance de feeding d'un riser, solidification dirigée ?",
    "Retrait sur le modèle, surépaisseur d'usinage sur les faces usinées (plus côté cope) ?",
    "Tolérances convenues avec la fonderie ; niveau de santé dit par zone ?",
  ],
  deliverables: [
    "Modèle 3D (STEP) à la cote finie, avec les faces usinées et les datums",
    "Dessin de pièce coulée : alliage, surépaisseur d'usinage, tolérances brutes, niveau de santé par zone",
    "Revue de méthode de la fonderie (plan de joint, cores, attaques, risers) répondue, ou une simulation de coulée",
  ],
  gaps: [
    "SC-08 feeding et risers : l'outil ne modélise ni les risers ni la solidification.",
    "SC-11 le retrait du modèle est l'affaire du modeleur ; le modèle 3D est la pièce finie.",
    "SC-14 le dossier de la fonderie : un jugement du relecteur et de la fonderie.",
    "Aucune source publique lue ne donne de wall minimum par alliage pour le sable : les données d'alliage de l'outil sont utilisées.",
    "ISO 8062-3 (DCTG, RMA) n'a pas été lue ; le supplément de la SFSA qui la tabule a refusé l'accès.",
    "Core prints, supports de noyau, évents de noyau et plus petit trou venu de core : aucun nombre public lu.",
    "Les règles 6, 8, 9 et 10 d'Atlas ont été lues sur un miroir de provenance plus faible ; le Red Book porte sur l'acier.",
  ],
};
