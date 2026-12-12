import { beatAt, secondsAt, duration } from "./motion.js";
import * as T from "three/webgpu";
import { actor, V } from "./actor.js";
import { score, effects, LOOP, CLASH } from "./combat.js";
import { world, halo } from "./world.js";
import { sound } from "./sound.js";
const params = new URLSearchParams(location.search),
  $ = (id) => document.getElementById(id);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(27.5, innerWidth / innerHeight, 20, 2400);
camera.up.set(0, 0, 1);
const renderer = new T.WebGPURenderer({
  forceWebGL: params.has("gl"),
  antialias: false,
});
const music = sound(),
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let t = 0,
  rate = 1,
  playing = !params.has("still"),
  yaw = 0,
  pitch = 0,
  zoom = 1,
  dirty = true,
  drag = null,
  timer;
function note(text) {
  $("note").textContent = text;
  $("note").style.opacity = 1;
  clearTimeout(timer);
  timer = setTimeout(() => ($("note").style.opacity = 0), 950);
}
function play(value) {
  playing = value;
  dirty = true;
  $("play").setAttribute("aria-label", playing ? "暂停" : "继续");
  $("play")
    .querySelector("path")
    .setAttribute(
      "d",
      playing ? "M5 4H10V20H5ZM14 4H19V20H14Z" : "M6 3L21 12L6 21Z",
    );
}
function controls(canvas) {
  const go = (x) => {
    t = x;
    play(true);
  };
  $("palm").onclick = () => go(t > 0.3 && t < 5.8 ? 5.78 : 0);
  $("stars").onclick = () => go(2.26);
  $("play").onclick = () => play(!playing);
  $("restart").onclick = () => {
    yaw = pitch = 0;
    zoom = 1;
    go(0);
  };
  $("speed").onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : rate === 0.25 ? 1.5 : 1;
    $("speed").textContent = rate + "×";
  };
  $("sound").onclick = () => {
    const on = music.toggle();
    $("waves").setAttribute(
      "d",
      on ? "M16 8Q20 12 16 16M19 5Q26 12 19 19" : "M16 9L22 15M16 15L22 9",
    );
    $("sound").setAttribute("aria-label", on ? "静音" : "开启音效");
    note(on ? "音效已开启" : "已静音");
  };
  $("full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      note("当前窗口不支持全屏");
    }
  };
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
    const key = {
      Space: "play",
      KeyR: "restart",
      KeyS: "speed",
      KeyM: "sound",
      KeyF: "full",
      KeyJ: "palm",
      KeyK: "stars",
    }[e.code];
    if (key) {
      e.preventDefault();
      $(key).click();
    }
  });
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, yaw, pitch];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    yaw = clamp(drag[2] + (e.clientX - drag[0]) * 0.002, -0.39, 0.39);
    pitch = clamp(drag[3] + (e.clientY - drag[1]) * 0.002, -0.09, 0.46);
    dirty = true;
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.ondblclick = () => {
    yaw = pitch = 0;
    zoom = 1;
    dirty = true;
  };
  canvas.onwheel = (e) => {
    zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.78, 1.19);
    dirty = true;
  };
  play(playing);
}
function snap(root, width, height) {
  const origin = root.position.clone().project(camera);
  origin.x = (Math.round((origin.x * width) / 2) * 2) / width;
  origin.y = (Math.round((origin.y * height) / 2) * 2) / height;
  root.position.copy(origin.unproject(camera));
}
async function start() {
  await renderer.init();
  const gl = !!renderer.backend.isWebGLBackend,
    device = renderer.backend.device;
  const sw =
    device?.adapterInfo?.isFallbackAdapter ||
    /swiftshader/i.test(device?.adapterInfo?.description || "");
  const readback = !gl && (params.has("readback") || sw);
  document.body.dataset.backend = gl ? "WebGL2" : "WebGPU";
  console.log(document.body.dataset.backend, readback ? "offscreen" : "canvas");
  const rt = readback ? new T.RenderTarget(64, 64) : null;
  const canvas = readback
    ? document.createElement("canvas")
    : renderer.domElement;
  if (rt) {
    rt.texture.colorSpace = T.SRGBColorSpace;
    renderer.setRenderTarget(rt);
  }
  renderer.onDeviceLost = () => {
    if (!gl) fallback();
  };
  document.body.prepend(canvas);
  const [q, m] = await Promise.all([
    actor(scene, true, gl),
    actor(scene, false, gl),
  ]);
  if (params.has("qa")) {
    window.lab = { T, scene, camera, renderer, q, m, score, snap, halo };
    return;
  }
  const update = world(scene),
    vfx = effects(scene, [q, m]);
  function resize() {
    const a = innerWidth / innerHeight,
      scale = Math.min(
        1.3,
        devicePixelRatio,
        (readback ? 1280 : 1856) / innerWidth,
        1240 / innerHeight,
      );
    const w = Math.max(64, Math.round((innerWidth * scale) / 64) * 64),
      h = Math.min(2048, Math.round(w / a));
    renderer.setSize(w, h, false);
    if (rt) {
      rt.setSize(w, h);
      canvas.width = w;
      canvas.height = h;
    }
    camera.aspect = a;
    dirty = true;
  }
  resize();
  addEventListener("resize", resize);
  const move = (time) => {
    const st = score(time),
      a = camera.aspect;
    const fit = Math.max(0.96, 1.72 / a);
    const close = st.close,
      trauma = st.impact;
    const ang = yaw + 0.041 * Math.sin((time * Math.PI) / 3),
      rise = 0.135 + pitch + 0.052 * close - 0.036 * st.panorama;
    const radius = (401 + 95 * st.panorama - 54 * close) * zoom;
    camera.fov = (360 / Math.PI) * Math.atan(0.245 * fit);
    const focus = 44 + st.panorama * 18 - 8 * close;
    const drift = 0.45 * trauma * Math.sin(time * 113);
    camera.position.set(
      radius * Math.sin(ang),
      -radius * Math.cos(ang),
      focus + radius * Math.tan(rise),
    );
    camera.lookAt(drift, 0, focus + trauma * 0.39 * Math.cos(time * 99));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    update(time, st.panorama);
    const hands = [q.pose(time, st.q), m.pose(time, st.m)];
    for (const a of [q, m]) snap(a.group, canvas.width, canvas.height);
    vfx(time, st, hands, [q, m]);
    const lost = (n) =>
      clamp((time - n) * 6, 0, 1) * clamp((LOOP - time) * 1.8, 0, 1);
    $("left").style.setProperty(
      "--full",
      100 - lost(CLASH) * 12 - lost(15.53) * 7 + "%",
    );
    $("right").style.setProperty(
      "--full",
      100 - lost(CLASH) * 14 - lost(14.7) * 9 + "%",
    );
    $("palm").classList.toggle("active", st.charge > 0.5);
    $("stars").classList.toggle("active", st.ring + st.core > 0.5);
    return st;
  };
  async function frame(time) {
    move(time);
    renderer.render(scene, camera);
    if (rt) {
      const w = rt.width,
        h = rt.height;
      const raw = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h);
      canvas
        .getContext("2d")
        .putImageData(
          new ImageData(
            new Uint8ClampedArray(raw.buffer, raw.byteOffset, w * h * 4),
            w,
            h,
          ),
          0,
          0,
        );
    }
  }
  window.frame = frame;
  controls(canvas);
  move(t);
  await renderer.compileAsync(scene, camera);
  await frame(t);
  await device?.queue.onSubmittedWorkDone();
  await document.fonts.ready;
  document.body.classList.add("live");
  window.ready = true;
  let last = performance.now();
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
  });
  const tick = async (now) => {
    // Count render time even on slow software adapters. Reset only after
    // background suspension so the next frame does not skip the whole action.
    const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
    last = now;
    if (!document.hidden && (playing || dirty)) {
      if (playing) {
        const prev = t;
        t = beatAt((secondsAt(t) + dt * rate) % duration);
        music.tick(prev, t, score(t).hits);
      }
      dirty = false;
      await frame(t);
    }
    requestAnimationFrame(tick);
  };
  if (!params.has("still")) requestAnimationFrame(tick);
}
function fallback(e) {
  console.error(e);
  if (!params.has("gl") && !params.has("qa")) {
    const url = new URL(location.href);
    url.searchParams.set("gl", "1");
    location.replace(url);
  } else
    $("wait").innerHTML =
      "渲染初始化失败<small>请使用支持 WebGPU 或 WebGL2 的桌面浏览器并开启硬件加速</small>";
}
start().catch(fallback);
