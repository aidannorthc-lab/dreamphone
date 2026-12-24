import * as THREE from 'three';
import { EdgeProfile } from '../../types';

export const MM_SCALE = 0.1; // 10mm = 1 Three.js world unit

/**
 * Counter-clockwise rounded rectangle Shape (for outer contours).
 */
export function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const radius = Math.min(Math.max(0.01, r), hw - 0.005, hh - 0.005);

  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.absarc(hw - radius, -hh + radius, radius, -Math.PI / 2, 0, false);
  shape.lineTo(hw, hh - radius);
  shape.absarc(hw - radius, hh - radius, radius, 0, Math.PI / 2, false);
  shape.lineTo(-hw + radius, hh);
  shape.absarc(-hw + radius, hh - radius, radius, Math.PI / 2, Math.PI, false);
  shape.lineTo(-hw, -hh + radius);
  shape.absarc(-hw + radius, -hh + radius, radius, Math.PI, Math.PI * 1.5, false);
  shape.closePath();

  return shape;
}

/**
 * Clockwise rounded rectangle Path (STRICTLY opposite winding for Shape holes).
 */
function createRoundedRectHoleCW(w: number, h: number, r: number): THREE.Path {
  const hole = new THREE.Path();
  const hw = w / 2;
  const hh = h / 2;
  const radius = Math.min(Math.max(0.01, r), hw - 0.005, hh - 0.005);

  hole.moveTo(-hw, -hh + radius);
  hole.lineTo(-hw, hh - radius);
  hole.absarc(-hw + radius, hh - radius, radius, Math.PI, Math.PI / 2, true);
  hole.lineTo(hw - radius, hh);
  hole.absarc(hw - radius, hh - radius, radius, Math.PI / 2, 0, true);
  hole.lineTo(hw, -hh + radius);
  hole.absarc(hw - radius, -hh + radius, radius, 0, -Math.PI / 2, true);
  hole.lineTo(-hw + radius, -hh);
  hole.absarc(-hw + radius, -hh + radius, radius, -Math.PI / 2, -Math.PI, true);
  hole.closePath();

  return hole;
}

/**
 * Exact counter-clockwise stadium/pill Shape (supports both horizontal w >= h and vertical h > w).
 */
export function createPillShape(w: number, h: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = Math.max(0.004, w / 2);
  const hh = Math.max(0.004, h / 2);

  if (Math.abs(hw - hh) < 1e-4) {
    shape.absarc(0, 0, hw, 0, Math.PI * 2, false);
    return shape;
  }

  if (hw > hh) {
    // Horizontal pill (e.g. USB-C port, SIM tray horizontal)
    const r = hh;
    const straight = hw - r;
    shape.moveTo(-straight, -hh);
    shape.lineTo(straight, -hh);
    shape.absarc(straight, 0, r, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(-straight, hh);
    shape.absarc(-straight, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    shape.closePath();
  } else {
    // Vertical pill (e.g. side buttons, SIM tray vertical)
    const r = hw;
    const straight = hh - r;
    shape.moveTo(hw, -straight);
    shape.lineTo(hw, straight);
    shape.absarc(0, straight, r, 0, Math.PI, false);
    shape.lineTo(-hw, -straight);
    shape.absarc(0, -straight, r, Math.PI, Math.PI * 2, false);
    shape.closePath();
  }

  return shape;
}

/**
 * Exact clockwise stadium/pill Path for hollow pill rings/bezels.
 */
function createPillHoleCW(w: number, h: number): THREE.Path {
  const hole = new THREE.Path();
  const hw = Math.max(0.002, w / 2);
  const hh = Math.max(0.002, h / 2);

  if (Math.abs(hw - hh) < 1e-4) {
    hole.absarc(0, 0, hw, 0, -Math.PI * 2, true);
    return hole;
  }

  if (hw > hh) {
    const r = hh;
    const straight = hw - r;
    hole.moveTo(-straight, hh);
    hole.lineTo(straight, hh);
    hole.absarc(straight, 0, r, Math.PI / 2, -Math.PI / 2, true);
    hole.lineTo(-straight, -hh);
    hole.absarc(-straight, 0, r, -Math.PI / 2, -Math.PI * 1.5, true);
    hole.closePath();
  } else {
    const r = hw;
    const straight = hh - r;
    hole.moveTo(-hw, -straight);
    hole.lineTo(-hw, straight);
    hole.absarc(0, straight, r, Math.PI, 0, true);
    hole.lineTo(hw, -straight);
    hole.absarc(0, -straight, r, 0, -Math.PI, true);
    hole.closePath();
  }

  return hole;
}

/**
 * Solid extruded stadium/pill slab centered at origin with crisp chamfered or rounded bevels.
 */
export function createPillSlabGeometry(
  w: number,
  h: number,
  depth: number,
  bevelAmount = 0.015,
  bevelSegments = 3
): THREE.ExtrudeGeometry {
  const bevel = Math.min(bevelAmount, depth * 0.32, w * 0.28, h * 0.28);
  const shape = createPillShape(
    Math.max(0.01, w - bevel * 2),
    Math.max(0.01, h - bevel * 2)
  );

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, depth - bevel * 2),
    bevelEnabled: bevel > 0.001,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments: 24,
  });

  geom.center();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Hollow extruded stadium/pill ring/bezel centered at origin.
 * Ideal for USB-C metallic surround bezels, SIM tray engraved outlines, and recessed button slots.
 */
