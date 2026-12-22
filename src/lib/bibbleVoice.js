/**
 * Authentic 2005 Barbie: Fairytopia / Mermaidia Bibble Multi-Voice FX Engine.
 * Synthesizes 12 distinct, expressive Lee-Tockar-inspired puffball vocalizations
 * using a 3-formant vocal tract (F1/F2/F3), pitch-bend contours, tongue-roll AM trills,
 * cheek-pop plosives, and gentle organic pitch jitter so every single touch feels alive.
 * Zero robotic TTS and zero external copyrighted audio files.
 */

let audioCtx = null;
let masterBus = null;
let noiseBuffer = null;
let tapCycle = 0;
let pokeCycle = 0;
let lastPlayTs = 0;

function getAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctx();
    masterBus = null;
    noiseBuffer = null;
  }
  if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getMasterBus(ctx) {
  if (masterBus && masterBus.context === ctx) return masterBus;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-12, ctx.currentTime);
  comp.knee.setValueAtTime(18, ctx.currentTime);
  comp.ratio.setValueAtTime(6, ctx.currentTime);
  comp.attack.setValueAtTime(0.003, ctx.currentTime);
  comp.release.setValueAtTime(0.12, ctx.currentTime);
  comp.connect(ctx.destination);
  masterBus = comp;
  return comp;
}

function getSoftNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.7;
  }
  noiseBuffer = buf;
  return buf;
}

function jitter(val, pct = 0.045) {
  return val * (1 + (Math.random() * 2 - 1) * pct);
}

/**
 * Vowel formant presets tuned for a tiny fuzzy Fairytopia puffball vocal tract:
 * - 'mm': closed-mouth nasal hum ("hmp / mhm")
 * - 'oo': round bubbly lip ("bloop / yip-a-loo / bwoop")
 * - 'ee': bright squeaky giggle ("hee-hee / yip!")
 * - 'aa': open dramatic opera ("bwaaah! / la-la-laa!")
 * - 'eh': sassy nasal scold ("eh-eh-eh! / mmmph!")
 * - 'baritone': Mermaidia voice-changing berry deep gag ("mhm-mm!")
 */
const VOWELS = {
  mm: { f1: 520, f2: 1450, f3: 2750, q: 3.2, lp: 1850 },
  oo: { f1: 480, f2: 1120, f3: 2650, q: 3.8, lp: 2100 },
  ee: { f1: 420, f2: 2450, f3: 3400, q: 4.0, lp: 3600 },
  aa: { f1: 860, f2: 1580, f3: 2950, q: 3.4, lp: 3200 },
  eh: { f1: 680, f2: 1920, f3: 2850, q: 3.6, lp: 2600 },
  baritone: { f1: 310, f2: 880, f3: 2150, q: 3.0, lp: 1350 },
};

/**
 * Schedules a single expressive Bibble puffball vocal syllable through a
 * parallel 3-formant vocal tract filter bank with optional tongue-roll trill,
 * opera vibrato, breathy onset, and bubbly lip-pop release.
 */
