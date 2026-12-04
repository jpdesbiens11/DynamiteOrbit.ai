---
name: orbit-embedded-sw
description: Embedded software architecture, design and C coding. When the AI designs, writes, configures or reviews the architecture, C code and tests of software running on a safety-relevant microcontroller. Industry best-practice rules (MUST / SHOULD / TIP), each with why and its sources, plus the house rules of the team — exported from DynamiteOrbit.ai. Use when designing, generating or reviewing this kind of artefact.
---

# Embedded software architecture, design and C coding

> DynamiteOrbit.ai skill `embedded-sw` — 90 rules applied (68 MUST, 21 SHOULD, 1 TIP), 0 house rule, 0 not applied. Exported 2026-12-01.

## When to use

When the AI designs, writes, configures or reviews the architecture, C code and tests of software running on a safety-relevant microcontroller.

## How to apply

1. House rules (tagged `house`) come from the team's experience and prevail over industry rules; a house rule that `replaces` an industry rule is the one to follow.
2. MUST rules are not negotiable: when one cannot be met, say so and why, never skip it silently. SHOULD rules are expected; say when you depart from one. TIP rules are advice.
3. When a design choice follows from a rule, cite its id (e.g. PCL-12). A value you propose that no requirement or rule gives is an example to be confirmed by a person.
4. Before handing the artefact over, go through the review checklist and the deliverables (references/review.md); list what is still open.
5. Sources and how each was read are in references/sources.md: `read` was opened and read, `page` only the scope page, `unread` cited by designation, `usual` common practice. A standard that was not read is not quoted as if it were.

## Rules

### Intent and inputs

- **SW-01** [MUST] Start from a numbered software requirements list; give every module, task and test the requirement IDs it serves. — Why: Code with no parent requirement is a function nobody asked for; reviewers flag untraceable modules first. · Sources: nasa-8739, do178c-wiki (NPR 7150.2 SWE-052 row; DO-178C Traceability)
- **SW-02** [MUST] Classify the software's safety relevance from the hazard analysis (QM/ASIL, SIL, DAL or none) and record the standard and level chosen. — Why: The level sets the rigour (coverage, independence, tool confidence); unknown level means unknown evidence to produce. · Sources: nasa-8739, iso26262-wiki, do178c-wiki, iec61508-3 (8739.8B definition of safety-critical software; ISO 26262 ASIL; DO-178C software level)
- **SW-03** [MUST] Build the hardware/software interface table from the board netlist: pin, net, signal name in code, direction, range, scaling, state at reset, safe level. — Why: Pin or polarity mistakes between schematic and code are a classic integration failure; the table is checked against both. · Sources: practice, nasa-8739 (8739.8B hazard-cause list: misunderstanding of hardware configuration, interface errors)
- **SW-04** [MUST] Record for each input its type, range, resolution, units and update period as explicit assumptions; a value outside them is a fault, not data. — Why: Undocumented input ranges hide sensor contracts; values out of range get silently processed. · Sources: faa-remh (REMH §2.4.1)
- **SW-05** [MUST] Set a fault reaction time budget per hazard: detection time plus reaction time must stay below the fault tolerant time interval (FTTI). — Why: Without a budget, debounce and task periods add up to a reaction too slow to prevent the hazard. · Sources: autosar-e2e, nasa-8739 (E2E Table 2.1 (FTTI); SWE-134 item j)

### Architecture and modules