export function createPillRingGeometry(
  outerW: number,
  outerH: number,
  wallThickness: number,
  depth: number,
  bevelAmount = 0.008
): THREE.ExtrudeGeometry {
  const safeWall = Math.min(wallThickness, Math.min(outerW, outerH) * 0.42);
  const bevel = Math.min(bevelAmount, safeWall * 0.35, depth * 0.25);

  const shapeOuterW = Math.max(0.02, outerW - bevel * 2);
  const shapeOuterH = Math.max(0.02, outerH - bevel * 2);
  const outer = createPillShape(shapeOuterW, shapeOuterH);

  const innerW = Math.max(0.008, outerW - safeWall * 2 + bevel * 2);
  const innerH = Math.max(0.008, outerH - safeWall * 2 + bevel * 2);
  if (innerW < shapeOuterW - 0.002 && innerH < shapeOuterH - 0.002) {
    outer.holes.push(createPillHoleCW(innerW, innerH));
  }

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth: Math.max(0.004, depth - bevel * 2),
    bevelEnabled: bevel > 0.001,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 24,
  });

  geom.center();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Curved stadium/arc LED light strip with semicircular rounded ends (Nothing-style Glyph segments).
 * Lies in the XY plane centered at origin (0, 0, 0) with extrusion along Z.
 * Assumes endAngle > startAngle (counter-clockwise arc in radians).
 */
