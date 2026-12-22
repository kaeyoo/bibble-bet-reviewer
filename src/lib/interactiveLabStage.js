/**
 * Direct-Manipulation Interactive Virtual Lab Bench (SVG + Pointer Events).
 * Supports touch & mouse dragging, pouring, dipping, aiming, firing, and swirling
 * directly on the apparatus for all 6 StudyBibble experiments with zero camera wobble.
 */

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function phToColor(ph) {
  if (ph < 8.2) return { fill: '#D9F1F8', stroke: '#7CC3D1', label: 'Colorless (acidic)' };
  if (ph <= 9.6) return { fill: '#F9C6DE', stroke: '#DF88E1', label: 'Faint pink (endpoint!)' };
  return { fill: '#D9389C', stroke: '#9B1D6E', label: 'Deep magenta (overshot!)' };
}

function clientToSvg(svg, clientX, clientY) {
  try {
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const res = pt.matrixTransform(ctm.inverse());
      return { x: res.x, y: res.y };
    }
  } catch {
    // fallback below
  }
  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const x = ((clientX - rect.left) / Math.max(1, rect.width)) * vb.width;
  const y = ((clientY - rect.top) / Math.max(1, rect.height)) * vb.height;
  return { x, y };
}

function hitTarget(svg, clientX, clientY, targetSelector) {
  const el = svg.querySelector(targetSelector);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const pad = 22;
  return clientX >= r.left - pad && clientX <= r.right + pad && clientY >= r.top - pad && clientY <= r.bottom + pad;
}

/**
 * Renders the live direct-manipulation bench for the active experiment & step.
 */
