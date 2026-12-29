import * as THREE from "three";
import type { Scene3DData } from "../../types";

export interface InspectablePart {
  id: string;
  label: string;
  group: string;
  description: string;
  formula: string;
  color: string;
}

export interface BuiltScene {
  root: THREE.Group;
  clickables: THREE.Object3D[];
  explodableParts: Array<{ object: THREE.Object3D; basePos: THREE.Vector3; explodeOffset: THREE.Vector3 }>;
  update: (elapsed: number, dt: number, speed: number, exploded: number) => void;
  dispose: () => void;
  legend: Array<{ label: string; color: string }>;
  title: string;
  subtitle: string;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(15, 23, 42, 0.28)");
  grad.addColorStop(0.55, "rgba(15, 23, 42, 0.10)");
  grad.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#EFF2F6";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(100, 116, 139, 0.16)";
  ctx.lineWidth = 1;
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(29, 78, 216, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.28, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlinth(maxAniso: number, radius = 4.3): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xd9dfe7,
    metalness: 0.72,
    roughness: 0.34,
  });
  const topTex = createLabGridTexture();
  topTex.anisotropy = maxAniso;
  const topMat = new THREE.MeshStandardMaterial({
    map: topTex,
    roughness: 0.85,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.65,
    roughness: 0.38,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.18, 0.22, 64), baseMat);
  base.position.y = 0.11;
  base.receiveShadow = true;
  group.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.04, 16, 72), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.22;
  group.add(rim);

  const topDisc = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.04, 64), topMat);
  topDisc.rotation.x = -Math.PI / 2;
  topDisc.position.y = 0.23;
  topDisc.receiveShadow = true;
  group.add(topDisc);

  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.6, radius * 2.6), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  group.add(shadow);

  return group;
}

function disposeGroup(root: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        materials.add(m);
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) textures.add(std.map);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}

function buildCompositeNode(
  info: InspectablePart,
  colorHex: number,
  radius: number,
  shape: string
): { group: THREE.Group; hitMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.82,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0.1,
  });

  let bodyGeo: THREE.BufferGeometry;
  if (shape === "box" || shape === "cube") {
    bodyGeo = new THREE.BoxGeometry(radius * 1.6, radius * 1.6, radius * 1.6);
  } else if (shape === "cylinder") {
    bodyGeo = new THREE.CylinderGeometry(radius * 0.9, radius * 0.9, radius * 1.4, 24);
  } else if (shape === "octahedron") {
    bodyGeo = new THREE.OctahedronGeometry(radius * 1.15, 0);
  } else {
    bodyGeo = new THREE.SphereGeometry(radius, 32, 24);
  }

  const body = new THREE.Mesh(bodyGeo, primaryMat);
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData.part = info;
  group.add(body);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.24, radius * 0.09, 14, 40), collarMat);
  collar.rotation.x = Math.PI / 2;
  group.add(collar);

  const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.42, 16, 12), coreMat);
  group.add(core);

  return { group, hitMesh: body };
}

