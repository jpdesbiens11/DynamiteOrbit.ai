# Review and deliverables

## The review checklist

- [ ] All SMT on one side if possible, THT few and on one side, part spacing at the assembler's minimum?
- [ ] Three global fiducials per SMT side, local ones at fine-pitch parts?
- [ ] Land patterns nominal and checked against the MPN drawing; chip pads balanced?
- [ ] Panel and break lines (V-score only straight across), brittle parts away from them?
- [ ] BOM with MPN and assembler part numbers, CPL in mm, rotations checked in the preview?

## Deliverables

- BOM (refdes, qty, value, package, manufacturer, MPN, assembler part number)
- CPL (designator, X, Y, layer, rotation)
- Assembly drawing top and bottom (polarity, DNP)
- The assembler's placement preview reviewed and its DFM report answered

## What is not verified

- PCA-11, PCA-12, PCA-14, PCA-16: panel, pad balance, land pattern against the MPN drawing and polarity marks are not judged by the DRC.
- PCA-17, PCA-18, PCA-20, PCA-22: held by the order package and the assembler's preview, outside the DRC.
- Reflow, wave, AOI, X-ray and conformal coating rules are not written yet: no public assembler process guide was read for this skill.

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
