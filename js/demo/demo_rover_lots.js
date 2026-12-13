/* DynamiteOrbit.ai — the work packages of the Rover, a FICTITIOUS example (core/examples.js : shown, then taken out when the real ones come) : the
   Rover cut as a small team would cut it — the electronics tray (plate, enclosure, board), the interface board, its software, the rolling
   chassis — each with its artefacts, its slice of the ICD and of the requirements, numbered acceptance criteria and its share of the budgets of
   the program charter of the Rover (demo_rover_program.js). The owners are roles, never persons ; the session of a lot is a 📐 DSG session. */

/** The work packages of the Rover, as the « Exemple » button of the Lots screen puts them in a project. */
export function roverLots() {
  return { example: "roverLots", rows: [
    { id: "WP-01", title: "Plateau électronique", state: "doing", owner: { kind: "claude", who: "Session 📐 DSG — plateau" },
      goal: "Tenir la carte, l'ordinateur de bord et leurs câbles dans un boîtier fermé, fixé au châssis par les quatre vis de l'intégrateur.",
      artefacts: ["assembly:RVR-ELEC-ASM", "part:RVR-2200-04", "part:RVR-2210-01"], icd: ["ICD-001", "ICD-002", "ICD-008"], reqs: ["DEMO2-37", "DEMO2-35"],
      accept: [{ id: "C1", text: "Masse du plateau garni", op: "≤", value: 0.6, unit: "kg" }, { id: "C2", text: "Indice de protection du boîtier fermé", op: "≥", value: 4, unit: "IPX" }],
      budgets: { mass: 0.6, cost: 40, thermal: 4 } },
    { id: "WP-02", title: "Carte d'interface", state: "review", owner: { kind: "claude", who: "Session 📐 DSG — carte" },
      goal: "Relier la batterie, l'ESC, le servo, les capteurs et l'arrêt d'urgence à l'ordinateur de bord ; commandable chez un atelier PCBA en ligne.",
      artefacts: ["board:RVR-PCBA"], icd: ["ICD-003", "ICD-004", "ICD-005", "ICD-006", "ICD-011"], reqs: ["DEMO2-31", "DEMO2-43", "DEMO2-46"],
      accept: [{ id: "C1", text: "Coût des composants de la carte", op: "≤", value: 45, unit: "$" }, { id: "C2", text: "Coupure de la traction après l'arrêt d'urgence", op: "≤", value: 0.8, unit: "s" }],
      budgets: { mass: 0.08, cost: 45, power: 3, thermal: 2 } },
    { id: "WP-03", title: "Logiciel de la carte", state: "ready", owner: { kind: "human", who: "Responsable logiciel (rôle)" },
      goal: "Tenir la vitesse demandée, freiner devant un obstacle, couper sur l'arrêt d'urgence ; parler à l'ordinateur de bord par trames à CRC.",
      artefacts: ["software:RVR-SW"], icd: ["ICD-007", "ICD-011"], reqs: ["DEMO2-30", "DEMO2-33"],
      accept: [{ id: "C1", text: "Missions de la campagne HIL en échec", op: "=", value: 0, unit: "" }, { id: "C2", text: "Liaison perdue détectée en", op: "≤", value: 0.2, unit: "s" }] },
    { id: "WP-04", title: "Châssis roulant", state: "backlog", owner: { kind: "human", who: "Responsable mécanique (rôle)" },
      goal: "Le châssis, la traction, la direction et la batterie, pour 30 minutes de roulage.",
      artefacts: ["assembly:RVR-ROLL-ASM"], reqs: ["DEMO2-32", "DEMO2-47"],
      accept: [{ id: "C1", text: "Autonomie en roulage continu", op: "≥", value: 30, unit: "min" }],
      budgets: { mass: 1.6, cost: 150, power: 22 } },
  ] };
}
