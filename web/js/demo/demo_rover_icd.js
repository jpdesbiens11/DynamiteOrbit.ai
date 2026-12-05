/* DynamiteOrbit.ai — the ICD of the Rover, a FICTITIOUS example (core/examples.js : shown, then taken out when the real one comes) : the interface
   between the Rover's interface board RVR-PCBA, with its plate, and the vehicle it is integrated in — the chassis, the 2S battery, the onboard
   computer — as an integrator would agree it. No real OEM, no real document : the sources are those of a fictitious integrator, and every value
   is an example until a person confirms it. The links point at what the Rover really has : the plate RVR-2200-04 and its interface IF1, the
   connectors J1, J2 and J9 of RVR-PCBA and the nets on their pins, the requirements DEMO2-… of web/examples/exemple_exigences_rover.csv. */

const SRC = "Intégrateur fictif — ICD-RVR-001 rév. A (exemple)";
const L = (id, kind, title, value, o = {}) => ({ id, kind, title, value, ...(o.unit ? { unit: o.unit } : {}), source: o.source || SRC, sure: false, ...(o.reqs ? { reqs: o.reqs } : {}), ...(o.link ? { link: o.link } : {}), ...(o.note ? { note: o.note } : {}) });
const J = (ref, pins) => ({ board: "RVR-PCBA", ref, pins: pins.map(([n, signal, net]) => ({ n, signal, net })) });

/** The ICD of the Rover, as the « Exemple » button of the ICD screen puts it in a project. */
export function roverIcd() {
  return { title: "Carte d'interface du Rover ↔ véhicule (exemple)", oem: "Intégrateur fictif", rev: "A", example: "roverIcd", revisions: [], rows: [
    L("ICD-001", "envelope", "Plateau électronique — volume réservé", "258 × 100 × 70", { unit: "mm", link: { part: "RVR-2200-04" }, note: "L'enveloppe de l'intégrateur arrivera en STEP : elle remplacera la plaque comme pièce liée." }),
    L("ICD-002", "mount", "Fixation du plateau sur le châssis", "4 × M3, motif 180 × 84", { unit: "mm", reqs: ["DEMO2-37"], link: { part: "RVR-2200-04", iface: "IF1" } }),
    L("ICD-003", "connector", "Entrée batterie — J1", "Bornier 2 points, pas de 3,5 mm", { reqs: ["DEMO2-43"], link: J("J1", [[1, "BATT+", "+7V4_IN"], [2, "BATT−", "GND"]]) }),
    L("ICD-004", "connector", "Ordinateur de bord — J2", "Connecteur fil-à-carte 6 points", { reqs: ["DEMO2-33"], link: J("J2", [[1, "+5V", "+5V"], [2, "+5V", "+5V"], [3, "GND", "GND"], [4, "GND", "GND"], [5, "TX (vers l'ordinateur)", "UART_TX"], [6, "RX (de l'ordinateur)", "UART_RX"]]) }),
    L("ICD-005", "power", "Batterie 2S", "7,4 nominal, 6,0 à 8,4", { unit: "V", reqs: ["DEMO2-32", "DEMO2-43"], link: { board: "RVR-PCBA", ref: "J1" } }),
    L("ICD-006", "power", "5 V fourni à l'ordinateur de bord", "5,0 ± 0,25, 3 A au plus", { unit: "V", reqs: ["DEMO2-46"], link: { board: "RVR-PCBA", ref: "J2" } }),
    L("ICD-007", "bus", "Liaison série avec l'ordinateur de bord", "UART 115 200 bit/s, 8N1, trames à CRC-16, battement de cœur toutes les 0,2 s", { reqs: ["DEMO2-30", "DEMO2-33"], link: J("J2", [[5, "TX", "UART_TX"], [6, "RX", "UART_RX"]]) }),
    L("ICD-008", "env", "Éclaboussures", "IPX4", { reqs: ["DEMO2-35"] }),
    L("ICD-009", "env", "Chute", "0,5 m sur béton, roues en bas ou sur le côté", { reqs: ["DEMO2-47"] }),
    L("ICD-010", "emc", "Émissions non intentionnelles", "Classe B, Canada et États-Unis", { reqs: ["DEMO2-38", "DEMO2-39"] }),
    L("ICD-011", "safety", "Arrêt d'urgence", "Contact NC sur J9 ; la traction est coupée en 0,8 s au plus", { reqs: ["DEMO2-31"], link: J("J9", [[1, "ESTOP", "ESTOP_IN"], [2, "GND", "GND"]]) }),
  ] };
}
