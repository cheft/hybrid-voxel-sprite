import * as T from "three/webgpu";
import { cubes, halo, random, tau } from "./world.js";
import { V } from "./actor.js";
const { min, max, sin, cos, PI, pow, abs, round } = Math;
const sat = (x) => min(1, max(0, x));
function ease(t, a, b) {
  const u = sat((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
export function score(t) {
  const s = (a, b) => ease(t, a, b),
    p = (a, b, c, d) => s(a, b) - s(c, d);
  const qhit = p(3.36, 3.54, 3.7, 4.25) + p(6.51, 6.66, 6.82, 7.22);
  const mhit = p(5.66, 5.8, 5.94, 6.32) + p(9.52, 9.75, 10.04, 10.68);
  const close = p(4.26, 5.04, 7.48, 8.45),
    leap = p(8.46, 8.94, 9.06, 9.81);
  const q = {
    x: -68 + 41 * close + 15 * leap - 13 * qhit + 7 * p(5.39, 5.7, 5.91, 6.26),
    air: leap * 22,
    strike:
      p(0.75, 1.09, 2.43, 2.96) +
      p(4.8, 5.06, 5.12, 5.33) +
      p(5.49, 5.71, 5.82, 6.24) +
      p(7.02, 7.3, 7.36, 7.66) +
      p(8.94, 9.18, 9.75, 10.36),
    curl:
      p(0.06, 0.61, 0.77, 1.08) +
      p(5.18, 5.39, 5.47, 5.7) +
      p(8.23, 8.75, 8.94, 9.18),
    guard: p(2.82, 3.31, 3.56, 4.1) + p(6, 6.23, 6.3, 6.61),
    hurt: qhit,
    advance: p(4.25, 4.56, 4.83, 5.12) + p(7.5, 7.86, 8.03, 8.44),
  };
  const m = {
    x: 68 - 40 * close + 14 * mhit - 8 * p(6.21, 6.49, 6.8, 7.12),
    air: 16 * p(7.53, 7.93, 8, 8.43),
    strike:
      0.35 * p(1.18, 1.6, 2.38, 2.7) +
      p(2.68, 2.97, 3.36, 3.9) +
      p(5.99, 6.27, 6.36, 6.52) +
      p(6.36, 6.55, 6.69, 7.16) +
      0.5 * p(7.04, 7.28, 7.36, 7.5),
    curl:
      p(2.24, 2.62, 2.67, 2.95) +
      p(5.79, 6.05, 6.11, 6.24) +
      0.52 * p(8.28, 8.86, 9.11, 9.43),
    guard:
      p(0.74, 1.14, 2.34, 2.61) +
      p(4.7, 5.03, 5.64, 5.82) +
      p(8.92, 9.36, 9.53, 9.81),
    hurt: mhit,
    advance: q.advance,
  };
  const hits = [2.31, 3.42, 5.04, 5.69, 6.23, 6.51, 7.27, 9.58];
  const impact = hits.reduce(
    (x, v) => x + p(v, v + 0.04, v + 0.05, v + 0.32),
    0,
  );
  return {
    q,
    m,
    close,
    impact,
    hits,
    dragon: p(0.74, 1.18, 2.52, 2.84) + p(8.94, 9.14, 9.63, 9.9),
    fly: s(0.94, 1.99) - s(2.38, 2.84) + s(9, 9.59) - s(9.72, 10.05),
    ring: p(0.78, 1.6, 2.78, 3.64) + p(8.98, 9.45, 9.62, 10),
    ret: p(2.4, 2.83, 3.44, 3.65),
    rt: s(2.74, 3.45),
    charge: p(0.05, 0.55, 2.36, 2.8) + p(8.16, 8.91, 9.6, 10.1),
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
export function effects(scene) {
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
  scene.add(head, fx, shine);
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
  const dragon = glow(0xff7600),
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
  const rng = random(76),
    dust = Array.from({ length: 200 }, () => [rng(), rng(), rng(), rng()]);
  return (t, state, hands, actors) => {
    fx.count = shine.count = 0;
    const {
      q,
      m,
      fly,
      ring,
      ret,
      rt,
      impact,
      charge,
      dragon: D,
      close,
    } = state;
    for (let i = 0; i < 2; i++) {
      const a = i ? m : q,
        s = i ? -1 : 1,
        k = i ? ring : charge,
        p = hands[i][0];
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
      if (k > 0.03)
        for (let j = 0; j < 75; j++) {
          let u = j / 75,
            b = t * 8 + u * 8,
            r = (1 - u) * 8 + 2;
          const v = hands[i][1].clone().lerp(p, u);
          v.x += s * 4;
          add(
            v.x + r * sin(b) * 0.6,
            v.y + r * cos(b),
            v.z + r * sin(b),
            0.8 * k,
            0.8 * k,
            0.85 * k,
            i ? ice : sun,
          );
        }
    }
    const origin = hands[0][0],
      x = origin.x + fly * (t > 8 ? 80 : 39),
      z = origin.z + (t > 8 ? -9 : 7) * fly + 2 * sin(t * 5);
    head.visible = D > 0.01;
    spot(dragon, x, -11, z, 49, 47, 0.28 * D);
    spot(tail, origin.x + 6, -8, origin.z + 9, 53, 44, 0.48 * D);
    if (head.visible) {
      head.position.set(x, -3, z);
      head.rotation.y = -0.085 + 0.09 * sin(t * 6);
      head.scale.setScalar(D * 1.02);
      for (let i = 0; i < 96; i++) {
        const u = i / 96,
          b = u * 8 - t * 4;
        const xx = x - 3 - u * (x - origin.x + 9),
          zz = z + (origin.z - z) * u + sin(u * 8) * 10 * D + 3 * sin(b) * u;
        const y = -2 + sin(u * tau) * 5,
          R = (1 - u * 0.88) * (5 + 0.36 * sin(i)) * D;
        if (i % 2 === 0) put(xx, y, zz, R * 0.82, R * 1.75, R * 1.7, gold);
        for (let j = 0; j < 10; j++) {
          let th = (j * tau) / 10 + i * 0.12 + t * 4;
          put(
            xx,
            y + R * cos(th),
            zz + R * sin(th),
            R * 0.52 + 0.3,
            R * 0.59,
            R * 0.59,
            [sun, 0xff7a00, 0xffb700, 0xfffd91, 0xffbe00][j % 5],
          );
        }
        if (i % 4 === 0)
          put(xx - 1, y, zz + R, R * 0.5, R * 0.34, R * 1.3, sun, 0, 0, -0.6);
      }
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 57; i++) {
          const u = i / 57,
            th = t * 3 + j * 2.4 + u * 6;
          const R = sin(u * PI) * (9 + j * 1.06) * D;
          add(
            x - 5 - u * (x - origin.x - 5),
            R * cos(th),
            z + (origin.z - z) * u + R * sin(th),
            1.2,
            0.55,
            0.4,
            j % 3 ? gold : sun,
            0,
            0,
            0.5 * cos(th),
          );
        }
    }
    // Seven moving stars on a pitched celestial disc. The reflected core travels back along a second arc.
    const cx = m.x - 37 + 11 * m.curl,
      cz = 40 + 3 * m.curl;
    spot(aura, cx, -12, cz, 58, 77, ring * 0.68);
    if (ring > 0.01) {
      const at = (r, a) =>
        V(cx + r * 0.69 * cos(a), -2 + r * 0.72 * cos(a), cz + r * sin(a));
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
            p.x + u * 7,
            p.y,
            p.z,
            1.15,
            0.92,
            1.14,
            j === 1 ? mint : 0x00adff,
          );
        }
    }
    const rx = cx + (q.x + 21 - cx) * rt,
      rz = 40 - 9 * sin(PI * rt);
    spot(rebound, rx, -13, rz, 59, 51, 0.94 * ret);
    if (ret > 0.01)
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 65; i++) {
          let u = i / 65,
            b = t * 7 + (j * tau) / 8 + u * 5,
            r = sin(u * 3.5) * 10 * ret;
          add(
            rx + u * 33,
            r * cos(b),
            rz + r * sin(b),
            2.1,
            1.1,
            1.1,
            j % 3 ? ice : sun,
          );
        }
    const px =
      t < 3
        ? cx - 13
        : t < 4
          ? rx
          : t > 8
            ? m.x - 22
            : t < 6
              ? m.x - 12
              : t < 7
                ? q.x + 12
                : 0;
    spot(blast, px, -16, 39, 87, 85, impact * 1.12);
    for (const [a, b, c, d] of dust) {
      const u = (b + t * 1.43) % 1,
        angle = tau * a,
        burst = impact > 0.03;
      const side = a > 0.5;
      const amp = burst ? impact : side ? ring : charge;
      const r = (burst ? 38 : 21) * u,
        ox = burst ? px : side ? cx : x - 15;
      if (amp > 0.05)
        add(
          ox + cos(angle) * r * (burst ? 1.4 : 1),
          d * 22 - 14,
          (burst ? 39 : side ? cz : z) + sin(angle) * r * (burst ? 1 : 1.5),
          (0.6 + c * c * (burst ? 14 : 4)) * amp,
          0.55,
          0.63,
          burst ? sun : side ? ice : gold,
          0,
          0,
          -angle,
        );
    }
    fx.upload();
    shine.upload();
  };
}
