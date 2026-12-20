/**
 * Authentic 2005 Barbie: Fairytopia Bibble Sound Effects Engine.
 * Pure expressive puffball "hmp-hmp!" vocal effects — zero robotic TTS / AI voice.
 */

let audioCtx = null;
let noiseBuffer = null;

function getAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function getSoftNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.65;
  }
  noiseBuffer = buf;
  return buf;
}

/**
 * Synthesizes a single organic Fairytopia Bibble "hmp" / "hmm" puffball syllable:
 *  - Subtle breathy "h-" onset (bandpassed air puff)
 *  - Warm nasal-formant vocal hum "-mm-" (triangle + sine through F1/F2 vocal filters)
 *  - Soft cheek-puff "-p" release closure
 */
function scheduleHmpSyllable(
  ctx,
  startTime,
  {
    fStart = 310,
    fPeak = 415,
    fEnd = 335,
    duration = 0.135,
    gain = 0.14,
    puffPop = true,
    vibratoHz = 0,
    vibratoDepth = 0,
  } = {}
) {
  const t0 = startTime;
  const tPeak = t0 + duration * 0.42;
  const tEnd = t0 + duration;

  // 1. Soft breathy "h-" air onset
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getSoftNoiseBuffer(ctx);
  const breathFilter = ctx.createBiquadFilter();
  breathFilter.type = 'bandpass';
  breathFilter.frequency.setValueAtTime(1250, t0);
  breathFilter.Q.setValueAtTime(1.8, t0);

  const breathGain = ctx.createGain();
  breathGain.gain.setValueAtTime(0.0001, t0);
  breathGain.gain.linearRampToValueAtTime(gain * 0.18, t0 + 0.014);
  breathGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(0.045, duration * 0.4));

  noiseSrc.connect(breathFilter);
  breathFilter.connect(breathGain);
  breathGain.connect(ctx.destination);
  noiseSrc.start(t0);
  noiseSrc.stop(t0 + 0.055);

  // 2. Warm closed-mouth "-mm-" vocal oscillators (triangle + mellow sine)
  const oscMain = ctx.createOscillator();
  const oscSub = ctx.createOscillator();
  oscMain.type = 'triangle';
  oscSub.type = 'sine';

  oscMain.frequency.setValueAtTime(fStart, t0);
  oscMain.frequency.exponentialRampToValueAtTime(fPeak, tPeak);
  oscMain.frequency.exponentialRampToValueAtTime(fEnd, tEnd);

  oscSub.frequency.setValueAtTime(fStart * 0.5, t0);
  oscSub.frequency.exponentialRampToValueAtTime(fPeak * 0.5, tPeak);
  oscSub.frequency.exponentialRampToValueAtTime(fEnd * 0.5, tEnd);

  // Optional cute vibrato (used for dramatic opera wobble or happy trill)
  let lfo = null;
  if (vibratoHz > 0 && vibratoDepth > 0) {
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(vibratoHz, t0);
    lfoGain.gain.setValueAtTime(vibratoDepth, t0);
    lfo.connect(lfoGain);
    lfoGain.connect(oscMain.frequency);
    lfo.start(t0);
    lfo.stop(tEnd + 0.03);
  }

  // Dual formant shaping (F1 ~460 Hz nasal hum, F2 ~1120 Hz cute puffball resonance)
  const f1 = ctx.createBiquadFilter();
  f1.type = 'lowpass';
  f1.frequency.setValueAtTime(1180, t0);
  f1.Q.setValueAtTime(1.4, t0);

  const fNasal = ctx.createBiquadFilter();
  fNasal.type = 'peaking';
  fNasal.frequency.setValueAtTime(520, t0);
  fNasal.Q.setValueAtTime(2.6, t0);
  fNasal.gain.setValueAtTime(6.5, t0);

  const vGain = ctx.createGain();
  vGain.gain.setValueAtTime(0.0001, t0);
  vGain.gain.linearRampToValueAtTime(gain, t0 + 0.022);
  vGain.gain.setValueAtTime(gain * 0.92, tEnd - 0.028);
  vGain.gain.exponentialRampToValueAtTime(0.0001, tEnd + 0.015);

  const subMix = ctx.createGain();
  subMix.gain.setValueAtTime(0.32, t0);

  oscMain.connect(fNasal);
  oscSub.connect(subMix);
  subMix.connect(fNasal);
  fNasal.connect(f1);
  f1.connect(vGain);
  vGain.connect(ctx.destination);

  oscMain.start(t0);
  oscSub.start(t0);
  oscMain.stop(tEnd + 0.025);
  oscSub.stop(tEnd + 0.025);

  // 3. Cute soft "-p!" lip-pop closure at syllable end
  if (puffPop) {
    const popT = tEnd - 0.018;
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(Math.max(180, fEnd * 0.92), popT);
    popOsc.frequency.exponentialRampToValueAtTime(135, popT + 0.022);
    popGain.gain.setValueAtTime(0.0001, popT);
    popGain.gain.linearRampToValueAtTime(gain * 0.45, popT + 0.006);
    popGain.gain.exponentialRampToValueAtTime(0.0001, popT + 0.025);
    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(popT);
    popOsc.stop(popT + 0.03);
  }
}

/**
 * Plays a cute Fairytopia Bibble sound effect ("hmp-hmp!", excited chirps, sassy "hmmmph!", etc.)
 * Returns the approximate duration in ms so the UI can bounce Bibble in sync!
 */
