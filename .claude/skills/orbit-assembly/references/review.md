# Review and deliverables

## The review checklist

- [ ] Is each part justified (motion, material, assembly/service) and are wear items separate?
- [ ] Does every part self-locate before fastening, with keyed or asymmetric features where orientation matters?
- [ ] Is the build top-down from one base part with 3 insertion directions or fewer?
- [ ] Are all interfaces declared with key and partner, mated, and identical on both sides?
- [ ] Is each part located 3-2-1 by functional features (round pin + slot), with no over-constraint?
- [ ] Do dowels or pilots, not bolts, carry shear and position?
- [ ] Are clearance holes ISO 273 sizes and are hole patterns positioned to suit the bolt float?
- [ ] Is thread engagement right for the internal-thread material, with no bottoming in blind holes?
- [ ] Are torque, tolerance, lubrication, head-or-nut and sequence specified for every joint?
- [ ] Is the surface pressure under heads within the clamped material limit, with washers where needed?
- [ ] Does every fastener whose loss matters have a preload-independent locking feature (no split washers)?
- [ ] Are fastener references 3 or fewer, standard catalogue parts with MPN?
- [ ] Are inserts used in plastics and soft alloys, with holes and bosses to the insert maker's data?
- [ ] Are snap-fit strains within the material limit and adhesive joints loaded in shear?
- [ ] Are press fits called as ISO 286 classes on both parts?
- [ ] Is there a documented stack-up (loop, contributors, method) for every critical clearance?
- [ ] Was worst case used where every unit must assemble, and RSS justified where used?
- [ ] Are all metal contact pairs galvanically compatible or insulated and sealed?
- [ ] Are O-ring grooves to the seal maker's tables (squeeze, fill, stretch, finish, chamfers)?
- [ ] Is the IP target stated and is every opening sealed for it?
- [ ] Do harnesses respect bend radii, strain relief, edge protection and connector access?
- [ ] Are mass and CG computed and within budget, with maturity of each mass?
- [ ] Can wear items be serviced with standard tools without unrelated disassembly?
- [ ] Is there no interference at nominal and positive clearance at worst case?
- [ ] Is the output of every motor and servo coupled, and does its chain reach what it must drive?

## Deliverables

- Assembly CAD with every part mated to the base part and every interface mated
- Indented BOM: levels, part numbers, quantities, materials, supplier and MPN for bought parts
- Interface table (key, partner, type, parameters) shared by both sides
- Assembly drawing with balloons, parts list, critical dimensions and CG
- Fastener table: PN, washer, torque ± tolerance, lubrication, locking, sequence
- Bonding, sealing and thread-locker notes with products, surface prep and cure
- Tolerance stack-up report for each critical clearance (loop, contributors, method, result)
- Joint calculations: preload range, slip, surface pressure, thread engagement
- Galvanic compatibility table for each metal pair and its protection
- Seal design sheet: O-ring size, gland dimensions, squeeze, fill, stretch
- Harness routing with bend radii, clamp points and strain reliefs
- Mass properties report: mass per part with maturity, total vs budget, CG
- DFA summary: part-count justification, fastener variety, insertion directions
- Assembly sequence and inspection points; service procedure for wear items

## What is not verified

- MIL-STD-889D (2021) is current and rates couples by galvanic current; only Rev C was read and its compatibility tables were not transcribed.
- VDI 2230 was not opened; engagement and surface pressure values come from Bossard tables (trials M6-M16).
- ISO 286-2 limit deviations were not read; press-fit force and hoop stress need a calculation source.
- 3M adhesive joint design pages were blocked (HTTP 403); bondline thickness values are not from a primary source.
- Nut factor K ≈ 0.2 is practice; NASA-STD-5020B requires test-derived preload for critical joints.
- Gasket compression and compression-limiter design values were not sourced.
- IEC 60529 test conditions were not read (scope page only).
- AIAA S-120A mass growth allowance percentages were not obtained.
- Welding and brazing rules are practice only (AWS A2.4 / ISO 2553 / ISO 3834 not opened).
- Boothroyd-Dewhurst handling and insertion time tables were not opened (book).
- No vendor guide for captive panel fasteners was read.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
