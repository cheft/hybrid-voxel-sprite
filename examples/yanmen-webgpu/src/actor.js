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
import rigs from "./rigs.json" with { type: "json" };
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
    const {
      x,
      air,
      shift,
      height,
      yaw,
      pitch,
      strike,
      hurt,
      recoil,
      jump,
      advance,
    } = state;
    const s = side,
      breath = 0.28 * sin((t * PI * 2) / 3);
    const wind = 0.055 * sin((t * PI * 2) / 3) + 0.19 * strike + 0.23 * advance;
    group.position.set(x, 0, air);
    const hip = V(s * (shift - 2 * hurt), 0, height + breath);
    const torso = place("body", hip, s * yaw, pitch - 0.09 * hurt, 0.04 * s);
    const world = (m, v) => v.applyQuaternion(m.quaternion).add(m.position);
    const head = place(
      "head",
      world(torso, V(0, -1, 21)),
      s * (1.18 + 0.04 * strike),
      0.04 + 0.04 * strike - 0.12 * hurt + 0.08 * jump,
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
      const step = front ? state.front : state.back;
      const foot = V(
        s * (o * (q ? 17 : 16) + step.offset + (front ? -1 : -1.5) * jump),
        o * 5,
        2 + step.lift + (front ? 3.7 : 1.2) * jump,
      );
      const knee = start
        .clone()
        .lerp(foot, 0.49)
        .add(
          V(
            s * (front ? 5 + 3.8 * jump : 3),
            front ? 1 : -5,
            (front ? -1 : 1) + jump * (front ? 1.8 : 0),
          ),
        );
      bone("thigh" + suffix, start, knee, 12);
      bone("leg" + suffix, knee, foot.clone().add(V(0, 0, 2.27)), 12);
      for (const part of [parts["thigh" + suffix], parts["leg" + suffix]]) {
        part.updateMatrix();
        const e = new T.Matrix4().multiplyMatrices(toHip, part.matrix).elements;
        part.userData.svox.hem.set(e[2], e[6], e[10], e[14] + 8.015);
      }
      place("shoe" + suffix, foot, s * (front ? 1.4 : 0.38));
      const shoulder = world(torso, V(o * s * 9, 0, 16));
      const [forward, depth, up, wrist] = front ? state.lead : state.rear;
      const palm = hip.clone().add(V(s * forward, depth, up));
      // Reserve a slight bend on extension and avoid stretching the forearm.
      const reach = palm.clone().sub(shoulder).clampLength(0, 24.5);
      palm.copy(shoulder).add(reach);
      const len = palm.distanceTo(shoulder);
      const bend = Math.sqrt(Math.max(2, 12 * 12 - (len * len) / 4));
      const axis = palm.clone().sub(shoulder).normalize();
      const pole = V(s * (-0.87 + strike * 0.65), o * 0.68, -1.24);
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
        s * (1.47 - 0.32 * Math.abs(wrist)),
        wrist,
        -s * (0.08 + 0.12 * wrist),
      );
      hands.push(palm.clone().add(group.position));
    }
    return hands;
  }
  return { pose, group, parts };
}