export function buildNeuralPreset(maxAniso: number): BuiltScene {
  const root = new THREE.Group();
  root.add(createPlinth(maxAniso, 4.4));

  const clickables: THREE.Object3D[] = [];
  const explodableParts: BuiltScene["explodableParts"] = [];

  const layers = [
    {
      name: "Couche d'entrée",
      x: -2.8,
      count: 4,
      color: 0x0284c7,
      desc: "Reçoit les variables numériques brutes (pixels, mesures ou vecteurs d'entrée) et les transmet à la première couche cachée.",
      formula: "x = [x₁, x₂, x₃, x₄]",
    },
    {
      name: "Couche cachée 1",
      x: -0.95,
      count: 5,
      color: 0x1d4ed8,
      desc: "Combine les entrées par somme pondérée z = Σwᵢxᵢ + b et applique ReLU pour détecter des motifs élémentaires.",
      formula: "h⁽¹⁾ = ReLU(W₁x + b₁)",
    },
    {
      name: "Couche cachée 2",
      x: 0.95,
      count: 4,
      color: 0x334155,
      desc: "Assemble les motifs de bas niveau en représentations abstraites plus complexes.",
      formula: "h⁽²⁾ = ReLU(W₂h⁽¹⁾ + b₂)",
    },
    {
      name: "Couche de sortie",
      x: 2.8,
      count: 2,
      color: 0x047857,
      desc: "Produit les prédictions finales ou probabilités de classes (ex. Softmax).",
      formula: "ŷ = Softmax(W₃h⁽²⁾ + b₃)",
    },
  ];

  const layerPositions: THREE.Vector3[][] = [];

  layers.forEach((layer, lIdx) => {
    const group = new THREE.Group();
    const positions: THREE.Vector3[] = [];
    const spanY = (layer.count - 1) * 0.92;
    const baseY = 2.4;

    // Frame rail holding each layer vertically
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, spanY + 1.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.3 })
    );
    rail.position.set(layer.x, baseY - 0.5, 0);
    group.add(rail);

    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 })
    );
    foot.position.set(layer.x, 0.3, 0);
    group.add(foot);

    for (let i = 0; i < layer.count; i++) {
      const y = baseY - spanY / 2 + i * 0.92;
      const pos = new THREE.Vector3(layer.x, y, 0);
      positions.push(pos);

      const info: InspectablePart = {
        id: `nn-${lIdx}-${i}`,
        label: `${layer.name} · N${i + 1}`,
        group: layer.name,
        description: layer.desc,
        formula: layer.formula,
        color: `#${layer.color.toString(16).padStart(6, "0")}`,
      };
      const built = buildCompositeNode(info, layer.color, 0.27, "sphere");
      built.group.position.copy(pos);
      group.add(built.group);
      clickables.push(built.hitMesh);
    }

    const offsetX = (lIdx - 1.5) * 0.85;
    explodableParts.push({
      object: group,
      basePos: new THREE.Vector3(0, 0, 0),
      explodeOffset: new THREE.Vector3(offsetX, 0, 0),
    });
    root.add(group);
    layerPositions.push(positions);
  });

  // Synapse tubes + pulse travel records
  interface PulseEdge {
    from: THREE.Vector3;
    to: THREE.Vector3;
    phase: number;
    speed: number;
  }
  const pulseEdges: PulseEdge[] = [];
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.6,
    roughness: 0.45,
    transparent: true,
    opacity: 0.55,
  });

  for (let l = 0; l < layerPositions.length - 1; l++) {
    const fromLayer = layerPositions[l];
    const toLayer = layerPositions[l + 1];
    fromLayer.forEach((a, i) => {
      toLayer.forEach((b, j) => {
        const dir = new THREE.Vector3().subVectors(b, a);
        const len = dir.length();
        const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 8), lineMat);
        tube.position.copy(mid);
        tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        root.add(tube);

        if ((i + j) % 2 === 0) {
          pulseEdges.push({ from: a.clone(), to: b.clone(), phase: (i * 0.27 + j * 0.19 + l * 0.35) % 1, speed: 0.38 });
        }
      });
    });
  }

  // Animated signal pulses using InstancedMesh
  const pulseGeo = new THREE.SphereGeometry(0.075, 14, 10);
  const pulseMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.1,
  });
  const pulses = new THREE.InstancedMesh(pulseGeo, pulseMat, pulseEdges.length);
  pulses.frustumCulled = false;
  root.add(pulses);

  const dummy = new THREE.Object3D();
  const tmpPos = new THREE.Vector3();

  return {
    root,
    clickables,
    explodableParts,
    title: "Architecture d'un réseau de neurones",
    subtitle: "Propagation avant · Cliquez sur un neurone",
    legend: [
      { label: "Entrée", color: "#0284C7" },
      { label: "Couche cachée 1", color: "#1D4ED8" },
      { label: "Couche cachée 2", color: "#334155" },
      { label: "Sortie", color: "#047857" },
    ],
    update: (elapsed, _dt, speed, exploded) => {
      for (const p of explodableParts) {
        p.object.position.copy(p.basePos).addScaledVector(p.explodeOffset, exploded);
      }
      for (let i = 0; i < pulseEdges.length; i++) {
        const edge = pulseEdges[i];
        const t = (edge.phase + elapsed * edge.speed * speed) % 1;
        tmpPos.lerpVectors(edge.from, edge.to, t);
        const s = 0.7 + Math.sin(t * Math.PI) * 0.55;
        dummy.position.copy(tmpPos);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        pulses.setMatrixAt(i, dummy.matrix);
      }
      pulses.instanceMatrix.needsUpdate = true;
    },
    dispose: () => disposeGroup(root),
  };
}