- **SW-06** [MUST] Layer the code: application, services, board/ECU abstraction (external devices), MCU abstraction (HAL); only the HAL and drivers touch registers, pragmas or asm. — Why: Register access spread in application code ties logic to one chip and defeats review and host testing. · Sources: autosar-lsa, barr-c (AUTOSAR LSA pp. 24–28; BARR-C §1.1c)
- **SW-07** [MUST] Call downward only; do not skip a layer, never skip two or more, never bypass the MCU abstraction, and avoid calls between drivers of the HAL. — Why: Layer skipping recreates hidden coupling; a reviewer cannot reason about one layer at a time. · Sources: autosar-lsa (AUTOSAR LSA p. 88, general interfacing rules)
- **SW-08** [MUST] Give each .c file one responsibility (one driver, protocol, filter or state machine) and exactly one .h of the same name, included by that .c. — Why: Mixed-purpose files grow coupling; the own-header include lets the compiler check every prototype. · Sources: barr-c (BARR-C §4.2a, §4.3a, §4.3c)
- **SW-09** [MUST] Treat each header as the module contract: only the types, constants and prototypes others need; no storage and no extern variables in headers. — Why: Wide headers expose internals and invite writes from anywhere; storage in headers duplicates objects. · Sources: barr-c, jpl-c (BARR-C §4.2c; JPL rule 13 (extern in headers only when unavoidable))
- **SW-10** [MUST] Declare every private function and file-scope variable static, and every data object at the smallest scope possible. — Why: Global scope lets any module corrupt a value and multiplies the places to inspect when it goes wrong. · Sources: barr-c, jpl-c, p10 (BARR-C §1.8a, §6.2e; JPL rule 13; P10 rule 6)
- **SW-11** [SHOULD] Give each shared data object one owner task that writes it; others read it or send messages, and ownership passes explicitly. — Why: Several writers need locks; missed locking corrupts data intermittently and is hard to find in test. · Sources: jpl-c (JPL rules 6 and 8)
- **SW-12** [MUST] Keep safety-critical code and data in modules separate from non-safety code, and use the MPU to fence them when the MCU has one. — Why: A fault in a comfort feature must not corrupt a safety function; isolation is a standard assurance check. · Sources: nasa-8739, jpl-c (SWE-134 assurance tasks 4a–4b; JPL rule 10)

### Scheduling, timing and memory

- **SW-13** [MUST] Run control in fixed-period tasks driven by one timer tick, and list each task with period, priority, deadline and measured worst-case time. — Why: Free-running loops give jitter that changes filter and control behaviour; the task table is the first thing reviewed. · Sources: practice
- **SW-14** [MUST] Measure each task's and ISR's worst-case execution time on the target (pin toggle or cycle counter) and keep CPU load under the margin set in the requirements. — Why: Timing estimated on a PC or by guess fails under worst-case inputs and interrupt load. · Sources: practice, p10 (P10 rules 1–3 rationale (boundedness))
- **SW-15** [MUST] Give every loop a fixed upper bound a tool can prove (only the scheduler or main loop is unbounded, marked so) and use no recursion, direct or indirect. — Why: Unbounded loops hang on dead hardware; recursion makes stack depth unbounded and blocks stack analysis. · Sources: p10, jpl-c (P10 rules 1–2; JPL rules 3–4)
- **SW-16** [MUST] Do not allocate memory dynamically (malloc, alloca, sbrk) after initialization; size all buffers statically at compile time. — Why: Heap fragmentation and allocation failure appear only after hours in the field. · Sources: p10, jpl-c (P10 rule 3; JPL rule 5)
- **SW-17** [MUST] Size each stack from a static call-graph analysis (e.g. GCC -fstack-usage plus ISR nesting) and confirm it on target by stack painting and a high-water mark. — Why: Guessed stacks overflow under rare call paths and corrupt neighbouring data without a visible crash. · Sources: memfault-stack, p10 (Interrupt blog: -fstack-usage, stack painting; P10 rule 3 rationale)
- **SW-18** [MUST] Reserve a guard band at each stack limit filled with a known pattern (or an MPU guard region) and check it periodically; a hit is a fault. — Why: Stack overflow is otherwise silent; a barrier pattern turns it into a detected, logged event. · Sources: jpl-c, st-an4435 (JPL rule 10; AN4435 Table 11 (stack overflow monitoring))
- **SW-19** [MUST] Do not synchronize tasks with delays; use events, messages or the scheduler tick. — Why: Delay-based synchronization guesses durations; a wrong guess gives races and deadlock. · Sources: jpl-c (JPL rule 7)
- **SW-20** [SHOULD] Count interrupt events and cross-check their rate against an independent time base; a missing or excessive rate is a fault. — Why: A stuck or storming interrupt starves tasks or stops a function while the main loop still runs. · Sources: st-an4435 (AN4435 §4.2.3)
- **SW-21** [MUST] Install a default handler on every unused interrupt vector that records the vector and goes to the fault reaction. — Why: A spurious interrupt with no handler jumps to an undefined address. · Sources: barr-c, st-an4435 (BARR-C §6.5d; AN4435 §4.2.3)

