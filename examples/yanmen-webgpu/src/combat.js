import { stance, RANGE, beatAt, secondsAt, duration } from "./motion.js";
import * as T from "three/webgpu";
import { cubes, halo, random, tau } from "./world.js";
import { V } from "./actor.js";
const { min, max, sin, cos, PI, pow, abs, round } = Math;
const sat = (x) => min(1, max(0, x));
function ease(t, a, b) {
  const u = sat((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
export const LOOP = 18,
  CLASH = 8.15;
export const LAUNCH = [1.68, 6.16, 6.99];
const hits = [3.46, CLASH, 14.04, 14.69, 15.23, 15.51, 16.27];
export function score(t) {
  const s = (a, b) => ease(t, a, b),
    p = (a, b, c, d) => s(a, b) - s(c, d);
  const close = p(13.22, 14, 16.47, 17.45);
  const q = stance(t, true),
    m = stance(t, false);
  return {
    q,
    m,
    close,
    hits,
    impact: hits.reduce(
      (v, h) =>
        v + p(h, h + 0.04, h + 0.07, h + 0.33) * (h === 3.46 ? 0.32 : 1),
      0,
    ),
    charge: p(0.29, 1.33, 1.76, 2.24) + p(5.93, 6.68, 7.06, 7.49),
    ring: p(2.47, 3.21, 3.49, 4.27),
    core: p(3.51, 4.21, 5.91, 6.22),
    panorama: p(7.72, 9.06, 11.95, 13.31),
  };
}
function dragonHead() {
  const head = cubes(1500, true),
    put = head.put;
  const orange = 0xef5f06,
    gold = 0xffab05,
    lemon = 0xffe036,
    white = 0xfffcb6;
  // Paired antlers, brows and whiskers around a stepped muzzle and open jaw.
  for (let i = -6; i < 5; i++) {
    const d = abs(i);
    put(
      i,
      0,
      1,
      1.02,
      11 - d * 0.63,
      11 - d * 0.64,
      i % 3 === 0 ? lemon : gold,
    );
  }
  for (let j = 0; j < 10; j++) {
    put(j + 3, 0, 1.8 - j * 0.2, 1.06, 7 - j * 0.21, 3.7, j > 7 ? lemon : gold);
    put(j + 3, 0, -0.1 - j * 0.2, 1.06, 7 - j * 0.21, 0.85, white);
    put(j + 1, 0, -3.1 - j * 0.4, 1.05, 6 - j * 0.2, 1.68, lemon);
    put(j + 1, 0, -4 - j * 0.4, 1.05, 5 - j * 0.2, 0.75, orange);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      put(
        -2 + i,
        side * (5.33 - i * 0.2),
        4.9 - i * 0.53,
        1.45,
        1.1,
        1.68,
        white,
      );
      put(
        -1 + i,
        side * (5.27 - i * 0.28),
        3.34 - i * 0.5,
        1.59,
        2.3,
        2.15,
        0x681e00,
      );
      put(-3 + i, side * 5, -1 - i * 0.26, 1.4, 1.4, 1.6, lemon);
    }
    put(2, 5.87 * side, 2.36, 2.3, 1.4, 1.42, 0xfffef3);
    put(11, 2.5 * side, 1.8, 2, 0.86, 1.4, orange);
    put(9.95, side * 2.7, 1.42, 1.42, 0.97, 0.8, 0x84310a);
    put(1.6, side * 6.07, 2.27, 1.43, 0.65, 1.3, 0x731a07);
    put(1.92, side * 6.46, 2.2, 0.57, 0.31, 0.62, white);
    put(11, side * 2, -2.5, 1, 1, 2.75, white, 0, 0, 0.15);
    for (let j = 0; j < 48; j++) {
      let u = j / 47;
      put(
        11 + 4 * sin(5 * u) - 13 * u,
        side * (4 + 5 * u),
        1 + 8 * u + 2.2 * sin(u * 8.5),
        0.63,
        0.68,
        0.7,
        white,
      );
    }
    for (let j = 0; j < 4; j++) {
      put(
        5 + 2 * j,
        side * 1.97,
        -1.76 - j * 0.49,
        1,
        0.9,
        j === 3 ? 2.6 : 1.42,
        white,
      );
      put(4 + 2 * j, side * 1.75, -3.32 - j * 0.77, 0.92, 0.85, 1.5, white);
    }
    for (let j = 0; j < 16; j++) {
      put(
        -1 - j * 0.88,
        side * (2 + j * 0.22),
        5 + j * 0.59 + sin(j * 0.44),
        1.4,
        1.4,
        1.8,
        j < 5 ? gold : white,
      );
      if (j > 6 && j < 12)
        put(
          -8 - (j - 7) * 0.42,
          side * 4,
          10 + (j - 7) * 0.95,
          1.1,
          1.2,
          1.3,
          lemon,
        );
    }
    for (let k = 0; k < 6; k++)
      for (let j = 0; j < 16 - k; j++) {
        put(
          -3 - j * 0.85,
          side * (3.9 + sin(j * 0.4)),
          4 - k * 1.77 + sin(j * 0.39 + k) * 2 + j * (2 - k) * 0.13,
          1.6,
          1.8,
          1.72 - 0.07 * j,
          [white, lemon, gold][k % 3],
        );
      }
    for (let j = 0; j < 50; j++) {
      let u = j / 49;
      put(
        11 + sin(u * 4.8) * 6 - u * 11,
        side * (2 + u * 8),
        1 - 13 * u + 4 * sin(u * 6.3 + side),
        0.69,
        0.68,
        0.7,
        white,
      );
    }
  }
  return head;
}
const gold = 0xffa408,
  sun = 0xffea50,
  ice = 0x31ecff,
  mint = 0xb4ffff;
export function effects(scene, fighters) {
  // Capture the extended palm at each release, even when playback seeks or skips frames.
  const releases = LAUNCH.map((time, i) => {
    const index = i === 1 ? 1 : 0,
      side = 1 - 2 * index;
    const pose = score(time);
    return fighters[index]
      .pose(time, index ? pose.m : pose.q)[1]
      .add(V(2 * side, -1, 2));
  });
  const head = dragonHead(),
    fx = cubes(5100, true),
    shine = cubes(5000, true, {
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.86,
    });
  const add = shine.put,
    put = fx.put;
  const mirror = dragonHead();
  const swarm = Array.from({ length: 18 }, () => head.clone());
  scene.add(head, mirror, ...swarm, fx, shine);
  shine.renderOrder = 2;
  const glow = (color, ground = false, normal = false) =>
    halo(scene, color, 1, ground, normal);
  const shadow = [0, 1].map(() => [
    glow(0x200e29, true, true),
    glow(0x200d19, true, true),
    glow(0x200d19, true, true),
  ]);
  const pool = [glow(0xff6d04, true), glow(0x04afe6, true)],
    palm = [glow(0xff8200), glow(0x0099ff)];
  const floorFlash = glow(0xff8a26, true),
    dragon = glow(0xff7600),
    aura = glow(0x00acff),
    blast = glow(0xffcf5e),
    rebound = glow(0x05caff),
    tail = glow(0xff6e00);
  function spot(o, x, y, z, w, h, a) {
    o.visible = a > 0.001;
    if (o.visible) {
      o.position.set(x, y, z);
      o.scale.set(w, h, 1);
      o.material.opacity = a;
    }
  }
  function line(a, b, w, c, mesh = shine) {
    const d = b.clone().sub(a),
      m = a.clone().lerp(b, 0.5);
    mesh.put(
      m.x,
      m.y,
      m.z,
      d.length() + w * 0.54,
      w,
      w,
      c,
      Math.atan2(d.y, d.x),
      0,
      -Math.atan2(d.z, Math.hypot(d.x, d.y)),
    );
  }
  // Bake only hand positions. The short curved traces match the articulated
  // poses even when scrubbing, changing speed or missing a frame.
  const hz = 90;
  const trails = fighters.map((fighter, i) =>
    Array.from({ length: Math.ceil(duration * hz) + 1 }, (_, j) => {
      const t = beatAt(j / hz);
      return fighter.pose(t, stance(t, !i));
    }),
  );
  function handTrail(t, i) {
    const frame = Math.floor(secondsAt(t) * hz);
    for (const hand of [0, 1]) {
      const track = trails[i];
      for (let j = 0; j < Math.min(9, frame); j++) {
        const a = track[frame - j][hand],
          b = track[frame - j - 1][hand];
        const strength = sat((a.distanceTo(b) - 0.62) / 1.6) * (1 - j / 9);
        if (strength < 0.11) continue;
        const offset = V(0, -2, 2);
        line(
          a.clone().add(offset),
          b.clone().add(offset),
          strength * 1.48,
          i ? ice : gold,
        );
        offset.z += 2;
        line(
          a.clone().add(offset),
          b.clone().add(offset),
          strength * 0.57,
          i ? mint : sun,
        );
      }
    }
  }
  const rng = random(76),
    dust = Array.from({ length: 200 }, () => [rng(), rng(), rng(), rng()]);
  return (t, state, hands, actors) => {
    fx.count = shine.count = 0;
    const { q, m, ring, core, impact, charge } = state;
    for (let i = 0; i < 2; i++) {
      const a = i ? m : q,
        s = i ? -1 : 1,
        k = i ? ring + core * 0.68 : charge,
        p = hands[i][1];
      spot(shadow[i][0], a.x - s * 6, -9, 0.15, 82, 56, 0.94 - a.air * 0.024);
      for (const [n, b] of ["shoeL", "shoeR"].entries()) {
        const shoe = actors[i].parts[b].position;
        spot(
          shadow[i][n + 1],
          a.x + shoe.x,
          shoe.y,
          0.16,
          39,
          31,
          0.95 - a.air * 0.04,
        );
      }
      spot(pool[i], p.x, 0, 0.19, 98, 87, 0.57 * k + 0.13);
      spot(palm[i], p.x + 3 * s, -8, p.z, 28, 28, (k + 0.5 * a.strike) * 0.39);
      // Circular stepping wakes with leaf-sized fragments.
      for (let j = 0; j < 94; j++) {
        const th = j * 2.4 + t * 3 * s,
          u = (j / 94 + t * 0.67) % 1,
          r = 14 + u * 24;
        const amp = 0.08 + 0.62 * k + a.advance + a.strike * 0.32;
        if (amp > 0.25)
          add(
            a.x + r * cos(th),
            r * 0.81 * sin(th),
            1 + u * u * amp * 14,
            (0.7 + u * 5) * amp,
            0.4,
            0.41,
            i ? ice : 0xff9326,
            th + 1.57,
            0,
            -u * 0.45,
          );
      }
      handTrail(t, i);
      // Gather sparks at the striking palm; leave the chest and guard visible.
      if (k > 0.03)
        for (let j = 0; j < 34; j++) {
          const u = (j / 34 + t * 1.6) % 1,
            theta = j * 2.4 + t * 5,
            r = (1 - u) * 8;
          add(
            p.x + s * (2 + r * Math.cos(theta)),
            p.y - 3 + u * 2,
            p.z + 1 + r * Math.sin(theta),
            0.82 * k,
            0.6 * k,
            0.82 * k,
            i ? ice : sun,
          );
        }
    }
    const belly = V(m.x, 0, m.air)
      .add(actors[1].parts.body.position)
      .add(V(0, -9, 8).applyQuaternion(actors[1].parts.body.quaternion));
    const drawIn = ease(t, 3.39, 4.23);
    const cx = m.x - 38 + (belly.x - (m.x - 38)) * drawIn,
      cz = 40 + (belly.z - 40) * drawIn;
    const center = V(0, -3, 44);
    const end = V(RANGE - 43, -3, 40);
    const bellyFx = belly.clone().add(V(-1, -5, 0));

    const live = t < 4.65 ? 0 : 2;
    // The path is sampled at progressively earlier times down the spine. A
    // departing tail is no longer tied to the palm after its launch interval.
    function trajectory(which, time) {
      const u = sat(
        (time - LAUNCH[which]) / ((which === 0 ? 3.43 : CLASH) - LAUNCH[which]),
      );
      const dir = which === 1 ? -1 : 1;
      const start = releases[which].clone();
      if (which === 0 && time > 3.43) {
        const v = ease(time, 3.43, 4.25);
        return end
          .clone()
          .lerp(bellyFx, v)
          .add(V(0, -7 * sin(v * PI), -5 * sin(v * PI)));
      }
      const target = which === 0 ? end : center.clone().add(V(-dir * 13, 0, 0));
      const pos = start.lerp(target, which === 1 ? u * u * 0.58 + u * 0.42 : u);
      pos.z += sin(u * PI) * (which === 1 ? 16 : which === 0 ? 11 : 3);
      pos.y += sin(u * PI) * (which === 1 ? 6 : -4);
      return pos;
    }
    function flight(which, model, light) {
      const dir = which === 1 ? -1 : 1,
        dt = t - LAUNCH[which],
        absorbed = which === 0;
      const size =
        ease(dt, 0, 0.25) *
        (1 - (absorbed ? ease(t, 3.39, 4.25) : ease(t, CLASH, CLASH + 0.15)));
      model.visible = light.visible = size > 0.005;
      if (!model.visible) return;
      const pos = trajectory(which, t);
      model.position.copy(pos);
      model.rotation.set(
        0,
        0.09 * sin(t * 6) + 0.32 * (absorbed ? drawIn : 0),
        dir < 0 ? PI : 0,
        "ZYX",
      );
      model.scale.setScalar(size);
      spot(light, pos.x, pos.y - 9, pos.z, 55, 56, 0.33 * size);
      const path = [];
      const delay = absorbed
        ? 0.84 * (1 - 0.98 * drawIn)
        : which === 1
          ? 1.01
          : 0.69;
      for (let j = 0; j <= 68; j++) {
        const u = j / 68,
          lag = delay * u;
        const pull = absorbed ? ease(t - lag, 3.42, 4.25) : 0;
        const r =
          (1 - u * 0.88) *
          4.4 *
          ease(dt - lag, 0, 0.24) *
          (1 - pull) *
          (1 - ease(t, CLASH, CLASH + 0.38));
        if (r < 0.05) break;
        const p = trajectory(which, t - lag),
          a = u * 9.7 - t * 6;
        p.z += sin(a) * sin(PI * u) * 9 * (1 - pull);
        p.y += cos(a) * sin(PI * u) * 6;
        p.x -= dir * 4 * (1 - pull);
        path.push(p);
        if (j > 0) line(path[j - 1], p, r * 1.63, 0xff9c05, fx);
        for (let k = 0; k < 8; k++) {
          const th = (k * tau) / 8 + u * 8 + t * 2;
          const c = [sun, 0xffb900, 0xfff7a4, 0xff8705][k % 4];
          put(
            p.x,
            p.y + r * cos(th),
            p.z + r * sin(th),
            max(0.65, r * 0.51),
            r * 0.7,
            r * 0.7,
            c,
          );
        }
        if (j % 3 === 0)
          put(
            p.x - dir * r * 0.32,
            p.y,
            p.z + r * 1.24,
            r * 0.62,
            r * 0.47,
            r * 1.14,
            sun,
            0,
            0,
            -dir * 0.65,
          );
        for (let k = 0; k < 4; k++) {
          const phase = u * 8 - k * 1.57 + t * 4;
          add(
            p.x,
            p.y + cos(phase) * r * 1.84,
            p.z + sin(phase) * r * 1.8,
            2.4,
            0.56,
            0.53,
            which === 1 && k % 2 ? ice : gold,
          );
        }
      }
      // Drifting scales leave a narrow luminous wake behind the head.
      for (const [u, a, b, c] of dust) {
        const f = (u + dt * 0.92) % 1,
          idx = Math.floor(f * path.length);
        const p = path[idx];
        if (!p) continue;
        const d = (5 + b * 10) * size;
        add(
          p.x,
          p.y + d * cos(a * tau),
          p.z + d * sin(a * tau),
          (1 + c * 4) * size,
          0.47,
          0.42,
          which === 1 && b > 0.72 ? ice : sun,
        );
      }
    }
    flight(live, head, dragon);
    flight(1, mirror, rebound);
    const energy = core * (0.89 + 0.11 * cos(t * 12));
    const turn = ease(t, 5.77, 6.19);
    const focus = bellyFx
      .clone()
      .lerp(hands[1][1].clone().add(V(-1, -7, 1)), turn);
    spot(tail, focus.x, focus.y - 4, focus.z, 43, 43, 0.88 * energy);
    if (core > 0.01) {
      const radius = core * (6 + 2 * sin(t * 11));
      for (let k = 0; k < 3; k++) {
        for (let j = 0; j < 70; j++) {
          const u = j / 70,
            theta = t * 6.3 + (k * tau) / 3 + u * 5.9;
          const d = radius * (0.25 + u);
          const v = focus
            .clone()
            .add(V(d * cos(theta), -2 * sin(theta * 2), d * sin(theta)));
          const width = core * (1.25 - u * 0.74);
          put(v.x, v.y, v.z, width, width, width, k === 1 ? ice : sun);
        }
      }
      add(
        focus.x,
        focus.y - 2,
        focus.z,
        4 * energy,
        3 * energy,
        4 * energy,
        0xfff9e5,
      );
    }
    // The star disc travels down to the abdomen and contracts with the incoming dragon.
    spot(aura, cx, -12, cz, 58, 77, ring * 0.68);
    if (ring > 0.01) {
      const at = (r, a) =>
        V(
          cx + r * 0.69 * cos(a),
          -2 - 12 * drawIn + r * 0.72 * cos(a),
          cz + r * sin(a),
        );
      for (let j = 0; j < 5; j++) {
        const R = [26, 24.8, 20, 14, 9][j] * ring;
        for (let i = 0; i < 144; i++) {
          let b = (i * tau) / 144 + t * (j % 2 ? -1.3 : 1.6);
          if ((j === 2 && i % 12 > 6) || (j === 4 && i % 24 > 15)) continue;
          const point = at(R, b);
          line(
            point,
            at(R, b + 0.044),
            j === 0 ? 0.66 : 0.32,
            j % 2 ? mint : ice,
            j === 0 ? fx : shine,
          );
          if (j === 0 && i % 3 === 0)
            line(
              point,
              at(R - (i % 12 === 0 ? 2.7 : 1.1) * ring, b),
              0.46,
              mint,
            );
        }
      }
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7 - t * 1.7,
          r = 22 * ring;
        const P = at(r, a);
        line(P, at(r, a + (tau * 3) / 7), 0.46, ice);
        add(P.x, P.y, P.z, 1, 1, 7, mint);
        add(P.x, P.y, P.z, 5, 0.85, 0.75, mint);
        put(P.x, P.y, P.z, 2.2, 2.2, 2.2, 0xf3ffff, 0, 0.8);
      }
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 112; i++) {
          const u = i / 112,
            th = t * 4.7 + (j * tau) / 3 + u * 6.8,
            r = (4 + u * 27) * ring;
          const p = at(r, th);
          add(
            p.x + u * 7 * ring,
            p.y,
            p.z,
            1.15,
            0.92,
            1.14,
            j === 1 ? mint : 0x00adff,
          );
        }
    }
    const age = t - CLASH;
    const burst = ease(age, -0.02, 0.08) * (1 - ease(age, 0.09, 0.81));
    const exchange = t > 13 && t < 17;
    // The fighters keep their distance in the last exchange. Each burst travels
    // across the intervening space, then stops at the other guard.
    let px = 0;
    if (exchange) {
      for (const [from, release, contact, z] of [
        [0, 13.84, 14.04, 40],
        [0, 14.47, 14.69, 34],
        [1, 15.04, 15.23, 41],
        [1, 15.34, 15.51, 35],
        [0, 16.05, 16.27, 39],
        [1, 16.05, 16.27, 39],
      ]) {
        if (t < release || t > contact + 0.34) continue;
        const side = from ? -1 : 1,
          dest = contact === 16.27 ? 0 : from ? q.x + 20 : m.x - 20;
        if (t >= contact) px = dest;
        const u = sat((t - release) / (contact - release));
        const origin = hands[from][1],
          fade = 1 - ease(t, contact, contact + 0.12);
        if (fade < 0.01) continue;
        for (let j = 0; j < 38; j++) {
          const a = j / 37 - 0.5,
            bow = 1 - 4 * a * a;
          const x = origin.x + (dest - origin.x) * u - side * (1 - bow) * 8 * u;
          const y = -6 + 5 * bow;
          const h = z + a * 29 * (0.4 + 0.6 * u);
          const color = from ? ice : gold;
          put(
            x,
            y,
            h,
            (0.47 + 1.04 * bow) * fade,
            1.2,
            0.96,
            from ? mint : sun,
          );
          add(x - side * 3, y, h, 0.8 * fade, 0.58, 0.77, color);
          if (j % 3 === 0) {
            const len = 2 + 11 * bow * (0.5 + 0.5 * cos(j * 2 + t * 13));
            add(
              x - side * (6 + len * 0.55),
              y,
              h,
              len * fade,
              0.64,
              0.44,
              color,
            );
          }
        }
      }
    }
    spot(
      blast,
      px,
      -17,
      exchange ? 39 : 44,
      exchange ? 80 : 168,
      exchange ? 76 : 145,
      exchange ? impact : burst * 1.55,
    );
    spot(floorFlash, 0, 0, 0.2, 228, 180, burst * 0.95);
    if (age >= 0 && age < 1.33) {
      // The hot centre breaks into amber, white and blue fragments.
      for (const [a, b, c, d] of dust) {
        const theta = tau * a;
        const r = (1 - Math.exp(-age * 4)) * (20 + 57 * b);
        const scale = (1.4 + 3.6 * d) * pow(1 - age / 1.33, 2);
        const z = 44 + r * sin(theta) + age * (18 - 17 * age);
        if (z > 1)
          put(
            r * cos(theta),
            r * (c - 0.5),
            z,
            scale,
            scale,
            scale * (1 + d),
            d > 0.86 ? ice : c > 0.5 ? 0xff8015 : sun,
            theta,
            age * 5,
            theta * 2,
          );
      }
      const shock = 1 - pow(1 - age / 1.33, 3);
      for (let i = 0; i < 312; i++) {
        const a = (tau * i) / 312,
          R = shock * 147,
          w = 1.9 * (1 - age / 1.33);
        add(
          R * cos(a),
          R * sin(a),
          1 + 3 * sin(i * 5) * w,
          (tau * R) / 300,
          0.62,
          w,
          i % 4 ? sun : ice,
          a + PI / 2,
        );
        add(
          0.68 * R * cos(a),
          -6,
          44 + 0.68 * R * sin(a),
          w,
          1,
          w,
          i % 2 ? gold : mint,
        );
      }
    }
    if ((age >= 0 && age < 2.3) || (exchange && impact > 0.03))
      for (const [a, b, c, d] of dust) {
        const theta = tau * a,
          life = exchange ? impact : sat(1 - age / (0.48 + 1.78 * d));
        if (life < 0.02) continue;
        const r = exchange
          ? 38 * b
          : (1 + age * (93 + 94 * b)) * Math.sqrt(1 - c * c);
        const x = px + r * cos(theta),
          z =
            (exchange ? 39 : 44) +
            r * sin(theta) -
            (exchange ? 0 : age * age * 30);
        if (z < 0.3) continue;
        add(
          x,
          (d - 0.5) * (exchange ? 18 : r * 0.7),
          z,
          (3 + 14 * c) * life,
          1.3 * life,
          1.23 * life,
          b > 0.69 ? mint : sun,
          0,
          0,
          -theta,
        );
      }
    // Eighteen smaller dragons erupt, then bank through three separate orbits.
    for (let i = 0; i < swarm.length; i++) {
      const f = swarm[i],
        elapsed = age - 0.08 - i * 0.022;
      const size =
        (0.34 + 0.059 * (i % 3)) *
        ease(elapsed, 0, 0.58) *
        (1 - ease(age, 3.65 + i * 0.037, 4.34 + i * 0.037));
      f.visible = size > 0.01;
      if (!f.visible) continue;
      const lane = i % 3,
        turn = lane === 1 ? -1 : 1;
      function orbit(v) {
        const a =
          (tau * Math.floor(i / 3)) / 6 +
          lane * 0.94 +
          turn * v * (1.27 + 0.17 * lane);
        const reach = 1 - pow(1 - sat(v / 1.43), 3);
        const radius = 104 + lane * 28;
        return V(
          radius * cos(a) * reach,
          (48 * sin(a) - 6) * reach,
          44 +
            (43 + lane * 14 + 10 * sin(a * 2 + lane)) * reach +
            6 * sin(5 * v + i) * reach,
        );
      }
      const pos = orbit(elapsed),
        d = orbit(elapsed + 0.03)
          .sub(pos)
          .normalize();
      f.position.copy(pos);
      f.scale.setScalar(size);
      f.rotation.set(0, -Math.asin(d.z), Math.atan2(d.y, d.x), "ZYX");
      let prev = pos;
      for (let j = 1; j <= 28; j++) {
        const u = j / 28,
          lag = u * 0.26;
        if (lag >= elapsed) break;
        const v = orbit(elapsed - lag),
          w = size * (1 - u * 0.82);
        v.z += 4.8 * sin(9 * u - t * 9 + i) * sin(u * PI);
        line(prev, v, w * 7.8, j % 3 ? gold : sun, fx);
        add(v.x, v.y, v.z + w * 3, 1.7, 0.98, 0.92, i % 4 ? sun : ice);
        prev = v;
      }
    }
    fx.upload();
    shine.upload();
  };
}
