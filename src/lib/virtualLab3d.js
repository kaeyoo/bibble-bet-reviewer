/**
 * Part I: Lazy-loaded Three.js 3D Virtual Lab Bench Renderer.
 * Imported dynamically ONLY when Lab > Experiments launches a 3D bench.
 * Procedural low-poly lab glassware, reagent shelf, fume hood, PPE, balance,
 * spectrophotometer, burette with dynamic liquid + meniscus + drops, Erlenmeyer flask
 * with live phenolphthalein color, equipment lock fading, pulsing highlight, and ghost demos.
 */

import * as THREE from 'three';

export const CAMERA_PRESETS = {
  bench: { pos: [0, 3.1, 6.2], target: [0, 1.3, 0], label: 'Bench' },
  burette: { pos: [-0.25, 2.58, 2.95], target: [-0.35, 2.48, 0.25], label: 'Burette close-up' },
  balance: { pos: [2.35, 2.15, 2.55], target: [2.25, 1.35, 0.2], label: 'Balance display' },
  spectro: { pos: [-2.4, 2.1, 2.7], target: [-2.35, 1.35, 0.1], label: 'Spectrophotometer' },
};

export function createVirtualLab3D(container, { onEquipTap }) {
  if (!container) return null;

  // Test WebGL support safely
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'default' });
  } catch {
    return null;
  }
  if (!renderer.getContext()) {
    renderer.dispose();
    return null;
  }

  const initW = container.clientWidth || Math.min(640, Math.max(280, window.innerWidth - 32));
  const initH = container.clientHeight || 380;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(initW, initH);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Allow natural vertical page scroll when swiping on mobile without ever moving the 3D camera
  renderer.domElement.style.touchAction = 'pan-y';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const isDark = document.body.classList.contains('theme-dark');
  scene.background = new THREE.Color(isDark ? 0x1a1330 : 0xf6edf9);
  scene.fog = new THREE.Fog(isDark ? 0x1a1330 : 0xf6edf9, 12, 24);

  const camera = new THREE.PerspectiveCamera(42, initW / Math.max(1, initH), 0.1, 40);
  const camTarget = new THREE.Vector3(...CAMERA_PRESETS.bench.target);
  camera.position.set(...CAMERA_PRESETS.bench.pos);
  camera.lookAt(camTarget);

  // Soft Fairytopia studio lighting
  const hemi = new THREE.HemisphereLight(0xfff5fa, 0xb8a3d1, 1.15);
  scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xffffff, 1.05);
  dir.position.set(4, 7, 5);
  scene.add(dir);
  const fill = new THREE.DirectionalLight(0xd9f2f7, 0.45);
  fill.position.set(-4, 4, 3);
  scene.add(fill);

  // Materials
  const glassMat = isPhone
    ? new THREE.MeshStandardMaterial({
        color: 0xeaf7fb,
        transparent: true,
        opacity: 0.38,
        roughness: 0.12,
        metalness: 0.05,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xf4fbff,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0,
        transmission: 0.55,
        ior: 1.48,
      });

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9b8db5, roughness: 0.32, metalness: 0.65 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x5c4f78, roughness: 0.4, metalness: 0.5 });
  const orchidMat = new THREE.MeshStandardMaterial({ color: 0xa63db8, roughness: 0.35 });
  const aquaMat = new THREE.MeshStandardMaterial({ color: 0x8fc9d4, roughness: 0.35 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });

  // ===== LAB BENCH & ROOM =====
  const benchTop = new THREE.Mesh(
    new THREE.BoxGeometry(9.4, 0.24, 3.6),
    new THREE.MeshStandardMaterial({ color: isDark ? 0x2b2247 : 0xe5ddec, roughness: 0.6 })
  );
  benchTop.position.set(0, 0.88, 0);
  scene.add(benchTop);

  const benchBase = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 0.88, 3.2),
    new THREE.MeshStandardMaterial({ color: isDark ? 0x1f1738 : 0xd5c7e3, roughness: 0.75 })
  );
  benchBase.position.set(0, 0.44, 0);
  scene.add(benchBase);

  // Back wall + shelves + fume hood
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 7),
    new THREE.MeshStandardMaterial({ color: isDark ? 0x221a3a : 0xf4ebf8, roughness: 0.9 })
  );
  wall.position.set(0, 3.5, -1.8);
  scene.add(wall);

  const shelf1 = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.08, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xd9cbe6, roughness: 0.6 })
  );
  shelf1.position.set(-1.5, 2.85, -1.5);
  scene.add(shelf1);

  const shelf2 = shelf1.clone();
  shelf2.position.set(-1.5, 2.05, -1.5);
  scene.add(shelf2);

  // Fume hood (back right)
  const fumeHood = new THREE.Group();
  const hoodFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.3, 1.1),
    new THREE.MeshStandardMaterial({ color: isDark ? 0x2d244a : 0xede3f5, roughness: 0.6 })
  );
  hoodFrame.position.set(2.9, 2.15, -1.2);
  fumeHood.add(hoodFrame);
  const hoodGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.06), glassMat);
  hoodGlass.position.set(2.9, 2.0, -0.65);
  fumeHood.add(hoodGlass);
  scene.add(fumeHood);

  // Equipment registry for locks, highlighting & tap inspection
  const equipMap = new Map();
  const pickables = [];

  function registerEquipment(id, name, purpose, group) {
    group.userData.equipId = id;
    group.userData.equipName = name;
    group.userData.equipPurpose = purpose;
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.equipId = id;
        obj.userData.baseMaterial = obj.material;
        pickables.push(obj);
      }
    });
    equipMap.set(id, { id, name, purpose, group, unlocked: false });
    scene.add(group);
  }

  // ===== 1. REAGENT SHELF BOTTLES =====
  const reagentsGroup = new THREE.Group();
  const reagentDefs = [
    [-3.2, 2.9, 0xf7c6e0], [-2.65, 2.9, 0xcfe7f0], [-2.1, 2.9, 0xffffff],
    [-1.55, 2.9, 0xf7e6b0], [-1.0, 2.9, 0xddf0e3], [-0.45, 2.9, 0x9fd3e0],
    [-3.1, 2.1, 0xf6b8d0], [-2.5, 2.1, 0xdf88e1], [-1.9, 2.1, 0xa9d3b5], [-1.3, 2.1, 0x8fc9d4],
  ];
  reagentDefs.forEach(([x, y, col]) => {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.42, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
    );
    b.position.set(x, y + 0.24, -1.48);
    reagentsGroup.add(b);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10), darkMetalMat);
    cap.position.set(x, y + 0.49, -1.48);
    reagentsGroup.add(cap);
  });
  registerEquipment('reagents', 'Reagent shelf', 'Labeled 0.1 M HCl, unknown NaOH, phenolphthalein, KHP, pH 4/7/10 buffers & CuSO4 stock.', reagentsGroup);

  // ===== 2. PPE HOOK (Goggles, Coat, Gloves) =====
  const ppeGroup = new THREE.Group();
  const ppeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 10), metalMat);
  ppeStand.position.set(-3.8, 1.45, 0.5);
  ppeGroup.add(ppeStand);
  const goggleL = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 10, 18), orchidMat);
  goggleL.position.set(-3.92, 1.85, 0.58);
  const goggleR = goggleL.clone();
  goggleR.position.set(-3.68, 1.85, 0.58);
  ppeGroup.add(goggleL, goggleR);
  const glove = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.08), aquaMat);
  glove.position.set(-3.8, 1.38, 0.58);
  ppeGroup.add(glove);
  registerEquipment('ppe', 'Safety PPE (Goggles, Coat & Gloves)', 'Required personal protective equipment before handling any reagent.', ppeGroup);

  // ===== 3. RING STAND + BURETTE + STOPCOCK + DYNAMIC LIQUID + DROP =====
  const standGroup = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.8), darkMetalMat);
  basePlate.position.set(-0.55, 1.04, 0.15);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.75, 12), metalMat);
  rod.position.set(-0.92, 2.4, 0.05);
  const clampArm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.06), darkMetalMat);
  clampArm.position.set(-0.62, 2.55, 0.15);
  standGroup.add(basePlate, rod, clampArm);
  registerEquipment('stand', 'Ring stand & burette clamp', 'Holds the 50 mL burette vertically above the Erlenmeyer flask.', standGroup);

  const buretteGroup = new THREE.Group();
  const buretteTube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.9, 18, 1, true), glassMat);
  buretteTube.position.set(-0.35, 2.65, 0.25);
  buretteGroup.add(buretteTube);

  // Dynamic titrant liquid column inside burette
  const buretteLiquidMat = new THREE.MeshStandardMaterial({ color: 0xcdeaf2, transparent: true, opacity: 0.78, roughness: 0.2 });
  const buretteLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1.6, 16), buretteLiquidMat);
  buretteLiquid.position.set(-0.35, 2.5, 0.25);
  buretteGroup.add(buretteLiquid);

  // Meniscus ring (visible clearly in Burette close-up!)
  const meniscusRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.008, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0x26707e })
  );
  meniscusRing.rotation.x = Math.PI / 2;
  meniscusRing.position.set(-0.35, 3.3, 0.25);
  buretteGroup.add(meniscusRing);

  // Stopcock tap + nozzle
  const stopcock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.07), orchidMat);
  stopcock.position.set(-0.35, 1.66, 0.25);
  buretteGroup.add(stopcock);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.015, 0.2, 10), glassMat);
  nozzle.position.set(-0.35, 1.54, 0.25);
  buretteGroup.add(nozzle);

  // Falling drop mesh
  const dropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), buretteLiquidMat);
  dropMesh.position.set(-0.35, 1.4, 0.25);
  dropMesh.visible = false;
  buretteGroup.add(dropMesh);

  registerEquipment('burette', '50 mL Burette', 'Delivers titrant accurately to ±0.01 mL via the stopcock valve.', buretteGroup);

  // ===== 4. MAGNETIC STIRRER + ERLENMEYER FLASK + DYNAMIC PHENOLPHTHALEIN LIQUID =====
  const stirrerGroup = new THREE.Group();
  const stirrerBody = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.75), whiteMat);
  stirrerBody.position.set(-0.35, 1.08, 0.25);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), aquaMat);
  knob.rotation.x = Math.PI / 2;
  knob.position.set(-0.55, 1.08, 0.64);
  stirrerGroup.add(stirrerBody, knob);
  registerEquipment('stirrer', 'Magnetic stirrer', 'Swirls the reaction flask smoothly with a PTFE stir bar.', stirrerGroup);

  const flaskGroup = new THREE.Group();
  const flaskCone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.34, 0.5, 20), glassMat);
  flaskCone.position.set(-0.35, 1.42, 0.25);
  const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.22, 16), glassMat);
  flaskNeck.position.set(-0.35, 1.76, 0.25);
  const flaskLiquidMat = new THREE.MeshStandardMaterial({
    color: 0xe6f4f8,
    transparent: true,
    opacity: 0.75,
    roughness: 0.2,
  });
  const flaskLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.31, 0.2, 18), flaskLiquidMat);
  flaskLiquid.position.set(-0.35, 1.28, 0.25);
  const stirBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.1, 4, 8), whiteMat);
  stirBar.rotation.z = Math.PI / 2;
  stirBar.position.set(-0.35, 1.2, 0.25);
  flaskGroup.add(flaskCone, flaskNeck, flaskLiquid, stirBar);
  registerEquipment('flask', 'Erlenmeyer flask (250 mL)', 'Conical titration flask designed for swirl mixing without splashing.', flaskGroup);

  // ===== 5. VOLUMETRIC PIPETTE, BEAKERS & VOLUMETRIC FLASK =====
  const pipetteGroup = new THREE.Group();
  const pipTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 10), glassMat);
  pipTube.rotation.z = Math.PI / 2;
  pipTube.position.set(0.75, 1.08, 0.85);
  const pipBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), orchidMat);
  pipBulb.position.set(1.3, 1.08, 0.85);
  pipetteGroup.add(pipTube, pipBulb);
  registerEquipment('pipette', 'Volumetric pipette & bulb', 'Transfers an exact 25.00 mL aliquot of analyte or standard.', pipetteGroup);

  const beakerGroup = new THREE.Group();
  const beakerCup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.44, 18), glassMat);
  beakerCup.position.set(0.72, 1.22, 0.15);
  const beakerLiq = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.2, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0xb7e4f0, transparent: true, opacity: 0.7 })
  );
  beakerLiq.position.set(0.72, 1.13, 0.15);
  beakerGroup.add(beakerCup, beakerLiq);
  registerEquipment('beaker', 'Beaker & wash bottle', 'Holds transfer solutions, rinse water, and waste.', beakerGroup);

  const volFlaskGroup = new THREE.Group();
  const vfBulb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), glassMat);
  vfBulb.position.set(1.35, 1.22, -0.2);
  const vfNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.45, 14), glassMat);
  vfNeck.position.set(1.35, 1.62, -0.2);
  const vfMark = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 8, 16), orchidMat);
  vfMark.rotation.x = Math.PI / 2;
  vfMark.position.set(1.35, 1.66, -0.2);
  volFlaskGroup.add(vfBulb, vfNeck, vfMark);
  registerEquipment('volflask', 'Volumetric flask (250 mL)', 'Calibrated glass flask with meniscus mark for standard solutions.', volFlaskGroup);

  // ===== 6. ANALYTICAL BALANCE =====
  const balanceGroup = new THREE.Group();
  const balBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.95), whiteMat);
  balBase.position.set(2.25, 1.14, 0.2);
  const balScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.15),
    new THREE.MeshBasicMaterial({ color: 0xdff2e5 })
  );
  balScreen.position.set(2.25, 1.16, 0.68);
  const balShield = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 0.72), glassMat);
  balShield.position.set(2.25, 1.59, 0.15);
  const balPan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18), metalMat);
  balPan.position.set(2.25, 1.32, 0.15);
  balanceGroup.add(balBase, balScreen, balShield, balPan);
  registerEquipment('balance', 'Analytical balance (±0.0001 g)', 'Precision balance with draft shield for weighing primary standards like KHP.', balanceGroup);

  // ===== 7. UV-VIS SPECTROPHOTOMETER & PH METER =====
  const spectroGroup = new THREE.Group();
  const specBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.48, 0.9), whiteMat);
  specBody.position.set(-2.35, 1.24, 0.1);
  const specLid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.36), orchidMat);
  specLid.position.set(-2.0, 1.52, 0.1);
  const specScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xbae3cf })
  );
  specScreen.rotation.x = -0.3;
  specScreen.position.set(-2.55, 1.5, 0.35);
  spectroGroup.add(specBody, specLid, specScreen);
  registerEquipment('spectro', 'UV-Vis Spectrophotometer & cuvettes', 'Measures light absorbance (Beer–Lambert law) at 635 nm.', spectroGroup);

  const phGroup = new THREE.Group();
  const phBox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.44), aquaMat);
  phBox.position.set(-1.35, 1.12, 0.65);
  const phProbe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 10), darkMetalMat);
  phProbe.position.set(-1.1, 1.32, 0.55);
  phGroup.add(phBox, phProbe);
  registerEquipment('phmeter', 'pH Meter & glass electrode', 'Calibrated with pH 4, 7, and 10 buffers to measure solution pH.', phGroup);

  // ===== 8. PROJECTILE LAUNCHER (Physics) =====
  const launcherGroup = new THREE.Group();
  const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.4), darkMetalMat);
  lBase.position.set(-2.9, 1.06, 0.95);
  const lBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.65, 12), orchidMat);
  lBarrel.rotation.z = -Math.PI / 4;
  lBarrel.position.set(-2.72, 1.3, 0.95);
  launcherGroup.add(lBase, lBarrel);
  registerEquipment('launcher', 'Projectile launcher', 'Spring launcher for measuring range vs launch angle and initial speed.', launcherGroup);

  // Highlight ring + Ghost animation mesh
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.42, 24),
    new THREE.MeshBasicMaterial({ color: 0xdf88e1, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.set(-0.35, 1.02, 0.25);
  glowRing.visible = false;
  scene.add(glowRing);

  const ghostMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xf7d060, transparent: true, opacity: 0.55, wireframe: true })
  );
  ghostMesh.visible = false;
  scene.add(ghostMesh);

  // Raycaster for clicking 3D equipment
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  function onPointerDown(e) {
    downPos = { x: e.clientX, y: e.clientY };
  }
  function onPointerUp(e) {
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (dist > 8) return; // Dragged orbit camera, not a tap
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length) {
      const id = hits[0].object.userData.equipId;
      const entry = equipMap.get(id);
      if (entry && onEquipTap) onEquipTap(entry);
    }
  }
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  // Camera smooth transition target (fixed perspective; moves only via Camera Preset buttons)
  let camAnim = null;
  function setCameraPreset(presetKey) {
    const p = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.bench;
    camAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...p.pos),
      startTarget: camTarget.clone(),
      endTarget: new THREE.Vector3(...p.target),
      t: 0,
    };
  }

  // Update equipment lock states (unlocked glow vs 60% faded locked)
  let activeEquipIds = [];
  function setUnlockedEquipment(ids = []) {
    activeEquipIds = ids;
    const set = new Set(ids);
    equipMap.forEach((entry, id) => {
      const unlocked = set.has(id);
      entry.unlocked = unlocked;
      entry.group.traverse((obj) => {
        if (obj.isMesh) {
          const base = obj.userData.baseMaterial;
          if (!obj.userData.clonedMat) {
            obj.material = base.clone();
            obj.userData.clonedMat = true;
          }
          const baseOpacity = base.transparent ? base.opacity : 1;
          if (unlocked) {
            obj.material.opacity = baseOpacity;
            obj.material.transparent = base.transparent;
            if (obj.material.emissive) obj.material.emissive.setHex(0x3a1447);
          } else {
            obj.material.transparent = true;
            obj.material.opacity = Math.min(baseOpacity, 0.55);
            if (obj.material.emissive) obj.material.emissive.setHex(0x000000);
          }
        }
      });
    });

    // Position glow ring under first unlocked item
    const primary = equipMap.get(ids[0]);
    if (primary) {
      const box = new THREE.Box3().setFromObject(primary.group);
      const center = box.getCenter(new THREE.Vector3());
      glowRing.position.set(center.x, 1.02, center.z);
      glowRing.visible = true;
    } else {
      glowRing.visible = false;
    }
  }

  // Update live chemistry visuals (burette level 0..50 mL, flask liquid color hex, drop animation)
  let dropAnimTime = 0;
  let swirlSpeed = 0.04;
  function updateChemistryVisuals({ buretteMl = 0, flaskColorHex = 0xe6f4f8, triggerDrop = false, swirling = false } = {}) {
    const fillFrac = Math.max(0.05, Math.min(1, (50 - buretteMl) / 50));
    buretteLiquid.scale.y = fillFrac;
    buretteLiquid.position.y = 1.72 + (1.6 * fillFrac) / 2;
    meniscusRing.position.y = 1.72 + 1.6 * fillFrac;
    // Update both the active cloned mesh material and the base material so color changes always render!
    if (flaskLiquid.material && flaskLiquid.material.color) {
      flaskLiquid.material.color.setHex(flaskColorHex);
    }
    flaskLiquidMat.color.setHex(flaskColorHex);
    if (triggerDrop) {
      dropAnimTime = 1.0;
      dropMesh.visible = true;
      dropMesh.position.y = 1.44;
    }
    swirlSpeed = swirling ? 0.25 : 0.03;
  }

  let ghostAnim = 0;
  function playShowMeGhost() {
    const first = equipMap.get(activeEquipIds[0]);
    if (!first) return;
    const box = new THREE.Box3().setFromObject(first.group);
    const c = box.getCenter(new THREE.Vector3());
    ghostMesh.position.set(c.x, c.y + 0.35, c.z);
    ghostMesh.visible = true;
    ghostAnim = 1.6;
  }

  // Animation loop with real visibility pause & WebGL context recovery
  let rafId = 0;
  let disposed = false;
  let contextLost = false;
  const clock = new THREE.Clock();

  function onContextLost(e) {
    e.preventDefault();
    contextLost = true;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  function onContextRestored() {
    contextLost = false;
    clock.getDelta();
    if (!disposed && !document.hidden && !rafId) animate();
  }
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  function onVisChange() {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!disposed && !contextLost && !rafId) {
      clock.getDelta();
      animate();
    }
  }
  document.addEventListener('visibilitychange', onVisChange);

  function onResize() {
    if (!container || !renderer || disposed) return;
    const w = container.clientWidth || Math.min(640, Math.max(280, window.innerWidth - 32));
    const h = container.clientHeight || 380;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);
  let resizeObs = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObs = new ResizeObserver(() => onResize());
    resizeObs.observe(container);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animate() {
    if (disposed || contextLost || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    if (camAnim) {
      camAnim.t = Math.min(1, camAnim.t + dt * 2.4);
      const ease = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      camTarget.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
      camera.lookAt(camTarget);
      if (camAnim.t >= 1) camAnim = null;
    }

    if (!reducedMotion) {
      stirBar.rotation.order = 'YXZ';
      stirBar.rotation.y += swirlSpeed * dt * 60;
      if (glowRing.visible) {
        const s = 1 + Math.sin(t * 4) * 0.09;
        glowRing.scale.set(s, s, 1);
      }
      if (dropAnimTime > 0) {
        dropAnimTime -= dt * 2.5;
        dropMesh.position.y -= dt * 0.55;
        if (dropAnimTime <= 0 || dropMesh.position.y < 1.28) {
          dropMesh.visible = false;
          dropAnimTime = 0;
        }
      }
      if (ghostAnim > 0) {
        ghostAnim -= dt;
        ghostMesh.position.y += Math.sin(t * 8) * 0.006;
        ghostMesh.rotation.y += dt * 2.5;
        if (ghostAnim <= 0) ghostMesh.visible = false;
      }
    }

    renderer.render(scene, camera);
  }
  animate();

  function dispose() {
    disposed = true;
    cancelAnimationFrame(rafId);
    rafId = 0;
    document.removeEventListener('visibilitychange', onVisChange);
    window.removeEventListener('resize', onResize);
    resizeObs?.disconnect();
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    const disposedMats = new Set();
    const disposeMat = (m) => {
      if (!m || disposedMats.has(m)) return;
      disposedMats.add(m);
      m.dispose?.();
    };
    scene.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach(disposeMat);
        else disposeMat(obj.material);
        if (obj.userData?.baseMaterial) disposeMat(obj.userData.baseMaterial);
      }
    });
    renderer.dispose();
    if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
  }

  return {
    setCameraPreset,
    setUnlockedEquipment,
    updateChemistryVisuals,
    playShowMeGhost,
    dispose,
  };
}