### Interrupts and shared data

- **SW-22** [MUST] Keep ISRs short: acknowledge, capture data into a buffer or flag, return; process in tasks; never block or wait on a register in an ISR. — Why: Long ISRs add latency to everything else and break the measured timing budget. · Sources: barr-c, practice (BARR-C §6.5 reasoning)
- **SW-23** [MUST] Declare volatile every variable shared with an ISR or another thread and every pointer to a peripheral register. — Why: Without volatile the compiler may cache or drop reads and writes; the bug appears only with optimization on. · Sources: barr-c (BARR-C §1.8c)
- **SW-24** [MUST] Access multi-byte shared data atomically: a short critical section (interrupt mask or priority mask) or double buffering; volatile alone is not atomic. — Why: A 32-bit value read in two halves while an ISR updates it gives a torn, wrong value. · Sources: barr-c, memfault-wdt (BARR-C §6.5 reasoning; Interrupt blog (BASEPRI critical sections))
- **SW-25** [MUST] Pair every lock or interrupt disable with its release in the same function, keep the section bounded, and if locks nest take them in one documented order. — Why: Unpaired or reordered locks deadlock; long masked sections miss interrupts. · Sources: jpl-c (JPL rule 9)
- **SW-26** [SHOULD] Avoid floating point in ISRs unless the FPU context save is enabled and its cost is measured. — Why: Unsaved FPU registers corrupt task computations; soft-float in an ISR adds large, variable latency. · Sources: practice, barr-c (BARR-C §5.4 reasoning (cost of float emulation))

### Modes and state machines

