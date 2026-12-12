// Original synthesized percussion, air sweeps and plucked pentatonic accents.
export function sound() {
  let ac,
    master,
    noise,
    on = false;
  function play(hz, end, level, len, air = false, delay = 0) {
    if (!on) return;
    const t = ac.currentTime + delay;
    const g = ac.createGain(),
      source = air ? ac.createBufferSource() : ac.createOscillator();
    let freq;
    if (air) {
      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 0.9;
      source.buffer = noise;
      source.connect(filter);
      filter.connect(g);
      freq = filter.frequency;
    } else {
      source.type = "sine";
      source.connect(g);
      freq = source.frequency;
    }
    freq.setValueAtTime(hz, t);
    freq.exponentialRampToValueAtTime(end, t + len * 0.83);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + (air ? 0.07 : 0.009) * len);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(master);
    source.start(t);
    source.stop(t + len + 0.02);
  }
  function chime(h) {
    play(h, h * 0.996, 0.12, 1.6);
    play(h * 2.01, h * 2, 0.04, 0.7);
    play(h, h, 0.038, 1.1, false, 0.21);
  }
  return {
    toggle() {
      if (!ac) {
        ac = new AudioContext();
        master = ac.createGain();
        master.gain.value = 0.64;
        master.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      ac.resume();
      on = !on;
      master.gain.setTargetAtTime(on ? 0.64 : 0, ac.currentTime, 0.02);
      if (on) chime(440);
      return on;
    },
    tick(a, b, hits) {
      if (!on) return;
      const crossed = (x) => (a > b ? x > a || x <= b : x > a && x <= b);
      if (crossed(8.15)) {
        play(126, 26, 0.85, 2);
        play(1730, 67, 0.83, 2.4, true);
        play(82, 28, 0.47, 2, false, 0.23);
      }
      for (const t of [1.27, 2.75, 6.59, 7.88, 13.74, 17.12]) {
        if (crossed(t)) {
          play(117, 46, 0.36, 0.28);
          play(670, 190, 0.23, 0.19, true);
        }
      }
      for (const t of hits)
        if (crossed(t)) {
          play(172, 37, 0.8, 0.68);
          play(2800, 120, 0.53, 0.75, true);
          play(87, 37, 0.48, 0.94, false, 0.075);
        }
      for (const t of [
        0.32, 1.36, 2.6, 3.48, 5.61, 6.74, 8.46, 13.36, 14.42, 15.02, 16.02,
        16.64,
      ])
        if (crossed(t)) play(340, 2400, 0.34, 0.48, true);
      for (const t of [1.68, 6.16, 6.99])
        if (crossed(t)) {
          play(241, 48, 0.4, 0.83);
          play(700, 82, 0.7, 1.1, true);
        }
      for (const t of [
        2.74, 3.34, 3.93, 4.48, 4.92, 5.36, 5.7, 8.56, 8.79, 9.24, 9.93, 10.43,
        11.09, 12.23,
      ])
        if (crossed(t)) chime([294, 330, 392, 440, 523][Math.floor(t * 3) % 5]);
    },
  };
}