export function createArcPillGeometry(
  radius: number,
  startAngle: number,
  endAngle: number,
  width: number,
  depth = 0.02,
  curveSegments = 32
): THREE.ExtrudeGeometry {
  const safeR = Math.max(0.15, radius);
  const halfW = Math.min(safeR * 0.45, Math.max(0.015, width / 2));
  const rOut = safeR + halfW;
  const rIn = safeR - halfW;
  const a0 = Math.min(startAngle, endAngle);
  const a1 = Math.max(startAngle, endAngle);

  const shape = new THREE.Shape();
  shape.moveTo(rOut * Math.cos(a0), rOut * Math.sin(a0));
  // Outer arc CCW
  shape.absarc(0, 0, rOut, a0, a1, false);
  // Semicircular rounded tip at a1
  shape.absarc(
    safeR * Math.cos(a1),
    safeR * Math.sin(a1),
    halfW,
    a1,
    a1 + Math.PI,
    false
  );
  // Inner arc CW back to a0
  shape.absarc(0, 0, rIn, a1, a0, true);
  // Semicircular rounded tip at a0
  shape.absarc(
    safeR * Math.cos(a0),
    safeR * Math.sin(a0),
    halfW,
    a0 + Math.PI,
    a0 + Math.PI * 2,
    false
  );
  shape.closePath();

  const bevel = Math.min(0.004, depth * 0.22, halfW * 0.25);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, depth - bevel * 2),
    bevelEnabled: bevel > 0.001,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments,
  });

  // Shift only along Z so the arc remains centered on (0, 0) in XY!
  geom.translate(0, 0, -(Math.max(0.004, depth - bevel * 2)) / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Precision CNC-machined metallic camera lens bezel built with LatheGeometry and
 * pre-rotated so the optical aperture opens strictly toward -Z (base at z=0, front rim at z=-height).
 */
export function createMachinedLensRingGeometry(
  innerR: number,
  outerR: number,
  height: number,
  lipChamfer = 0.022
): THREE.BufferGeometry {
  const h = Math.max(0.04, height);
  const c = Math.min(lipChamfer, (outerR - innerR) * 0.4, h * 0.35);
  const baseFlangeR = outerR + Math.min(0.028, (outerR - innerR) * 0.35);
  const baseFlangeH = Math.min(0.024, h * 0.25);
  const innerShelfY = Math.max(h * 0.28, h - 0.055);
  const innerLipR = innerR + c * 0.72;

  // Profile ordered from base outward -> up outer wall -> chamfer -> top lip -> inner chamfer -> inner bore
  // LatheGeometry computes outward normals (dy, -dx); rotating -PI/2 around X maps +Y -> -Z!
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(innerR, 0),
    new THREE.Vector2(baseFlangeR, 0),
    new THREE.Vector2(baseFlangeR, baseFlangeH * 0.5),
    new THREE.Vector2(outerR, baseFlangeH),
    new THREE.Vector2(outerR, h - c),
    new THREE.Vector2(outerR - c, h),
    new THREE.Vector2(innerLipR, h),
    new THREE.Vector2(innerR, h - c * 0.85),
    new THREE.Vector2(innerR, innerShelfY),
    new THREE.Vector2(innerR * 0.94, innerShelfY),
    new THREE.Vector2(innerR * 0.94, 0),
  ];

  const geom = new THREE.LatheGeometry(pts, 48);
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Multi-stepped dark anodized internal optical baffle barrel facing strictly along -Z.
 * Base sits at z = 0, front lip at z = -depth.
 */
export function createSteppedLensBarrelGeometry(
  pupilR: number,
  outerR: number,
  depth: number
): THREE.BufferGeometry {
  const d = Math.max(0.025, depth);
  const r1 = outerR;
  const r2 = pupilR + (outerR - pupilR) * 0.66;
  const r3 = pupilR + (outerR - pupilR) * 0.32;
  const r4 = pupilR;

  const pts: THREE.Vector2[] = [
    new THREE.Vector2(r1, d),
    new THREE.Vector2(r1 * 0.96, d),
    new THREE.Vector2(r1 * 0.96, d * 0.72),
    new THREE.Vector2(r2, d * 0.66),
    new THREE.Vector2(r2, d * 0.44),
    new THREE.Vector2(r3, d * 0.38),
    new THREE.Vector2(r3, d * 0.18),
    new THREE.Vector2(r4, d * 0.14),
    new THREE.Vector2(r4, 0.002),
    new THREE.Vector2(0.0002, 0.002),
  ];

  // Ordered from outer front lip (y=d) inward and down to floor (y=0.002):
  // dx < 0 on horizontal ledges -> normal.y = -dx > 0 (+Y -> -Z toward viewer)
  // dy < 0 on vertical walls    -> normal.x =  dy < 0 (inward into bore toward viewer)
  const geom = new THREE.LatheGeometry(pts, 44);
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Smooth optical convex spherical glass dome facing strictly along -Z.
 * Rim sits cleanly at z = 0, convex apex bulges outward to z = -domeHeight.
 * True spherical curvature (no non-uniform scale normal distortion!).
 */
export function createOpticalDomeGeometry(
  radius: number,
  domeHeight: number,
  radialSegments = 40,
  ringSegments = 14
): THREE.BufferGeometry {
  const r = Math.max(0.01, radius);
  const h = Math.min(r * 0.85, Math.max(0.004, domeHeight));
  const sphereR = (r * r + h * h) / (2 * h);
  const maxTheta = Math.asin(Math.min(0.999, r / sphereR));

  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= ringSegments; i++) {
    // From rim (i=0) to apex (i=ringSegments) so dx < 0, dy > 0 -> outward normal facing +Y -> rotates to -Z
    const t = 1 - i / ringSegments;
    const theta = t * maxTheta;
    const px = Math.max(0.0002, sphereR * Math.sin(theta));
    const py = sphereR * Math.cos(theta) - (sphereR - h);
    pts.push(new THREE.Vector2(px, py));
  }

  const geom = new THREE.LatheGeometry(pts, radialSegments);
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a rounded 2D plane geometry with normalized [0..1] UVs so the
 * active OLED/LCD lock-screen texture fits concentrically inside curved bezels!
 */
export function createRoundedPlaneGeometry(
  w: number,
  h: number,
  r: number
): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(w, h, r);
  const geom = new THREE.ShapeGeometry(shape, 28);

  const pos = geom.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + w / 2) / w;
    uv[i * 2 + 1] = (y + h / 2) / h;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geom;
}

