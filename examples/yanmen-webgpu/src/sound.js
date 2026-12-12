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
      for (const t of hits)
        if (crossed(t)) {
          play(172, 37, 0.8, 0.68);
          play(2800, 120, 0.53, 0.75, true);
          play(87, 37, 0.48, 0.94, false, 0.075);
        }
      for (const t of [0.32, 0.9, 2.77, 4.36, 5.42, 6.02, 7.02, 7.64, 8.85])
        if (crossed(t)) play(340, 2400, 0.36, 1.07, true);
      for (const t of [1.07, 9.03])
        if (crossed(t)) {
          play(241, 48, 0.4, 1.55);
          play(700, 82, 0.75, 2.1, true);
        }
      for (const t of [1.53, 2.1, 2.55, 3.01, 9.21, 10.34, 10.85, 11.37])
        if (crossed(t)) chime([294, 330, 392, 440, 523][Math.floor(t * 3) % 5]);
    },
  };
}