export function playBibbleEffect(type = 'hmp', enabled = true) {
  if (!enabled) return 0;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return 0;
    const now = ctx.currentTime + 0.01;

    if (type === 'tap') {
      // Tiny quick single "hmp!" puff
      scheduleHmpSyllable(ctx, now, {
        fStart: 360,
        fPeak: 455,
        fEnd: 375,
        duration: 0.095,
        gain: 0.095,
        puffPop: true,
      });
      return 180;
    }

    if (type === 'hmp' || type === 'welcome') {
      // Classic Fairytopia Bibble double "hmp-hmp!"
      scheduleHmpSyllable(ctx, now, {
        fStart: 315,
        fPeak: 410,
        fEnd: 335,
        duration: 0.125,
        gain: 0.14,
        puffPop: true,
      });
      scheduleHmpSyllable(ctx, now + 0.155, {
        fStart: 345,
        fPeak: 465,
        fEnd: 380,
        duration: 0.145,
        gain: 0.15,
        puffPop: true,
      });
      return 420;
    }

    if (type === 'poke') {
      // Playful 3-syllable Bibble chatter "hmp-hm-hmp!"
      scheduleHmpSyllable(ctx, now, {
        fStart: 330,
        fPeak: 430,
        fEnd: 345,
        duration: 0.11,
        gain: 0.135,
        puffPop: true,
      });
      scheduleHmpSyllable(ctx, now + 0.13, {
        fStart: 380,
        fPeak: 490,
        fEnd: 410,
        duration: 0.105,
        gain: 0.14,
        puffPop: true,
      });
      scheduleHmpSyllable(ctx, now + 0.255, {
        fStart: 355,
        fPeak: 515,
        fEnd: 435,
        duration: 0.15,
        gain: 0.15,
        puffPop: true,
      });
      return 500;
    }

    if (type === 'celebrate' || type === 'happy') {
      // Excited happy Bibble "hmp-hmp-whee!" + fairy shimmer
      scheduleHmpSyllable(ctx, now, {
        fStart: 340,
        fPeak: 455,
        fEnd: 375,
        duration: 0.105,
        gain: 0.14,
        puffPop: true,
      });
      scheduleHmpSyllable(ctx, now + 0.125, {
        fStart: 390,
        fPeak: 520,
        fEnd: 440,
        duration: 0.11,
        gain: 0.145,
        puffPop: true,
      });
      scheduleHmpSyllable(ctx, now + 0.255, {
        fStart: 440,
        fPeak: 640,
        fEnd: 590,
        duration: 0.21,
        gain: 0.15,
        puffPop: false,
        vibratoHz: 11,
        vibratoDepth: 14,
      });

      // Tiny fairy-dust sparkle bell after the happy chirp
      [880, 1175].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        const st = now + 0.34 + idx * 0.065;
        o.frequency.setValueAtTime(freq, st);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.045, st + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.22);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(st);
        o.stop(st + 0.24);
      });
      return 600;
    }

    if (type === 'side_eye' || type === 'wrong') {
      // Sassy pouty Bibble "hmmmph!" (sceptical dip)
      scheduleHmpSyllable(ctx, now, {
        fStart: 325,
        fPeak: 350,
        fEnd: 235,
        duration: 0.22,
        gain: 0.15,
        puffPop: true,
      });
      scheduleHmpSyllable(ctx, now + 0.25, {
        fStart: 270,
        fPeak: 295,
        fEnd: 225,
        duration: 0.13,
        gain: 0.12,
        puffPop: true,
      });
      return 480;
    }

    if (type === 'thinking') {
      // Curious tilted-head "hmm? hmp!"
      scheduleHmpSyllable(ctx, now, {
        fStart: 295,
        fPeak: 395,
        fEnd: 430,
        duration: 0.18,
        gain: 0.13,
        puffPop: false,
      });
      scheduleHmpSyllable(ctx, now + 0.21, {
        fStart: 365,
        fPeak: 445,
        fEnd: 380,
        duration: 0.11,
        gain: 0.12,
        puffPop: true,
      });
      return 420;
    }

    if (type === 'panic') {
      // Cute dramatic Fairytopia Bibble "hmp-hmp—waaah!" (soft wobbly opera trill)
      scheduleHmpSyllable(ctx, now, {
        fStart: 390,
        fPeak: 495,
        fEnd: 410,
        duration: 0.095,
        gain: 0.135,
        puffPop: true,
      });
      scheduleHmpSyllable(ctx, now + 0.115, {
        fStart: 430,
        fPeak: 545,
        fEnd: 455,
        duration: 0.095,
        gain: 0.14,
        puffPop: true,
      });
      scheduleHmpSyllable(ctx, now + 0.23, {
        fStart: 560,
        fPeak: 615,
        fEnd: 430,
        duration: 0.27,
        gain: 0.14,
        puffPop: false,
        vibratoHz: 14,
        vibratoDepth: 22,
      });
      return 580;
    }

    if (type === 'sleepy') {
      // Cozy sleepy Bibble "hmm... mmm..."
      scheduleHmpSyllable(ctx, now, {
        fStart: 310,
        fPeak: 330,
        fEnd: 245,
        duration: 0.24,
        gain: 0.11,
        puffPop: false,
      });
      scheduleHmpSyllable(ctx, now + 0.28, {
        fStart: 255,
        fPeak: 265,
        fEnd: 205,
        duration: 0.26,
        gain: 0.09,
        puffPop: false,
      });
      return 600;
    }

    // Fallback: classic double hmp-hmp
    scheduleHmpSyllable(ctx, now, { fStart: 315, fPeak: 410, fEnd: 335, duration: 0.125, gain: 0.14 });
    scheduleHmpSyllable(ctx, now + 0.155, { fStart: 345, fPeak: 465, fEnd: 380, duration: 0.145, gain: 0.15 });
    return 400;
  } catch {
    return 0;
  }
}
