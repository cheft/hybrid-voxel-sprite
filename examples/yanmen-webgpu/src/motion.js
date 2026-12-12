// Combat uses authored beats. Keep time in real seconds at the playback boundary,
// so frame rate, audio cues, seek and the hold on contact share one clock.
const tempo = [
  [0, 0],
  [0.76, 1.68],
  [1.56, 3.43],
  [2, 4.25],
  [3, 6.16],
  [3.44, 6.99],
  [4.02, 8.15],
  [4.1, 8.21],
  [4.55, 9.06],
  [6.58, 13.26],
  [7.04, 14.04],
  [8.41, 16.27],
  [9.4, 18],
];
export const duration = tempo.at(-1)[0];
function remap(x, axis) {
  const i = tempo.findIndex((k) => k[axis] >= x);
  if (i < 0) return tempo.at(-1)[1 - axis];
  if (!i) return 0;
  const a = tempo[i - 1],
    b = tempo[i];
  return (
    a[1 - axis] +
    ((b[1 - axis] - a[1 - axis]) * (x - a[axis])) / (b[axis] - a[axis])
  );
}
export const beatAt = (seconds) => remap(seconds, 0),
  secondsAt = (beat) => remap(beat, 1);
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
const ramp = (t, a, b) => smooth(clamp((t - a) / (b - a)));