export function buildDnaPreset(maxAniso: number): BuiltScene {
  const root = new THREE.Group();
  root.add(createPlinth(maxAniso, 3.8));

  const helixGroup = new THREE.Group();
  const clickables: THREE.Object3D[] = [];
  const explodableParts: BuiltScene["explodableParts"] = [];

  const turns = 1.65;
  const height = 4.6;
  const radius = 1.25;
  const steps = 64;
  const ptsA: THREE.Vector3[] = [];
  const ptsB: THREE.Vector3[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 2 * turns;
    const y = 0.65 + t * height;
    ptsA.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    ptsB.push(new THREE.Vector3(Math.cos(angle + Math.PI) * radius, y, Math.sin(angle + Math.PI) * radius));
  }

  const strandAMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.22,
    metalness: 0.15,
    clearcoat: 0.85,
  });
  const strandBMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.22,
    metalness: 0.15,
    clearcoat: 0.85,
  });

  const strandA = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 96, 0.11, 16, false), strandAMat);
  strandA.castShadow = true;
  strandA.userData.part = {
    id: "dna-backbone-a",
    label: "Brin parental (5' → 3')",
    group: "Squelette sucre-phosphate",
    description: "Assure la stabilité structurelle de la double hélice et sert de matrice lors de la réplication semi-conservative.",
    formula: "Liaison phosphodiester",
    color: "#1D4ED8",
  } satisfies InspectablePart;
  clickables.push(strandA);

  const strandB = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 96, 0.11, 16, false), strandBMat);
  strandB.castShadow = true;
  strandB.userData.part = {
    id: "dna-backbone-b",
    label: "Brin complémentaire (3' → 5')",
    group: "Squelette sucre-phosphate",
    description: "Orienté de façon antiparallèle par rapport au brin parental. Ouvert par l'hélicase au niveau de la fourche.",
    formula: "Polarité antiparallèle",
    color: "#0284C7",
  } satisfies InspectablePart;
  clickables.push(strandB);

  const groupA = new THREE.Group();
  groupA.add(strandA);
  const groupB = new THREE.Group();
  groupB.add(strandB);

  helixGroup.add(groupA, groupB);
  explodableParts.push(
    { object: groupA, basePos: new THREE.Vector3(), explodeOffset: new THREE.Vector3(-0.9, 0, 0) },
    { object: groupB, basePos: new THREE.Vector3(), explodeOffset: new THREE.Vector3(0.9, 0, 0) }
  );

  // Rungs (Base pairs)
  const rungCount = 14;
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.28 });
  const pairs: Array<{ a: string; b: string; cA: number; cB: number; bonds: string }> = [
    { a: "Adénine (A)", b: "Thymine (T)", cA: 0x047857, cB: 0x9a7b2c, bonds: "2 liaisons hydrogène (A = T)" },
    { a: "Cytosine (C)", b: "Guanine (G)", cA: 0x334155, cB: 0xb45309, bonds: "3 liaisons hydrogène (C ≡ G)" },
  ];

  for (let i = 0; i < rungCount; i++) {
    const t = (i + 0.5) / rungCount;
    const angle = t * Math.PI * 2 * turns;
    const y = 0.65 + t * height;
    const pA = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    const pB = new THREE.Vector3(Math.cos(angle + Math.PI) * radius, y, Math.sin(angle + Math.PI) * radius);
    const pair = pairs[i % 2];
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const halfLen = dir.length() / 2 - 0.14;
    const unit = dir.clone().normalize();

    const segA = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, halfLen, 16),
      new THREE.MeshStandardMaterial({ color: pair.cA, roughness: 0.48, metalness: 0.18 })
    );
    segA.position.copy(pA).addScaledVector(unit, halfLen / 2 + 0.08);
    segA.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
    segA.userData.part = {
      id: `dna-a-${i}`,
      label: pair.a,
      group: "Base azotée",
      description: `S'apparie exclusivement avec ${pair.b} pour conserver un diamètre constant de la double hélice.`,
      formula: pair.bonds,
      color: `#${pair.cA.toString(16).padStart(6, "0")}`,
    } satisfies InspectablePart;
    clickables.push(segA);

    const segB = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, halfLen, 16),
      new THREE.MeshStandardMaterial({ color: pair.cB, roughness: 0.48, metalness: 0.18 })
    );
    segB.position.copy(pB).addScaledVector(unit, -(halfLen / 2 + 0.08));
    segB.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
    segB.userData.part = {
      id: `dna-b-${i}`,
      label: pair.b,
      group: "Base azotée",
      description: `Base complémentaire de ${pair.a}. La rupture des liaisons hydrogène est réalisée par l'hélicase.`,
      formula: pair.bonds,
      color: `#${pair.cB.toString(16).padStart(6, "0")}`,
    } satisfies InspectablePart;
    clickables.push(segB);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16), collarMat);
    collar.position.set(0, y, 0);
    collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);

    helixGroup.add(segA, segB, collar);
  }

  root.add(helixGroup);

  return {
    root,
    clickables,
    explodableParts,
    title: "Double hélice d'ADN",
    subtitle: "Séparez les brins avec la vue éclatée · Cliquez une base",
    legend: [
      { label: "Brin 5'→3'", color: "#1D4ED8" },
      { label: "Brin 3'→5'", color: "#0284C7" },
      { label: "Paire A = T", color: "#047857" },
      { label: "Paire C ≡ G", color: "#B45309" },
    ],
    update: (_elapsed, dt, speed, exploded) => {
      helixGroup.rotation.y += dt * 0.38 * speed;
      for (const p of explodableParts) {
        p.object.position.copy(p.basePos).addScaledVector(p.explodeOffset, exploded);
      }
    },
    dispose: () => disposeGroup(root),
  };
}