export function renderInteractiveLabStage(container, ctx) {
  if (!container || !ctx?.exp) return;
  const { exp, step, stepIdx, chem, hideGuidance, showGhost, onCompleteStep, onWrongAction, onTitrate, onSwirl, onToast, onSubState, playFx } = ctx;

  const isDark = document.body.classList.contains('theme-dark');
  const wallBg = isDark ? '#21183A' : '#FBF4FD';
  const benchTop = isDark ? '#322652' : '#EAE0F2';
  const benchFront = isDark ? '#261C42' : '#D9CBE6';
  const ink = isDark ? '#F5EEFF' : '#2A1F4A';
  const muted = isDark ? '#B7A6D6' : '#6A5A86';
  const glassFill = isDark ? 'rgba(200,235,248,0.16)' : 'rgba(255,255,255,0.72)';
  const glassStroke = isDark ? '#9EB4D1' : '#6A5A86';

  // Ensure sub-interaction state bag exists
  if (!chem.sub) chem.sub = {};

  let stageHtml = '';
  let instructionBanner = '';
  let ghostCoords = null; // { x1, y1, x2, y2 }

  // ===========================================================================
  // 1. ACID-BASE TITRATION INTERACTIVE BENCH
  // ===========================================================================
  if (exp.id === 'titration') {
    const col = phToColor(chem.ph || 1.0);
    const totalMl = Math.min(50, Math.max(0, (chem.vInitial || 0.4) + (chem.vAdded || 0)));
    const buretteFilled = stepIdx > 3 || (stepIdx === 3 && Boolean(chem.sub.filled));
    const buretteMounted = stepIdx >= 2;
    const flaskHasHcl = stepIdx > 5 || (stepIdx === 5 && Boolean(chem.sub.hclAdded));
    const fillFrac = buretteFilled ? Math.max(0.06, (50 - totalMl) / 50) : 0;
    const liqH = Math.round(fillFrac * 124);
    const liqY = 186 - liqH;
    const ppeDone = stepIdx >= 1;
    const bubblePresent = stepIdx === 3 && Boolean(chem.sub.filled) && !chem.sub.purged;
    const loupeOpen = (stepIdx === 4 || stepIdx === 7) && chem.sub.loupeOpen;

    if (step.id === 'ppe') {
      instructionBanner = 'Drag the Safety Goggles & Gloves onto Bibble to suit up!';
      ghostCoords = { x1: 112, y1: 235, x2: 530, y2: 215 };
    } else if (step.id === 'collect') {
      instructionBanner = 'Drag the 50 mL Burette from the rack into the glowing Ring Stand clamp!';
      ghostCoords = { x1: 112, y1: 170, x2: 318, y2: 135 };
    } else if (step.id === 'rinse') {
      instructionBanner = 'Drag the NaOH Titrant bottle over the Burette top to rinse the walls!';
      ghostCoords = { x1: 486, y1: 220, x2: 318, y2: 64 };
    } else if (step.id === 'fill') {
      instructionBanner = chem.sub.filled
        ? 'Now tap the glowing air bubble at the burette tip to purge it!'
        : 'Drag the NaOH bottle to fill the burette near 0.00 mL, then purge the tip bubble!';
      ghostCoords = chem.sub.filled
        ? { tap: true, x: 318, y: 205, label: 'Tap bubble' }
        : { x1: 486, y1: 184, x2: 318, y2: 64, label: 'Fill NaOH' };
    } else if (step.id === 'init_read') {
      instructionBanner = loupeOpen
        ? `Eye-level meniscus confirmed at ${chem.vInitial.toFixed(2)} mL — tap Record reading!`
        : 'Tap the glowing Eye-Level Meniscus Loupe on the burette to read without parallax!';
      ghostCoords = loupeOpen
        ? { tap: true, x: 499, y: 222, label: 'Tap Record' }
        : { tap: true, x: 354, y: Math.max(76, liqY) - 10, label: 'Tap Zoom' };
    } else if (step.id === 'pipette') {
      instructionBanner = chem.sub.hclAdded
        ? 'Now drag the Phenolphthalein dropper over the Erlenmeyer flask!'
        : 'Drag the 25 mL HCl Pipette over the Erlenmeyer flask to dispense analyte!';
      ghostCoords = chem.sub.hclAdded
        ? { x1: 554, y1: 184, x2: 334, y2: 238, label: 'Add drops' }
        : { x1: 120, y1: 180, x2: 302, y2: 238, label: 'Dispense HCl' };
    } else if (step.id === 'titrate') {
      instructionBanner = 'Drag the Stopcock Valve right to pour NaOH, drag the Flask to swirl, and stop at FAINT PINK!';
      ghostCoords = { tap: true, x: 318, y: 188, label: 'Tap / pour' };
    } else if (step.id === 'final_read') {
      instructionBanner = loupeOpen
        ? 'Final meniscus verified at eye level — tap Finish & compute %RSD!'
        : 'Tap the glowing Eye-Level Loupe on the burette to confirm your final reading!';
      ghostCoords = loupeOpen
        ? { tap: true, x: 499, y: 222, label: 'Tap Record' }
        : { tap: true, x: 354, y: Math.max(76, liqY) - 10, label: 'Tap Zoom' };
    }

    stageHtml = `
      <!-- Ring Stand -->
      <g>
        <rect x="236" y="294" width="142" height="12" rx="5" fill="#5C4F78"/>
        <rect x="256" y="42" width="8" height="254" rx="4" fill="#9A8BB5"/>
        <rect x="262" y="108" width="58" height="8" rx="3" fill="#5C4F78"/>
        ${step.id === 'collect' ? `
          <g data-lab-target="stand-clamp" class="il-target-pulse">
            <rect x="296" y="62" width="44" height="142" rx="12" fill="rgba(166,61,184,0.12)" stroke="#A63DB8" stroke-width="2.5" stroke-dasharray="6 5"/>
            <text x="318" y="138" text-anchor="middle" font-size="10" font-weight="800" fill="#A63DB8">Drop Burette</text>
          </g>
        ` : ''}
      </g>

      <!-- Magnetic Stirrer -->
      <g>
        <rect x="278" y="276" width="80" height="20" rx="6" fill="${isDark ? '#3F3063' : '#FFFFFF'}" stroke="${glassStroke}" stroke-width="2"/>
        <circle cx="294" cy="286" r="5" fill="#8FC9D4"/>
        <circle cx="342" cy="286" r="4" fill="#A63DB8"/>
      </g>

      <!-- Burette mounted on stand -->
      ${buretteMounted ? `
        <g id="ilBuretteMounted">
          ${(step.id === 'rinse' || (step.id === 'fill' && !chem.sub.filled)) ? `
            <g data-lab-target="burette-top" class="il-target-pulse">
              <circle cx="318" cy="58" r="28" fill="rgba(166,61,184,0.14)" stroke="#A63DB8" stroke-width="2.5" stroke-dasharray="5 4"/>
              <text x="318" y="38" text-anchor="middle" font-size="9.5" font-weight="800" fill="#A63DB8">Pour here</text>
            </g>
          ` : ''}
          <!-- Funnel / top rim -->
          <path d="M306 54h24l-5 10h-14z" fill="${glassFill}" stroke="${glassStroke}" stroke-width="1.8"/>
          <!-- Burette body -->
          <rect x="309" y="62" width="18" height="128" rx="3" fill="${glassFill}" stroke="${glassStroke}" stroke-width="2"/>
          <!-- Liquid inside burette -->
          ${buretteFilled ? `
            <rect x="311" y="${liqY}" width="14" height="${liqH}" fill="#9FD8E8" opacity="0.85"/>
            <path d="M311 ${liqY} Q318 ${liqY + 4} 325 ${liqY}" fill="none" stroke="#26707E" stroke-width="2"/>
          ` : ''}
          <!-- Graduations -->
          ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<line x1="309" y1="${74 + i * 18}" x2="${i % 2 === 0 ? 319 : 315}" y2="${74 + i * 18}" stroke="${glassStroke}" stroke-width="1.2"/>`).join('')}
          <!-- Stopcock Valve -->
          <g class="${step.id === 'titrate' ? 'il-clickable' : ''}" data-lab-tap="stopcock-drop">
            <rect x="304" y="191" width="28" height="10" rx="4" fill="#A63DB8"/>
            <circle cx="318" cy="196" r="4" fill="#F7D060"/>
          </g>
          <!-- Tip -->
          <path d="M315 201h6l-2 16h-2z" fill="${glassFill}" stroke="${glassStroke}" stroke-width="1.5"/>
          <!-- Falling drop animation -->
          <circle id="ilAnimDrop" cx="318" cy="224" r="4" fill="#7CC3D1" opacity="0"/>
          <!-- Air bubble to purge on Step 4 -->
          ${bubblePresent && chem.sub.filled ? `
            <g data-lab-tap="purge-bubble" class="il-clickable il-target-pulse">
              <circle cx="318" cy="211" r="14" fill="rgba(247,208,96,0.28)" stroke="#A63DB8" stroke-width="2" stroke-dasharray="4 3"/>
              <circle cx="318" cy="211" r="4" fill="#FFFFFF" stroke="#26707E" stroke-width="1.5"/>
              <text x="366" y="214" font-size="10.5" font-weight="800" fill="#A63DB8">Tap to purge bubble!</text>
            </g>
          ` : ''}
          <!-- Eye-level Meniscus Loupe button on Steps 5 & 8 -->
          ${(step.id === 'init_read' || step.id === 'final_read') && !loupeOpen ? `
            <g data-lab-tap="open-loupe" class="il-clickable il-target-pulse">
              <circle cx="354" cy="${Math.max(76, liqY)}" r="18" fill="#F7E6F8" stroke="#A63DB8" stroke-width="2.5"/>
              <text x="354" y="${Math.max(76, liqY) + 4}" text-anchor="middle" font-size="10" font-weight="800" fill="#7A3FA8">Zoom</text>
            </g>
          ` : ''}
        </g>
      ` : ''}

      <!-- Erlenmeyer Flask on Stirrer (draggable left-right to swirl during titration!) -->
      <g id="ilFlaskGroup" ${step.id === 'titrate' ? 'data-lab-swirl="flask" class="il-draggable"' : ''}>
        ${step.id === 'pipette' ? `
          <g data-lab-target="flask-mouth" class="il-target-pulse">
            <circle cx="318" cy="242" r="32" fill="rgba(166,61,184,0.12)" stroke="#A63DB8" stroke-width="2.5" stroke-dasharray="5 4"/>
          </g>
        ` : ''}
        <path d="M308 228h20v12l16 32a5 5 0 0 1-4.5 7H296.5a5 5 0 0 1-4.5-7l16-32z" fill="${glassFill}" stroke="${glassStroke}" stroke-width="2.2" stroke-linejoin="round"/>
        ${flaskHasHcl ? `
          <path d="M302 256h32l8 16a4 4 0 0 1-3.5 6h-41a4 4 0 0 1-3.5-6z" fill="${col.fill}" stroke="${col.stroke}" stroke-width="1.2"/>
          <rect x="310" y="271" width="16" height="4" rx="2" fill="#FFFFFF" opacity="0.9"/>
        ` : ''}
        ${step.id === 'titrate' ? `<text x="318" y="318" text-anchor="middle" font-size="10" font-weight="800" fill="${muted}">Drag flask ↔ to swirl</text>` : ''}
      </g>

      <!-- Live Digital Readout Pill on wall -->
      <g>
        <rect x="16" y="14" width="186" height="54" rx="12" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="${isDark ? '#46356B' : '#EEDDF0'}" stroke-width="1.8"/>
        <text x="28" y="34" font-size="10" font-weight="800" fill="${muted}">BURETTE · pH MONITOR</text>
        <text x="28" y="54" font-size="15" font-weight="800" font-family="monospace" fill="${ink}">${buretteFilled ? totalMl.toFixed(2) : '0.00'} mL · pH ${(chem.ph || 1).toFixed(2)}</text>
      </g>

      <!-- Step 1: Safety PPE Station + Bibble Avatar Target -->
      ${step.id === 'ppe' ? `
        <g data-lab-target="bibble-ppe" class="il-target-pulse">
          <circle cx="530" cy="210" r="50" fill="rgba(143,201,212,0.22)" stroke="#26707E" stroke-width="2.5" stroke-dasharray="6 5"/>
          <image href="/sprites/bibble_welcome_flask.png" x="490" y="168" width="80" height="80"/>
          <text x="530" y="274" text-anchor="middle" font-size="11" font-weight="800" fill="#26707E">Drop PPE on Bibble</text>
        </g>
        <g data-lab-drag="ppe-kit" class="il-draggable">
          <rect x="52" y="200" width="120" height="72" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <path d="M74 232c0-10 8-14 18-14h40c10 0 18 4 18 14v6H74z" fill="#CFE7F0" stroke="#6A5A86" stroke-width="1.8"/>
          <circle cx="96" cy="235" r="9" fill="#FFFFFF" stroke="#6A5A86" stroke-width="1.8"/>
          <circle cx="128" cy="235" r="9" fill="#FFFFFF" stroke="#6A5A86" stroke-width="1.8"/>
          <text x="112" y="262" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7A3FA8">Goggles &amp; Gloves</text>
        </g>
      ` : `
        <!-- Bibble wearing lab coat in corner once PPE is equipped -->
        <g opacity="0.95">
          <image href="/sprites/bibble_lab_coat.webp" x="554" y="16" width="66" height="66"/>
          ${ppeDone ? `<rect x="552" y="80" width="70" height="18" rx="9" fill="#DDF0E3"/><text x="587" y="92" text-anchor="middle" font-size="9" font-weight="800" fill="#4E7D63">PPE ON ✓</text>` : ''}
        </g>
      `}

      <!-- Step 2: Unmounted Burette on left rack (draggable!) -->
      ${step.id === 'collect' ? `
        <g data-lab-drag="burette-item" class="il-draggable">
          <rect x="64" y="102" width="96" height="136" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <rect x="104" y="114" width="16" height="90" rx="3" fill="#E3F3F6" stroke="#6A5A86" stroke-width="2"/>
          <rect x="98" y="186" width="28" height="8" rx="3" fill="#A63DB8"/>
          <text x="112" y="226" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7A3FA8">50 mL Burette</text>
        </g>
      ` : ''}

      <!-- Steps 3 & 4: Draggable NaOH Reagent Bottle (+ wrong decoy on Step 3) -->
      ${(step.id === 'rinse' || (step.id === 'fill' && !chem.sub.filled)) ? `
        <g data-lab-drag="naoh-bottle" class="il-draggable">
          <rect x="438" y="176" width="96" height="106" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <rect x="468" y="198" width="36" height="54" rx="6" fill="#9FD8E8" stroke="#26707E" stroke-width="2"/>
          <rect x="476" y="188" width="20" height="10" rx="2" fill="#5C4F78"/>
          <text x="486" y="230" text-anchor="middle" font-size="10" font-weight="800" fill="#2A1F4A">NaOH</text>
          <text x="486" y="272" text-anchor="middle" font-size="10" font-weight="800" fill="#7A3FA8">${step.id === 'rinse' ? 'Rinse NaOH' : 'Fill NaOH'}</text>
        </g>
        ${step.id === 'rinse' ? `
          <g data-lab-drag="water-wrong" class="il-draggable">
            <rect x="70" y="196" width="94" height="86" rx="14" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="${glassStroke}" stroke-width="1.8"/>
            <rect x="102" y="212" width="30" height="42" rx="5" fill="#E3F3F6" stroke="#6A5A86" stroke-width="1.6"/>
            <text x="117" y="238" text-anchor="middle" font-size="9" font-weight="800" fill="#2A1F4A">H₂O</text>
            <text x="117" y="272" text-anchor="middle" font-size="9.5" font-weight="700" fill="${muted}">Water only</text>
          </g>
        ` : ''}
      ` : ''}

      <!-- Step 6: Draggable 25 mL HCl Pipette + Phenolphthalein Dropper -->
      ${step.id === 'pipette' ? `
        ${!chem.sub.hclAdded ? `
          <g data-lab-drag="hcl-pipette" class="il-draggable">
            <rect x="64" y="166" width="112" height="106" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
            <rect x="115" y="178" width="10" height="68" rx="4" fill="#CBEAF4" stroke="#26707E" stroke-width="1.8"/>
            <ellipse cx="120" cy="212" rx="11" ry="15" fill="#9FD8E8" stroke="#26707E" stroke-width="1.8"/>
            <text x="120" y="262" text-anchor="middle" font-size="10" font-weight="800" fill="#7A3FA8">25 mL HCl Pipette</text>
          </g>
        ` : `
          <g data-lab-drag="indicator-dropper" class="il-draggable">
            <rect x="498" y="182" width="112" height="98" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
            <rect x="546" y="198" width="16" height="44" rx="5" fill="#F9C6DE" stroke="#A63DB8" stroke-width="1.8"/>
            <circle cx="554" cy="194" r="6" fill="#A63DB8"/>
            <text x="554" y="266" text-anchor="middle" font-size="9.5" font-weight="800" fill="#7A3FA8">Phenolphthalein</text>
          </g>
        `}
      ` : ''}

      <!-- Eye-level Meniscus Zoom Overlay (Steps 5 & 8) -->
      ${loupeOpen ? `
        <g>
          <rect x="382" y="88" width="234" height="158" rx="18" fill="${isDark ? '#281E46' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="499" y="112" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7A3FA8">EYE-LEVEL MENISCUS ZOOM</text>
          <rect x="458" y="124" width="82" height="72" rx="8" fill="#E3F3F6" stroke="#26707E" stroke-width="2"/>
          <rect x="460" y="158" width="78" height="36" fill="#8FC9D4" opacity="0.7"/>
          <path d="M460 154 Q499 166 538 154" fill="none" stroke="#26707E" stroke-width="3"/>
          <line x1="452" y1="160" x2="546" y2="160" stroke="#A63DB8" stroke-width="1.6" stroke-dasharray="4 3"/>
          <text x="499" y="214" text-anchor="middle" font-size="13" font-weight="800" font-family="monospace" fill="${ink}">${totalMl.toFixed(2)} mL (0° parallax)</text>
          <g data-lab-tap="confirm-loupe" class="il-clickable">
            <rect x="424" y="222" width="150" height="34" rx="12" fill="#A63DB8"/>
            <text x="499" y="243" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">Record ${totalMl.toFixed(2)} mL ✓</text>
          </g>
        </g>
      ` : ''}
    `;
  }

  // ===========================================================================
  // 2. PREPARING A STANDARD SOLUTION (ANALYTICAL BALANCE + VOLUMETRIC FLASK)
  // ===========================================================================
  else if (exp.id === 'standard') {
    const boatOnPan = stepIdx >= 2 || chem.sub.boatOnPan;
    const tared = stepIdx >= 2;
    const scoops = chem.sub.scoops || 0;
    const curMass = stepIdx >= 3 ? chem.khpMass : tared ? Number(((chem.khpMass / 3) * scoops).toFixed(4)) : boatOnPan ? 1.428 : 0.0;
    const transferred = stepIdx >= 4;
    const filledMark = stepIdx >= 5 || (chem.sub.fillPct || 0) >= 100;
    const fillPct = filledMark ? 100 : transferred ? Math.max(25, chem.sub.fillPct || 25) : 0;

    if (step.id === 'ppe') {
      instructionBanner = 'Drag Safety PPE onto Bibble to start weighing KHP!';
      ghostCoords = { x1: 112, y1: 196, x2: 510, y2: 96 };
    } else if (step.id === 'tare') {
      instructionBanner = boatOnPan
        ? 'Now tap the glowing TARE button on the balance to zero out the boat!'
        : 'Drag the Weighing Boat onto the Analytical Balance pan, then press TARE!';
      ghostCoords = boatOnPan ? { tap: true, x: 345, y: 244, label: 'Tap TARE' } : { x1: 108, y1: 198, x2: 288, y2: 184 };
    } else if (step.id === 'weigh') {
      instructionBanner = `Drag the KHP Spatula onto the balance pan (${scoops}/3 scoops → target ${chem.khpMass.toFixed(4)} g)!`;
      ghostCoords = { x1: 108, y1: 188, x2: 288, y2: 184 };
    } else if (step.id === 'transfer') {
      instructionBanner = 'Drag the weighed KHP Boat over the 250 mL Volumetric Flask funnel!';
      ghostCoords = { x1: 288, y1: 186, x2: 492, y2: 146 };
    } else if (step.id === 'mark') {
      instructionBanner = 'Drag the Distilled Water Wash Bottle over the flask neck to fill to the 250.0 mL meniscus!';
      ghostCoords = { x1: 112, y1: 180, x2: 492, y2: 142 };
    }

    stageHtml = `
      <!-- Analytical Balance -->
      <g>
        <rect x="206" y="128" width="164" height="106" rx="10" fill="${glassFill}" stroke="${glassStroke}" stroke-width="2"/>
        <rect x="196" y="232" width="184" height="66" rx="12" fill="${isDark ? '#3A2C59' : '#FFFFFF'}" stroke="${glassStroke}" stroke-width="2"/>
        <!-- Balance Pan -->
        <rect x="242" y="212" width="92" height="10" rx="4" fill="#9A8BB5"/>
        <!-- Digital LCD -->
        <rect x="218" y="246" width="96" height="34" rx="6" fill="#DDF0E3" stroke="#4E7D63" stroke-width="1.5"/>
        <text x="306" y="268" text-anchor="end" font-size="14" font-weight="800" font-family="monospace" fill="#1E4A34">${curMass.toFixed(4)} g</text>
        <!-- Working TARE button -->
        <g data-lab-tap="balance-tare" class="${step.id === 'tare' && boatOnPan ? 'il-clickable il-target-pulse' : 'il-clickable'}">
          <rect x="322" y="248" width="46" height="30" rx="8" fill="${step.id === 'tare' && boatOnPan ? '#A63DB8' : '#EEDDF0'}"/>
          <text x="345" y="267" text-anchor="middle" font-size="10" font-weight="800" fill="${step.id === 'tare' && boatOnPan ? '#FFFFFF' : '#2A1F4A'}">TARE</text>
        </g>
        ${(step.id === 'tare' && !boatOnPan) || step.id === 'weigh' ? `
          <g data-lab-target="balance-pan" class="il-target-pulse">
            <rect x="234" y="168" width="108" height="46" rx="10" fill="rgba(166,61,184,0.12)" stroke="#A63DB8" stroke-width="2.5" stroke-dasharray="5 4"/>
          </g>
        ` : ''}
        <!-- Weighing boat sitting on pan (draggable to flask on transfer step!) -->
        ${boatOnPan && !transferred ? `
          <g ${step.id === 'transfer' ? 'data-lab-drag="khp-boat" class="il-draggable"' : ''}>
            <path d="M254 202h68l-8 10h-52z" fill="#FFFFFF" stroke="${step.id === 'transfer' ? '#A63DB8' : '#6A5A86'}" stroke-width="2.2"/>
            ${(scoops > 0 || stepIdx >= 3) ? `<path d="M268 202 Q288 188 308 202 Z" fill="#F7E6F8" stroke="#A63DB8" stroke-width="1.4"/>` : ''}
            ${step.id === 'transfer' ? `<text x="288" y="182" text-anchor="middle" font-size="10" font-weight="800" fill="#A63DB8">Drag boat →</text>` : ''}
          </g>
        ` : ''}
      </g>

      <!-- 250 mL Volumetric Flask on right -->
      <g>
        ${(step.id === 'transfer' || step.id === 'mark') ? `
          <g data-lab-target="vol-flask" class="il-target-pulse">
            <circle cx="492" cy="156" r="32" fill="rgba(166,61,184,0.14)" stroke="#A63DB8" stroke-width="2.5" stroke-dasharray="5 4"/>
          </g>
        ` : ''}
        <!-- Flask neck & bulb -->
        <path d="M482 146h20v68l28 48a14 14 0 0 1-12 22h-52a14 14 0 0 1-12-22l28-48z" fill="${glassFill}" stroke="${glassStroke}" stroke-width="2.2"/>
        <!-- Etched 250.0 mL calibration ring -->
        <line x1="478" y1="176" x2="506" y2="176" stroke="#A63DB8" stroke-width="2.2"/>
        <text x="512" y="180" font-size="9" font-weight="800" fill="#7A3FA8">250 mL</text>
        ${fillPct > 0 ? `
          <path d="M466 258h52l10 18a10 10 0 0 1-9 16h-54a10 10 0 0 1-9-16z" fill="#9FD8E8" opacity="0.72"/>
          ${fillPct >= 100 ? `<rect x="484" y="176" width="16" height="84" fill="#9FD8E8" opacity="0.72"/>` : ''}
        ` : ''}
      </g>

      <!-- Step-specific draggable tools on left -->
      ${step.id === 'ppe' ? `
        <g data-lab-target="bibble-ppe" class="il-target-pulse">
          <circle cx="556" cy="84" r="46" fill="rgba(143,201,212,0.22)" stroke="#26707E" stroke-width="2.5" stroke-dasharray="6 5"/>
          <image href="/sprites/bibble_welcome_flask.png" x="520" y="48" width="72" height="72"/>
          <text x="556" y="142" text-anchor="middle" font-size="10" font-weight="800" fill="#26707E">Drop on Bibble</text>
        </g>
        <g data-lab-drag="ppe-kit" class="il-draggable">
          <rect x="52" y="200" width="120" height="72" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="112" y="236" text-anchor="middle" font-size="12" font-weight="800" fill="#7A3FA8">Goggles &amp; Gloves</text>
          <text x="112" y="254" text-anchor="middle" font-size="10" font-weight="700" fill="${muted}">Drag to Bibble</text>
        </g>
      ` : ''}

      ${step.id === 'tare' && !boatOnPan ? `
        <g data-lab-drag="weigh-boat" class="il-draggable">
          <rect x="52" y="200" width="112" height="72" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <path d="M76 234h64l-8 10h-48z" fill="#E3F3F6" stroke="#26707E" stroke-width="2"/>
          <text x="108" y="262" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7A3FA8">Weighing Boat</text>
        </g>
      ` : ''}

      ${step.id === 'weigh' ? `
        <g data-lab-drag="khp-spatula" class="il-draggable">
          <rect x="48" y="190" width="120" height="84" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <line x1="72" y1="238" x2="140" y2="214" stroke="#6A5A86" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="140" cy="212" rx="10" ry="6" fill="#F7E6F8" stroke="#A63DB8" stroke-width="1.6"/>
          <text x="108" y="262" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7A3FA8">KHP Scoop (${scoops}/3)</text>
        </g>
      ` : ''}

      ${step.id === 'mark' ? `
        <g data-lab-drag="wash-bottle" class="il-draggable">
          <rect x="54" y="182" width="116" height="96" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <rect x="92" y="206" width="38" height="48" rx="8" fill="#CBEAF4" stroke="#26707E" stroke-width="2"/>
          <path d="M111 206v-12h20l8 8" fill="none" stroke="#26707E" stroke-width="2.5" stroke-linecap="round"/>
          <text x="112" y="270" text-anchor="middle" font-size="10" font-weight="800" fill="#7A3FA8">Distilled H₂O</text>
        </g>
      ` : ''}
    `;
  }

  // ===========================================================================
  // 3. SERIAL DILUTION & BEER-LAMBERT SPECTROPHOTOMETER
  // ===========================================================================
  else if (exp.id === 'beer') {
    const diluted = stepIdx >= 2;
    const zeroed = stepIdx >= 3;
    const scanned = stepIdx >= 4;
    const absRead = scanned ? (chem.cuso4Unk * 12.1).toFixed(3) : zeroed ? '0.000' : '0.142';

    if (step.id === 'ppe') {
      instructionBanner = 'Drag Safety PPE onto Bibble before handling CuSO₄!';
      ghostCoords = { x1: 112, y1: 198, x2: 492, y2: 112, label: 'Equip PPE' };
    } else if (step.id === 'dilute') {
      instructionBanner = 'Drag the blue CuSO₄ Pipette onto the 3 standard cuvettes to make serial dilutions!';
      ghostCoords = { x1: 110, y1: 184, x2: 306, y2: 206, label: 'Fill standards' };
    } else if (step.id === 'blank') {
      instructionBanner = chem.sub.blankIn
        ? 'Tap the glowing ZERO button at 635 nm to calibrate A = 0.000!'
        : 'Drag the clear Distilled Water Blank cuvette into the Spectrophotometer chamber!';
      ghostCoords = chem.sub.blankIn
        ? { tap: true, x: 443, y: 250, label: 'Tap ZERO' }
        : { x1: 104, y1: 186, x2: 556, y2: 186, label: 'Load blank' };
    } else if (step.id === 'cuvette') {
      instructionBanner = 'Drag the Frosted-Sides CuSO₄ Cuvette into the Spectrophotometer (avoid the Fingerprinted decoy)!';
      ghostCoords = { x1: 108, y1: 140, x2: 556, y2: 184, label: 'Load frosted' };
    } else if (step.id === 'solve') {
      instructionBanner = 'Tap the glowing Calibration Curve readout to compute the unknown [CuSO₄]!';
      ghostCoords = { tap: true, x: 137, y: 152, label: 'Tap Solve' };
    }

    stageHtml = `
      <!-- UV-Vis Spectrophotometer on right -->
      <g>
        <rect x="392" y="176" width="210" height="118" rx="16" fill="${isDark ? '#322552' : '#FFFFFF'}" stroke="${glassStroke}" stroke-width="2.2"/>
        <!-- Digital Display -->
        <rect x="410" y="196" width="112" height="50" rx="8" fill="#1C2C38" stroke="#7CC3D1" stroke-width="1.8"/>
        <text x="420" y="213" font-size="9" font-weight="800" fill="#8FC9D4">635 nm · ABS</text>
        <text x="420" y="236" font-size="18" font-weight="800" font-family="monospace" fill="#9BF2C8">A = ${absRead}</text>
        <!-- ZERO button -->
        <g data-lab-tap="spectro-zero" class="${step.id === 'blank' && chem.sub.blankIn ? 'il-clickable il-target-pulse' : 'il-clickable'}">
          <rect x="410" y="254" width="66" height="28" rx="8" fill="${step.id === 'blank' && chem.sub.blankIn ? '#A63DB8' : '#EEDDF0'}"/>
          <text x="443" y="272" text-anchor="middle" font-size="10.5" font-weight="800" fill="${step.id === 'blank' && chem.sub.blankIn ? '#FFFFFF' : '#2A1F4A'}">ZERO</text>
        </g>
        <!-- Cuvette Slot -->
        <rect x="540" y="192" width="44" height="68" rx="8" fill="${isDark ? '#1B1233' : '#F2ECF9'}" stroke="${glassStroke}" stroke-width="2"/>
        ${(step.id === 'blank' && !chem.sub.blankIn) || step.id === 'cuvette' ? `
          <g data-lab-target="spectro-slot" class="il-target-pulse">
            <rect x="532" y="170" width="60" height="96" rx="12" fill="rgba(166,61,184,0.14)" stroke="#A63DB8" stroke-width="2.5" stroke-dasharray="5 4"/>
          </g>
        ` : ''}
        ${(chem.sub.blankIn || scanned) ? `
          <rect x="550" y="200" width="24" height="52" rx="4" fill="${scanned ? '#4BA3D9' : '#E3F3F6'}" stroke="#26707E" stroke-width="1.8"/>
          <line x1="528" y1="226" x2="594" y2="226" stroke="#F7D060" stroke-width="3" opacity="0.85"/>
        ` : ''}
      </g>

      <!-- 3 Standard Cuvettes Rack in center -->
      <g ${step.id === 'dilute' ? 'data-lab-target="cuvette-rack" class="il-target-pulse"' : ''}>
        <rect x="242" y="266" width="128" height="22" rx="6" fill="#9A8BB5"/>
        ${[
          { x: 256, c: '#CBEAF4', lbl: '0.02M' },
          { x: 294, c: '#7CC3E6', lbl: '0.05M' },
          { x: 332, c: '#3C93CC', lbl: '0.10M' },
        ].map((cv) => `
          <rect x="${cv.x}" y="210" width="24" height="56" rx="3" fill="${diluted ? cv.c : glassFill}" stroke="${glassStroke}" stroke-width="1.8"/>
          <text x="${cv.x + 12}" y="281" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FFFFFF">${cv.lbl}</text>
        `).join('')}
      </g>

      ${step.id === 'ppe' ? `
        <g data-lab-target="bibble-ppe" class="il-target-pulse">
          <circle cx="530" cy="110" r="44" fill="rgba(143,201,212,0.22)" stroke="#26707E" stroke-width="2.5" stroke-dasharray="6 5"/>
          <image href="/sprites/bibble_welcome_flask.png" x="494" y="74" width="72" height="72"/>
        </g>
        <g data-lab-drag="ppe-kit" class="il-draggable">
          <rect x="52" y="200" width="120" height="72" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="112" y="236" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7A3FA8">Goggles &amp; Gloves</text>
          <text x="112" y="254" text-anchor="middle" font-size="10" font-weight="700" fill="${muted}">Drag to Bibble</text>
        </g>
      ` : ''}

      ${step.id === 'dilute' ? `
        <g data-lab-drag="cuso4-pipette" class="il-draggable">
          <rect x="52" y="182" width="118" height="96" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <rect x="106" y="196" width="10" height="54" rx="4" fill="#3C93CC" stroke="#26707E" stroke-width="1.8"/>
          <text x="111" y="268" text-anchor="middle" font-size="10" font-weight="800" fill="#7A3FA8">0.20 M CuSO₄</text>
        </g>
      ` : ''}

      ${step.id === 'blank' && !chem.sub.blankIn ? `
        <g data-lab-drag="blank-cuvette" class="il-draggable">
          <rect x="52" y="186" width="108" height="90" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <rect x="94" y="198" width="24" height="48" rx="3" fill="#E3F3F6" stroke="#26707E" stroke-width="2"/>
          <text x="106" y="264" text-anchor="middle" font-size="10" font-weight="800" fill="#7A3FA8">H₂O Blank</text>
        </g>
      ` : ''}

      ${step.id === 'cuvette' ? `
        <g data-lab-drag="frosted-cuvette" class="il-draggable">
          <rect x="44" y="138" width="132" height="72" rx="14" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <rect x="58" y="152" width="18" height="44" rx="3" fill="#4BA3D9" stroke="#26707E" stroke-width="2"/>
          <text x="122" y="170" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7A3FA8">Hold frosted</text>
          <text x="122" y="186" text-anchor="middle" font-size="9.5" font-weight="700" fill="${muted}">Clean optical path</text>
        </g>
        <g data-lab-drag="clear-wrong" class="il-draggable">
          <rect x="44" y="220" width="132" height="66" rx="14" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="${glassStroke}" stroke-width="1.8"/>
          <text x="110" y="248" text-anchor="middle" font-size="10" font-weight="800" fill="${ink}">Hold clear face</text>
          <text x="110" y="264" text-anchor="middle" font-size="9" font-weight="700" fill="${muted}">(Leaves smudges)</text>
        </g>
      ` : ''}

      ${step.id === 'solve' ? `
        <g data-lab-tap="solve-beer" class="il-clickable il-target-pulse">
          <rect x="34" y="54" width="206" height="122" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="137" y="76" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7A3FA8">BEER-LAMBERT FIT (R² = 0.9992)</text>
          <line x1="60" y1="142" x2="214" y2="92" stroke="#A63DB8" stroke-width="2.5"/>
          <circle cx="88" cy="133" r="4" fill="#26707E"/><circle cx="136" cy="117" r="4" fill="#26707E"/><circle cx="188" cy="100" r="4" fill="#26707E"/>
          <rect x="64" y="148" width="146" height="22" rx="8" fill="#A63DB8"/>
          <text x="137" y="162" text-anchor="middle" font-size="10" font-weight="800" fill="#FFFFFF">Solve Unknown [CuSO₄]</text>
        </g>
      ` : ''}
    `;
  }

  // ===========================================================================
  // 4. BUFFER PREPARATION & pH METER
  // ===========================================================================
  else if (exp.id === 'buffer') {
    const calDone = chem.sub.calSet || [];
    const phDisplay = stepIdx >= 3 ? '4.76' : calDone.length ? `${calDone[calDone.length - 1]}.00` : '7.00';

    if (step.id === 'ppe') {
      instructionBanner = 'Drag Safety PPE onto Bibble to prepare your acetate buffer!';
      ghostCoords = { x1: 112, y1: 235, x2: 530, y2: 215 };
    } else if (step.id === 'cal') {
      instructionBanner = `Drag the pH Glass Electrode into all 3 calibration buffers (${calDone.length}/3 done: pH 4, 7, 10)!`;
      ghostCoords = { x1: 140, y1: 155, x2: 330, y2: 242 };
    } else if (step.id === 'mix') {
      instructionBanner = 'Drag the 1:1 Acetic Acid + Sodium Acetate bottles over the Buffer Beaker!';
      ghostCoords = { x1: 112, y1: 222, x2: 468, y2: 226 };
    } else if (step.id === 'test') {
      instructionBanner = 'Drag the HCl / NaOH Challenge Dropper onto the acetate buffer to verify pH resistance!';
      ghostCoords = { x1: 112, y1: 222, x2: 468, y2: 226 };
    }

    stageHtml = `
      <!-- Digital pH Meter -->
      <g>
        <rect x="28" y="24" width="166" height="84" rx="14" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="${glassStroke}" stroke-width="2"/>
        <text x="42" y="44" font-size="9.5" font-weight="800" fill="${muted}">DIGITAL pH METER</text>
        <rect x="42" y="52" width="138" height="42" rx="8" fill="#DDF0E3" stroke="#4E7D63" stroke-width="1.6"/>
        <text x="111" y="80" text-anchor="middle" font-size="22" font-weight="800" font-family="monospace" fill="#1E4A34">pH ${phDisplay}</text>
      </g>

      <!-- 3 Calibration Buffer Beakers (pH 4, 7, 10) -->
      ${[
        { val: 4, x: 224, fill: '#FDE8EE', stroke: '#D64F7B' },
        { val: 7, x: 304, fill: '#E3F5E8', stroke: '#4E7D63' },
        { val: 10, x: 384, fill: '#E3F3F6', stroke: '#26707E' },
      ].map((b) => {
        const done = calDone.includes(b.val);
        return `
          <g data-lab-target="buf-${b.val}" class="${step.id === 'cal' && !done ? 'il-target-pulse' : ''}">
            <rect x="${b.x}" y="220" width="58" height="68" rx="8" fill="${glassFill}" stroke="${done ? '#4E7D63' : b.stroke}" stroke-width="${done ? 2.5 : 2}"/>
            <rect x="${b.x + 3}" y="246" width="52" height="39" rx="5" fill="${b.fill}"/>
            <text x="${b.x + 29}" y="270" text-anchor="middle" font-size="11" font-weight="800" fill="#2A1F4A">pH ${b.val}${done ? ' ✓' : ''}</text>
          </g>
        `;
      }).join('')}

      <!-- Acetate Buffer Beaker on right -->
      <g data-lab-target="buffer-beaker" class="${(step.id === 'mix' || step.id === 'test') ? 'il-target-pulse' : ''}">
        <rect x="484" y="204" width="96" height="86" rx="10" fill="${glassFill}" stroke="${glassStroke}" stroke-width="2.2"/>
        <rect x="488" y="238" width="88" height="48" rx="6" fill="${stepIdx >= 3 ? '#F7E6F8' : '#E3F3F6'}"/>
        <text x="532" y="266" text-anchor="middle" font-size="11" font-weight="800" fill="#2A1F4A">${stepIdx >= 3 ? 'pH 4.76' : 'Buffer'}</text>
      </g>

      ${step.id === 'ppe' ? `
        <g data-lab-target="bibble-ppe" class="il-target-pulse">
          <circle cx="530" cy="116" r="44" fill="rgba(143,201,212,0.22)" stroke="#26707E" stroke-width="2.5" stroke-dasharray="6 5"/>
          <image href="/sprites/bibble_welcome_flask.png" x="494" y="80" width="72" height="72"/>
        </g>
        <g data-lab-drag="ppe-kit" class="il-draggable">
          <rect x="52" y="200" width="120" height="72" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="112" y="236" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7A3FA8">Goggles &amp; Gloves</text>
          <text x="112" y="254" text-anchor="middle" font-size="10" font-weight="700" fill="${muted}">Drag to Bibble</text>
        </g>
      ` : ''}

      ${step.id === 'cal' ? `
        <g data-lab-drag="ph-probe" class="il-draggable">
          <rect x="86" y="132" width="108" height="92" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <rect x="134" y="144" width="12" height="52" rx="6" fill="#8FC9D4" stroke="#26707E" stroke-width="2"/>
          <circle cx="140" cy="198" r="5" fill="#F7D060"/>
          <text x="140" y="216" text-anchor="middle" font-size="10" font-weight="800" fill="#7A3FA8">pH Probe</text>
        </g>
      ` : ''}

      ${step.id === 'mix' ? `
        <g data-lab-drag="acetate-mix" class="il-draggable">
          <rect x="46" y="182" width="132" height="96" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="112" y="220" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7A3FA8">CH₃COOH +</text>
          <text x="112" y="238" text-anchor="middle" font-size="11.5" font-weight="800" fill="#26707E">CH₃COONa</text>
          <text x="112" y="262" text-anchor="middle" font-size="9.5" font-weight="700" fill="${muted}">Drag to beaker</text>
        </g>
      ` : ''}

      ${step.id === 'test' ? `
        <g data-lab-drag="challenge-dropper" class="il-draggable">
          <rect x="46" y="182" width="132" height="96" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="112" y="224" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7A3FA8">1 mL HCl / NaOH</text>
          <text x="112" y="246" text-anchor="middle" font-size="10" font-weight="700" fill="${muted}">Drop on buffer</text>
        </g>
      ` : ''}
    `;
  }

  // ===========================================================================
  // 5. PROJECTILE LAUNCHER (PHYSICS INTERACTIVE AIMING & PARABOLIC FLIGHT!)
  // ===========================================================================
  else if (exp.id === 'projectile') {
    const targetAng = step.id === 'angle30' ? 30 : step.id === 'angle45' ? 45 : step.id === 'angle60' ? 60 : 45;
    const curAng = chem.sub.angle ?? 20;
    const rad = (curAng * Math.PI) / 180;
    const v0 = 6.0;
    const g = 9.81;
    const rangeM = (v0 * v0 * Math.sin(2 * rad)) / g;
    const originX = 96;
    const originY = 278;
    const pxPerM = 122;
    const landX = originX + rangeM * pxPerM;
    const peakY = originY - ((v0 * v0 * Math.sin(rad) ** 2) / (2 * g)) * pxPerM;
    const bx2 = originX + Math.cos(rad) * 58;
    const by2 = originY - Math.sin(rad) * 58;
    const prevShots = chem.sub.shots || [];

    if (step.id === 'ppe') {
      instructionBanner = 'Drag Impact Safety Goggles onto Bibble before arming the spring launcher!';
      ghostCoords = { x1: 277, y1: 168, x2: 492, y2: 184, label: 'Equip PPE' };
    } else {
      instructionBanner = `Drag the Launcher Barrel to ${targetAng}° (currently ${curAng}°), then tap FIRE!`;
      ghostCoords =
        Math.abs(curAng - targetAng) <= 3
          ? { tap: true, x: 539, y: 112, label: 'Tap FIRE' }
          : { tap: true, x: bx2, y: by2 - 10, label: `Aim ${targetAng}°` };
    }

    stageHtml = `
      <!-- Ruler / Ground track -->
      <line x1="76" y1="286" x2="600" y2="286" stroke="${glassStroke}" stroke-width="2.5"/>
      ${[0, 1, 2, 3, 4].map((m) => `
        <line x1="${originX + m * pxPerM}" y1="280" x2="${originX + m * pxPerM}" y2="294" stroke="${glassStroke}" stroke-width="1.8"/>
        <text x="${originX + m * pxPerM}" y="309" text-anchor="middle" font-size="10" font-weight="800" font-family="monospace" fill="${muted}">${m}.0 m</text>
      `).join('')}

      <!-- Previously recorded parabolic arcs -->
      ${prevShots.map((s) => `
        <path d="M${originX} ${originY} Q${(originX + s.landX) / 2} ${s.peakY * 2 - originY} ${s.landX} ${originY}" fill="none" stroke="${s.col}" stroke-width="2.5" stroke-dasharray="5 4" opacity="0.85"/>
        <circle cx="${s.landX}" cy="${originY}" r="5" fill="${s.col}"/>
        <text x="${s.landX}" y="${originY - 10}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${s.col}">${s.ang}° (${s.range}m)</text>
      `).join('')}

      <!-- Live preview dotted arc for current angle -->
      ${step.id !== 'ppe' ? `
        <path id="ilProjPreviewArc" d="M${originX} ${originY} Q${(originX + landX) / 2} ${peakY * 2 - originY} ${landX} ${originY}" fill="none" stroke="#A63DB8" stroke-width="2" stroke-dasharray="3 4" opacity="0.45"/>
        <!-- Animated flying brass sphere -->
        <circle id="ilProjBall" cx="${originX}" cy="${originY}" r="7" fill="#F7D060" stroke="#7A3FA8" stroke-width="2" opacity="0"/>
      ` : ''}

      <!-- Protractor & Interactive Aiming Barrel -->
      <path d="M${originX + 46} ${originY} A46 46 0 0 0 ${originX} ${originY - 46}" fill="none" stroke="${muted}" stroke-width="1.5" stroke-dasharray="3 3"/>
      <line id="ilProjBarrel" x1="${originX}" y1="${originY}" x2="${bx2}" y2="${by2}" stroke="#5C4F78" stroke-width="14" stroke-linecap="round"/>
      <circle cx="${originX}" cy="${originY}" r="12" fill="#A63DB8"/>
      <!-- Draggable aim handle at muzzle -->
      ${step.id !== 'ppe' ? `
        <g data-lab-aim="barrel" class="il-draggable">
          <circle cx="${bx2}" cy="${by2}" r="16" fill="rgba(166,61,184,0.2)" stroke="#A63DB8" stroke-width="2.5"/>
          <circle cx="${bx2}" cy="${by2}" r="6" fill="#F7D060"/>
        </g>
        <!-- Angle HUD + FIRE button -->
        <rect x="20" y="18" width="214" height="58" rx="14" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="${isDark ? '#46356B' : '#EEDDF0'}" stroke-width="1.8"/>
        <text x="34" y="38" font-size="10" font-weight="800" fill="${muted}">ANGLE (TARGET ${targetAng}°) · v₀ = 6.0 m/s</text>
        <text x="34" y="62" font-size="18" font-weight="800" font-family="monospace" fill="${Math.abs(curAng - targetAng) <= 3 ? '#4E7D63' : '#A63DB8'}">θ = ${curAng}° → R ≈ ${rangeM.toFixed(2)} m</text>

        <g data-lab-tap="proj-fire" class="il-clickable ${Math.abs(curAng - targetAng) <= 3 ? 'il-target-pulse' : ''}">
          <rect x="462" y="20" width="154" height="52" rx="16" fill="${Math.abs(curAng - targetAng) <= 3 ? '#A63DB8' : '#C9B9D9'}"/>
          <text x="539" y="51" text-anchor="middle" font-size="14" font-weight="800" fill="#FFFFFF">FIRE (${curAng}°)</text>
        </g>
      ` : `
        <g data-lab-target="bibble-ppe" class="il-target-pulse">
          <circle cx="530" cy="190" r="48" fill="rgba(143,201,212,0.22)" stroke="#26707E" stroke-width="2.5" stroke-dasharray="6 5"/>
          <image href="/sprites/bibble_welcome_flask.png" x="492" y="152" width="76" height="76"/>
        </g>
        <g data-lab-drag="ppe-kit" class="il-draggable">
          <rect x="210" y="170" width="134" height="72" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="277" y="204" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7A3FA8">Impact Goggles</text>
          <text x="277" y="222" text-anchor="middle" font-size="10" font-weight="700" fill="${muted}">Drag to Bibble</text>
        </g>
      `}
    `;
  }

  // ===========================================================================
  // 6. LAB SAFETY & EQUIPMENT TOUR (INTERACTIVE HAZARD FIXING!)
  // ===========================================================================
  else {
    const fixed = chem.sub.hazardsFixed || [];
    const inspected = chem.sub.inspected || [];

    if (step.id === 'ppe') {
      instructionBanner = 'Drag Safety PPE onto Bibble before inspecting the lab bench!';
      ghostCoords = { x1: 174, y1: 52, x2: 472, y2: 132, label: 'Equip PPE' };
    } else if (step.id === 'id_vol') {
      instructionBanner = `Tap both glowing Volumetric Glassware items (${inspected.length}/2: Burette & Pipette)!`;
      ghostCoords = !inspected.includes('burette')
        ? { tap: true, x: 100, y: 102, label: 'Tap Burette' }
        : { tap: true, x: 165, y: 124, label: 'Tap Pipette' };
    } else if (step.id === 'id_inst') {
      instructionBanner = `Tap both glowing Analytical Instruments (${inspected.length}/2: Balance & Spectrophotometer)!`;
      ghostCoords = !inspected.includes('balance')
        ? { tap: true, x: 265, y: 184, label: 'Tap Balance' }
        : { tap: true, x: 364, y: 184, label: 'Tap Spectro' };
    } else if (step.id === 'hazards') {
      instructionBanner = `Fix all 3 bench hazards directly (${fixed.length}/3): cap the Acid, shut the Fume Sash, clear the Box!`;
      ghostCoords = !fixed.includes('acid')
        ? { x1: 172, y1: 56, x2: 283, y2: 96, label: 'Cap HCl' }
        : !fixed.includes('sash')
          ? { tap: true, x: 514, y: 136, label: 'Close sash' }
          : { tap: true, x: 101, y: 272, label: 'Clear box' };
    }

    stageHtml = `
      <!-- Fume Hood (Hazard 2) -->
      <g>
        <rect x="424" y="42" width="180" height="196" rx="12" fill="${isDark ? '#2B2148' : '#EFE6F7'}" stroke="${glassStroke}" stroke-width="2"/>
        <rect x="438" y="64" width="152" height="${fixed.includes('sash') ? 148 : 66}" rx="6" fill="rgba(143,201,212,0.38)" stroke="#26707E" stroke-width="2"/>
        ${step.id === 'hazards' && !fixed.includes('sash') ? `
          <g data-lab-tap="fix-sash" class="il-clickable il-target-pulse">
            <rect x="454" y="138" width="120" height="32" rx="10" fill="#A63DB8"/>
            <text x="514" y="158" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">Pull sash down ↓</text>
          </g>
        ` : ''}
      </g>

      <!-- Burette & Pipette (Step 2 targets) -->
      <g data-lab-tap="insp-burette" class="${step.id === 'id_vol' && !inspected.includes('burette') ? 'il-clickable il-target-pulse' : ''}">
        <rect x="92" y="106" width="16" height="130" rx="3" fill="#E3F3F6" stroke="${inspected.includes('burette') ? '#4E7D63' : '#A63DB8'}" stroke-width="2"/>
        <text x="100" y="254" text-anchor="middle" font-size="10" font-weight="800" fill="${ink}">Burette${inspected.includes('burette') ? ' ✓' : ''}</text>
      </g>
      <g data-lab-tap="insp-pipette" class="${step.id === 'id_vol' && !inspected.includes('pipette') ? 'il-clickable il-target-pulse' : ''}">
        <rect x="160" y="128" width="10" height="106" rx="4" fill="#CBEAF4" stroke="${inspected.includes('pipette') ? '#4E7D63' : '#A63DB8'}" stroke-width="2"/>
        <ellipse cx="165" cy="176" rx="11" ry="15" fill="#9FD8E8" stroke="#26707E" stroke-width="1.8"/>
        <text x="165" y="254" text-anchor="middle" font-size="10" font-weight="800" fill="${ink}">Pipette${inspected.includes('pipette') ? ' ✓' : ''}</text>
      </g>

      <!-- Balance & Spectro (Step 3 targets) -->
      <g data-lab-tap="insp-balance" class="${step.id === 'id_inst' && !inspected.includes('balance') ? 'il-clickable il-target-pulse' : ''}">
        <rect x="224" y="186" width="82" height="62" rx="10" fill="${isDark ? '#3A2C59' : '#FFFFFF'}" stroke="${inspected.includes('balance') ? '#4E7D63' : '#A63DB8'}" stroke-width="2"/>
        <rect x="236" y="200" width="58" height="22" rx="4" fill="#DDF0E3"/>
        <text x="265" y="264" text-anchor="middle" font-size="10" font-weight="800" fill="${ink}">Balance${inspected.includes('balance') ? ' ✓' : ''}</text>
      </g>
      <g data-lab-tap="insp-spectro" class="${step.id === 'id_inst' && !inspected.includes('spectro') ? 'il-clickable il-target-pulse' : ''}">
        <rect x="322" y="188" width="84" height="60" rx="10" fill="${isDark ? '#3A2C59' : '#FFFFFF'}" stroke="${inspected.includes('spectro') ? '#4E7D63' : '#A63DB8'}" stroke-width="2"/>
        <rect x="334" y="202" width="44" height="22" rx="4" fill="#1C2C38"/>
        <text x="364" y="264" text-anchor="middle" font-size="10" font-weight="800" fill="${ink}">Spectro${inspected.includes('spectro') ? ' ✓' : ''}</text>
      </g>

      <!-- Step 1 PPE -->
      ${step.id === 'ppe' ? `
        <g data-lab-target="bibble-ppe" class="il-target-pulse">
          <circle cx="514" cy="144" r="46" fill="rgba(143,201,212,0.22)" stroke="#26707E" stroke-width="2.5" stroke-dasharray="6 5"/>
          <image href="/sprites/bibble_welcome_flask.png" x="478" y="108" width="72" height="72"/>
        </g>
        <g data-lab-drag="ppe-kit" class="il-draggable">
          <rect x="44" y="18" width="130" height="66" rx="16" fill="${isDark ? '#2B204A' : '#FFFFFF'}" stroke="#A63DB8" stroke-width="2.5"/>
          <text x="109" y="48" text-anchor="middle" font-size="11.5" font-weight="800" fill="#7A3FA8">Goggles &amp; Gloves</text>
          <text x="109" y="66" text-anchor="middle" font-size="9.5" font-weight="700" fill="${muted}">Drag to Bibble →</text>
        </g>
      ` : ''}

      <!-- Step 4 Hazards: Uncapped Acid Bottle + Cluttered Box -->
      ${step.id === 'hazards' ? `
        ${!fixed.includes('acid') ? `
          <g data-lab-target="acid-top" class="il-target-pulse">
            <rect x="260" y="96" width="46" height="66" rx="8" fill="#FDE8EE" stroke="#D64F7B" stroke-width="2.2"/>
            <text x="283" y="136" text-anchor="middle" font-size="10" font-weight="800" fill="#9E2A4F">HCl</text>
            <text x="283" y="88" text-anchor="middle" font-size="9.5" font-weight="800" fill="#D64F7B">Drop cap!</text>
          </g>
          <g data-lab-drag="acid-cap" class="il-draggable">
            <rect x="130" y="34" width="84" height="44" rx="12" fill="#A63DB8"/>
            <text x="172" y="60" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">Acid Cap</text>
          </g>
        ` : ''}
        ${!fixed.includes('box') ? `
          <g data-lab-tap="fix-box" class="il-clickable il-target-pulse">
            <rect x="44" y="274" width="114" height="50" rx="10" fill="#F7D060" stroke="#7A3FA8" stroke-width="2"/>
            <text x="101" y="303" text-anchor="middle" font-size="10.5" font-weight="800" fill="#2A1F4A">Clear aisle box ×</text>
          </g>
        ` : ''}
      ` : ''}
    `;
  }

  // Render an animated curved drag arrow OR bouncing tap pointer directly inside the simulation box!
  let tutorialArrowSvg = '';
  const showTutorialArrow = (!hideGuidance || showGhost) && ghostCoords;
  if (showTutorialArrow) {
    if (ghostCoords.tap) {
      const tx = ghostCoords.x;
      const ty = ghostCoords.y;
      const lbl = ghostCoords.label || 'Tap here';
      tutorialArrowSvg = `
        <g class="il-tut-arrow-bounce" pointer-events="none">
          <rect x="${tx - 44}" y="${Math.max(8, ty - 62)}" width="88" height="22" rx="11" fill="#A63DB8"/>
          <text x="${tx}" y="${Math.max(23, ty - 47)}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">${esc(lbl)}</text>
          <path d="M${tx} ${Math.max(30, ty - 38)} L${tx} ${Math.max(46, ty - 14)}" stroke="#A63DB8" stroke-width="3.5" stroke-linecap="round" marker-end="url(#ilTutArrowHead)"/>
        </g>
      `;
    } else {
      const { x1, y1, x2, y2 } = ghostCoords;
      const mx = (x1 + x2) / 2;
      const my = Math.min(y1, y2) - 54;
      const lbl = ghostCoords.label || 'Drag here';
      const pathD = `M${x1} ${y1} Q${mx.toFixed(1)} ${Math.max(24, my).toFixed(1)} ${x2} ${y2}`;
      tutorialArrowSvg = `
        <g class="il-tut-drag-guide" pointer-events="none">
          <path d="${pathD}" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity="0.72"/>
          <path class="il-tut-dash-flow" d="${pathD}" fill="none" stroke="#A63DB8" stroke-width="3.5" stroke-dasharray="8 6" stroke-linecap="round" marker-end="url(#ilTutArrowHead)"/>
          <circle cx="${x1}" cy="${y1}" r="5.5" fill="#F7D060" stroke="#A63DB8" stroke-width="2"/>
          <rect x="${mx - 40}" y="${Math.max(10, (my + Math.min(y1, y2)) / 2 - 24)}" width="80" height="21" rx="10.5" fill="#A63DB8"/>
          <text x="${mx}" y="${Math.max(24, (my + Math.min(y1, y2)) / 2 - 10)}" text-anchor="middle" font-size="10" font-weight="800" fill="#FFFFFF">${esc(lbl)}</text>
        </g>
      `;
    }
  }

  container.innerHTML = `
    <div class="il-stage-shell">
      <div class="il-banner">
        <span>${esc(hideGuidance ? 'Perform the active lab procedure directly on the bench' : instructionBanner)}</span>
      </div>
      <svg id="ilBenchSvg" class="il-svg" viewBox="0 0 640 350" role="application" aria-label="Interactive lab bench for ${esc(exp.title)}">
        <defs>
          <marker id="ilTutArrowHead" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
            <path d="M1 1.5 L10.5 6 L1 10.5 Z" fill="#A63DB8"/>
          </marker>
        </defs>
        <!-- Studio Lab Room Background -->
        <rect x="0" y="0" width="640" height="286" fill="${wallBg}" rx="14"/>
        <rect x="0" y="280" width="640" height="22" fill="${benchTop}"/>
        <rect x="0" y="302" width="640" height="48" fill="${benchFront}"/>
        ${stageHtml}
        ${tutorialArrowSvg}
      </svg>
    </div>
  `;

  const svg = container.querySelector('#ilBenchSvg');
  if (!svg) return;

  // ===========================================================================
  // WIRE DIRECT-MANIPULATION POINTER EVENTS (TOUCH + MOUSE)
  // ===========================================================================

  // 1. Tap interactions on apparatus (purge bubble, loupe, balance tare, zero, fire, hazards)
  let projInFlight = false;
  const triggerTap = (el) => {
    const act = el.dataset.labTap;
    if (act === 'purge-bubble') {
      if (step.id !== 'fill' || !chem.sub.filled) return;
      chem.sub.purged = true;
      playFx('berry');
      onCompleteStep();
    } else if (act === 'open-loupe') {
      if (step.id !== 'init_read' && step.id !== 'final_read') return;
      chem.sub.loupeOpen = true;
      playFx('tap');
      onSubState();
    } else if (act === 'confirm-loupe') {
      if (step.id !== 'init_read' && step.id !== 'final_read') return;
      chem.sub.loupeOpen = false;
      onCompleteStep();
    } else if (act === 'stopcock-drop') {
      if (step.id !== 'titrate') {
        onToast('Wait until Step 7 (Titrate) before dispensing NaOH into the flask!');
        playFx('tap');
        return;
      }
      const drop = svg.querySelector('#ilAnimDrop');
      if (drop) {
        drop.setAttribute('opacity', '1');
        drop.setAttribute('cy', '224');
        setTimeout(() => { if (drop.isConnected) drop.setAttribute('cy', '252'); }, 65);
        setTimeout(() => { if (drop.isConnected) drop.setAttribute('opacity', '0'); onTitrate('drop'); }, 140);
      } else {
        onTitrate('drop');
      }
    } else if (act === 'balance-tare') {
      if (step.id === 'tare' && chem.sub.boatOnPan) {
        onCompleteStep();
      } else {
        onToast('Place the weighing boat on the balance pan first!');
      }
    } else if (act === 'spectro-zero') {
      if (step.id === 'blank' && chem.sub.blankIn) {
        onCompleteStep();
      } else {
        onToast('Insert the distilled water blank cuvette first!');
      }
    } else if (act === 'solve-beer') {
      if (step.id !== 'unknown') return;
      onCompleteStep();
    } else if (act === 'proj-fire') {
      if (projInFlight || step.id === 'ppe') return;
      const targetAng = step.id === 'angle30' ? 30 : step.id === 'angle45' ? 45 : 60;
      const curAng = chem.sub.angle ?? 20;
      if (Math.abs(curAng - targetAng) > 3) {
        onToast(`Drag the launcher barrel closer to ${targetAng}° (currently ${curAng}°)!`);
        playFx('tap');
        return;
      }
      projInFlight = true;
      const ball = svg.querySelector('#ilProjBall');
      const rad = (targetAng * Math.PI) / 180;
      const v0 = 6.0;
      const g = 9.81;
      const rangeM = Number(((v0 * v0 * Math.sin(2 * rad)) / g).toFixed(2));
      const originX = 96;
      const originY = 278;
      const pxPerM = 122;
      const landX = originX + rangeM * pxPerM;
      const peakY = originY - ((v0 * v0 * Math.sin(rad) ** 2) / (2 * g)) * pxPerM;
      playFx('berry');
      if (ball) {
        ball.setAttribute('opacity', '1');
        let f = 0;
        const totalFrames = 22;
        const tick = () => {
          if (!svg.isConnected) {
            projInFlight = false;
            return;
          }
          f++;
          const t = f / totalFrames;
          const bx = originX + (landX - originX) * t;
          const by = (1 - t) * (1 - t) * originY + 2 * (1 - t) * t * (peakY * 2 - originY) + t * t * originY;
          ball.setAttribute('cx', bx.toFixed(1));
          ball.setAttribute('cy', by.toFixed(1));
          if (f < totalFrames) {
            requestAnimationFrame(tick);
          } else {
            projInFlight = false;
            if (!chem.sub.shots) chem.sub.shots = [];
            const cols = { 30: '#26707E', 45: '#A63DB8', 60: '#4E7D63' };
            chem.sub.shots.push({ ang: targetAng, range: rangeM.toFixed(2), landX, peakY, col: cols[targetAng] || '#A63DB8' });
            onCompleteStep();
          }
        };
        requestAnimationFrame(tick);
      } else {
        projInFlight = false;
        onCompleteStep();
      }
    } else if (act === 'insp-burette' || act === 'insp-pipette') {
      if (step.id !== 'volumetric') {
        onToast('Follow the active step first before inspecting volumetric glassware!');
        playFx('tap');
        return;
      }
      const key = act.replace('insp-', '');
      if (!chem.sub.inspected) chem.sub.inspected = [];
      if (!chem.sub.inspected.includes(key)) chem.sub.inspected.push(key);
      playFx('tap');
      onToast(`Inspected ${key} — volumetric precision ±0.02 mL!`);
      if (chem.sub.inspected.includes('burette') && chem.sub.inspected.includes('pipette')) {
        chem.sub.inspected = [];
        onCompleteStep();
      } else {
        onSubState();
      }
    } else if (act === 'insp-balance' || act === 'insp-spectro') {
      if (step.id !== 'instruments') {
        onToast('Follow the active step first before inspecting analytical instruments!');
        playFx('tap');
        return;
      }
      const key = act.replace('insp-', '');
      if (!chem.sub.inspected) chem.sub.inspected = [];
      if (!chem.sub.inspected.includes(key)) chem.sub.inspected.push(key);
      playFx('tap');
      onToast(`Inspected ${key} — calibrated analytical instrument!`);
      if (chem.sub.inspected.includes('balance') && chem.sub.inspected.includes('spectro')) {
        chem.sub.inspected = [];
        onCompleteStep();
      } else {
        onSubState();
      }
    } else if (act === 'fix-sash' || act === 'fix-box') {
      if (step.id !== 'hazards') {
        onToast('Complete PPE and equipment checks before fixing lab hazards!');
        playFx('tap');
        return;
      }
      const key = act.replace('fix-', '');
      if (!chem.sub.hazardsFixed) chem.sub.hazardsFixed = [];
      if (!chem.sub.hazardsFixed.includes(key)) chem.sub.hazardsFixed.push(key);
      playFx('berry');
      onToast(key === 'sash' ? 'Fume hood sash lowered safely!' : 'Walkway aisle cleared!');
      if (chem.sub.hazardsFixed.length >= 3) onCompleteStep();
      else onSubState();
    }
  };

  svg.querySelectorAll('[data-lab-tap]').forEach((el) => {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', el.dataset.labTap.replace(/-/g, ' '));
    el.addEventListener('click', () => triggerTap(el));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerTap(el);
      }
    });
  });

  // Helper for keyboard-accessible drop execution when pressing Enter/Space on a draggable apparatus
  function completeDragAction(dragId) {
    if (dragId === 'ppe-kit' && step.id === 'ppe') return onCompleteStep();
    if (dragId === 'burette-item' && step.id === 'collect') return onCompleteStep();
    if (dragId === 'naoh-bottle') {
      if (step.id === 'rinse') return onCompleteStep();
      if (step.id === 'fill') {
        chem.sub.filled = true;
        playFx('berry');
        onToast('Burette filled! Now tap the tip air bubble to purge it.');
        return onSubState();
      }
    }
    if (dragId === 'water-wrong') return onWrongAction(step.wrongMsg || 'Rinsing only with water dilutes your NaOH titrant! Use NaOH to rinse.');
    if (dragId === 'hcl-pipette' && step.id === 'pipette') {
      chem.sub.hclAdded = true;
      playFx('berry');
      onToast('25.00 mL HCl dispensed! Now add Phenolphthalein indicator.');
      return onSubState();
    }
    if (dragId === 'indicator-dropper' && step.id === 'pipette') return onCompleteStep();
    if (dragId === 'weigh-boat' && step.id === 'tare') {
      chem.sub.boatOnPan = true;
      playFx('tap');
      onToast('Boat placed (1.4280 g) — now press TARE to zero!');
      return onSubState();
    }
    if (dragId === 'khp-spatula' && step.id === 'weigh') {
      chem.sub.scoops = (chem.sub.scoops || 0) + 1;
      playFx('berry');
      if (chem.sub.scoops >= 3) return onCompleteStep();
      onToast(`Scoop ${chem.sub.scoops}/3 added — repeat to reach ${chem.khpMass.toFixed(4)} g!`);
      return onSubState();
    }
    if (dragId === 'khp-boat' && step.id === 'transfer') return onCompleteStep();
    if (dragId === 'wash-bottle' && step.id === 'mark') { chem.sub.fillPct = 100; return onCompleteStep(); }
    if (dragId === 'cuso4-pipette' && step.id === 'standards') return onCompleteStep();
    if (dragId === 'blank-cuvette' && step.id === 'blank') {
      chem.sub.blankIn = true;
      playFx('tap');
      onToast('Blank loaded — press ZERO to set A = 0.000!');
      return onSubState();
    }
    if (dragId === 'frosted-cuvette' && step.id === 'cuvette') return onCompleteStep();
    if (dragId === 'clear-wrong') return onWrongAction(step.wrongMsg || 'Fingerprints on the clear optical face scatter light! Hold the frosted sides.');
    if (dragId === 'ph-probe' && step.id === 'cal') {
      if (!chem.sub.calSet) chem.sub.calSet = [];
      const nextBuf = [4, 7, 10].find((v) => !chem.sub.calSet.includes(v));
      if (nextBuf) {
        chem.sub.calSet.push(nextBuf);
        playFx('berry');
        onToast(`Calibrated at pH ${nextBuf}.00 (${chem.sub.calSet.length}/3)!`);
        if (chem.sub.calSet.length >= 3) return onCompleteStep();
        return onSubState();
      }
    }
    if (dragId === 'acetate-mix' && step.id === 'mix') return onCompleteStep();
    if (dragId === 'challenge-dropper' && step.id === 'test') return onCompleteStep();
    if (dragId === 'acid-cap' && step.id === 'hazards') {
      if (!chem.sub.hazardsFixed) chem.sub.hazardsFixed = [];
      if (!chem.sub.hazardsFixed.includes('acid')) chem.sub.hazardsFixed.push('acid');
      playFx('berry');
      onToast('Acid bottle capped safely!');
      if (chem.sub.hazardsFixed.length >= 3) return onCompleteStep();
      return onSubState();
    }
  }

  // 2. Direct-Manipulation Drag & Drop on SVG apparatus groups (+ keyboard support)
  svg.querySelectorAll('[data-lab-drag]').forEach((item) => {
    const dragId = item.dataset.labDrag;
    let dragging = false;
    let startSvg = { x: 0, y: 0 };

    item.setAttribute('tabindex', '0');
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', `Drag or press Enter to use ${dragId.replace(/-/g, ' ')}`);
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        completeDragAction(dragId);
      }
    });

    item.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { item.setPointerCapture(e.pointerId); } catch {}
      dragging = true;
      startSvg = clientToSvg(svg, e.clientX, e.clientY);
      item.classList.add('is-lifted');
      svg.appendChild(item); // bring dragged apparatus to front
      playFx('tap');
    });

    item.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const cur = clientToSvg(svg, e.clientX, e.clientY);
      const dx = cur.x - startSvg.x;
      const dy = cur.y - startSvg.y;
      item.setAttribute('transform', `translate(${dx.toFixed(1)}, ${dy.toFixed(1)})`);
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      item.classList.remove('is-lifted');
      item.removeAttribute('transform');

      const cx = e.clientX;
      const cy = e.clientY;

      if (dragId === 'ppe-kit' && hitTarget(svg, cx, cy, '[data-lab-target="bibble-ppe"]')) {
        onCompleteStep();
      } else if (dragId === 'burette-item' && hitTarget(svg, cx, cy, '[data-lab-target="stand-clamp"]')) {
        onCompleteStep();
      } else if (dragId === 'naoh-bottle' && hitTarget(svg, cx, cy, '[data-lab-target="burette-top"]')) {
        if (step.id === 'rinse') {
          onCompleteStep();
        } else if (step.id === 'fill') {
          chem.sub.filled = true;
          playFx('berry');
          onToast('Burette filled! Now tap the tip air bubble to purge it.');
          onSubState();
        }
      } else if (dragId === 'water-wrong' && hitTarget(svg, cx, cy, '[data-lab-target="burette-top"]')) {
        onWrongAction(step.wrongMsg || 'Rinsing only with water dilutes your NaOH titrant! Use NaOH to rinse.');
      } else if (dragId === 'hcl-pipette' && hitTarget(svg, cx, cy, '[data-lab-target="flask-mouth"]')) {
        chem.sub.hclAdded = true;
        playFx('berry');
        onToast('25.00 mL HCl dispensed! Now drag Phenolphthalein indicator into the flask.');
        onSubState();
      } else if (dragId === 'indicator-dropper' && hitTarget(svg, cx, cy, '[data-lab-target="flask-mouth"]')) {
        onCompleteStep();
      } else if (dragId === 'weigh-boat' && hitTarget(svg, cx, cy, '[data-lab-target="balance-pan"]')) {
        chem.sub.boatOnPan = true;
        playFx('tap');
        onToast('Boat placed (1.4280 g) — now press TARE to zero!');
        onSubState();
      } else if (dragId === 'khp-spatula' && hitTarget(svg, cx, cy, '[data-lab-target="balance-pan"]')) {
        chem.sub.scoops = (chem.sub.scoops || 0) + 1;
        playFx('berry');
        if (chem.sub.scoops >= 3) onCompleteStep();
        else {
          onToast(`Scoop ${chem.sub.scoops}/3 added — drag again to reach ${chem.khpMass.toFixed(4)} g!`);
          onSubState();
        }
      } else if (dragId === 'khp-boat' && hitTarget(svg, cx, cy, '[data-lab-target="vol-flask"]')) {
        onCompleteStep();
      } else if (dragId === 'wash-bottle' && hitTarget(svg, cx, cy, '[data-lab-target="vol-flask"]')) {
        chem.sub.fillPct = 100;
        onCompleteStep();
      } else if (dragId === 'cuso4-pipette' && hitTarget(svg, cx, cy, '[data-lab-target="cuvette-rack"]')) {
        onCompleteStep();
      } else if (dragId === 'blank-cuvette' && hitTarget(svg, cx, cy, '[data-lab-target="spectro-slot"]')) {
        chem.sub.blankIn = true;
        playFx('tap');
        onToast('Blank loaded — press ZERO to set A = 0.000!');
        onSubState();
      } else if (dragId === 'frosted-cuvette' && hitTarget(svg, cx, cy, '[data-lab-target="spectro-slot"]')) {
        onCompleteStep();
      } else if (dragId === 'clear-wrong' && hitTarget(svg, cx, cy, '[data-lab-target="spectro-slot"]')) {
        onWrongAction(step.wrongMsg || 'Fingerprints on the clear optical face scatter light! Hold the frosted sides.');
      } else if (dragId === 'ph-probe') {
        for (const v of [4, 7, 10]) {
          if (hitTarget(svg, cx, cy, `[data-lab-target="buf-${v}"]`)) {
            if (!chem.sub.calSet) chem.sub.calSet = [];
            if (!chem.sub.calSet.includes(v)) chem.sub.calSet.push(v);
            playFx('berry');
            onToast(`Calibrated at pH ${v}.00 (${chem.sub.calSet.length}/3)!`);
            if (chem.sub.calSet.length >= 3) onCompleteStep();
            else onSubState();
            return;
          }
        }
      } else if (dragId === 'acetate-mix' && hitTarget(svg, cx, cy, '[data-lab-target="buffer-beaker"]')) {
        onCompleteStep();
      } else if (dragId === 'challenge-dropper' && hitTarget(svg, cx, cy, '[data-lab-target="buffer-beaker"]')) {
        onCompleteStep();
      } else if (dragId === 'acid-cap' && hitTarget(svg, cx, cy, '[data-lab-target="acid-top"]')) {
        if (!chem.sub.hazardsFixed) chem.sub.hazardsFixed = [];
        if (!chem.sub.hazardsFixed.includes('acid')) chem.sub.hazardsFixed.push('acid');
        playFx('berry');
        onToast('Acid bottle capped safely!');
        if (chem.sub.hazardsFixed.length >= 3) onCompleteStep();
        else onSubState();
      }
    };

    item.addEventListener('pointerup', endDrag);
    item.addEventListener('pointercancel', endDrag);
  });

  // 3. Direct-Manipulation Erlenmeyer Flask Swirl (drag left-right on stirrer during Titration)
  const flaskSwirl = svg.querySelector('[data-lab-swirl="flask"]');
  if (flaskSwirl) {
    let swirling = false;
    let sx = 0;
    flaskSwirl.setAttribute('tabindex', '0');
    flaskSwirl.setAttribute('role', 'button');
    flaskSwirl.setAttribute('aria-label', 'Swirl Erlenmeyer flask');
    flaskSwirl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSwirl();
      }
    });
    flaskSwirl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { flaskSwirl.setPointerCapture(e.pointerId); } catch {}
      swirling = true;
      sx = clientToSvg(svg, e.clientX, e.clientY).x;
    });
    flaskSwirl.addEventListener('pointermove', (e) => {
      if (!swirling) return;
      const dx = Math.max(-18, Math.min(18, clientToSvg(svg, e.clientX, e.clientY).x - sx));
      flaskSwirl.setAttribute('transform', `translate(${dx.toFixed(1)}, 0)`);
    });
    const endSwirl = () => {
      if (!swirling) return;
      swirling = false;
      flaskSwirl.removeAttribute('transform');
      onSwirl();
    };
    flaskSwirl.addEventListener('pointerup', endSwirl);
    flaskSwirl.addEventListener('pointercancel', endSwirl);
  }

  // 4. Smooth 60fps Direct-DOM Projectile Barrel Aiming (no innerHTML wipe during drag!)
  const aimHandle = svg.querySelector('[data-lab-aim="barrel"]');
  if (aimHandle) {
    let aiming = false;
    const originX = 96;
    const originY = 278;
    const pxPerM = 122;
    const updateAimDom = (deg) => {
      const rad = (deg * Math.PI) / 180;
      const bx2 = originX + Math.cos(rad) * 58;
      const by2 = originY - Math.sin(rad) * 58;
      const rangeM = (36 * Math.sin(2 * rad)) / 9.81;
      const landX = originX + rangeM * pxPerM;
      const peakY = originY - ((36 * Math.sin(rad) ** 2) / (2 * 9.81)) * pxPerM;
      const barrel = svg.querySelector('#ilProjBarrel');
      if (barrel) {
        barrel.setAttribute('x2', bx2.toFixed(1));
        barrel.setAttribute('y2', by2.toFixed(1));
      }
      const arc = svg.querySelector('#ilProjPreviewArc');
      if (arc) {
        arc.setAttribute('d', `M${originX} ${originY} Q${((originX + landX) / 2).toFixed(1)} ${(peakY * 2 - originY).toFixed(1)} ${landX.toFixed(1)} ${originY}`);
      }
      const knob = aimHandle.querySelector('circle');
      if (knob) {
        knob.setAttribute('cx', bx2.toFixed(1));
        knob.setAttribute('cy', by2.toFixed(1));
      }
      const lbl = aimHandle.querySelector('text');
      if (lbl) {
        lbl.setAttribute('x', (bx2 + 12).toFixed(1));
        lbl.setAttribute('y', (by2 - 8).toFixed(1));
        lbl.textContent = `${deg}°`;
      }
    };

    aimHandle.setAttribute('tabindex', '0');
    aimHandle.setAttribute('role', 'slider');
    aimHandle.setAttribute('aria-label', 'Aim projectile launcher angle (Arrow Up/Down)');
    aimHandle.addEventListener('keydown', (e) => {
      const cur = chem.sub.angle ?? 20;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        chem.sub.angle = Math.min(75, cur + 5);
        onSubState();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        chem.sub.angle = Math.max(15, cur - 5);
        onSubState();
      }
    });

    aimHandle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { aimHandle.setPointerCapture(e.pointerId); } catch {}
      aiming = true;
    });
    aimHandle.addEventListener('pointermove', (e) => {
      if (!aiming) return;
      const pt = clientToSvg(svg, e.clientX, e.clientY);
      const dx = Math.max(8, pt.x - originX);
      const dy = Math.max(8, originY - pt.y);
      let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
      deg = Math.max(15, Math.min(75, deg));
      for (const snap of [30, 45, 60]) {
        if (Math.abs(deg - snap) <= 3) deg = snap;
      }
      if (chem.sub.angle !== deg) {
        chem.sub.angle = deg;
        updateAimDom(deg);
      }
    });
    const endAim = () => {
      if (!aiming) return;
      aiming = false;
      onSubState();
    };
    aimHandle.addEventListener('pointerup', endAim);
    aimHandle.addEventListener('pointercancel', endAim);
  }
}
