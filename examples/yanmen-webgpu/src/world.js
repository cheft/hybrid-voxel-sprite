import * as T from "three/webgpu";
import { V } from "./actor.js";
const { PI, sin, cos, floor, abs, sqrt } = Math;
export const tau = PI * 2;
export function random(seed = 134) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export function cubes(n, flat = false, extra = {}) {
  const g = new T.BoxGeometry(),
    c = [];
  for (let i = 0; i < 24; i++) {
    const f = flat ? 1 : [0.77, 0.6, 0.5, 0.93, 1.1, 0.38][floor(i / 4)];
    c.push(f, f, f);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  const mesh = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, ...extra }),
    n,
  );
  mesh.setColorAt(0, new T.Color());
  mesh.count = 0;
  mesh.frustumCulled = false;
  const obj = new T.Object3D(),
    col = new T.Color();
  mesh.put = (x, y, z, w, d, h, color, r = 0, tilt = 0, lean = 0, f = 1) => {
    obj.position.set(x, y, z);
    obj.scale.set(w, d, h);
    obj.rotation.set(tilt, lean, r, "ZXY");
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count, obj.matrix);
    mesh.setColorAt(mesh.count++, col.set(color).multiplyScalar(f));
  };
  mesh.upload = () => {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  return mesh;
}
let soft;
export function halo(
  scene,
  color,
  opacity = 1,
  ground = false,
  normal = false,
) {
  if (!soft) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const g = canvas.getContext("2d"),
      r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [n, a] of [
      [0, 1],
      [0.12, 0.85],
      [0.35, 0.45],
      [0.64, 0.14],
      [1, 0],
    ])
      r.addColorStop(n, "rgba(255,255,255," + a + ")");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    soft = new T.CanvasTexture(canvas);
    soft.generateMipmaps = false;
    soft.minFilter = T.LinearFilter;
  }
  const opts = {
    color,
    map: soft,
    opacity,
    depthWrite: false,
    transparent: true,
    blending: normal ? T.NormalBlending : T.AdditiveBlending,
  };
  const ob = ground
    ? new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(opts))
    : new T.Sprite(new T.SpriteMaterial(opts));
  ob.renderOrder = ground ? 1 : 3;
  scene.add(ob);
  return ob;
}
export function world(scene) {
  const r = random(),
    pick = (a) => a[floor(r() * a.length)],
    vec = new T.Color();
  const land = cubes(48000),
    box = land.put,
    air = cubes(15000, true),
    sky = air.put;
  scene.add(air, land);
  // Sky and a stepped disk beyond the last ridge.
  const gradient = document.createElement("canvas");
  gradient.width = 4;
  gradient.height = 512;
  const g = gradient.getContext("2d"),
    grad = g.createLinearGradient(0, 0, 0, 512);
  for (const [n, c] of [
    [0, "#7c6384"],
    [0.12, "#df8680"],
    [0.28, "#ffbc79"],
    [0.4, "#ffe7a8"],
    [0.7, "#ffd1a0"],
    [1, "#bb7680"],
  ])
    grad.addColorStop(n, c);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 512);
  const bg = new T.CanvasTexture(gradient);
  bg.generateMipmaps = false;
  bg.minFilter = T.LinearFilter;
  bg.colorSpace = T.SRGBColorSpace;
  scene.background = bg;
  for (let i = -27; i <= 27; i++)
    sky(-26, 1090, 36 + 2 * i, 4 * sqrt(28 * 28 - i * i), 3, 2.1, 0xfff6ca);
  const sun = halo(scene, 0xff9435, 0.8);
  sun.position.set(-26, 1088, 36);
  sun.scale.setScalar(460);
  for (let i = 0; i < 68; i++) {
    let x = r() * 1300 - 650,
      z = 126 - r() * 165;
    for (let j = 0; j < 5; j++)
      sky(
        x + r() * 110,
        990 + r() * 5,
        z + r() * 11,
        15 + r() * 135,
        1,
        1 + r() * 6,
        pick([0xffcb90, 0xffdc98, 0xf8a574, 0xee9071]),
      );
  }
  function ridge(y, base, h, w, c, light, index) {
    for (let x = -1.14 * w; x <= 1.14 * w; x += w / 160) {
      const u = x / w;
      const f =
        abs(
          sin(10 * u + index * 3) +
            0.46 * cos(23 * u + index * 5) +
            0.27 * sin(49 * u + index),
        ) * 0.46;
      let top =
        base +
        h * (f + 0.45 * abs(u) + 0.09 * r()) -
        h * 0.34 * Math.exp(-u * u * 16);
      const depth = y - r() * 22,
        step = w / 160;
      for (let j = 0; j < 6; j++) {
        const col = vec
          .set(c)
          .lerp(new T.Color(light), j * 0.12)
          .multiplyScalar(0.91 + 0.14 * r());
        sky(
          x,
          depth - j * 2,
          top - j * h * 0.19 - h * 0.1,
          step * 1.35,
          14,
          h * 0.23,
          col,
        );
      }
      if (index === 2 && r() > 0.6) pine(x, depth, top, r() * 9 + 3, c);
    }
  }
  function pine(x, y, z, h, c) {
    sky(x, y, z + h * 0.35, h * 0.08, h * 0.1, h, c);
    for (let i = 0; i < 6; i++)
      sky(
        x + (r() - 0.5) * h * 0.2,
        y,
        z + h * (0.32 + i * 0.14),
        h * (0.72 - 0.11 * i),
        h * 0.21,
        h * 0.17,
        c,
      );
  }
  ridge(810, -43, 130, 515, 0xc87a71, 0xffcb99, 0);
  ridge(550, -32, 109, 400, 0x965d68, 0xffba89, 1);
  ridge(340, -18, 84, 310, 0x483855, 0xe5967e, 2);
  function pagoda(x, y, z, S, levels) {
    const block = (a, b, c, w, d, h, col) =>
      box(x + a * S, y + b * S, z + c * S, w * S, d * S, h * S, col);
    const brown = 0x592c34,
      roof = 0x30263a;
    block(0, 0, -4, 34, 32, 12, 0x5b4248);
    for (let i = 0; i < levels; i++) {
      const k = i * 11,
        w = 14 - i * 1.45;
      block(0, 0, k + 5, w * 1.65, w * 1.65, 11, brown);
      for (let j = -2; j <= 2; j++) {
        block(j * w * 0.32, -w * 0.85, k + 5, w * 0.18, 1.2, 6, 0xffb551);
        block(j * w * 0.32, -w * 0.94, k + 5, 0.44, 1.2, 6, 0xa7372e);
      }
      block(0, 0, k + 1, w * 2.25, w * 2.25, 1.8, 0x9b4535);
      for (let j = 0; j < 5; j++) {
        const u = w + 7 - j * 2.1;
        block(
          0,
          0,
          k + 9 + j * 0.94,
          u * 2,
          u * 2,
          1.45,
          j === 0 ? 0xa65c3f : roof,
        );
      }
      for (let a of [-1, 1])
        for (let b of [-1, 1])
          for (let j = 0; j < 5; j++)
            block(
              a * (w + 4 + j),
              b * (w + 4 + j),
              k + 10 + j * j * 0.25,
              5 - j * 0.7,
              5 - j * 0.7,
              2,
              roof,
            );
    }
    for (let i = 0; i < 9; i++)
      block(0, 0, levels * 11 + i + 2, 12 - i * 1.25, 12 - i * 1.25, 1, roof);
    block(0, 0, levels * 11 + 14, 0.9, 0.9, 13, brown);
    block(0, 0, levels * 11 + 18, 2.5, 2.5, 3, 0xf9ac54);
  }
  for (const [x, y, z, S] of [
    [79, 212, 25, 0.96],
    [-158, 255, 15, 0.67],
  ]) {
    for (let i = -44; i < 44; i += 3) {
      const h = z - abs(i) * 0.51 + 8 * r();
      box(
        x + i,
        y + 5 + r() * 13,
        h - 44,
        7,
        48,
        88,
        pick([0x453747, 0x65414a, 0x503243]),
      );
      if (abs(i) > 16 && r() > 0.4)
        pine(x + i, y - 14, h, 9 + r() * 21, 0x382c3d);
    }
    pagoda(x, y, z, S, 5);
  }
  // Paving, alternating seams, chipped edges and the polished brass inset.
  box(0, -80, -3.5, 660, 445, 6, 0x291928);
  for (let j = -17; j < 8; j++)
    for (let i = -13; i < 14; i++) {
      const x = i * 26 + (j % 2) * 13,
        y = j * 16;
      const col = vec
        .set(0x493446)
        .lerp(
          new T.Color(0xbd886f),
          Math.max(0, Math.min(0.87, (y + 76) / 200)) *
            (0.98 - (0.39 * abs(x)) / 185),
        )
        .multiplyScalar(0.84 + r() * 0.22);
      box(x, y, -1.05, 25.7, 15.76, 2, col);
      box(x, y - 7.76, -0.08, 25.5, 0.25, 0.1, col, 0, 0, 0, 1.6);
      for (let l = 0; l < 6; l++)
        box(
          x - 10 + 20 * r(),
          y - 7 + 14 * r(),
          -0.038,
          1 + 4 * r(),
          0.2 + r() * 1.1,
          0.03,
          col,
          0,
          0,
          0,
          0.73 + 0.54 * r(),
        );
    }
  for (const radius of [84, 86, 94]) {
    for (let i = 0; i < 224; i++) {
      const th = (i * tau) / 224;
      box(
        radius * cos(th),
        radius * sin(th),
        0.002,
        radius === 86 ? 1.1 : 0.39,
        2.6,
        0.06,
        0xd7a368,
        th,
      );
      if (i % 28 < 6 && radius === 94)
        box(90 * cos(th), 90 * sin(th), 0.01, 3, 1, 0.06, 0xc69058, th);
    }
  }
  // Balustrade, bands of grass and carved lanterns.
  const stone = 0x6b4850,
    cap = 0xd49369;
  for (let a of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      const x = a * (34 + j * 21);
      box(x, 89, 6, 5.5, 6, 13, stone);
      box(x, 89, 12, 7, 7, 2, cap);
      box(x, 89, 14, 4, 4, 3, stone);
      box(x + 10 * a, 89, 7, 19, 4, 2.5, stone);
      box(x + 10 * a, 89, 2, 19, 5, 3, stone);
      box(x + 10 * a, 89, 8.5, 19, 4, 0.7, cap);
    }
    for (let i = 0; i < 990; i++) {
      const x = a * (20 + r() * 285),
        y = 72 + r() * 30,
        h = 1 + r() * 7 + abs(x) * 0.03;
      box(
        x,
        y,
        h * 0.46,
        0.6,
        0.56,
        h,
        pick([0x913725, 0xc26931, 0xea9831, 0xffd774, 0x944127]),
        0,
        0,
        0.4,
      );
      if (r() > 0.78) box(x + h * 0.28, y, h, 1, 1, 2, 0xffdf95);
    }
    for (let [x, y] of [
      [108, 24],
      [57, 78],
      [156, 47],
    ]) {
      x *= a;
      for (const [z, w, h, c] of [
        [1.5, 11, 3, stone],
        [4, 8, 2, cap],
        [9, 5, 9, stone],
        [14, 11, 2, stone],
        [16, 9, 2, cap],
        [20, 7, 7, 0xffab34],
        [24, 14, 2, 0x302635],
        [26, 11, 2, stone],
        [28, 8, 2, stone],
        [30, 4, 3, 0x513238],
        [33, 2, 3, cap],
      ])
        box(x, y, z, w, w, h, c);
      for (let l of [-1, 1]) box(x + l * 3, y - 3, 20, 1, 1, 8, 0x522d2b);
      const light = halo(scene, 0xff7624, 0.8);
      light.position.set(x, y - 6, 20);
      light.scale.setScalar(33);
    }
  }
  const reds = [0x75142a, 0x9c1b22, 0xc52a18, 0xe54510, 0xff7418, 0xffaf31];
  function maple(x, y, s, a) {
    function branch(px, pz, ex, ez, w) {
      const n = Math.ceil(Math.hypot(ex - px, ez - pz) * 0.7);
      for (let i = 0; i <= n; i++) {
        const d = i / n,
          t = w * s * (1 - 0.55 * d);
        box(
          x + a * s * (px + (ex - px) * d),
          y,
          s * (pz + (ez - pz) * d),
          t,
          t,
          t,
          0x321e2a,
        );
      }
    }
    branch(0, -4, 6, 29, 13);
    branch(6, 29, -1, 49, 10);
    branch(-1, 49, 13, 72, 8);
    for (const [u, v, e, f] of [
      [2, 38, 27, 57],
      [25, 56, 53, 61],
      [32, 58, 43, 70],
      [6, 23, 26, 37],
      [25, 36, 42, 41],
      [6, 60, -26, 74],
      [11, 68, 37, 82],
      [27, 56, 18, 73],
      [0, 45, -15, 53],
    ]) {
      branch(u, v, e, f, 4);
      for (let i = 0; i < 24; i++) {
        const cx = e + (r() - 0.5) * 32,
          cz = f + r() * 13 - 3,
          cy = y + (r() - 0.5) * 23;
        for (let j = 0; j < 16; j++) {
          const dz = r() * 8 - 4;
          const shade = Math.min(
            5,
            Math.max(0, floor(2.5 + dz * 0.4 + (r() - 0.5) * 3)),
          );
          box(
            x + a * s * (cx + r() * 10 - 5),
            cy + r() * 9,
            s * (cz + dz),
            s * (1 + r() * 6),
            s * (2 + r() * 6),
            s * (1 + r() * 3),
            reds[shade],
          );
        }
      }
    }
  }
  maple(-161, 55, 1.25, 1);
  maple(165, 62, 1.2, -1);
  maple(-102, 111, 0.57, 1);
  maple(120, 119, 0.51, -1);
  // Reveal another layer of trees and mountain temples in the pullback.
  for (const side of [-1, 1]) {
    maple(248 * side, 72, 1.05, -side);
    pagoda(249 * side, 181, 14, 1.24, 4);
    box(249 * side, 181, -2, 52, 50, 35, 0x443040);
    for (let i = 0; i < 46; i++)
      pine(side * (186 + i * 3), 153 + 10 * r(), -8, 25 + 30 * r(), 0x45263a);
  }
  // Foreground maple boughs frame the terrace when the camera pulls out.
  for (const side of [-1, 1])
    for (let i = 0; i < 130; i++) {
      const y = -148 - r() * 100,
        x = side * ((310 + y) * 0.37 + r() * 52);
      for (let j = 0; j < 6; j++)
        box(
          x + r() * 12,
          y + r() * 14,
          r() * 10 + 1,
          1 + r() * 5,
          2 + r() * 6,
          2 + r() * 3,
          pick(reds),
        );
    }
  for (let i = 0; i < 850; i++) {
    const a = r() * tau,
      d = 30 + r() * 119,
      x = d * cos(a),
      y = d * sin(a);
    if (abs(x) < 80 && abs(y) < 43 && r() < 0.85) continue;
    box(x, y, 0.22, 0.6 + r() * 1.6, 0.6 + r() * 0.8, 0.26, pick(reds), a);
  }
  console.log("Scenery blocks", land.count, air.count);
  const leaves = cubes(158, true);
  scene.add(leaves);
  const falling = Array.from({ length: 130 }, () => [
    r() * 370,
    r() * 165 - 50,
    r() * 120,
    r() * 6,
    r() * 0.95 + 0.55,
    pick(reds),
  ]);
  const birds = cubes(120, true);
  scene.add(birds);
  // Lower the backdrop exposure after the flash, leaving the emissive flock bright.
  const dusk = new T.Color().setRGB(0.37, 0.42, 0.61);
  const white = new T.Color(0xffffff);
  return (t, panorama = 0) => {
    const fade = panorama * panorama;
    air.material.color.copy(white).lerp(dusk, fade);
    land.material.color.copy(white).lerp(dusk, fade * 0.67);
    scene.backgroundIntensity = 1 - 0.63 * fade;
    sun.material.opacity = 0.8 - 0.58 * fade;
    leaves.count = birds.count = 0;
    for (const [x, y, z, phase, s, c] of falling) {
      const a = phase + (t * tau) / 3;
      leaves.put(
        ((x + (t * 370) / 18) % 370) - 185,
        y + 6 * sin(a),
        ((z + 120 - (t * 120) / 18) % 120) + 2 + 1.3 * sin(a),
        s * 1.9,
        s,
        0.4,
        c,
        a,
        a * 0.5,
        cos(a),
      );
    }
    for (let i = 0; i < 8; i++) {
      const x = 56 + sin(i * 23) * 41 + sin((t * tau) / 18) * 21,
        z = 39 + cos(i * 3.7) * 11 + sin((t * tau) / 3 + i) * 3;
      for (const l of [-1, 1])
        for (let j = 0; j < 5; j++)
          birds.put(
            x + l * j * 1.25,
            640,
            z + sin(j * 0.6) * 3 + j * sin(((tau * 15) / 18) * t + i) * 0.64,
            1.7,
            2,
            1.55 - j * 0.16,
            0x643542,
          );
    }
    leaves.upload();
    birds.upload();
  };
}