/**
 * Creates a clean, properly wound hollow perimeter chassis rail frame
 * with selectable edge rail profiles: flat, chamfered, or contoured.
 */
export function createHollowFrameGeometry(
  outerW: number,
  outerH: number,
  outerR: number,
  wallThickness: number,
  depth: number,
  edgeProfile: EdgeProfile = 'chamfered'
): THREE.ExtrudeGeometry {
  const safeWall = Math.max(0.16, wallThickness);

  let bevelSize = Math.min(0.014, safeWall * 0.12);
  let bevelThickness = Math.min(0.016, depth * 0.1);
  let bevelSegments = 2;

  if (edgeProfile === 'chamfered') {
    bevelSize = Math.min(0.032, safeWall * 0.24);
    bevelThickness = Math.min(0.038, depth * 0.18);
    bevelSegments = 1; // crisp 45-degree diamond chamfer
  } else if (edgeProfile === 'contoured') {
    bevelSize = Math.min(0.045, safeWall * 0.32);
    bevelThickness = Math.min(0.085, depth * 0.34);
    bevelSegments = 6; // smooth ergonomic rounded rails
  }

  const shapeW = outerW - bevelSize * 2;
  const shapeH = outerH - bevelSize * 2;
  const shapeR = Math.max(0.15, outerR - bevelSize);

  const outer = createRoundedRectShape(shapeW, shapeH, shapeR);

  const innerW = Math.max(0.8, outerW - safeWall * 2);
  const innerH = Math.max(0.8, outerH - safeWall * 2);
  const innerR = Math.max(0.12, outerR - safeWall);

  const hole = createRoundedRectHoleCW(innerW, innerH, innerR);
  outer.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth: Math.max(0.08, depth - bevelThickness * 2),
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 28,
  });

  geom.center();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a solid rounded slab (front glass, rear glass, midframe plate, camera island, battery pouch)
 * centered along Z=0 with normalized UV coordinates on its broad XY faces so
 * procedural textures (aramid weave, leather pebble, matte frost, battery label) map cleanly.
 */
export function createRoundedSlabGeometry(
  w: number,
  h: number,
  r: number,
  depth: number,
  bevelAmount = 0.014
): THREE.ExtrudeGeometry {
  const bevel = Math.min(bevelAmount, depth * 0.24, w * 0.08, h * 0.08);
  const shape = createRoundedRectShape(
    Math.max(0.04, w - bevel * 2),
    Math.max(0.04, h - bevel * 2),
    Math.max(0.015, r - bevel)
  );

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - bevel * 2),
    bevelEnabled: bevel > 0.002,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 28,
  });

  geom.center();
  geom.computeVertexNormals();

  // Normalize UVs cleanly across XY so back-material & battery textures map evenly
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + w / 2) / w, (y + h / 2) / h);
  }
  uv.needsUpdate = true;

  return geom;
}

/**
 * CNC-machined hollow metallic perimeter frame/rail for the All-Glass camera plateau
 * (matches the phone's side rail material and cradles the recessed optical glass pane).
 * Supports rounded rectangles, pill visors, rear-screen plateaus, and full circles.
 */