- **SW-27** [MUST] Write each controller as an explicit state machine: an enum of states, one transition table or switch, each transition with guard and action. — Why: Implicit states spread over flags produce untested combinations; reviewers want a diagram matching the code. · Sources: faa-remh, nasa-8739 (REMH §2.7.2; SWE-134 item b)
- **SW-28** [MUST] Start in an INIT state with outputs safe; leave it only after self-tests pass and every needed input has a valid status. — Why: Acting on unsensed inputs at power-up is a known accident cause. · Sources: faa-remh, nasa-8739 (REMH §2.7.2, §2.4.5; SWE-134 item a)
- **SW-29** [MUST] Define the safe state (each output's safe level) and make it reachable from every state in one transition; shutdown also ends in it. — Why: A safe state not reachable from some state leaves a hazard uncontrolled exactly when a fault occurs. · Sources: nasa-8739 (SWE-134 items c and l; safe-state definition)
- **SW-30** [MUST] Give every switch on a state, event or command a default branch and every else-if chain a final else, both leading to the fault reaction. — Why: Corrupted or new enum values otherwise fall through silently. · Sources: barr-c (BARR-C §8.2d, §8.3b)
- **SW-31** [MUST] Reject commands that arrive out of sequence or in a wrong state when acting on them could cause a hazard; check prerequisites before any safety-critical command. — Why: Out-of-sequence commands are a listed hazard cause in flight software. · Sources: nasa-8739 (SWE-134 items e and h)
- **SW-32** [MUST] Require two independent conditions (e.g. arm then fire, two separate variables checked) before any hazardous output; no single event may start a hazard. — Why: One corrupted bit or one bad message must not be enough to energize a hazardous actuator. · Sources: nasa-8739 (SWE-134 items d and i)
- **SW-33** [MUST] Test every transition and every invalid event in every state (a state-by-event matrix), including entry to the safe state from each state. — Why: State transition and unknown-state termination errors are listed software hazard causes. · Sources: nasa-8739, practice (8739.8B hazard-cause list items 53–56)

### Fault detection and reaction

- **SW-34** [MUST] Check every sensor input for range (electrical and physical), rate of change and stuck-at (no change over N samples when change is expected). — Why: An open wire, shorted ADC input or frozen sensor otherwise looks like a valid value. · Sources: nasa-8739, faa-remh, practice (SWE-134 item g; REMH §2.4.1)
- **SW-35** [MUST] Carry a status with each measured value (valid, unknown, stale); start as unknown at power-up and set stale when not refreshed in time. — Why: Decisions on stale or never-sensed values have caused serious accidents. · Sources: faa-remh (REMH §2.4.5)
- **SW-36** [SHOULD] Cross-check related signals: redundant sensors, ADC against the internal reference, and the expected sensor response to an actuator command. — Why: Plausibility between signals catches drifts that single-signal range checks miss. · Sources: st-an4435 (AN4435 §4.2.1–4.2.2)
- **SW-37** [MUST] Put a timeout on every communication and every wait on hardware; on expiry use the defined substitute value or go to the safe state. — Why: A missing message or a peripheral that never answers otherwise freezes a function or the whole loop. · Sources: autosar-e2e, p10, memfault-wdt (E2E §6.2 (timeout detection); P10 rule 2)
- **SW-38** [MUST] On a detected fault set each output to the safe default defined for it, through one fail-safe routine, within the fault reaction time budget. — Why: Ad-hoc reactions scattered in code leave outputs in mixed states; one routine is reviewable and testable. · Sources: nasa-8739, st-an4435 (SWE-134 items j and l; AN4435 §5.1.1)
- **SW-39** [MUST] Decide per fault whether it latches until reset or service, or recovers automatically after debounce and hysteresis with a recurrence counter; document each choice. — Why: Auto-recovery of a dangerous fault can cycle a hazard; latching a benign one causes needless downtime. · Sources: practice
- **SW-40** [SHOULD] Log each fault with code, time and context in non-volatile memory with an occurrence counter; read and log the reset cause at every boot, then clear it. — Why: Without breadcrumbs, field resets and intermittent faults cannot be diagnosed. · Sources: memfault-wdt, ganssle-wdt (Interrupt blog (reset reason); Great Watchdogs (characteristics list))
- **SW-41** [MUST] Validate parameters at every public function entry and check the return value of every non-void call; cast to (void) only with a stated reason. — Why: Ignored error returns are the most frequent cause of errors propagating unseen. · Sources: p10, jpl-c, cert-c (P10 rule 7; JPL rules 14–15; CERT ERR33-C)
- **SW-42** [SHOULD] Use side-effect-free assertions for conditions that must never occur (P10: two per function on average) with an explicit recovery path, not a halt. — Why: Assertions catch defects early; a field assertion must recover or reach the safe state. · Sources: p10, jpl-c (P10 rule 5; JPL rule 16 (one per function over 10 lines))

### Watchdog, power and memory integrity

- **SW-43** [MUST] Service the watchdog from one place in the main loop or a supervisor task, only when every task has checked in within its window; never from a timer ISR. — Why: A timer ISR keeps kicking while tasks are dead; the watchdog then protects nothing. · Sources: ganssle-wdt, memfault-wdt (Great Watchdogs (multitasking, main loop not ISR); Interrupt blog (task watchdog))
- **SW-44** [SHOULD] Use a windowed watchdog (minimum and maximum service time) and, for safety functions, one clocked independently of the CPU or an external supervisor. — Why: A plain watchdog misses code running too fast; one sharing the CPU clock dies with the crystal. · Sources: ganssle-wdt, st-an4435 (Great Watchdogs (external WDTs, summary); AN4435 Table 11 (program counter))
- **SW-45** [SHOULD] Guard the watchdog kick with a sequence check (a state value updated at loop start and end) so a runaway jump into the kick code cannot service it. — Why: Crashed code that lands on the kick instruction keeps a broken system alive. · Sources: ganssle-wdt (Great Watchdogs, Using an Internal WDT)
- **SW-46** [MUST] Enable the watchdog early at boot, lock its configuration, keep it on in debug builds (use the debug-freeze option) and account for it in the bootloader. — Why: Software that can reconfigure the watchdog can disable it; a debug-only disable ships by mistake. · Sources: ganssle-wdt, memfault-wdt (Great Watchdogs, characteristics; Interrupt blog (debug, bootloader))
- **SW-47** [MUST] Make a watchdog timeout cause a full reset, have hardware pulls hold outputs safe during reset, and test the watchdog at start-up or in production test. — Why: A watchdog never proven to fire may not; outputs floating during reset can actuate. · Sources: ganssle-wdt, st-an4435 (Great Watchdogs, characteristics; AN4435 §6.2.2 (watchdog start-up self test))
- **SW-48** [TIP] Make silent recoveries visible: count watchdog and brown-out resets and expose the count (log, LED or diagnostic frame). — Why: A product that resets thousands of times quietly looks merely slow until customers complain. · Sources: ganssle-wdt (Great Watchdogs (LED, warm boot anecdote))
- **SW-49** [MUST] Enable the MCU brown-out reset at a level above its minimum operating voltage and treat a brown-out reset like any fault (log it, restart through INIT). — Why: Below-spec supply corrupts execution and flash writes before a clean reset occurs. · Sources: practice
- **SW-50** [MUST] Check program flash with a CRC: full at start-up, block by block in the background when the function is safety-relevant. — Why: Flash bit errors otherwise run as corrupted code without detection. · Sources: st-an4435, nasa-8739 (AN4435 Table 11 (invariable memory); SWE-134 item f)
- **SW-51** [SHOULD] For safety-relevant software add start-up self-tests of CPU registers, RAM (e.g. March C-) and clock (cross-checked against an independent oscillator). — Why: Permanent hardware faults in core, memory or clock are the faults Class B style self-tests target. · Sources: st-an4435 (AN4435 §4.1, Table 11)
- **SW-52** [SHOULD] Store each critical variable with an inverted copy in separate memory and compare on each read; a mismatch is a fault. — Why: A single upset bit in a critical variable is otherwise used as valid data. · Sources: st-an4435, nasa-8739 (AN4435 Table 11 (variable memory); SWE-134 item f)

### Data types and numerics

- **SW-53** [MUST] Use fixed-width integer types (uint8_t to int64_t) wherever size matters, bool for flags, char only for text; do not use short or long. — Why: int and long sizes vary by compiler and MCU; code silently changes behaviour when ported. · Sources: barr-c, jpl-c (BARR-C §5.2, §5.6; JPL rule 17)
- **SW-54** [MUST] Do not mix signed and unsigned operands in an expression or comparison; suffix unsigned constants with u; no bitwise operators on signed values. — Why: Implicit conversion makes a negative value huge and flips comparisons. · Sources: barr-c (BARR-C §5.3)
- **SW-55** [MUST] Show that each arithmetic operation cannot overflow (signed) or wrap (unsigned, unless intended): precondition check or a wider intermediate type. — Why: Signed overflow is undefined behaviour; wrap turns a large value into a small one. · Sources: cert-c (CERT INT32-C, INT30-C)
- **SW-56** [MUST] Saturate computed control values at their physical limits instead of letting them wrap; comment intentional wraparound such as tick counters. — Why: A wrapped PWM or current setpoint jumps from maximum to zero or the reverse. · Sources: cert-c, faa-remh (CERT INT30-C (EX1, intended wrap); REMH §2.9.6 (saturation is a derived requirement))
- **SW-57** [MUST] Check every narrowing conversion, and give each cast a comment explaining why it is safe across the full input range. — Why: Truncation in conversions corrupts values and indexes. · Sources: cert-c, barr-c (CERT INT31-C; BARR-C §1.6a)
- **SW-58** [MUST] Guard every division and modulo against a zero divisor (and INT_MIN / -1), and every shift count against negative values or the operand width. — Why: Division by zero traps or returns garbage; oversized shifts are undefined behaviour. · Sources: cert-c (CERT INT33-C, INT34-C)
- **SW-59** [MUST] Put the unit in the name of every physical variable and constant (e.g. temp_dC, current_mA, period_ms) and document scaling (LSB value, offset) beside it. — Why: Unit and scaling confusion is a listed software hazard cause and a frequent review comment. · Sources: practice, nasa-8739 (8739.8B hazard-cause list, human-machine interface item 1)
- **SW-60** [SHOULD] Prefer fixed-point maths on MCUs without FPU; with float use float32_t and f-suffixed constants, no equality tests, isfinite() checks on results and no float loop counters. — Why: Soft-float is slow; float equality fails on rounding; NaN propagates to outputs; float counters give variable iteration counts. · Sources: barr-c, cert-c (BARR-C §5.4; CERT FLP30-C)
- **SW-61** [MUST] Initialize every variable at its definition and every pointer without a target to NULL; never read a value before it is written. — Why: Uninitialized reads give values that change with stack history and optimisation. · Sources: barr-c, cert-c (BARR-C §7.2; CERT EXP33-C)
- **SW-62** [MUST] Check every array index and pointer offset against the object's bounds before access. — Why: Out-of-bounds writes corrupt neighbouring data and are a top cause of memory faults. · Sources: cert-c (CERT ARR30-C)
- **SW-63** [SHOULD] Prevent padding and bit-order surprises in structs mapped to registers or frames; check their sizes with static assertions or pack frames byte by byte. — Why: Compiler padding and bit-field order differ between toolchains and break frame layouts. · Sources: barr-c (BARR-C §5.5)

### C coding rules and static analysis

- **SW-64** [MUST] Write ISO C (C99 or later, as chosen for the project) with no reliance on undefined or unspecified behaviour; keep compiler extensions to the driver layer. — Why: Behaviour that depends on one compiler changes at the next toolchain update. · Sources: jpl-c, barr-c (JPL rule 1; BARR-C §1.1)
- **SW-65** [MUST] Compile from day one with all warnings at the most pedantic level and warnings as errors (e.g. gcc -Wall -Wextra -pedantic -Wconversion -Wshadow -Werror); record compiler and version. — Why: Warnings flag real defects often; a build that tolerates them accumulates hundreds. · Sources: p10, jpl-c, practice (P10 rule 10; JPL rule 2 (flag list))
- **SW-66** [MUST] Run at least one static analyser on every build with zero unjustified findings; rewrite code that confuses the tool rather than suppress the warning. — Why: Static analysis finds overflow, null and uninitialized-use defects that tests rarely reach. · Sources: p10, jpl-c, nasa-8739 (P10 rule 10; JPL rule 2; SWE-135)
- **SW-67** [MUST] Declare a coding standard (e.g. MISRA C:2012/2023, BARR-C, JPL); record a deviation for each violated required rule, none for mandatory ones, and issue a per-rule compliance summary. — Why: A compliance claim is meaningless unless each violation is authorized and recorded; assessors ask for the summary. · Sources: misra-compliance, misra-c, nasa-8739 (MISRA Compliance:2020 §4.1–4.2, §5, §7.3; SWE-061)
- **SW-68** [MUST] Keep control flow simple: no goto, setjmp, longjmp, abort or exit; no assignments in conditions; Boolean conditions free of side effects. — Why: Non-structured jumps and side effects in tests defeat both reviewers and analysers. · Sources: p10, jpl-c, barr-c (P10 rule 1; JPL rules 11, 19; BARR-C §8.2c, §8.5)
- **SW-69** [SHOULD] Keep functions short (about 60 lines in P10/JPL, 100 at most in BARR-C), with at most 6 parameters and cyclomatic complexity of 15 or less for safety-critical code. — Why: Long, complex functions cannot be reviewed or tested to coverage; NASA requires a waiver above 15. · Sources: p10, jpl-c, barr-c, nasa-8739 (P10 rule 4; JPL rule 25; BARR-C §6.2a; SWE-220)
- **SW-70** [SHOULD] Limit the preprocessor to includes, include guards and simple constants; prefer inline functions to function-like macros; no #undef or macros in blocks. — Why: Macros hide side effects and double evaluation and confuse analysers. · Sources: p10, jpl-c, barr-c (P10 rule 8; JPL rules 20–22; BARR-C §6.3)
- **SW-71** [SHOULD] Restrict pointers: no more than two levels of indirection, no dereference hidden in a macro or typedef, function pointers only in const tables with justification. — Why: Pointer-heavy code blocks data-flow and call-graph analysis, including the proof of no recursion. · Sources: p10, jpl-c (P10 rule 9; JPL rules 26–29)
- **SW-72** [SHOULD] Use const for read-only data and parameters, and an explicit parenthesized order in compound expressions. — Why: const lets the compiler block unintended writes; parentheses remove precedence mistakes. · Sources: barr-c, jpl-c (BARR-C §1.8b; JPL rules 13 and 18)

### Configuration and calibration

- **SW-73** [MUST] Keep thresholds, delays, scales and limits in configuration tables in their own files, one per object, with name, unit and source; no magic numbers in logic. — Why: Numbers buried in code are changed in one place and missed in another; calibration needs one table. · Sources: barr-c, practice (BARR-C §8.4a (no magic numbers in loops))
- **SW-74** [MUST] Version each configuration and calibration set, store it with a CRC and a layout version, and fall back to safe defaults when either check fails. — Why: Loading a table built for another software version silently mis-scales every signal. · Sources: practice, nasa-8739 (SWE-134 assurance task 3 (loaded data))
- **SW-75** [SHOULD] Write non-volatile configuration and logs as two alternating copies, each with a CRC and sequence number, and only while the supply is good. — Why: A reset or brown-out during a write otherwise leaves no valid copy. · Sources: practice

### Communication

- **SW-76** [MUST] Protect each safety-relevant message with a CRC, a sequence counter and a data ID, and check all three at the receiver before using the data. — Why: CRC alone misses repeated, delayed, inserted or misaddressed messages. · Sources: autosar-e2e, st-an4435 (E2E §6.2 and Table 6.4; AN4435 §4.2.4)
- **SW-77** [SHOULD] Choose the CRC from published tables for the message length and the Hamming distance needed; document polynomial, initial value, reflection and final XOR. — Why: A habitual polynomial can give a much lower Hamming distance at the actual frame length. · Sources: koopman-crc (Best CRC Polynomials, how to read the tables)
- **SW-78** [MUST] Detect loss, repetition, delay and wrong order through the counter, and loss of link through a receive timeout or heartbeat; define the reaction to each. — Why: Each communication fault needs its own detection; an undefined reaction is a review finding. · Sources: autosar-e2e, st-an4435 (E2E Table 6.4; AN4435 §4.2.4)
- **SW-79** [MUST] Validate every received field (length, range, enumeration, command code) before use; reject the whole frame on any error. — Why: Trusting frame content lets a corrupted or malicious frame drive outputs. · Sources: nasa-8739, cert-c (SWE-134 item g; CERT INT31-C (untrusted values))

### Bootloader and update

- **SW-80** [MUST] Verify the application image (hash, plus signature when security matters) in the bootloader before jumping to it; never run an image that fails. — Why: A partly written or tampered image otherwise runs as valid code. · Sources: mcuboot (MCUboot design, image validation)
- **SW-81** [MUST] Keep a fallback image: boot a new image in test mode and revert on the next reset unless it confirms itself after its self-tests pass. — Why: A faulty update with no way back bricks the product in the field. · Sources: mcuboot (MCUboot design, swap types (TEST, PERM, REVERT), image confirmation)
- **SW-82** [MUST] Make the update power-loss safe: record progress in flash so an interrupted swap resumes or reverts at the next boot. — Why: Power lost mid-update is a normal field event, not a corner case. · Sources: mcuboot (MCUboot design, power-loss resilience)
- **SW-83** [SHOULD] When security matters, reject downgrades to older images with a version or security-counter check stored in protected memory. — Why: Rollback to an old image reopens fixed vulnerabilities. · Sources: mcuboot (MCUboot design, downgrade prevention)

### Verification and traceability

- **SW-84** [MUST] Keep bidirectional traceability requirement ↔ design module ↔ code ↔ test, including traces to the hazards the software controls. — Why: Missing traces leave requirements untested and code unjustified; assessors check both directions. · Sources: nasa-8739, do178c-wiki (SWE-052 table; DO-178C traceability)
- **SW-85** [MUST] Unit-test each module on the host, back-to-back with the model, and measure structural coverage, reaching 100 % MC/DC where the level asks it (NASA: every safety-critical component). — Why: Untested paths hide defects; NASA requires 100 % MC/DC for safety-critical components. · Sources: nasa-8739 (SWE-219)
- **SW-86** [MUST] Inject each detectable fault (sensor out of range, stuck, link loss, bad CRC, watchdog starvation, stack overflow, brown-out) and record detection and reaction time. — Why: A fault path never executed is assumed, not shown; untested unexpected conditions are a listed hazard cause. · Sources: memfault-wdt, nasa-8739 (Interrupt blog (testing the watchdog); 8739.8B hazard-cause item 36)
- **SW-87** [MUST] Test each threshold at the limit and one LSB on each side, each timeout at its limit, and safety-relevant loaded data at its extreme values. — Why: Off-by-one comparisons (> vs >=) are found only at exact boundaries. · Sources: nasa-8739, practice (8739.8B hazard-cause item 36; SWE-134 assurance task 3)

### Safety standards context

- **SW-88** [MUST] Name the applicable standard and level (ISO 26262-6, IEC 61508-3, DO-178C or none) and the evidence kept; never state compliance, which needs a process and an assessor. — Why: A compliance claim from a design tool misleads; reviewers reject unsupported claims. · Sources: iso26262-6, iec61508-3, do178c, iso26262-wiki (Scope pages only; standards not read)
- **SW-89** [SHOULD] Assess every tool whose output is not fully verified (code generator, compiler, coverage tool): ISO 26262-8 tool confidence (TI, TD → TCL) or DO-330 qualification. — Why: An unqualified generator can insert faults that no later step detects. · Sources: iso26262-8, synopsys-tcl, do330, do178c-wiki (Synopsys WP (ISO 26262-8 Table 3 as cited); DO-178C page, DO-330)
- **SW-90** [SHOULD] Have safety-critical verification done or reviewed by someone other than the author, as the chosen level asks. — Why: Independence is an objective at higher levels (e.g. 30 of 71 DO-178C level A objectives). · Sources: do178c-wiki (DO-178C software level table)

## More

- [references/review.md](references/review.md) — the review checklist an expert uses, the deliverables, what is not verified.
- [references/sources.md](references/sources.md) — every source, how it was read.
- `rules.json` — the same rules for a tool (DynamiteOrbit.ai reads it back with its house rules).

---

_DynamiteOrbit.ai™ by DynamiteAgile™ · Co-Intelligence WorkFlow™ — document généré par DynamiteOrbit.ai. La version électronique fait foi ; la version imprimée est pour référence._
