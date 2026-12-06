# Sources

How each source was read (the register of DynamiteOrbit.ai): `read` the document was opened and read · `page` only its presentation page · `excerpt` seen through a secondary page · `unread` cited by its designation · `usual` common practice.

- **practice** — Common industry practice (rule of thumb). *usual* — Written from general practice; the fab, vendor or datasheet prevails.
- **jlc-pcb-cap** — PCB Manufacturing & Assembly Capabilities (PCB), JLCPCB, read 2026-12. *read* — Track/space, vias, annular ring, hole and edge clearances, solder mask, silkscreen, slots, via-in-pad, thickness, copper, impedance rows. <https://jlcpcb.com/capabilities/pcb-capabilities>
- **jlc-pcba-cap** — PCB Assembly Capabilities, JLCPCB, read 2026-12. *read* — Economic vs Standard PCBA table: board/panel size, thickness, smallest package, sides, rails, fiducials, V-cut, THT. <https://jlcpcb.com/capabilities/pcb-assembly-capabilities>
- **jlc-cpl** — Pick & Place file for PCB assembly, JLCPCB Help Center, read 2026-12. *read* — Required CPL columns (Designator, Mid X, Mid Y, Layer, Rotation), mm units, positive rotation counter-clockwise. <https://jlcpcb.com/help/article/pick-place-file-for-pcb-assembly>
- **jlc-pcba-faq2** — PCB Assembly FAQs part 2, JLCPCB Help Center, read 2026-12. *read* — Zero orientation = tape orientation, rotation fixes, polarity judged from silkscreen, via-on-pad warning, unconfirmed parts, panel edge 0.3 mm. <https://jlcpcb.com/help/article/39-pcb-assembly-faqs-part-2>
- **jlc-pcba-price** — What does your PCB assembly price include?, JLCPCB Help Center, read 2026-12. *read* — Fee table Economic vs Standard: setup, stencil, joints, manual assembly, feeder loading for extended parts. <https://jlcpcb.com/help/article/pcb-assembly-price>
- **jlc-rails-fid** — How to add edge rails/fiducials for PCB assembly order, JLCPCB Help Center, read 2026-12. *read* — Edge rail ≥5 mm, fiducial 1 mm copper with 2 mm mask opening, 3–4 per board, ≥3.35 mm from edge incl. keep-out. <https://jlcpcb.com/help/article/how-to-add-edge-rails-fiducials-for-pcb-assembly-order>
- **jlc-process-edge** — Specifications for adding process edges and positioning holes, JLCPCB Help Center, read 2026-12. *read* — Process edge 5 mm, tooling hole 2 mm, fiducial 1 mm at 3.85 mm from panel edge. <https://jlcpcb.com/help/article/specifications-for-adding-process-edges-and-positioning-holes>
- **jlc-panel** — PCB panelization, JLCPCB Help Center, read 2026-12. *read* — V-cut rules: panel ≥70×70 mm, zero gap, straight full-length lines, ≥2 mm between parallel lines, not on 0.4 mm, not with Economic PCBA. <https://jlcpcb.com/help/article/pcb-panelization>
- **jlc-smd-spacing** — Minimum spacing for SMD components, JLCPCB Help Center, read 2026-12. *read* — Component-to-component spacing matrix for chip 0201–1206, QFN, QFP, SOIC, SOT, BGA. <https://jlcpcb.com/help/article/minimum-spacing-for-smd-components>
- **ipc-2221b** — IPC-2221B Generic Standard on Printed Board Design, IPC, Nov 2012. *excerpt* — Table of contents opened (6.3 Electrical Clearance, 9.1.3 Thermal Relief, 5.6 Panelization, 3.6 Test); Table 6-1 values seen via ema-clearance. <https://www.electronics.org/TOC/IPC-2221B.pdf>
- **ipc-pcba-guidance** — IPC Standards Guidance for Printed Board Assemblies, Global Electronics Association (IPC), 2026 revision. *read* — Class 1/2/3 definitions, producibility levels A/B/C, standards checklist (IPC-4101, 4552, SM-840, 6012, J-STD-001, A-610, 7525, 9252). <https://www.electronics.org/sites/default/files/documents/PCBA-Checklist_0.pdf>
- **suntron-tomb** — EIA 0402 Tombstone white paper, Suntron, July 2011. *read* — Root cause of tombstoning: pad geometry, copper exposure and copper density imbalance (SMD vs NSMD, plane vs trace, via-in-pad). <https://www.globalspec.com/Suntron/ref/FinalTombstone0402Whitepaper.pdf>
- **ipc-7351** — IPC-7351B Generic Requirements for Surface Mount Design and Land Pattern Standard, IPC, rev. B 2010. *excerpt* — Land pattern equation and density levels seen via suntron-tomb; listed for land patterns in ipc-pcba-guidance.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
