/* DynamiteOrbit.ai — where the mechanics of the Simulation come from (demande de JP, 28 novembre 2026 : « a reference section to better
   understand where you have taken the mechanic of FEA (structural, thermal, fluid/CFD, etc.) »). The chain of the solver, step by step —
   the equations, the element, the mesh, the solver, what is read on a result, what it is checked against, the codes it is compared to —
   each step with the sources it rests on. Each source says how it was read, in the words of the platform's register (core/methods.js
   METHOD_HOW : lu, testé, à vérifier, non lu) : a book that was not opened during the development is cited by its designation and said
   « non lu ». What the Simulation does NOT do — fluid flow, CFD, radiation, transients — is said in its own line, never left to guess.
   Nothing is copied : our words, and the place to read. Pure : no page. */

export const FEA_REF_TOPICS = [
  { id: "equations", label: "Les équations", icon: "physics", color: "#2563eb", what: "Structure : équilibre, élasticité linéaire (loi de Hooke), petits déplacements. Thermique : loi de Fourier en régime permanent, convection par la loi de Newton. Thermo-mécanique : la dilatation α (T − Tref) comme une déformation imposée." },
  { id: "element", label: "L'élément", icon: "section", color: "#7c3aed", what: "Un hexaèdre à 8 nœuds, trilinéaire ; en structure, neuf modes incompatibles (« bubble ») condensés dans chaque élément, qui rendent la flexion juste avec un ou deux éléments dans l'épaisseur ; intégration de Gauss 2 × 2 × 2. Sa matrice se calcule une fois par matériau : tous les cubes sont identiques." },
  { id: "mesh", label: "Le maillage", icon: "ruler", color: "#0891b2", what: "Une grille de cubes identiques posée sur la pièce (voxels) : un cube est gardé si son centre est dans la matière. Une surface courbe devient un escalier ; les zones de raffinement recoupent des cubes en 8, 27 ou 64, liés au reste nœud par nœud." },
  { id: "solver", label: "Le solveur", icon: "play", color: "#16a34a", what: "Gradient conjugué préconditionné par la diagonale (Jacobi), sans jamais assembler la matrice : le produit K u se fait élément par élément. Les conditions imposées (appuis, températures) restent fixes dans les itérations." },
  { id: "results", label: "Ce que l'on lit", icon: "eye", color: "#ea580c", what: "Contrainte de von Mises aux huit coins de chaque élément, moyennée aux nœuds ; réactions = K u − f sur les directions tenues ; bilan de chaleur ; facteur de sécurité = limite élastique / von Mises." },
  { id: "checks", label: "Contre quoi il est vérifié", icon: "check", color: "#ca8a04", what: "Des exemples chiffrés publiés (OpenStax), des formules fermées de manuel, et les essais du dépôt contre des solutions exactes — puis, au même maillage, les codes du métier." },
  { id: "codes", label: "Les codes du métier", icon: "code", color: "#0f766e", what: "Les fichiers d'entrée écrits pour comparer : Ansys Mechanical APDL, CalculiX (proche d'Abaqus), Nastran / OptiStruct." },
  { id: "fluid", label: "Fluides et CFD", icon: "flow", color: "#64748b", what: "La Simulation ne résout AUCUN écoulement : ni éléments finis de fluide, ni volumes finis (CFD). L'air n'y entre que par un coefficient de convection h que l'on donne. Les écoulements simples se calculent dans les Modèles analytiques (conduites, orifice, convection naturelle et forcée)." },
];
const R = (id, topic, how, title, by, where, url, says) => ({ id, topic, how, title, by, where, url, says });
export const FEA_REFS = [
  R("zienkiewicz", "equations", "unread", "The Finite Element Method: Its Basis and Fundamentals", "O. C. Zienkiewicz, R. L. Taylor, J. Z. Zhu", "Elsevier, 7e éd. 2013", "",
    ["La méthode des éléments finis en déplacement (Galerkin) pour l'élasticité et pour la conduction : c'est la forme des équations que le solveur discrétise. Citée par sa désignation, comme ouvrage de base de la méthode ; non lue pendant le développement."]),
  R("incropera", "equations", "tested", "Fundamentals of Heat and Mass Transfer", "F. P. Incropera, D. P. DeWitt, T. L. Bergman, A. S. Lavine", "Wiley", "",
    ["La loi de Fourier (conduction), la loi de refroidissement de Newton (convection, q = h (T − T∞)), le nombre de Biot : les équations de la thermique de la Simulation et de son estimation à la main.", "Au registre des sources comme « testé » : les modèles qui en viennent sont comparés par les essais à des valeurs calculées ; le livre n'a pas été relu pendant ce développement."]),
  R("taylor-1976", "element", "unread", "A non-conforming element for stress analysis", "R. L. Taylor, P. J. Beresford, E. L. Wilson", "International Journal for Numerical Methods in Engineering 10 (1976)", "",
    ["L'élément à modes incompatibles dans la version qui passe le patch test : c'est l'élément de structure du solveur (hex8.js). Cité par sa désignation : la page de l'éditeur a refusé la lecture."]),
  R("wilson-1973", "element", "unread", "Incompatible displacement models", "E. L. Wilson, R. L. Taylor, W. P. Doherty, J. Ghaboussi", "Numerical and Computer Methods in Structural Mechanics, Academic Press (1973)", "",
    ["L'idée d'ajouter à l'hexaèdre trilinéaire des modes internes en 1 − ξ² pour que la flexion ne se bloque pas (shear locking). Cité par sa désignation ; aucune copie publique trouvée."]),
  R("ccx-c3d8i", "element", "read", "CalculiX CrunchiX User's Manual — « Incompatible mode eight-node brick element (C3D8I) »", "G. Dhondt (CalculiX)", "versions 2.5 et 2.7, copies publiques (bconverged.com, web.mit.edu)", "http://www.bconverged.com/calculix/doc/ccx/html/node23.html",
    ["Le C3D8I de CalculiX est une brique à 8 nœuds à modes incompatibles, en fonctions « bubble » (version de Taylor) : le shear locking est supprimé et le volumetric locking réduit — le même principe que l'élément d'Orbit.", "Le nombre de ddl internes et leur condensation n'y sont pas donnés."]),
  R("ansys-solid185", "element", "read", "Ansys Mechanical APDL Element Reference — SOLID185, SOLID70", "Ansys, Inc.", "aide de la version 18.2, copie publique (mm.bme.hu)", "https://www.mm.bme.hu/~gyebro/files/ans_help_v182/ans_elem/Hlp_E_SOLID185.html",
    ["SOLID185, KEYOPT(2) : 0 intégration complète (B-bar), 1 intégration réduite avec contrôle de l'hourglass, 2 « enhanced strain » — neuf ddl internes contre le shear locking et quatre contre le volumetric locking —, 3 « simplified enhanced strain », seulement nommée.", "La numérotation des faces (1 : J-I-L-K … 6 : M-N-O-P) et, pour SOLID70, la brique thermique à 8 nœuds dont les faces portent la convection."]),
  R("voxel", "mesh", "own", "Maillage en cubes identiques (voxels)", "DynamiteOrbit.ai", "web/js/analysis/fea/voxel.js, docs/SIMULATION.md § 2", "",
    ["Un choix de la plateforme : aucune géométrie « qui ne maille pas », une seule matrice d'élément par matériau. Le prix — une surface courbe en escalier, des pointes de contrainte qui dépendent du maillage — est dit à l'écran et dans la documentation ; aucune source n'est revendiquée pour ce choix."]),
  R("shewchuk", "solver", "read", "An Introduction to the Conjugate Gradient Method Without the Agonizing Pain", "J. R. Shewchuk", "Carnegie Mellon University, 1994 (édition 1¼)", "https://www.cs.cmu.edu/~quake-papers/painless-conjugate-gradient.pdf",
    ["§ 12 : le préconditionneur le plus simple est la diagonale de la matrice — « diagonal preconditioning or Jacobi preconditioning » —, trivial à inverser mais « souvent médiocre » ; annexe B3 : l'algorithme du gradient conjugué préconditionné.", "C'est la méthode du solveur (solve.js : pcg). Le peu d'efficacité du préconditionneur diagonal explique les milliers d'itérations d'une plaque mince."]),
  R("hestenes-stiefel", "solver", "unread", "Methods of Conjugate Gradients for Solving Linear Systems", "M. R. Hestenes, E. Stiefel", "Journal of Research of the National Bureau of Standards 49 (1952)", "",
    ["L'article d'origine du gradient conjugué. Cité par sa désignation : la copie publique dépasse ce que l'outil de lecture peut ouvrir."]),
  R("von-mises", "results", "usual", "Critère de von Mises", "usage de la résistance des matériaux", "tout manuel de RDM (Shigley, Roark)", "",
    ["σvm = √(½ [(σx − σy)² + (σy − σz)² + (σz − σx)²] + 3 (τxy² + τyz² + τzx²)) : la contrainte affichée et celle du facteur de sécurité. Moyennée aux nœuds comme le font les codes du métier dans leur tracé « nodal »."]),
  R("openstax", "checks", "read", "OpenStax — University Physics, Volume 1 (§ 12.3) et Volume 2 (§ 1.3, § 1.6)", "OpenStax, Rice University", "CC BY-NC-SA 4.0", "https://openstax.org/books/university-physics-volume-1/pages/12-3-stress-strain-and-elastic-modulus",
    ["Des exemples chiffrés lus sur leur page : une tige d'acier en traction, des dalles de béton dont la dilatation est empêchée, deux barreaux en conduction. La valeur attendue est celle qu'ils impriment ; ils sont rejoués par les cas de référence et par les exemples de validation."]),
  R("roark", "checks", "tested", "Roark's Formulas for Stress and Strain", "W. C. Young, R. G. Budynas, A. M. Sadegh", "McGraw-Hill", "",
    ["La flèche d'une poutre console (table 8.1, cas 1a) : la valeur attendue de l'exemple « poutre console ». Au registre comme « testé » ; le livre n'a pas été relu pendant ce développement."]),
  R("timoshenko-plates", "checks", "typed", "Theory of Plates and Shells", "S. Timoshenko, S. Woinowsky-Krieger", "McGraw-Hill, 2e éd. 1959 — table 35", "",
    ["Le coefficient 0,00126 de la flèche au centre d'une plaque carrée encastrée : la valeur attendue de l'exemple « plaque, un quart ». Cité de mémoire, à vérifier sur un exemplaire."]),
  R("timoshenko-1925", "checks", "unread", "Analysis of Bi-Metal Thermostats", "S. Timoshenko", "Journal of the Optical Society of America 11 (1925)", "",
    ["La courbure d'un bilame chauffé : l'estimation à la main des empilements de matériaux en thermo-mécanique. Cité par sa désignation ; non lu."]),
  R("nafems", "checks", "unread", "The Standard NAFEMS Benchmarks", "NAFEMS", "1990", "",
    ["La référence d'usage pour comparer les codes d'éléments finis entre eux. Non lue, non rejouée : aucun de ses cas n'est dans l'outil. La comparaison proposée ici passe par les codes du métier, au même maillage."]),
  R("ccx-manual", "codes", "read", "CalculiX CrunchiX User's Manual — mots-clés *FILM, *CFLUX, *BOUNDARY, *EXPANSION, *NODE PRINT", "G. Dhondt (CalculiX)", "versions 2.5 et 2.7, copies publiques", "https://web.mit.edu/calculix_v2.7/CalculiX/ccx_2.7/doc/ccx/node203.html",
    ["Faces F1 à F6 de la brique, *FILM (élément, face, température ambiante, h), *CFLUX et *BOUNDARY au ddl 11 (température), *EXPANSION, ZERO (température de référence), *NODE PRINT, TOTALS=ONLY (la somme des réactions, dans le .dat) : ce qu'écrit le fichier CalculiX."]),
  R("ansys-sfe", "codes", "read", "Ansys Mechanical APDL Command Reference — SFE", "Ansys, Inc.", "aide de la version 18.2, copie publique", "https://www.mm.bme.hu/~gyebro/files/ans_help_v182/ans_cmd/Hlp_C_SFE.html",
    ["SFE, Lab = CONV : KVAL 0 ou 1, le coefficient de film ; KVAL 2, la température ambiante ; une seule valeur vaut pour tous les nœuds de la face. C'est la convection du fichier APDL."]),
  R("nastran-qrg", "codes", "unread", "Nastran Quick Reference Guide (MSC, Simcenter) ; OptiStruct Reference Guide (Altair)", "MSC Software, Siemens, Altair", "", "",
    ["Les cartes GRID, CHEXA, PSOLID, MAT1, SPC1, FORCE, TEMP, TEMPD et le format à champs larges du fichier Nastran. Non lus : aucune copie publique n'a pu être ouverte ; le fichier est écrit de l'usage et le dit."]),
  R("white", "fluid", "tested", "Fluid Mechanics", "F. M. White", "McGraw-Hill", "",
    ["Les écoulements des Modèles analytiques (Hagen-Poiseuille, Blasius, orifice), pas ceux de la Simulation, qui n'en calcule aucun. Au registre comme « testé »."]),
  R("patankar", "fluid", "unread", "Numerical Heat Transfer and Fluid Flow", "S. V. Patankar", "Hemisphere, 1980", "",
    ["La méthode des volumes finis, base de la plupart des codes de CFD. Citée pour dire d'où vient ce que la Simulation ne fait PAS ; non lue, rien n'en est repris."]),
];
/** What no source read says, and what the Simulation does not do — said, so that no one takes it for done. */
export const FEA_REF_GAPS = [
  "Aucune CFD : pas d'écoulement, ni laminaire ni turbulent, ni d'air qui s'échauffe en traversant un produit. Une convection forcée se donne par son h, à prendre d'une corrélation (Modèles analytiques) ou d'un essai.",
  "Pas de rayonnement, pas de régime transitoire, pas de contact qui s'ouvre, pas de plasticité, pas de flambage, pas de dynamique.",
  "Aucun cas NAFEMS rejoué. Les dix exemples de validation ont été refaits dans CalculiX 2.21 au même maillage (même résultat ; l'ailette du dissipateur à 0,0002 % près, la convection d'une face étant posée par quarts sur ses coins dans Orbit et intégrée sur la face dans CalculiX) ; aucun fichier n'a été lancé dans Ansys ni dans Nastran.",
];
export const feaRefOf = (id) => FEA_REFS.find((r) => r.id === id) || null;
/** The number of a reference, as the screens cite it : [n]. */
export const feaRefNumber = (id) => FEA_REFS.findIndex((r) => r.id === id) + 1;
