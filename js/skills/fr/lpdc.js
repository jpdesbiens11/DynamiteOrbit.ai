/* DynamiteOrbit.ai — skill « lpdc » en français, pour le LIRE (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques
   et les termes "skill" en anglais pour faciliter la revue ») — translated on 2026-12-06 from skills/data/lpdc.js, the technical terms kept in
   English as the trade says them, the same numbers. The AI and the agents receive the English : a rule changed there is changed here. */
export default {
  when: "Quand l'IA conçoit, modifie ou relit une pièce d'aluminium faite par low pressure die casting (un moule métallique permanent rempli par le bas par un tube de montée) : orientation et remplissage, solidification dirigée, walls, draft, fillets, cores en sable et évents, usinage, traitement thermique, contrôle et ce dont la fonderie a besoin.",
  sections: { "fill": "Orientation, remplissage et solidification", "geometry": "Walls, draft, fillets et cores", "after": "Usinage, traitement thermique et contrôle", "package": "Ce dont la fonderie a besoin" },
  rules: {
    "LPDC-01": ["Orienter la pièce pour qu'elle se remplisse par une seule entrée en bas, par le tube de montée, les sections les plus lourdes près de l'entrée, et la solidification allant du bout le plus loin vers elle.", "Le tube de montée est le seul riser : une section lourde loin de lui, ou qui fige après que son chemin s'est fermé, garde une porosité de retrait."],
    "LPDC-02": ["Ne laisser aucun point chaud isolé : les walls s'épaississent régulièrement vers l'entrée et aucune masse ne dépasse environ 2 × le wall autour d'elle ; l'évider ou la nourrir par le bas.", "Une masse isolée coupée de l'entrée fige en dernier sans rien pour la nourrir."],
    "LPDC-03": ["Remplir lentement dès que le métal entre dans l'empreinte (pression de remplissage d'environ 0,3 à 1,5 bar), puis monter la pression et la tenir jusqu'à ce que la pièce soit solide.", "Un front rapide replie des films d'oxyde dans la pièce."],
    "LPDC-04": ["Garder les walls dans la plage du procédé (l'outil : 3 à 10 mm ; ailettes minces jusqu'à environ 1 mm localement) — plus épais qu'en HPDC, plus minces qu'au sable.", "Trop mince, le wall fige avant que le bout se remplisse ; trop épais, il allonge le cycle et la porosité."],
    "LPDC-05": ["Mettre du draft sur chaque wall dans le sens de la die draw, au moins 2° dehors et 3° sur les cores et les walls intérieurs (le défaut de l'outil pour les moules métalliques remplis par gravité ou basse pression).", "La pièce se rétracte sur l'acier : sans draft elle frotte et le moule s'use."],
    "LPDC-06": ["Mettre un fillet à chaque coin intérieur à ≥ 0,5 × le wall.", "Un coin vif est un point chaud et un départ de fissure dans la pièce et dans le moule."],
    "LPDC-07": ["Faire les passages internes avec des cores en sable enduits contre la pénétration du métal, ouvrir les features latérales vers le plan de joint ou un core en sable, et garder les évents ouverts (les enduits ne doivent pas les boucher).", "Sous pression, le métal pénètre un core non enduit ; un évent bouché laisse une malvenue."],
    "LPDC-08": ["Donner à un boss autour d'un trou taraudé un diamètre extérieur ≥ 2 × le trou.", "Un anneau mince éclate au serrage."],
    "LPDC-09": ["N'usiner que les datums, alésages, filets et faces d'étanchéité, avec une surépaisseur sur eux, depuis un posage commun.", "Alésages et filets ne viennent pas du moule ; une face d'appui brute n'est ni plane ni étanche."],
    "LPDC-10": ["Utiliser le traitement thermique que permet le LPDC : T6 sur des pièces saines en A356 ou A357 pour la résistance ; un traitement de stabilisation pour les alliages au cuivre qui continuent de vieillir.", "Contrairement au HPDC, une pièce LPDC saine accepte un T6 complet ; un alliage au cuivre laissé sans traitement bouge après l'usinage."],
    "LPDC-11": ["Dire l'acceptation radiographique par zone (p. ex. ASTM E155 grade 1 dans un rayon, grade 3 à la jante) et simuler le remplissage et la solidification avant de couper le moule.", "Les défauts se groupent là où les sections se rejoignent ; la température du moule est le premier facteur, et c'est la conception du moule qui la fixe."],
    "LPDC-12": ["Donner à la fonderie le modèle 3D avec son orientation dans le moule et la zone d'entrée, l'alliage et son état, le volume annuel, les niveaux radiographiques par zone, les faces usinées et les datums, et répondre à sa simulation et à sa revue DFM.", "Orientation, entrée et refroidissement du moule décident où va la porosité ; on les convient avant de couper l'acier."],
  },
  review: [
    "La pièce est-elle orientée pour se remplir par le bas, les sections lourdes près de l'entrée ?",
    "Aucun point chaud isolé ; walls qui s'épaississent vers l'entrée ?",
    "Walls dans la plage du LPDC, draft ≥ 2° dehors et 3° dedans, fillets ≥ 0,5 × wall ?",
    "Cores en sable enduits, évents laissés ouverts ?",
    "Surépaisseur sur les faces usinées ; traitement thermique adapté à l'alliage ?",
    "Niveaux radiographiques par zone ; remplissage et solidification simulés ?",
  ],
  deliverables: [
    "Modèle 3D (STEP) à la cote finie, son orientation dans le moule et la zone d'entrée",
    "Dessin de pièce coulée : alliage et état, surépaisseur d'usinage, niveaux radiographiques par zone",
    "Simulation de procédé de la fonderie (remplissage, solidification, refroidissement du moule) et revue DFM répondues",
  ],
  gaps: [
    "LPDC-01 orientation et solidification : l'outil ne place pas d'entrée et ne modélise pas la solidification.",
    "LPDC-12 le dossier de la fonderie : un jugement du relecteur et de la fonderie.",
    "Aucune source publique lue ne donne de nombres de draft, de fillets, de tolérances ou de surépaisseur pour le LPDC : LPDC-05 et LPDC-06 prennent les défauts de l'outil, dits comme pratique.",
    "La plage de walls de 3 à 10 mm est celle de l'outil (core/shop_mold.js) ; les sources lues disent seulement plus épais qu'en HPDC, ailettes jusqu'à environ 1 mm.",
    "Plusieurs sources étudient des jantes ; d'autres familles de pièces n'ont pas été trouvées dans une source lue.",
  ],
};