// Keys are [beat, hip shift, height, torso yaw, pitch, lead palm, rear palm].
// Palms are hip-relative [forward, depth, up, wrist tilt]. The left and right
// stances share coordinates. Changes of weight precede the arm extension.
const ready = [1, 23, 0.94, 0.1, [19, 0, 16, -0.12], [5, -13, 11, 0.05]];
const watch = [0, 24, 1.07, 0.07, [17, 1, 18, -0.13], [7, -12, 10, 0.16]];
const drive = [5.5, 20, 0.76, 0.21, [30, 2, 19, 0], [0, -12, 9, 0.12]];
const cover = [-2, 21, 1.25, 0.06, [17, 1, 22, 0.18], [12, -10, 13, -0.24]];
const brace = [-4, 20, 1.12, -0.08, [13, 1, 19, 0.36], [10, -11, 15, -0.45]];
const coil = [-4, 20, 1.33, 0.09, [10, 1, 10, 0.56], [12, -11, 18, -0.31]];
const press = [5, 21, 1.09, 0.2, [27, 2, 19, -0.08], [20, -9, 15, 0.02]];
const qiao = [
  [0, ...ready],
  // Intercept across the chest, raise the guard, scoop low, set the lead foot.
  [0.29, 2, 22, 1.2, 0.14, [22, 2, 12, 0.42], [12, -11, 18, -0.38]],
  [0.57, 0, 23, 0.78, 0.07, [17, -3, 25, -0.42], [6, -12, 14, 0.24]],
  [0.89, -3, 21, 1.04, 0.12, [8, 0, 13, 0.81], [17, -10, 18, -0.1]],
  [1.2, ...coil],
  [1.37, -4, 19.6, 1.27, 0.1, [9, 1, 10, 0.44], [14, -10, 17, -0.26]],
  [1.52, 2, 20, 0.92, 0.16, [15, 1, 13, 0.16], [10, -12, 14, 0.02]],
  [1.68, ...drive],
  [1.88, ...drive],
  [2.25, 4, 21, 0.84, 0.16, [24, 2, 17, -0.14], [1, -13, 9, 0.1]],
  [2.84, ...ready],
  [3.77, ...ready],
  [4.18, ...cover],
  [4.72, ...ready],
  // Answer the return with a different entry: low parry, knee up, double push.
  [5.72, ...ready],
  [6.03, 2, 21, 0.78, 0.14, [22, 0, 9, 0.76], [8, -12, 20, -0.23]],
  [6.35, -1, 22, 1.21, 0.08, [13, 0, 22, -0.56], [11, -10, 12, 0.5]],
  [6.59, -4, 19, 1.38, 0.16, [10, 3, 9, 0.55], [5, -12, 10, 0.29]],
  [6.8, 0, 23, 1.21, 0.11, [12, 3, 16, 0.1], [9, -12, 16, -0.2]],
  [6.99, ...press],
  [7.24, ...press],
  [7.65, ...ready],
  [7.92, ...cover],
  [8.15, ...cover],
  [8.46, ...brace],
  [8.72, ...brace],
  [9.19, ...ready],
  [11.8, ...ready],
  [12.46, 0, 22, 1.13, 0.12, [14, 1, 14, 0.24], [8, -12, 15, 0.05]],
  [13.28, ...ready],
  [13.69, ...coil],
  [13.88, ...drive],
  [14.07, ...drive],
  [14.29, 0, 22, 0.61, 0.1, [15, 1, 21, -0.32], [2, -13, 8, 0.7]],
  [14.51, 5, 20, 1.29, 0.2, [16, 5, 18, -0.04], [21, -8, 12, 0.08]],
  [14.69, ...press],
  [14.98, ...cover],
  [15.29, ...brace],
  [15.54, ...brace],
  [15.8, ...coil],
  [16.08, ...drive],
  [16.31, ...drive],
  [16.61, ...cover],
  [17.19, ...brace],
  [17.55, ...ready],
  [18, ...ready],
];
const murong = [
  [0, ...watch],
  [1.26, ...watch],
  [1.88, ...cover],
  [2.22, 1, 23, 0.82, 0.09, [21, 1, 15, 0.35], [3, -12, 12, 0.12]],
  [2.55, -1, 23, 1.28, 0.04, [15, 2, 24, -0.46], [11, -12, 12, 0.21]],
  [2.97, ...press],
  [3.43, ...press],
  // Yield through the hips. The upper hand cuts down as the other turns up.
  [3.69, -3, 21, 1.26, -0.07, [19, 0, 23, -0.31], [16, -11, 10, 0.35]],
  [4.12, -4, 21, 0.73, 0.04, [15, -5, 15, 0.75], [3, -14, 6, -0.5]],
  [4.49, -2, 22, 0.62, 0.08, [13, -5, 8, 0.5], [3, -13, 17, -0.64]],
  [4.89, -1, 21, 0.82, 0.08, [6, -3, 8, 0.26], [14, -10, 15, -0.39]],
  [5.23, -3, 21, 1.05, 0.04, [8, 0, 17, -0.57], [10, -13, 7, 0.53]],
  [5.54, ...coil],
  [5.86, -4, 20, 1.22, 0.08, [10, 0, 11, 0.46], [6, -13, 10, 0.2]],
  [6.01, 1, 20, 1.13, 0.16, [17, 0, 15, 0.18], [12, -11, 12, 0.17]],
  [6.16, ...press],
  [6.39, ...press],
  [6.89, ...watch],
  [7.49, ...watch],
  [7.96, ...cover],
  [8.15, ...cover],
  [8.49, ...brace],
  [8.72, ...brace],
  [9.34, ...watch],
  [11.7, ...watch],
  [12.32, ...cover],
  [12.94, ...watch],
  [13.53, ...watch],
  [13.91, ...cover],
  [14.13, ...brace],
  [14.48, ...cover],
  [14.73, ...brace],
  [14.91, ...coil],
  [15.08, ...drive],
  [15.24, ...drive],
  [15.42, ...press],
  [15.58, ...press],
  [15.77, ...coil],
  [16.08, ...press],
  [16.3, ...press],
  [16.64, ...brace],
  [17.22, ...cover],
  [17.65, ...watch],
  [18, ...watch],
];
function sample(keys, t) {
  const i = keys.findIndex((k) => k[0] > t);
  if (i < 1) return keys[0];
  const a = keys[i - 1],
    b = keys[i],
    r = smooth((t - a[0]) / (b[0] - a[0]));
  const blend = (v, w) => v + (w - v) * r;
  return a.map((v, j) =>
    Array.isArray(v) ? v.map((x, k) => blend(x, b[j][k])) : blend(v, b[j]),
  );
}
export const RANGE = 108;
export function stance(t, q) {
  const [, shift, height, yaw, pitch, lead, rear] = sample(
    q ? qiao : murong,
    t,
  );
  const s = (a, b) => ramp(t, a, b),
    p = (a, b, c, d) => s(a, b) - s(c, d);
  const recoil = p(8.16, 8.58, 9.15, 9.88);
  const hit = q ? p(15.5, 15.71, 15.75, 16.01) : p(14.68, 14.84, 14.9, 15.14);
  const push = q ? p(0.83, 1.36, 2.44, 2.99) : p(2.35, 2.88, 3.49, 3.96);
  const jump = q ? p(6.62, 7.11, 7.13, 7.88) : p(16.53, 16.94, 16.99, 17.4);
  const run = p(13.22, 13.99, 16.47, 17.43);
  // Staggered foot contacts keep the rear foot planted through a forward step.
  const stride = (front) => {
    const lag = front ? 0 : 0.25,
      back = front ? 0.31 : 0;
    const step = p(13.22 + lag, 13.74 + lag, 16.47 + back, 17.12 + back);
    const plant = q
      ? p(0.83 + lag, 1.27 + lag, 2.44 + back, 2.84 + back)
      : p(2.34 + lag, 2.75 + lag, 3.49 + back, 3.95 + back);
    return {
      offset: 14 * (step - run) * (1 - jump) + 7 * (plant - push),
      lift: 4 * Math.sin(Math.PI * plant) + 3.2 * Math.sin(Math.PI * step),
    };
  };
  const front = stride(true),
    back = stride(false);
  // The supporting sole stays on the terrace except on the explicit jumps.
  const support = Math.min(front.lift, back.lift);
  front.lift -= support;
  back.lift -= support;
  return {
    shift,
    height,
    yaw,
    pitch,
    lead,
    rear,
    front,
    back,
    x: (q ? -1 : 1) * (RANGE - 47 * run - 7 * push + 11 * recoil + 6 * hit),
    recoil,
    air: (q ? 16 : 13) * jump,
    jump,
    advance: p(13.22, 13.48, 13.75, 14.02) + p(16.47, 16.76, 17.1, 17.45),
    strike: clamp((Math.max(lead[0], rear[0]) - 20) / 7),
    hurt: hit,
  };
}