export function createIslandFrameGeometry(
  outerW: number,
  outerH: number,
  outerR: number,
  wallThickness: number,
  depth: number
): THREE.ExtrudeGeometry {
  const safeWall = Math.min(
    Math.max(0.036, wallThickness),
    Math.min(outerW, outerH) * 0.28
  );
  const bevelSize = Math.min(0.014, safeWall * 0.24);
  const bevelThickness = Math.min(0.016, depth * 0.20);

  const shapeOuterW = Math.max(0.08, outerW - bevelSize * 2);
  const shapeOuterH = Math.max(0.08, outerH - bevelSize * 2);
  const shapeOuterR = Math.max(0.02, outerR - bevelSize);
  const outer = createRoundedRectShape(shapeOuterW, shapeOuterH, shapeOuterR);

  const innerW = Math.max(0.04, outerW - safeWall * 2 + bevelSize * 2);
  const innerH = Math.max(0.04, outerH - safeWall * 2 + bevelSize * 2);
  const innerR = Math.max(0.015, outerR - safeWall + bevelSize);
  if (innerW < shapeOuterW - 0.008 && innerH < shapeOuterH - 0.008) {
    outer.holes.push(createRoundedRectHoleCW(innerW, innerH, innerR));
  }

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth: Math.max(0.012, depth - bevelThickness * 2),
    bevelEnabled: bevelSize > 0.002 && bevelThickness > 0.002,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 44,
  });

  geom.center();
  geom.computeVertexNormals();

  // Normalize UVs across XY so brushed metal rail bump maps cleanly along the rim
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + outerW / 2) / outerW, (y + outerH / 2) / outerH);
  }
  uv.needsUpdate = true;

  return geom;
}

/**
 * Sleek, iconic mock-Apple glossy Pear silhouette + floating angled teardrop leaf.
 * Proportioned to match real iPhone Apple logo scale (~14mm tall at scale=1.46).
 * Drawn in local XY plane (rotated Y=PI on rear -Z face so the bite & leaf face visually right).
 */
export function createPearLogoGeometries(scale = 1.46): {
  body: THREE.ShapeGeometry;
  leaf: THREE.ShapeGeometry;
} {
  const s = scale;
  const body = new THREE.Shape();

  // Bottom center subtle organic dimple (Apple/pear hallmark)
  body.moveTo(0, -0.37 * s);

  // Left half (+X local = visual LEFT when viewed from rear):
  // Smooth plump rounded bottom lobe
  body.bezierCurveTo(0.11 * s, -0.44 * s, 0.28 * s, -0.40 * s, 0.33 * s, -0.22 * s);
  // Plump lower belly curving smoothly inward to graceful pear waist
  body.bezierCurveTo(0.36 * s, -0.08 * s, 0.27 * s, 0.04 * s, 0.20 * s, 0.15 * s);
  // Sleek tapered upper pear neck into smooth rounded crown
  body.bezierCurveTo(0.15 * s, 0.24 * s, 0.10 * s, 0.34 * s, 0, 0.34 * s);

  // Right half (-X local = visual RIGHT when viewed from rear):
  // Symmetric smooth crown curving down into upper-right neck
  body.bezierCurveTo(-0.10 * s, 0.34 * s, -0.15 * s, 0.24 * s, -0.20 * s, 0.15 * s);
  // Approach upper edge of crisp Apple-style circular bite
  body.bezierCurveTo(-0.22 * s, 0.11 * s, -0.25 * s, 0.07 * s, -0.27 * s, 0.03 * s);
  // Crisp clean concave circular bite cutout on the right flank
  body.bezierCurveTo(-0.14 * s, -0.01 * s, -0.14 * s, -0.15 * s, -0.31 * s, -0.19 * s);
  // Plump lower-right lobe sweeping cleanly back into bottom dimple
  body.bezierCurveTo(-0.32 * s, -0.36 * s, -0.12 * s, -0.44 * s, 0, -0.37 * s);

  // Crisp tilted teardrop leaf floating cleanly above crown (leaning visually right = -X local)
  const leaf = new THREE.Shape();
  leaf.moveTo(0.01 * s, 0.38 * s);
  leaf.bezierCurveTo(0.02 * s, 0.49 * s, -0.06 * s, 0.58 * s, -0.17 * s, 0.58 * s);
  leaf.bezierCurveTo(-0.17 * s, 0.47 * s, -0.09 * s, 0.38 * s, 0.01 * s, 0.38 * s);

  return {
    body: new THREE.ShapeGeometry(body, 40),
    leaf: new THREE.ShapeGeometry(leaf, 24),
  };
}
