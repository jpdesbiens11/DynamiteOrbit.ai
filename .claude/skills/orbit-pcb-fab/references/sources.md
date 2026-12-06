# Sources

How each source was read (the register of DynamiteOrbit.ai): `read` the document was opened and read · `page` only its presentation page · `excerpt` seen through a secondary page · `unread` cited by its designation · `usual` common practice.

- **practice** — Common industry practice (rule of thumb). *usual* — Written from general practice; the fab, vendor or datasheet prevails.
- **jlc-pcb-cap** — PCB Manufacturing & Assembly Capabilities (PCB), JLCPCB, read 2026-12. *read* — Track/space, vias, annular ring, hole and edge clearances, solder mask, silkscreen, slots, via-in-pad, thickness, copper, impedance rows. <https://jlcpcb.com/capabilities/pcb-capabilities>
- **jlc-pcba-cap** — PCB Assembly Capabilities, JLCPCB, read 2026-12. *read* — Economic vs Standard PCBA table: board/panel size, thickness, smallest package, sides, rails, fiducials, V-cut, THT. <https://jlcpcb.com/capabilities/pcb-assembly-capabilities>
- **jlc-pcba-faq2** — PCB Assembly FAQs part 2, JLCPCB Help Center, read 2026-12. *read* — Zero orientation = tape orientation, rotation fixes, polarity judged from silkscreen, via-on-pad warning, unconfirmed parts, panel edge 0.3 mm. <https://jlcpcb.com/help/article/39-pcb-assembly-faqs-part-2>
- **pcbway-cap** — PCB Capabilities, PCBWay, read 2026-12. *read* — Standard and advanced tables: trace/space, drill, annular ring, mask bridge, silkscreen, edge clearance, aspect ratio, IPC class levels. <https://www.pcbway.com/capabilities.html>
- **ec-class** — PCB Design Classification Overview (pattern and drill class), Eurocircuits, table 07/05/2024. *read* — Classification table image (pattern classes 3–9, OAR/IAR/IPI, drill classes A–E, base Cu limits, 1:8 aspect) and page text on margins, NPTH ring. <https://www.eurocircuits.com/pcb-design-guidelines-classification/>
- **ipc-2152** — IPC-2152 Standard for Determining Current Carrying Capacity in Printed Board Design, IPC, 2009. *excerpt* — Method seen via sierra-2152 (charts in section 5, modifiers for copper, board thickness, planes, environment). <https://www.ipc.org/TOC/IPC-2152.pdf>
- **ucamco-gerber** — Gerber Layer Format Specification, Ucamco, Revision 2026.05. *read* — Downloaded PDF: conformance, X2 file attributes (.FileFunction, .FilePolarity…), Standard Gerber RS-274-D revoked (8.5), use metric. <https://www.ucamco.com/en/gerber/downloads>
- **ucamco-fabdata** — PCB Fabrication Data – Design to Fabrication Data Transfer, Ucamco (K. Tavernier), V6, Sept 2015. *read* — Synopsis and chapters 4–6: same coordinates, no mirroring, profile contour file, IPC-D-356A netlist, PTH/NPTH separate, X2, viewer checks. <https://www.ucamco.com/en/gerber/downloads>
- **ti-slla284** — Digital Isolator Design Guide (SLLA284G), Texas Instruments, rev. Sept 2023. *read* — Section 4: FR-4, 4-layer stack order, creepage and CTI, groove rule, keep space under isolator free on all layers. <https://www.ti.com/lit/an/slla284d/slla284d.pdf>
- **ti-spraar7** — High-Speed Interface Layout Guidelines (SPRAAR7J), Texas Instruments, rev. Feb 2023. *read* — Sections 2.3–3.12: length matching, reference planes and splits, stitching vias/caps, 5W spacing, via stubs, stack-ups. <https://www.ti.com/lit/an/spraar7j/spraar7j.pdf>
- **ipc-pcba-guidance** — IPC Standards Guidance for Printed Board Assemblies, Global Electronics Association (IPC), 2026 revision. *read* — Class 1/2/3 definitions, producibility levels A/B/C, standards checklist (IPC-4101, 4552, SM-840, 6012, J-STD-001, A-610, 7525, 9252). <https://www.electronics.org/sites/default/files/documents/PCBA-Checklist_0.pdf>
- **ipc-6012** — IPC-6012 Qualification and Performance Specification for Rigid Printed Boards, IPC, rev. E/F. *excerpt* — Annular ring per class and barrel plating (Table 3-2) seen via altium-class3.
- **altium-class3** — Meeting Standards: IPC 6012 Class 3 Via Sizes and Annular Rings, Altium Resources, read 2026-12. *read* — Annular ring per class table, barrel plating per class, pad size formula, teardrops, Class 3 via-in-pad list (IPC-4761). <https://resources.altium.com/p/meeting-standards-ipc-6012-class-3-annular-ring>
- **jjs-ict** — Design guidelines for in-circuit testability, JJS Manufacturing, 2020. *read* — Whole paper: probe pitch table, test pad size/edge/body distances, tooling holes, one-side probing, summary list, tolerance stack. <https://www.smtnet.com/library/files/upload/Design_guidelines_for_in-circuit_testability.pdf>
- **ipc-d-356** — IPC-D-356A Bare Substrate Electrical Test Data Format, IPC, rev. A. *excerpt* — Role of the netlist in the fabrication data set seen via ucamco-fabdata.
- **ipc-4761** — IPC-4761 Design Guide for Protection of Printed Board Via Structures, IPC, 2006. *unread* — Cited by designation for via protection types (tented, plugged, filled, filled and capped).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
