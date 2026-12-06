# Review and deliverables

## The review checklist

- [ ] Outline closed, standard thickness, copper ≥ 0.3 mm from the edge?
- [ ] Stack-up stated (signal / GND / power / signal on 4 layers), copper weights, impedance only where needed?
- [ ] Track, space, vias, annular ring and mask dams at or above the fab's capability?
- [ ] Aspect ratio ≤ 8:1; via-in-pad filled and capped where used?
- [ ] Gerber X2, separate PTH / NPTH drill files, IPC-D-356A netlist, fab notes (material, Tg, finish) checked in a viewer?

## Deliverables

- Gerber X2 of every layer and the outline
- PTH and NPTH drill files
- IPC-D-356A netlist
- Fab notes: material and Tg, thickness, copper, finish, mask and silkscreen colours, impedance if any

## What is not verified

- PCB-01, PCB-21, PCB-22: the tool writes the outline, the Gerbers and the drill files itself; nothing judged on its own output.
- PCB-09 controlled impedance: no impedance solver in the tool.
- PCB-24 fab notes: the material, Tg and finish are a person's choice.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