function createArrow3D(colorHex: number, length = 1.1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, length, 14), mat);
  shaft.position.y = length / 2;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 16), mat);
  head.position.y = length + 0.12;
  g.add(shaft, head);
  return g;
}

export function buildOrbitalPreset(maxAniso: number): BuiltScene {
  const root = new THREE.Group();
  root.add(createPlinth(maxAniso, 4.4));

  const clickables: THREE.Object3D[] = [];
  const explodableParts: BuiltScene["explodableParts"] = [];

  // Central brass pedestal stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 2.0, 24),
    new THREE.MeshStandardMaterial({ color: 0x9a7b2c, metalness: 0.88, roughness: 0.28 })
  );
  stem.position.y = 1.2;
  root.add(stem);

  // Central Planet / Star assembly
  const planetGroup = new THREE.Group();
  planetGroup.position.y = 2.4;
  const planetCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.88, 40, 32),
    new THREE.MeshStandardMaterial({ color: 0x9a7b2c, metalness: 0.82, roughness: 0.22 })
  );
  planetCore.castShadow = true;
  planetCore.userData.part = {
    id: "orb-planet",
    label: "Astre central (masse M)",
    group: "Source gravitationnelle",
    description: "Exerce une force attractive F = G·M·m / r² dirigée vers son centre sur tout satellite environnant.",
    formula: "F = G · (M · m) / r²",
    color: "#9A7B2C",
  } satisfies InspectablePart;
  clickables.push(planetCore);
  planetGroup.add(planetCore);

  const eqRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.03, 14, 64),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 })
  );
  eqRing.rotation.x = Math.PI / 2;
  planetGroup.add(eqRing);
  root.add(planetGroup);

  // Orbit rings
  const ringRadii = [2.25, 3.25];
  const ringMats = [
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 }),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.45 }),
  ];

  const orbitTrackers: Array<{ pivot: THREE.Group; radius: number; speed: number; elev: number }> = [];

  ringRadii.forEach((r, idx) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 16, 96), ringMats[idx]);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.4 + idx * 0.25;
    explodableParts.push({
      object: ring,
      basePos: ring.position.clone(),
      explodeOffset: new THREE.Vector3(0, idx === 0 ? -0.45 : 0.75, 0),
    });
    root.add(ring);

    const pivot = new THREE.Group();
    pivot.position.y = 2.4 + idx * 0.25;

    const sat = new THREE.Group();
    sat.position.set(r, 0, 0);

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(idx === 0 ? 0.26 : 0.22, 24, 20),
      new THREE.MeshPhysicalMaterial({
        color: idx === 0 ? 0x1d4ed8 : 0x047857,
        roughness: 0.3,
        metalness: 0.25,
        clearcoat: 0.6,
      })
    );
    body.castShadow = true;
    body.userData.part = {
      id: `orb-sat-${idx}`,
      label: idx === 0 ? "Satellite interne (r₁)" : "Satellite externe (r₂)",
      group: "Corps en orbite",
      description:
        idx === 0
          ? "Plus proche de l'astre central : sa vitesse orbitale v = √(GM/r) est plus élevée."
          : "Plus éloigné de l'astre : sa période de révolution T augmente conformément à T² / r³ = constante.",
      formula: idx === 0 ? "v₁ = √(G·M / r₁)" : "T² / r³ = 4π² / (G·M)",
      color: idx === 0 ? "#1D4ED8" : "#047857",
    } satisfies InspectablePart;
    clickables.push(body);
    sat.add(body);

    // Solar panels accent
    if (idx === 0) {
      const panelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.25 });
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.24), panelMat);
      sat.add(panel);

      // Gravity force vector pointing toward center (-X)
      const gravArrow = createArrow3D(0xbe123c, 1.05);
      gravArrow.rotation.z = Math.PI / 2;
      gravArrow.userData.part = {
        id: "orb-vec-f",
        label: "Vecteur force gravitationnelle",
        group: "Force centripète",
        description: "Pointe constamment vers le centre de l'astre attracteur et courbe la trajectoire.",
        formula: "F⃗ = −(GMm / r²) u⃗ᵣ",
        color: "#BE123C",
      } satisfies InspectablePart;
      sat.add(gravArrow);
      clickables.push(...gravArrow.children);

      // Velocity tangent vector (+Z)
      const velArrow = createArrow3D(0x0284c7, 1.05);
      velArrow.rotation.x = Math.PI / 2;
      velArrow.userData.part = {
        id: "orb-vec-v",
        label: "Vecteur vitesse tangentielle",
        group: "Cinématique",
        description: "Toujours perpendiculaire au vecteur gravitation en orbite circulaire.",
        formula: "v = √(G·M / r)",
        color: "#0284C7",
      } satisfies InspectablePart;
      sat.add(velArrow);
      clickables.push(...velArrow.children);
    }

    pivot.add(sat);
    explodableParts.push({
      object: pivot,
      basePos: pivot.position.clone(),
      explodeOffset: new THREE.Vector3(0, idx === 0 ? -0.45 : 0.75, 0),
    });
    root.add(pivot);
    orbitTrackers.push({ pivot, radius: r, speed: idx === 0 ? 0.65 : 0.36, elev: idx * 0.25 });
  });

  return {
    root,
    clickables,
    explodableParts,
    title: "Système orbital & vecteurs de Newton",
    subtitle: "Rouge : force centripète · Bleu : vitesse tangentielle",
    legend: [
      { label: "Astre central", color: "#9A7B2C" },
      { label: "Force centripète", color: "#BE123C" },
      { label: "Vitesse", color: "#0284C7" },
      { label: "Satellite externe", color: "#047857" },
    ],
    update: (_elapsed, dt, speed, exploded) => {
      planetCore.rotation.y += dt * 0.25 * speed;
      for (const p of explodableParts) {
        p.object.position.copy(p.basePos).addScaledVector(p.explodeOffset, exploded);
      }
      orbitTrackers.forEach((tr) => {
        tr.pivot.rotation.y += dt * tr.speed * speed;
      });
    },
    dispose: () => disposeGroup(root),
  };
}

