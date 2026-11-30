/* DynamiteOrbit.ai — Logiciel : the C of the blocks of a small VEHICLE (sw/sw_kinds_robot.js), written once — the same step, number for number,
   as the browser simulates. Joined to the library of sw/sw_c.js (LIB) ; the pins (the encoder's timer, the pulse's timer, the UART) also reach
   the hardware layer : hal_qei_read() gives the counter, hal_pwm_write() sets the width of the pulse, hal_uart_frame() the frames received. Plain C99 : no allocation, fixed-width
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
  /* « Communiquer » (v0.286.0) : the frames of the onboard computer (sw/sw_frame.js) — the CRC of MODBUS RTU, the same as sw/rs485_c.js */
  uart_frame: { mod: "dw_frame", what: "the frames of a serial link : CRC checked, heartbeat watched, link lost after a timeout",
    h: `typedef struct { uint32_t timeout_ms; } dw_frame_cfg_t;
typedef struct { uint16_t last; dw_bool primed; dw_bool any; uint8_t seq; uint32_t age; int32_t speed; int32_t steer; dw_bool stop; uint16_t bad;
    int32_t o_speed; int32_t o_steer; dw_bool o_stop; dw_bool ok; } dw_frame_t;

uint16_t dw_crc16(const uint8_t *b, uint8_t n);      /* CRC-16/MODBUS : start 0xFFFF, polynomial 0xA001 reflected */
void dw_frame_init(dw_frame_t *s);
void dw_frame_step(dw_frame_t *s, const dw_frame_cfg_t *c, uint16_t rx, const uint8_t f[8], uint32_t dt_ms);`,
    c: `uint16_t dw_crc16(const uint8_t *b, uint8_t n)
{
    uint16_t crc = 0xFFFFU;
    uint8_t i;
    uint8_t k;
    for (i = 0U; i < n; i++) {
        crc = (uint16_t)(crc ^ (uint16_t)b[i]);
        for (k = 0U; k < 8U; k++) {
            if ((crc & 1U) != 0U) { crc = (uint16_t)((crc >> 1) ^ 0xA001U); } else { crc = (uint16_t)(crc >> 1); }
        }
    }
    return crc;
}

void dw_frame_init(dw_frame_t *s)
{
    s->last = 0U; s->primed = 0U; s->any = 0U; s->seq = 0U; s->age = 0U; s->speed = 0; s->steer = 0; s->stop = 0U; s->bad = 0U;
    s->o_speed = 0; s->o_steer = 0; s->o_stop = 0U; s->ok = 0U;
}

void dw_frame_step(dw_frame_t *s, const dw_frame_cfg_t *c, uint16_t rx, const uint8_t f[8], uint32_t dt_ms)
{
    if (s->primed == 0U) { s->last = rx; s->primed = 1U; }
    s->age = ((s->age + dt_ms) > 1000000U) ? 1000000U : (s->age + dt_ms);
    if (rx != s->last) {
        const uint16_t got = (uint16_t)((uint16_t)f[6] | (uint16_t)((uint16_t)f[7] << 8));
        s->last = rx;
        if (dw_crc16(f, 6U) != got) { s->bad = (uint16_t)(s->bad + 1U); }      /* a wrong CRC : rejected */
        else if ((s->any == 0U) || (f[0] != s->seq)) {
            int32_t st = (int32_t)((uint16_t)((uint16_t)f[3] | (uint16_t)((uint16_t)f[4] << 8)));
            if (st > 32767) { st -= 65536; }
            if (st > 1000) { st = 1000; } else if (st < -1000) { st = -1000; } else { /* inside */ }
            s->any = 1U; s->seq = f[0]; s->age = 0U;
            s->speed = (int32_t)((uint16_t)((uint16_t)f[1] | (uint16_t)((uint16_t)f[2] << 8)));
            s->steer = st;
            s->stop = (dw_bool)(f[5] & 1U);
        } else { /* the heartbeat did not move : no sign of life */ }
    }
    s->ok = ((s->any != 0U) && (s->age < c->timeout_ms)) ? 1U : 0U;
    s->o_speed = (s->ok != 0U) ? s->speed : 0;
    s->o_steer = (s->ok != 0U) ? s->steer : 0;
    s->o_stop = (s->ok != 0U) ? s->stop : 0U;
}`,
    cfg: (c) => `{ ${c.timeout}U }`, call: (v, i, C) => `dw_frame_step(&${v}, &${C}, ${i.rx}, ${i.f}, dt_ms);`, outs: { speed: "o_speed", steer: "o_steer", stop: "o_stop", ok: "ok", bad: "bad" } },
  /* going around an obstacle (v0.286.0) : the heading from the gyrometer, four legs measured by the wheel, a heading controller */
  avoid: { mod: "dw_avoid", what: "going around an obstacle : the heading integrated, four legs, a proportional heading controller",
    h: `typedef struct { int32_t trig; int32_t angle; int32_t leg; int32_t pass; int32_t kh; int32_t turn; int32_t side; } dw_avoid_cfg_t;
typedef struct { uint8_t st; int32_t hd; int64_t racc; int32_t ref; int32_t s; int64_t dacc; int32_t steer; dw_bool active; } dw_avoid_t;

void dw_avoid_init(dw_avoid_t *s);
void dw_avoid_step(dw_avoid_t *s, const dw_avoid_cfg_t *c, int32_t dist, int32_t rate, int32_t speed, int32_t steer, dw_bool go, uint32_t dt_ms);`,
    c: `static int32_t dw_wrap_mdeg(int32_t a)
{
    int32_t x = a % 360000;
    if (x >= 180000) { x -= 360000; } else if (x < -180000) { x += 360000; } else { /* inside */ }
    return x;
}

static int32_t dw_clamp(int32_t v, int32_t lo, int32_t hi) { return (v < lo) ? lo : ((v > hi) ? hi : v); }

void dw_avoid_init(dw_avoid_t *s) { s->st = 0U; s->hd = 0; s->racc = 0; s->ref = 0; s->s = 0; s->dacc = 0; s->steer = 0; s->active = 0U; }

void dw_avoid_step(dw_avoid_t *s, const dw_avoid_cfg_t *c, int32_t dist, int32_t rate, int32_t speed, int32_t steer, dw_bool go, uint32_t dt_ms)
{
    int64_t q;
    int32_t target;
    int32_t err;
    const int32_t side = (c->side < 0) ? -1 : 1;
    s->racc += (int64_t)rate * (int64_t)dt_ms;
    q = s->racc / 1000;
    s->hd = dw_wrap_mdeg((int32_t)((int64_t)s->hd + q));
    s->racc -= q * 1000;
    if (s->st != 0U) {
        s->dacc += (int64_t)((speed > 0) ? speed : 0) * (int64_t)dt_ms;
        q = s->dacc / 1000;
        s->s += (int32_t)q;
        s->dacc -= q * 1000;
    }
    if (go == 0U) { s->st = 0U; }
    else if (s->st == 0U) {
        if ((dist > 0) && (dist < c->trig) && (speed > 30)) { s->st = 1U; s->ref = s->hd; s->s = 0; s->dacc = 0; }
    }
    else if ((s->st == 1U) && (s->s >= c->leg)) { s->st = 2U; s->s = 0; }
    else if ((s->st == 2U) && (s->s >= c->pass)) { s->st = 3U; s->s = 0; }
    else if ((s->st == 3U) && (s->s >= c->leg)) { s->st = 4U; s->s = 0; }
    else { /* the leg goes on */ }
    if (s->st == 0U) { s->steer = dw_clamp(steer, -1000, 1000); s->active = 0U; return; }
    target = dw_wrap_mdeg(s->ref + ((s->st == 1U) ? (side * c->angle) : ((s->st == 3U) ? (-side * c->angle) : 0)));
    err = dw_wrap_mdeg(target - s->hd);
    if ((s->st == 4U) && (((err < 0) ? -err : err) < 3000)) { s->st = 0U; s->steer = dw_clamp(steer, -1000, 1000); s->active = 0U; return; }
    s->steer = dw_clamp((int32_t)(((int64_t)c->kh * (int64_t)err) / 1000), -c->turn, c->turn);
    s->active = 1U;
}`,
    cfg: (c) => `{ ${c.trig}, ${c.angle}, ${c.leg}, ${c.pass}, ${c.kh}, ${c.turn}, ${c.side} }`, call: (v, i, C) => `dw_avoid_step(&${v}, &${C}, ${i.dist}, ${i.rate}, ${i.speed}, ${i.steer}, ${i.go}, dt_ms);`, outs: { steer: "steer", active: "active", head: "hd" } },
};
/** What a block of a vehicle must do, as one sentence one can test. from(key) : the name of what feeds an input. → text or null */
export function robotRequirement(o, c, from) {
  if (o.kind === "pin_qei") return `${o.name} shall read the counter of timer ${c.channel} in encoder mode and give the speed, in mm/s, of the ${c.mm_k} mm covered for every 1000 counts, measured over ${c.window} ms.`;
  if (o.kind === "servo_pwm") return `${o.name} shall output on channel ${c.channel} a pulse of ${c.center} us plus ${c.span} us per 1000 per mille of ${from("cmd")}, and the pulse of ${c.safe} per mille while ${from("inhibit")} is 1.`;
  if (o.kind === "uart_frame") return `${o.name} shall read the frames of UART ${c.channel} (8 bytes : heartbeat, speed setpoint in mm/s, steering in per mille, flags with the stop of the application in bit 0, CRC-16/MODBUS), reject a frame whose CRC is wrong or whose heartbeat did not move, and say the link lost, its setpoints at 0, when no good frame has come for ${c.timeout} ms.`;
  if (o.kind === "pin_gyro") return `${o.name} shall give the yaw rate of IMU ${c.channel}, in millidegrees per second, positive when turning left.`;
  if (o.kind === "avoid") return `${o.name} shall pass ${from("steer")} on as long as nothing is seen nearer than ${c.trig} mm ; when ${from("dist")} is under ${c.trig} mm while rolling, it shall steer, from the heading integrated from ${from("rate")}, ${c.angle / 1000} degrees to the ${c.side < 0 ? "right" : "left"} for ${c.leg} mm, parallel for ${c.pass} mm, ${c.angle / 1000} degrees back for ${c.leg} mm, then back to the heading of before (within 3 degrees), at ${c.kh} per mille per degree of error, ${c.turn} per mille at most ; and give the maneuver up while ${from("go")} is 0.`;
  if (o.kind === "speed_ctrl") return `${o.name} shall allow ${from("sp")} between 0 and ${c.vmax} ${c.unit} (${c.vslow} ${c.unit} while ${from("slow")} is 1, 0 while ${from("stop")} is 1), rising by ${c.accel} ${c.unit} per second at most ; it shall command, in per mille between 0 and ${c.umax}, ${c.kp}/1000 of the error to ${from("pv")} plus its integral at ${c.ki}/1000 per second, rising by ${c.slew} per mille per second at most ; and ${c.brake} per mille, its integral cleared, while the allowed speed is 0.`;
  return null;
}