function scheduleBibbleSyllable(
  ctx,
  startTime,
  {
    fStart = 460,
    fPeak = 620,
    fEnd = 490,
    duration = 0.125,
    gain = 0.145,
    vowel = 'mm',
    wave = 'sawtooth',
    breath = 0.18,
    puffPop = true,
    popUp = false,
    vibratoHz = 0,
    vibratoDepth = 0,
    trillHz = 0,
    trillDepth = 0,
  } = {}
) {
  const out = getMasterBus(ctx);
  const t0 = startTime;
  const safeDur = Math.max(0.04, duration);
  const tPeak = t0 + safeDur * 0.4;
  const tEnd = t0 + safeDur;
  const v = VOWELS[vowel] || VOWELS.mm;

  // 1. Optional soft breathy "h-" / "p-" air puff onset
  if (breath > 0) {
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = getSoftNoiseBuffer(ctx);
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.setValueAtTime(v.f2, t0);
    breathFilter.Q.setValueAtTime(2.0, t0);

    const attack = Math.min(0.012, safeDur * 0.2);
    const decay = Math.max(attack + 0.01, Math.min(0.048, safeDur * 0.42));
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, t0);
    breathGain.gain.linearRampToValueAtTime(gain * breath, t0 + attack);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

    noiseSrc.connect(breathFilter);
    breathFilter.connect(breathGain);
    breathGain.connect(out);
    noiseSrc.start(t0);
    noiseSrc.stop(t0 + decay + 0.015);
  }

  // 2. Glottal source (bright sawtooth/triangle + warm sub-body sine)
  const oscMain = ctx.createOscillator();
  const oscBody = ctx.createOscillator();
  oscMain.type = wave;
  oscBody.type = 'triangle';

  oscMain.frequency.setValueAtTime(fStart, t0);
  oscMain.frequency.exponentialRampToValueAtTime(Math.max(60, fPeak), tPeak);
  oscMain.frequency.exponentialRampToValueAtTime(Math.max(60, fEnd), tEnd);

  oscBody.frequency.setValueAtTime(fStart, t0);
  oscBody.frequency.exponentialRampToValueAtTime(Math.max(60, fPeak), tPeak);
  oscBody.frequency.exponentialRampToValueAtTime(Math.max(60, fEnd), tEnd);

  // Pitch vibrato (for Fairytopia excited chirps & Mermaidia opera)
  if (vibratoHz > 0 && vibratoDepth > 0) {
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(vibratoHz, t0);
    lfoGain.gain.setValueAtTime(vibratoDepth, t0);
    lfo.connect(lfoGain);
    lfoGain.connect(oscMain.frequency);
    lfoGain.connect(oscBody.frequency);
    lfo.start(t0);
    lfo.stop(tEnd + 0.03);
  }

  // Mix glottal oscillators
  const mainMix = ctx.createGain();
  mainMix.gain.setValueAtTime(0.55, t0);
  const bodyMix = ctx.createGain();
  bodyMix.gain.setValueAtTime(0.65, t0);

  const srcBus = ctx.createGain();
  oscMain.connect(mainMix);
  oscBody.connect(bodyMix);
  mainMix.connect(srcBus);
  bodyMix.connect(srcBus);

  // 3-Formant parallel vocal tract resonators (F1 + F2 + F3)
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass';
  f1.frequency.setValueAtTime(v.f1, t0);
  f1.Q.setValueAtTime(v.q, t0);

  const f2 = ctx.createBiquadFilter();
  f2.type = 'bandpass';
  f2.frequency.setValueAtTime(v.f2, t0);
  f2.Q.setValueAtTime(v.q + 1.0, t0);

  const f3 = ctx.createBiquadFilter();
  f3.type = 'bandpass';
  f3.frequency.setValueAtTime(v.f3, t0);
  f3.Q.setValueAtTime(v.q + 1.5, t0);

  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(1.15, t0);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.75, t0);
  const g3 = ctx.createGain();
  g3.gain.setValueAtTime(0.32, t0);

  const formantSum = ctx.createGain();
  const warmLp = ctx.createBiquadFilter();
  warmLp.type = 'lowpass';
  warmLp.frequency.setValueAtTime(v.lp, t0);
  warmLp.Q.setValueAtTime(0.9, t0);

  srcBus.connect(f1);
  srcBus.connect(f2);
  srcBus.connect(f3);
  f1.connect(g1);
  f2.connect(g2);
  f3.connect(g3);
  g1.connect(formantSum);
  g2.connect(formantSum);
  g3.connect(formantSum);

  // Master syllable amplitude envelope (+ optional smooth rolled-tongue purr/trill AM)
  const attackEnd = t0 + Math.min(0.02, safeDur * 0.2);
  const releaseStart = Math.max(attackEnd + 0.005, tEnd - 0.024);
  const envGain = ctx.createGain();
  envGain.gain.setValueAtTime(0.0001, t0);
  envGain.gain.linearRampToValueAtTime(gain, attackEnd);
  envGain.gain.linearRampToValueAtTime(gain * 0.92, releaseStart);
  envGain.gain.exponentialRampToValueAtTime(0.0001, tEnd + 0.018);

  if (trillHz > 0 && trillDepth > 0 && releaseStart > attackEnd) {
    const trillOsc = ctx.createOscillator();
    const trillGain = ctx.createGain();
    trillOsc.type = 'sine';
    trillOsc.frequency.setValueAtTime(trillHz, attackEnd);
    const safeDepth = Math.min(0.35, trillDepth);
    trillGain.gain.setValueAtTime(0, t0);
    trillGain.gain.linearRampToValueAtTime(gain * safeDepth, attackEnd + 0.01);
    trillGain.gain.linearRampToValueAtTime(0, releaseStart);
    trillOsc.connect(trillGain);
    trillGain.connect(envGain.gain);
    trillOsc.start(t0);
    trillOsc.stop(tEnd + 0.02);
  }

  formantSum.connect(warmLp);
  warmLp.connect(envGain);
  envGain.connect(out);

  oscMain.start(t0);
  oscBody.start(t0);
  oscMain.stop(tEnd + 0.03);
  oscBody.stop(tEnd + 0.03);

  // 3. Cute bubbly cheek-pop / lip plosive
  if (puffPop) {
    const popT = popUp ? t0 : Math.max(t0, tEnd - 0.016);
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    if (popUp) {
      popOsc.frequency.setValueAtTime(Math.max(220, fStart * 0.65), popT);
      popOsc.frequency.exponentialRampToValueAtTime(fStart * 1.45, popT + 0.026);
    } else {
      popOsc.frequency.setValueAtTime(Math.max(200, fEnd * 0.9), popT);
      popOsc.frequency.exponentialRampToValueAtTime(145, popT + 0.024);
    }
    popGain.gain.setValueAtTime(0.0001, popT);
    popGain.gain.linearRampToValueAtTime(gain * 0.42, popT + 0.006);
    popGain.gain.exponentialRampToValueAtTime(0.0001, popT + 0.028);
    popOsc.connect(popGain);
    popGain.connect(out);
    popOsc.start(popT);
    popOsc.stop(popT + 0.032);
  }
}

