import * as T from "three/webgpu";
import {
  Fn,
  vec4,
  vec3,
  ivec2,
  float,
  uniform,
  textureLoad,
  positionLocal,
  modelWorldMatrixInverse,
  modelWorldMatrix,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  normalize,
  abs,
  max,
  min,
  sign,
  If,
  Loop,
  Break,
  Discard,
  floor,
  depth,
  dot,
  clamp,
  mix,
  step,
  pow,
  transpose,
  mat3,
} from "three/tsl";
import rigs from "./rigs.json";
export const V = (...args) => new T.Vector3(...args);
const { sin, cos, PI } = Math;
async function unpack(str, size) {
  const stream = new Blob([Uint8Array.from(atob(str), (x) => x.charCodeAt(0))])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const tex = new T.DataTexture(
    new Uint8Array(await new Response(stream).arrayBuffer()),
    size[0],
    size[1] * size[2],
  );
  tex.needsUpdate = true;
  return tex;
}
// Back-facing local proxy, exact cell traversal. Both shader languages come from this one graph.
function volume(p, albedo, ao, slot, gl, side) {
  const geo = new T.BoxGeometry(...p.size).translate(
    ...p.size.map((s, i) => s / 2 - p.pivot[i]),
  );
  const m = new T.MeshBasicNodeMaterial({ side: T.BackSide });
  // Intersect each trouser volume with the half-space below the sash.
  // Express the hip plane in part coordinates so it follows the turning torso.
  const hem = /^(thigh|leg)/.test(p.name) ? uniform(new T.Vector4()) : null;
  const extent = uniform(V(...p.size)),
    pivot = uniform(V(...p.pivot)),
    id = uniform(slot),
    inward = uniform(side);
  m.fragmentNode = Fn(() => {
    const ro = modelWorldMatrixInverse
      .mul(vec4(cameraPosition, 1))
      .xyz.add(pivot)
      .toVar();
    const dir = normalize(positionLocal.add(pivot).sub(ro)).add(1e-7).toVar();
    const inv = float(1).div(dir).toVar(),
      a = ro.negate().mul(inv),
      b = extent.sub(ro).mul(inv);
    const entry = min(a, b),
      exit = max(a, b);
    const t = max(0, max(entry.x, max(entry.y, entry.z)))
      .add(0.0001)
      .toVar();
    const end = min(exit.x, min(exit.y, exit.z)).toVar();
    if (hem) {
      const side = dot(hem.xyz, dir),
        offset = dot(hem, vec4(ro.sub(pivot), 1));
      const cross = offset.negate().div(side);
      If(side.lessThan(-1e-6), () => {
        t.assign(max(t, cross.add(0.0001)));
      })
        .ElseIf(side.greaterThan(1e-6), () => {
          end.assign(min(end, cross));
        })
        .ElseIf(offset.greaterThan(0), () => {
          Discard();
        });
      If(t.greaterThan(end), () => {
        Discard();
      });
    }
    const cell = floor(ro.add(dir.mul(t))).toVar(),
      d = sign(dir).toVar();
    const wall = cell.add(max(d, 0)).sub(ro).mul(inv).toVar();
    const color = vec4(0).toVar(),
      face = vec3(0).toVar();
    Loop(96, () => {
      If(t.greaterThan(end), () => {
        Break();
      });
      color.assign(
        textureLoad(albedo, ivec2(cell.x, cell.y.add(cell.z.mul(extent.y)))),
      );
      If(color.a.greaterThan(0.5), () => {
        Break();
      });
      t.assign(min(wall.x, min(wall.y, wall.z)));
      const mask = step(wall, vec3(t)).toVar();
      cell.addAssign(mask.mul(d));
      wall.addAssign(mask.mul(abs(inv)));
      face.assign(mask.mul(d).negate());
    });
    If(color.a.lessThan(0.5), () => {
      Discard();
    });
    const hit = ro.add(dir.mul(t)).sub(pivot);
    const clip = cameraProjectionMatrix
      .mul(cameraViewMatrix)
      .mul(modelWorldMatrix)
      .mul(vec4(hit, 1));
    let z = clip.z.div(clip.w);
    if (gl) z = z.mul(0.5).add(0.5);
    depth.assign(floor(z.mul(524287)).mul(32).add(id).div(16777215));
    const data = textureLoad(
      ao,
      ivec2(cell.x, cell.y.add(cell.z.mul(extent.y))),
    ).toVar();
    const n = normalize(
      transpose(mat3(modelWorldMatrixInverse)).mul(
        data.xyz.mul(2).sub(1).add(face.mul(0.52)),
      ),
    ).toVar();
    const key = normalize(vec3(inward.mul(0.68), -0.55, 0.91));
    const l = dot(n, key),
      rim = max(0, dot(n, normalize(vec3(inward.mul(0.55), 0.82, 0.55))));
    const base = pow(color.rgb, vec3(2.2)).mul(data.a.mul(0.52).add(0.48));
    const shadow = float(1).toVar();
    const stepDir = normalize(mat3(modelWorldMatrixInverse).mul(key));
    Loop(8, ({ i }) => {
      const p = floor(
        hit.add(pivot).add(stepDir.mul(float(i).add(1.24))),
      ).toVar();
      If(
        min(min(p.x, p.y), p.z)
          .lessThan(0)
          .or(
            max(
              max(p.x.div(extent.x), p.y.div(extent.y)),
              p.z.div(extent.z),
            ).greaterThanEqual(1),
          ),
        () => {
          Break();
        },
      );
      If(
        textureLoad(
          albedo,
          ivec2(p.x, p.y.add(p.z.mul(extent.y))),
        ).a.greaterThan(0.5),
        () => {
          shadow.assign(0.74);
          Break();
        },
      );
    });
    const light = vec3(0.49, 0.53, 0.69)
      .add(vec3(0.44, 0.34, 0.23).mul(step(0.04, l)))
      .add(vec3(0.5, 0.43, 0.28).mul(step(0.58, l)));
    const edge = mix(
      vec3(0.16, 0.55, 0.72),
      vec3(0.95, 0.48, 0.17),
      inward.mul(0.5).add(0.5),
    );
    return vec4(
      base
        .mul(light)
        .mul(shadow)
        .add(edge.mul(pow(rim, 4)).mul(0.88)),
      1,
    );
  })();
  const mesh = new T.Mesh(geo, m);
  mesh.name = p.name;
  mesh.userData.svox = {
    hem: hem?.value,
    size: p.size,
    pivot: p.pivot,
    raw: albedo.image.data,
  };
  return mesh;
}
export async function actor(scene, q, gl) {
  const group = new T.Group(),
    parts = {},
    side = q ? 1 : -1,
    rig = q ? rigs.qiao : rigs.murong;
  await Promise.all(
    rig.parts.map(async (p, i) => {
      const [a, b] = await Promise.all(
        [p.albedo, p.normal_ao].map((s) => unpack(s, p.size)),
      );
      const mesh = volume(p, a, b, i + (q ? 0 : 16), gl, side);
      parts[p.name] = mesh;
      group.add(mesh);
    }),
  );
  scene.add(group);
  const down = V(0, 0, -1);
  function bone(name, a, b, len) {
    const ob = parts[name],
      axis = b.clone().sub(a);
    ob.position.copy(a);
    ob.scale.z = axis.length() / len;
    ob.quaternion.setFromUnitVectors(down, axis.normalize());
  }
  function place(name, p, az = 0, tilt = 0, roll = 0) {
    const ob = parts[name];
    ob.position.copy(p);
    ob.rotation.set(tilt, roll, az, "ZXY");
    return ob;
  }
  function pose(t, state) {
    const { x, air, strike, curl, hurt, advance, guard, absorb, lift, recoil } =
        state,
      s = side,
      osc = sin((t * PI * 2) / 3 + (q ? 0 : 1)),
      wind = 0.09 * sin(t * PI * 2) + 0.18 * strike + 0.25 * advance;
    group.position.set(x, 0, air);
    const yaw =
      s *
      (0.85 +
        0.22 * strike -
        0.57 * curl -
        0.38 * absorb -
        0.34 * hurt +
        0.24 * guard);
    const h =
      23 +
      osc * 0.65 -
      2.1 * strike -
      3 * curl -
      2 * absorb +
      1.3 * lift -
      2 * hurt +
      2 * advance +
      air * 0.05;
    const hip = V(
      (strike * 4 - hurt * 5 - 4 * curl - 2 * absorb - 3 * recoil) * s,
      0,
      h,
    );
    const torso = place(
      "body",
      hip,
      yaw,
      0.1 +
        0.14 * strike -
        0.18 * curl -
        0.16 * absorb -
        0.16 * recoil -
        0.36 * hurt +
        0.08 * advance,
      0.08 * s,
    );
    const world = (m, v) => v.applyQuaternion(m.quaternion).add(m.position);
    const head = place(
      "head",
      world(torso, V(0, -1, 21)),
      s * (1.04 - 0.06 * curl),
      -0.035 + 0.12 * strike - 0.24 * hurt,
    );
    place(
      "hair",
      world(head, V(0, 6, 12)),
      s * 1.45,
      0.73 + wind + (0.15 * air) / 18,
    );
    place(
      "mantle",
      world(torso, V(0, 5, 18)),
      s * 1.07,
      0.49 + wind + (0.19 * air) / 18,
      0.1 * sin(t * PI),
    );
    const hands = [];
    torso.updateMatrix();
    const toHip = torso.matrix.clone().invert();
    for (const o of [-1, 1]) {
      const front = o === 1;
      const suffix = o * s === 1 ? "L" : "R";
      const start = hip.clone().add(V(o * s * 3, o * 2, -4));
      const stepCycle = sin(
        (t - 13.26) * Math.PI * 3.6 + (front ? 0 : Math.PI),
      );
      const foot = V(
        s *
          (o * (17 + 2 * strike - 5 * advance) +
            3 * strike +
            advance * stepCycle * 5),
        o * 5,
        2 + (front ? air * 0.3 : 0) + advance * (stepCycle + 1) * 2.5,
      );
      const knee = start
        .clone()
        .lerp(foot, 0.49)
        .add(V(s * (front ? 4 : 3), front ? 1 : -5, front ? -1 : 1));
      bone("thigh" + suffix, start, knee, 12);
      bone("leg" + suffix, knee, foot.clone().add(V(0, 0, 2.27)), 12);
      for (const part of [parts["thigh" + suffix], parts["leg" + suffix]]) {
        part.updateMatrix();
        const e = new T.Matrix4().multiplyMatrices(toHip, part.matrix).elements;
        part.userData.svox.hem.set(e[2], e[6], e[10], e[14] + 8.015);
      }
      place("shoe" + suffix, foot, s * (front ? 1.4 : 0.38));
      const shoulder = world(torso, V(o * s * 9, 0, 16));
      // Circular wind-up: open, lower the weight, scoop at the waist, push.
      // During the catch the palms flank the turning core instead of occluding it.
      const reach = front
        ? 18 + 10 * strike - 5 * hurt + 6 * guard
        : 8 + 17 * strike - 4 * guard;
      const palm = hip
        .clone()
        .add(
          V(
            reach * s,
            front ? 0 : -12,
            front
              ? 17 + osc + 3 * guard - hurt * 5
              : 10 + 4 * strike + 10 * guard + 4 * hurt,
          ),
        );
      const pull = hip
        .clone()
        .add(V(s * (front ? 11 : 1), front ? -9 : -16, front ? 13 : 6));
      palm.lerp(pull, curl);
      palm.z += lift * (front ? 9 : 4);
      palm.x += s * lift * (front ? 3 : -6);
      if (absorb) {
        const angle = (t - 3.35) * 3.6 + (front ? 0 : PI);
        const orbit = hip
          .clone()
          .add(
            V(
              s * (6 + 9 * cos(angle)),
              -13 + 2 * cos(angle),
              10 + 8 * sin(angle),
            ),
          );
        palm.lerp(orbit, absorb);
      }
      const len = palm.distanceTo(shoulder);
      const bend = Math.sqrt(Math.max(2, 12 * 12 - (len * len) / 4));
      const axis = palm.clone().sub(shoulder).normalize();
      const pole = V(s * (-0.6 + strike * 0.55), o * 0.85, -1);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const elbow = shoulder
        .clone()
        .lerp(palm, 0.5)
        .addScaledVector(pole, bend);
      bone("arm" + suffix, shoulder, elbow, 11);
      bone("sleeve" + suffix, elbow, palm, 12);
      place(
        "hand" + suffix,
        palm,
        s * (1.35 - 0.84 * curl),
        -0.1 + o * curl * 0.9 + o * absorb * 0.86,
        s * (-0.14 + lift * 0.43),
      );
      hands.push(palm.clone().add(group.position));
    }
    return hands;
  }
  return { pose, group, parts };
}
