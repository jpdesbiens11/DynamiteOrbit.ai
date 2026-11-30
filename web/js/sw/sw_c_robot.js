/* DynamiteOrbit.ai — Logiciel : the C of the blocks of a small VEHICLE (sw/sw_kinds_robot.js), written once — the same step, number for number,
   as the browser simulates. Joined to the library of sw/sw_c.js (LIB) ; the two pins (the encoder's timer, the pulse's timer) also reach the
   hardware layer : hal_qei_read() gives the counter, hal_pwm_write() sets the width of the pulse. Plain C99 : no allocation, fixed-width
   types, a division that truncates toward zero. */

export const LIB_ROBOT = {
  pin_qei: { mod: "dw_qei", what: "a timer in encoder mode : its counter made a speed over a window",
    h: `typedef struct { int32_t mm_k; uint32_t window_ms; } dw_qei_cfg_t;
typedef struct { uint16_t last; dw_bool primed; int32_t acc; uint32_t t; int32_t speed; } dw_qei_t;

void dw_qei_init(dw_qei_t *s);
void dw_qei_step(dw_qei_t *s, const dw_qei_cfg_t *c, uint16_t count, uint32_t dt_ms);`,
    c: `void dw_qei_init(dw_qei_t *s) { s->last = 0U; s->primed = 0U; s->acc = 0; s->t = 0U; s->speed = 0; }

void dw_qei_step(dw_qei_t *s, const dw_qei_cfg_t *c, uint16_t count, uint32_t dt_ms)
{
    int32_t d;
    if (s->primed == 0U) { s->last = count; s->primed = 1U; }
    d = (int32_t)count - (int32_t)s->last;
    if (d > 32767) { d -= 65536; } else if (d < -32768) { d += 65536; } else { /* no wrap */ }
    s->last = count;
    s->acc += d;
    s->t += dt_ms;
    if (s->t >= c->window_ms) {
        s->speed = (int32_t)(((int64_t)s->acc * (int64_t)c->mm_k) / (int64_t)s->t);
        s->acc = 0;
        s->t = 0U;
    }
}`,
    cfg: (c) => `{ ${c.mm_k}, ${c.window}U }`, call: (v, i, C) => `dw_qei_step(&${v}, &${C}, ${i.count}, dt_ms);`, outs: { speed: "speed" } },
  servo_pwm: { mod: "dw_pulse", what: "the command pulse of a servo or an ESC : a command in per mille made a width in microseconds",
    h: `typedef struct { int32_t center; int32_t span; int32_t safe; } dw_pulse_cfg_t;
typedef struct { int32_t pulse; } dw_pulse_t;

void dw_pulse_init(dw_pulse_t *s);
void dw_pulse_step(dw_pulse_t *s, const dw_pulse_cfg_t *c, int32_t cmd, dw_bool inhibit);`,
    c: `void dw_pulse_init(dw_pulse_t *s) { s->pulse = 0; }

void dw_pulse_step(dw_pulse_t *s, const dw_pulse_cfg_t *c, int32_t cmd, dw_bool inhibit)
{
    int32_t u = cmd;
    if (inhibit != 0U) { u = c->safe; }
    else if (u > 1000) { u = 1000; }
    else if (u < -1000) { u = -1000; }
    else { /* inside */ }
    s->pulse = c->center + ((u * c->span) / 1000);
}`,
    cfg: (c) => `{ ${c.center}, ${c.span}, ${c.safe} }`, call: (v, i, C) => `dw_pulse_step(&${v}, &${C}, ${i.cmd}, ${i.inhibit});`, outs: { pulse: "pulse" } },
  speed_ctrl: { mod: "dw_speed", what: "the speed of a vehicle held : zones, acceleration, a PI cleared on stop, the brake, a slew rate",
    h: `typedef struct { int32_t vmax; int32_t vslow; int32_t accel; int32_t kp; int32_t ki; int32_t umax; int32_t slew; int32_t brake; } dw_speed_cfg_t;
typedef struct { int32_t r; int64_t acc; int32_t u; int32_t y; } dw_speed_t;

void dw_speed_init(dw_speed_t *s);
void dw_speed_step(dw_speed_t *s, const dw_speed_cfg_t *c, int32_t sp, int32_t pv, dw_bool slow, dw_bool stop, uint32_t dt_ms);`,
    c: `void dw_speed_init(dw_speed_t *s) { s->r = 0; s->acc = 0; s->u = 0; s->y = 0; }

void dw_speed_step(dw_speed_t *s, const dw_speed_cfg_t *c, int32_t sp, int32_t pv, dw_bool slow, dw_bool stop, uint32_t dt_ms)
{
    const int32_t top = (slow != 0U) ? c->vslow : c->vmax;
    const int64_t hi = (int64_t)c->umax * 1000000;
    int32_t want = sp;
    int64_t e;
    int64_t u;
    if (stop != 0U) { want = 0; } else if (want > top) { want = top; } else if (want < 0) { want = 0; } else { /* inside */ }
    if (want > s->r) {
        const int64_t up = (int64_t)s->r + (((int64_t)c->accel * (int64_t)dt_ms) / 1000);
        s->r = (up < (int64_t)want) ? (int32_t)up : want;
    } else { s->r = want; }
    if (s->r == 0) { s->acc = 0; s->u = c->brake; s->y = 0; return; }
    e = (int64_t)s->r - (int64_t)pv;
    s->acc += (int64_t)c->ki * e * (int64_t)dt_ms;
    if (s->acc < 0) { s->acc = 0; } else if (s->acc > hi) { s->acc = hi; } else { /* inside */ }
    u = (((int64_t)c->kp * e) / 1000) + (s->acc / 1000000);
    if (u < 0) { u = 0; } else if (u > (int64_t)c->umax) { u = (int64_t)c->umax; } else { /* inside */ }
    if (u > (int64_t)s->u) {
        const int64_t lim = (int64_t)((s->u > 0) ? s->u : 0) + (((int64_t)c->slew * (int64_t)dt_ms) / 1000);
        s->u = (int32_t)((u < lim) ? u : lim);
    } else { s->u = (int32_t)u; }
    s->y = s->r;
}`,
    cfg: (c) => `{ ${c.vmax}, ${c.vslow}, ${c.accel}, ${c.kp}, ${c.ki}, ${c.umax}, ${c.slew}, ${c.brake} }`, call: (v, i, C) => `dw_speed_step(&${v}, &${C}, ${i.sp}, ${i.pv}, ${i.slow}, ${i.stop}, dt_ms);`, outs: { y: "y", u: "u" } },
};
/** What a block of a vehicle must do, as one sentence one can test. from(key) : the name of what feeds an input. → text or null */
export function robotRequirement(o, c, from) {
  if (o.kind === "pin_qei") return `${o.name} shall read the counter of timer ${c.channel} in encoder mode and give the speed, in mm/s, of the ${c.mm_k} mm covered for every 1000 counts, measured over ${c.window} ms.`;
  if (o.kind === "servo_pwm") return `${o.name} shall output on channel ${c.channel} a pulse of ${c.center} us plus ${c.span} us per 1000 per mille of ${from("cmd")}, and the pulse of ${c.safe} per mille while ${from("inhibit")} is 1.`;
  if (o.kind === "speed_ctrl") return `${o.name} shall allow ${from("sp")} between 0 and ${c.vmax} ${c.unit} (${c.vslow} ${c.unit} while ${from("slow")} is 1, 0 while ${from("stop")} is 1), rising by ${c.accel} ${c.unit} per second at most ; it shall command, in per mille between 0 and ${c.umax}, ${c.kp}/1000 of the error to ${from("pv")} plus its integral at ${c.ki}/1000 per second, rising by ${c.slew} per mille per second at most ; and ${c.brake} per mille, its integral cleared, while the allowed speed is 0.`;
  return null;
}
