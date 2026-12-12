const { chromium } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: [
      "--no-sandbox",
      "--enable-unsafe-webgpu",
      "--enable-unsafe-swiftshader",
      "--use-gl=angle",
      "--use-angle=swiftshader",
    ],
  });
  try {
    const p = await browser.newPage();
    p.on("pageerror", console.error);
    p.on("console", (m) => console.log(m.text()));
    await p.goto(pathToFileURL(path.resolve("index.html")).href + "?qa");
    await p.waitForFunction(() => window.lab);
    const report = await p.evaluate(async () => {
      const { T, scene, camera, renderer, q, m, score, snap, halo } =
        window.lab;
      const W = 192,
        H = 192,
        size = W * H;
      const rt = new T.RenderTarget(W, H);
      rt.texture.colorSpace = T.SRGBColorSpace;
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x221a25, 0);
      if (renderer.backend.isWebGLBackend) throw Error("WebGPU unavailable");
      const V = (...a) => new T.Vector3(...a);
      const stats = {
        renders: 0,
        cracks: 0,
        enclosed: 0,
        punched: 0,
        detected: 0,
        snap: [],
        depth: [],
        lowest: 0,
        seam: 0,
        images: {},
      };
      camera.aspect = 1;
      camera.fov = 26;
      async function render() {
        renderer.render(scene, camera);
        return (
          await renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H)
        ).slice();
      }
      function diff(a, b) {
        let n = 0;
        for (let i = 0; i < a.length; i += 4)
          if (
            a[i] != b[i] ||
            a[i + 1] != b[i + 1] ||
            a[i + 2] != b[i + 2] ||
            a[i + 3] != b[i + 3]
          )
            n++;
        return n;
      }
      function mask(bytes) {
        const seen = new Uint8Array(size),
          stack = [0];
        seen[0] = 1;
        while (stack.length) {
          const i = stack.pop();
          for (const j of [i - 1, i + 1, i - W, i + W]) {
            if (j >= 0 && j < size && !seen[j] && !bytes[4 * j + 3]) {
              seen[j] = 1;
              stack.push(j);
            }
          }
        }
        let holes = [];
        for (let i = 0; i < size; i++)
          if (!seen[i] && !bytes[4 * i + 3]) holes.push(i);
        return holes;
      }
      function pixelRay(i, objects) {
        const dir = V(
          (2 * ((i % W) + 0.5)) / W - 1,
          1 - (2 * (Math.floor(i / W) + 0.5)) / H,
          0.5,
        )
          .unproject(camera)
          .sub(camera.position)
          .normalize();
        for (const ob of objects) {
          const {
            raw,
            size: [sx, sy, sz],
            pivot,
          } = ob.userData.svox;
          const inv = ob.matrixWorld.clone().invert();
          const ro = camera.position
            .clone()
            .applyMatrix4(inv)
            .add(V(...pivot));
          const rd = dir.clone().transformDirection(inv);
          const box = new T.Box3(V(0, 0, 0), V(sx, sy, sz));
          const ray = new T.Ray(ro, rd),
            hit = ray.intersectBox(box, V());
          if (!hit) continue;
          const { hem } = ob.userData.svox;
          const occ = (x, y, z) =>
            raw[((z * sy + y) * sx + x) * 4 + 3] ? 1 : 0;
          for (let t = 0.002; t < 90; t += 0.08) {
            const x = hit.x + rd.x * t,
              y = hit.y + rd.y * t,
              z = hit.z + rd.z * t;
            if (x < 0 || y < 0 || z < 0 || x >= sx || y >= sy || z >= sz) break;
            // Match the renderer's moving hem plane in part-local coordinates.
            if (
              hem &&
              hem.x * (x - pivot[0]) +
                hem.y * (y - pivot[1]) +
                hem.z * (z - pivot[2]) +
                hem.w >
                0
            )
              continue;
            let a = 0;
            const X = Math.floor(x - 0.5),
              Y = Math.floor(y - 0.5),
              Z = Math.floor(z - 0.5);
            for (let k = Z; k <= Z + 1; k++)
              for (let j = Y; j <= Y + 1; j++)
                for (let l = X; l <= X + 1; l++)
                  a +=
                    occ(l, j, k) *
                    (1 - Math.abs(l + 0.5 - x)) *
                    (1 - Math.abs(j + 0.5 - y)) *
                    (1 - Math.abs(k + 0.5 - z));
            if (a >= 0.75) return true;
          }
        }
        return false;
      }
      for (const actor of [q, m]) {
        q.group.visible = q === actor;
        m.group.visible = m === actor;
        const rig = actor.group,
          parts = rig.children.slice(),
          key = actor === q ? "q" : "m";
        const corners = parts.map((ob) => {
          const {
            raw,
            size: [X, Y, Z],
            pivot,
          } = ob.userData.svox;
          const arr = [];
          for (let i = 0; i < raw.length; i += 4)
            if (raw[i + 3]) {
              const n = i / 4;
              arr.push(
                V(
                  (n % X) - pivot[0],
                  (Math.floor(n / X) % Y) - pivot[1],
                  Math.floor(n / (X * Y)) - pivot[2],
                ),
              );
            }
          return arr;
        });
        let seam;
        for (let f = 0; f <= 540; f++) {
          const t = f / 30;
          actor.pose(t, score(t)[key]);
          rig.updateMatrixWorld(true);
          if (f === 0) seam = parts.flatMap((p) => p.matrixWorld.toArray());
          if (f === 540)
            parts
              .flatMap((p) => p.matrixWorld.toArray())
              .forEach(
                (x, i) =>
                  (stats.seam = Math.max(stats.seam, Math.abs(x - seam[i]))),
              );
          parts.forEach((p, j) => {
            const e = p.matrixWorld.elements,
              base =
                e[14] +
                Math.min(0, e[2]) +
                Math.min(0, e[6]) +
                Math.min(0, e[10]);
            for (const v of corners[j]) {
              const z = base + e[2] * v.x + e[6] * v.y + e[10] * v.z;
              if (z < stats.lowest) {
                stats.lowest = z;
                stats.part = [key, p.name, t];
              }
            }
          });
        }
        for (const deg of [14, 33]) {
          const a = (deg * Math.PI) / 180;
          camera.position.set(0, -220 * Math.cos(a), 32 + 220 * Math.sin(a));
          camera.lookAt(0, 0, 32);
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld();
          for (const time of [0, 1.28, 1.77, 4.64, 6.19, 7.14, 8.52, 14.7])
            for (let i = 0; i < 12; i++) {
              actor.pose(time, score(time)[key]);
              rig.position.x = 0;
              rig.rotation.z = (Math.PI * i) / 6;
              snap(rig, W, H);
              const result = await render();
              stats.renders++;
              const holes = mask(result);
              stats.enclosed += holes.length;
              for (const h of holes) if (pixelRay(h, parts)) stats.cracks++;
              if (time === 0 && i === 0) {
                stats.images[key + deg] = Array.from(result);
                const hole = result.slice();
                for (const h of [W * 95 + 94, W * 91 + 99, W * 97 + 96]) {
                  if (hole[4 * h + 3]) {
                    hole[4 * h + 3] = 0;
                    stats.punched++;
                    if (mask(hole).includes(h) && pixelRay(h, parts))
                      stats.detected++;
                  }
                }
                const shadow = halo(scene, 0x200e29, 0.94, true, true);
                shadow.scale.set(82, 56, 1);
                shadow.position.set(-6, -9, 0.15);
                const baseline = await render();
                const shift = rig.position.clone().project(camera);
                shift.x += 0.6 / W;
                shift.y += 0.5 / H;
                rig.position.copy(shift.unproject(camera));
                const off = await render();
                snap(rig, W, H);
                const on = await render();
                stats.snap.push({
                  key,
                  deg,
                  on: diff(baseline, on),
                  off: diff(baseline, off),
                });
                parts.forEach((ob, i) => (ob.renderOrder = 100 - i));
                const rev = await render();
                parts.forEach((ob) => {
                  ob.material.depthTest = false;
                  ob.material.needsUpdate = true;
                });
                const noZ = await render();
                stats.depth.push({
                  key,
                  deg,
                  reversed: diff(on, rev),
                  noZ: diff(on, noZ),
                });
                scene.remove(shadow);
                parts.forEach((ob) => {
                  ob.renderOrder = 0;
                  ob.material.depthTest = true;
                  ob.material.needsUpdate = true;
                });
              }
            }
        }
      }
      return stats;
    });
    fs.mkdirSync("cache", { recursive: true });
    for (const [label, bytes] of Object.entries(report.images))
      fs.writeFileSync("cache/" + label + ".rgba", Buffer.from(bytes));
    delete report.images;
    fs.writeFileSync("cache/gates.json", JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    if (
      report.cracks ||
      report.punched < 6 ||
      report.detected !== report.punched ||
      report.snap.some((x) => x.on || !x.off) ||
      report.depth.some((x) => x.reversed || !x.noZ) ||
      report.lowest < -0.5 ||
      report.seam >= 0.001
    )
      process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