export function buildDynamicScene(data: Scene3DData, maxAniso: number): BuiltScene {
  const root = new THREE.Group();
  root.add(createPlinth(maxAniso, 4.6));

  const clickables: THREE.Object3D[] = [];
  const explodableParts: BuiltScene["explodableParts"] = [];
  const nodePosMap = new Map<string, THREE.Vector3>();

  for (const n of data.nodes) {
    const px = THREE.MathUtils.clamp(Number(n.position?.[0]) || 0, -3.6, 3.6);
    const py = THREE.MathUtils.clamp(Number(n.position?.[1]) || 1.8, 0.85, 4.4);
    const pz = THREE.MathUtils.clamp(Number(n.position?.[2]) || 0, -3.6, 3.6);
    const pos = new THREE.Vector3(px, py, pz);
    nodePosMap.set(n.id, pos);

    const safeColor = /^#[0-9a-fA-F]{6}$/.test(n.color) ? parseInt(n.color.slice(1), 16) : 0x1d4ed8;
    const rad = THREE.MathUtils.clamp(Number(n.scale) || 0.34, 0.22, 0.55);

    const info: InspectablePart = {
      id: n.id,
      label: n.label,
      group: n.group,
      description: n.description,
      formula: n.formula,
      color: n.color,
    };

    const built = buildCompositeNode(info, safeColor, rad, (n.shape || "sphere").toLowerCase());
    built.group.position.copy(pos);

    // Subtle vertical support pin connecting to plinth
    const pinH = py - 0.23;
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, pinH, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.4, transparent: true, opacity: 0.45 })
    );
    pin.position.set(px, 0.23 + pinH / 2, pz);
    root.add(pin);

    explodableParts.push({
      object: built.group,
      basePos: pos.clone(),
      explodeOffset: pos.clone().multiplyScalar(0.32),
    });
    root.add(built.group);
    clickables.push(built.hitMesh);
  }

  for (const link of data.links) {
    const a = nodePosMap.get(link.from);
    const b = nodePosMap.get(link.to);
    if (!a || !b) continue;
    const dir = new THREE.Vector3().subVectors(b, a);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    mid.y += 0.25;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const col = /^#[0-9a-fA-F]{6}$/.test(link.color) ? parseInt(link.color.slice(1), 16) : 0x64748b;
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.028, 10, false),
      new THREE.MeshStandardMaterial({ color: col, metalness: 0.4, roughness: 0.45 })
    );
    if (dir.length() > 0.05) root.add(tube);
  }

  return {
    root,
    clickables,
    explodableParts,
    title: data.title,
    subtitle: data.subtitle,
    legend: data.legend || [],
    update: (elapsed, _dt, speed, exploded) => {
      explodableParts.forEach((p, idx) => {
        const bob = Math.sin(elapsed * 1.1 * speed + idx * 0.9) * 0.04;
        p.object.position.copy(p.basePos).addScaledVector(p.explodeOffset, exploded);
        p.object.position.y += bob;
      });
    },
    dispose: () => disposeGroup(root),
  };
}