/**
 * Tiny chemistry flask bubble "bloop!" + optional fairy chime sparkle
 */
function scheduleFlaskBloop(ctx, startTime, baseFreq = 520, gain = 0.065) {
  const out = getMasterBus(ctx);
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(baseFreq, startTime);
  o.frequency.exponentialRampToValueAtTime(baseFreq * 1.95, startTime + 0.055);
  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.linearRampToValueAtTime(gain, startTime + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.065);
  o.connect(g);
  g.connect(out);
  o.start(startTime);
  o.stop(startTime + 0.07);
}

function scheduleFairyChime(ctx, startTime, freqs = [1046.5, 1318.5, 1568], gain = 0.04) {
  const out = getMasterBus(ctx);
  freqs.forEach((freq, idx) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    const st = startTime + idx * 0.055;
    o.frequency.setValueAtTime(freq, st);
    g.gain.setValueAtTime(0.0001, st);
    g.gain.linearRampToValueAtTime(gain, st + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, st + 0.24);
    o.connect(g);
    g.connect(out);
    o.start(st);
    o.stop(st + 0.26);
  });
}

/**
 * Plays an expressive Fairytopia Bibble sound effect matched to the user's touch interaction.
 */
export function playBibbleEffect(type = 'hmp', enabled = true) {
  if (!enabled) return 0;
  try {
    const nowMs = Date.now();
    // Prevent polyphony spam / audio distortion on rapid taps
    if (nowMs - lastPlayTs < 45) return 0;
    const ctx = getAudioCtx();
    if (!ctx) return 0;
    // Never schedule stacked bursts while AudioContext is suspended/interrupted
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
      return 0;
    }
    lastPlayTs = nowMs;
    const now = ctx.currentTime + 0.008;

    // 1. Light touch / navigation tap (cycles 3 cute puffball sounds so every tap feels fresh!)
    if (type === 'tap' || type === 'bloop') {
      const variant = tapCycle++ % 3;
      if (variant === 0) {
        // Bubbly "bup!"
        scheduleBibbleSyllable(ctx, now, {
          fStart: jitter(480),
          fPeak: jitter(680),
          fEnd: jitter(540),
          duration: 0.085,
          gain: 0.11,
          vowel: 'oo',
          puffPop: true,
          popUp: true,
        });
      } else if (variant === 1) {
        // High cheeky "bip!"
        scheduleBibbleSyllable(ctx, now, {
          fStart: jitter(560),
          fPeak: jitter(790),
          fEnd: jitter(640),
          duration: 0.08,
          gain: 0.105,
          vowel: 'ee',
          puffPop: true,
          popUp: true,
        });
      } else {
        // Tiny double "mm-bup!"
        scheduleBibbleSyllable(ctx, now, {
          fStart: jitter(420),
          fPeak: jitter(520),
          fEnd: jitter(460),
          duration: 0.06,
          gain: 0.095,
          vowel: 'mm',
          puffPop: false,
        });
        scheduleBibbleSyllable(ctx, now + 0.068, {
          fStart: jitter(510),
          fPeak: jitter(700),
          fEnd: jitter(580),
          duration: 0.08,
          gain: 0.11,
          vowel: 'oo',
          puffPop: true,
          popUp: true,
        });
      }
      return 170;
    }

    // 2. Direct Bibble poke (cycles through her iconic Fairytopia moods + Mermaidia deep-berry Easter egg!)
    if (type === 'poke') {
      const idx = pokeCycle++ % 6;
      if (idx === 0) return playBibbleEffect('giggle', enabled);
      if (idx === 1) return playBibbleEffect('hmp', enabled);
      if (idx === 2) return playBibbleEffect('berry', enabled);
      if (idx === 3) return playBibbleEffect('chatter', enabled);
      if (idx === 4) return playBibbleEffect('panic', enabled);
      return playBibbleEffect('deep_berry', enabled);
    }

    // 3. Classic Fairytopia double "mhm-hmp!"
    if (type === 'hmp' || type === 'welcome') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(430),
        fPeak: jitter(575),
        fEnd: jitter(465),
        duration: 0.115,
        gain: 0.145,
        vowel: 'mm',
        puffPop: true,
      });
      scheduleBibbleSyllable(ctx, now + 0.14, {
        fStart: jitter(475),
        fPeak: jitter(665),
        fEnd: jitter(535),
        duration: 0.14,
        gain: 0.155,
        vowel: 'oo',
        puffPop: true,
        vibratoHz: 14,
        vibratoDepth: 10,
      });
      return 380;
    }

    // 4. Rapid fluttering Fairytopia giggle "hee-hee-bup-bup!"
    if (type === 'giggle') {
      const notes = [
        { dt: 0.0, f0: 590, fp: 780, fe: 650, d: 0.075, v: 'ee' },
        { dt: 0.085, f0: 660, fp: 880, fe: 720, d: 0.075, v: 'ee' },
        { dt: 0.17, f0: 610, fp: 820, fe: 670, d: 0.075, v: 'oo' },
        { dt: 0.255, f0: 700, fp: 940, fe: 790, d: 0.11, v: 'ee' },
      ];
      notes.forEach((n) => {
        scheduleBibbleSyllable(ctx, now + n.dt, {
          fStart: jitter(n.f0),
          fPeak: jitter(n.fp),
          fEnd: jitter(n.fe),
          duration: n.d,
          gain: 0.135,
          vowel: n.v,
          puffPop: true,
          popUp: true,
          vibratoHz: 18,
          vibratoDepth: 12,
        });
      });
      return 440;
    }

    // 5. Joyful Fairytopia cheer "yip-a-loo!" + fairy chime
    if (type === 'celebrate' || type === 'happy') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(510),
        fPeak: jitter(720),
        fEnd: jitter(590),
        duration: 0.095,
        gain: 0.15,
        vowel: 'ee',
        puffPop: true,
        popUp: true,
      });
      scheduleBibbleSyllable(ctx, now + 0.11, {
        fStart: jitter(560),
        fPeak: jitter(690),
        fEnd: jitter(610),
        duration: 0.085,
        gain: 0.145,
        vowel: 'aa',
        puffPop: false,
      });
      scheduleBibbleSyllable(ctx, now + 0.21, {
        fStart: jitter(620),
        fPeak: jitter(930),
        fEnd: jitter(840),
        duration: 0.22,
        gain: 0.16,
        vowel: 'oo',
        puffPop: false,
        vibratoHz: 13,
        vibratoDepth: 18,
      });
      scheduleFairyChime(ctx, now + 0.28);
      return 620;
    }

    // 6. Sassy indignant side-eye scold "eh-eh-eh! mmmph!"
    if (type === 'side_eye' || type === 'wrong') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(510),
        fPeak: jitter(560),
        fEnd: jitter(390),
        duration: 0.085,
        gain: 0.145,
        vowel: 'eh',
        puffPop: true,
      });
      scheduleBibbleSyllable(ctx, now + 0.105, {
        fStart: jitter(470),
        fPeak: jitter(515),
        fEnd: jitter(355),
        duration: 0.085,
        gain: 0.145,
        vowel: 'eh',
        puffPop: true,
      });
      scheduleBibbleSyllable(ctx, now + 0.215, {
        fStart: jitter(405),
        fPeak: jitter(435),
        fEnd: jitter(285),
        duration: 0.19,
        gain: 0.155,
        vowel: 'mm',
        puffPop: true,
        trillHz: 32,
        trillDepth: 0.22,
      });
      return 480;
    }

    // 7. Curious / calculator solve "hmm-bwoop?" + bubbling flask
    if (type === 'thinking' || type === 'chatter') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(410),
        fPeak: jitter(540),
        fEnd: jitter(630),
        duration: 0.145,
        gain: 0.135,
        vowel: 'mm',
        puffPop: false,
      });
      scheduleBibbleSyllable(ctx, now + 0.165, {
        fStart: jitter(480),
        fPeak: jitter(710),
        fEnd: jitter(640),
        duration: 0.12,
        gain: 0.14,
        vowel: 'oo',
        puffPop: true,
        popUp: true,
      });
      scheduleFlaskBloop(ctx, now + 0.29, 540, 0.06);
      return 410;
    }

    // 8. AI thinking "ooh-mhm?" + twin bubbling flask bloops
    if (type === 'curious') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(460),
        fPeak: jitter(645),
        fEnd: jitter(690),
        duration: 0.13,
        gain: 0.13,
        vowel: 'oo',
        puffPop: true,
        popUp: true,
      });
      scheduleFlaskBloop(ctx, now + 0.15, 490, 0.06);
      scheduleFlaskBloop(ctx, now + 0.23, 640, 0.055);
      return 340;
    }

    // 9. AI reply arrived "bup-hee!" + soft chime
    if (type === 'sparkle') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(500),
        fPeak: jitter(670),
        fEnd: jitter(580),
        duration: 0.085,
        gain: 0.13,
        vowel: 'oo',
        puffPop: true,
        popUp: true,
      });
      scheduleBibbleSyllable(ctx, now + 0.095, {
        fStart: jitter(640),
        fPeak: jitter(870),
        fEnd: jitter(780),
        duration: 0.13,
        gain: 0.135,
        vowel: 'ee',
        puffPop: false,
      });
      scheduleFairyChime(ctx, now + 0.18, [1175, 1568], 0.032);
      return 380;
    }

    // 10. Cute berry munch / upload / badge "nom-nom-yip!"
    if (type === 'berry') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(410),
        fPeak: jitter(530),
        fEnd: jitter(430),
        duration: 0.085,
        gain: 0.14,
        vowel: 'mm',
        puffPop: true,
      });
      scheduleBibbleSyllable(ctx, now + 0.105, {
        fStart: jitter(445),
        fPeak: jitter(570),
        fEnd: jitter(465),
        duration: 0.085,
        gain: 0.14,
        vowel: 'mm',
        puffPop: true,
      });
      scheduleBibbleSyllable(ctx, now + 0.215, {
        fStart: jitter(580),
        fPeak: jitter(890),
        fEnd: jitter(770),
        duration: 0.15,
        gain: 0.155,
        vowel: 'ee',
        puffPop: true,
        popUp: true,
      });
      return 440;
    }

    // 11. Iconic Mermaidia opera-berry dramatic vibrato "BWAAAH-la-la-LAAA!"
    if (type === 'panic') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(540),
        fPeak: jitter(760),
        fEnd: jitter(680),
        duration: 0.1,
        gain: 0.145,
        vowel: 'aa',
        puffPop: true,
        popUp: true,
      });
      scheduleBibbleSyllable(ctx, now + 0.115, {
        fStart: jitter(650),
        fPeak: jitter(840),
        fEnd: jitter(760),
        duration: 0.1,
        gain: 0.15,
        vowel: 'aa',
        puffPop: false,
      });
      scheduleBibbleSyllable(ctx, now + 0.23, {
        fStart: jitter(740),
        fPeak: jitter(960),
        fEnd: jitter(690),
        duration: 0.34,
        gain: 0.155,
        vowel: 'aa',
        puffPop: false,
        vibratoHz: 8.5,
        vibratoDepth: 34,
      });
      return 640;
    }

    // 12. Cozy sleepy break purr-sigh "pfff... mmm-brrr..."
    if (type === 'sleepy') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: jitter(420),
        fPeak: jitter(450),
        fEnd: jitter(310),
        duration: 0.23,
        gain: 0.12,
        vowel: 'oo',
        breath: 0.35,
        puffPop: false,
      });
      scheduleBibbleSyllable(ctx, now + 0.26, {
        fStart: jitter(330),
        fPeak: jitter(350),
        fEnd: jitter(250),
        duration: 0.28,
        gain: 0.11,
        vowel: 'mm',
        puffPop: false,
        trillHz: 26,
        trillDepth: 0.25,
      });
      return 600;
    }

    // 13. Hilarious Mermaidia Voice-Changing Berry deep baritone Easter egg ("mhm-mm!")
    if (type === 'deep_berry') {
      scheduleBibbleSyllable(ctx, now, {
        fStart: 138,
        fPeak: 162,
        fEnd: 118,
        duration: 0.19,
        gain: 0.2,
        vowel: 'baritone',
        puffPop: false,
        vibratoHz: 5.5,
        vibratoDepth: 5,
      });
      scheduleBibbleSyllable(ctx, now + 0.21, {
        fStart: 122,
        fPeak: 146,
        fEnd: 96,
        duration: 0.26,
        gain: 0.21,
        vowel: 'baritone',
        puffPop: false,
        vibratoHz: 5.0,
        vibratoDepth: 6,
      });
      return 520;
    }

    // Fallback: classic double hmp-hmp
    return playBibbleEffect('hmp', enabled);
  } catch {
    return 0;
  }
}
