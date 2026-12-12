import assert from "node:assert/strict";
import { beatAt, secondsAt, duration, stance } from "../src/motion.js";
import { CLASH, LAUNCH, LOOP } from "../src/combat.js";

assert.equal(beatAt(duration), LOOP);
let minGap = Infinity;
for (let frame = 0; frame <= duration * 120; frame++) {
  const time = frame / 120,
    beat = beatAt(time);
  assert.ok(Math.abs(secondsAt(beat) - time) < 1e-8);
  const left = stance(beat, true),
    right = stance(beat, false);
  minGap = Math.min(minGap, right.x - left.x);
  for (const actor of [left, right]) {
    if (!actor.air)
      assert.ok(Math.min(actor.front.lift, actor.back.lift) < 1e-6);
  }
}
assert.ok(minGap >= 120);
for (const [i, beat] of LAUNCH.entries()) {
  const q = i !== 1;
  assert.ok(stance(beat, q).strike > 0.9);
  assert.ok(stance(beat - 0.29, q).lead[0] < 16);
}
assert.ok(secondsAt(CLASH) < 4.1);
console.log("Playback", duration, "seconds. Minimum root separation", minGap);
