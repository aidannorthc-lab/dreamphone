import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../utils/soundEngine';
import {
  BACK_MATERIALS,
  BATTERY_CHEMISTRIES,
  COLORWAYS,
  COOLING_OPTIONS,
  DISPLAY_PANELS,
  DISPLAY_SIZES,
  FRAMES,
  SOCS,
  WIRELESS_CHARGING,
  findById,
} from '../../data/components';
import {
  ComputedPhone,
  GlyphStyleId,
  PartPlacement,
  PhoneConfig,
  RenderMode,
} from '../../types';
import {
  MM_SCALE,
  createArcPillGeometry,
  createHollowFrameGeometry,
  createIslandFrameGeometry,
  createMachinedLensRingGeometry,
  createOpticalDomeGeometry,
  createPearLogoGeometries,
  createPillRingGeometry,
  createPillSlabGeometry,
  createRoundedPlaneGeometry,
  createRoundedSlabGeometry,
  createSteppedLensBarrelGeometry,
} from './PhoneGeometry';
import {
  createBackMaterialMaps,
  createBatteryTexture,
  createBrushedMetalBumpMap,
  createOpticalGlassSheenTexture,
  createPcbTexture,
  createRearScreenTexture,
  createScreenTexture,
  createSocDieTexture,
  createVaporChamberTexture,
  getWallpaperGlowColor,
} from './textures';

interface PhoneAssemblyProps {
  config: PhoneConfig;
  computed: ComputedPhone;
  renderMode: RenderMode;
  /** Secret Hybrid CAD/Studio overlay toggle */
  isHybridOverlay?: boolean;
  isDark: boolean;
  explode: number; // 0 to 1
  xray: number; // 0 (opaque) to 1 (full x-ray)
  hideFrontScreen?: boolean;
  /** Progressive Guided Build visibility: null = full phone, 0..6 = step-by-step hardware install */
  assemblyStage?: number | null;
  selectedPartId: string | null;
  hoveredPartId: string | null;
  /** On touch/mobile screens, only open part inspector on deliberate long-press (never hover or tap) */
  isTouchInspectMode?: boolean;
  onSelectPart: (id: string | null) => void;
  onHoverPart: (id: string | null) => void;
}

const CadOutline: React.FC<{
  geometry: THREE.BufferGeometry;
  color: string;
  threshold?: number;
  opacity?: number;
  xrayOverlay?: boolean;
}> = ({ geometry, color, threshold = 22, opacity = 0.92, xrayOverlay = false }) => {
  const edgesGeom = useMemo(
    () => new THREE.EdgesGeometry(geometry, threshold),
    [geometry, threshold]
  );

  useEffect(() => {
    return () => {
      edgesGeom.dispose();
    };
  }, [edgesGeom]);

  return (
    <lineSegments
      geometry={edgesGeom}
      raycast={() => null}
      renderOrder={xrayOverlay ? 30 : 0}
    >
      <lineBasicMaterial
        color={color}
        transparent={opacity < 1 || xrayOverlay}
        opacity={opacity}
        depthTest={!xrayOverlay}
        depthWrite={!xrayOverlay}
      />
    </lineSegments>
  );
};

function getHybridCategoryColor(category: PartPlacement['category'], isDark: boolean): string {
  switch (category) {
    // Cameras section -> Teal
    case 'camera-main':
    case 'camera-uw':
    case 'camera-tele':
    case 'camera-extra':
      return isDark ? '#2dd4bf' : '#0d9488';
    // Chipset & Cooling section -> Electric Blue
    case 'soc':
    case 'pcb':
    case 'cooling':
      return isDark ? '#38bdf8' : '#2563eb';
    // Battery & Power section -> Emerald Green
    case 'battery':
    case 'wireless':
      return isDark ? '#34d399' : '#059669';
    // Screen & Unlock section -> Violet
    case 'fingerprint':
    case 'camera-selfie':
    case 'display':
      return isDark ? '#a78bfa' : '#7c3aed';
    // Extras & I/O section -> Warm Amber
    case 'speaker':
    case 'haptics':
    case 'usb':
    case 'jack':
    case 'microsd':
    default:
      return isDark ? '#fbbf24' : '#d97706';
  }
}

const CadBox: React.FC<{
  args: [number, number, number];
  position?: [number, number, number];
  showEdges: boolean;
  edgeColor: string;
  edgeOpacity?: number;
  fillOpacity?: number;
  xrayOverlay?: boolean;
  children: React.ReactNode;
}> = ({
  args,
  position,
  showEdges,
  edgeColor,
  edgeOpacity = 0.92,
  fillOpacity = 0.08,
  xrayOverlay = false,
  children,
}) => {
  const geom = useMemo(
    () => new THREE.BoxGeometry(args[0], args[1], args[2]),
    [args[0], args[1], args[2]]
  );

  useEffect(() => {
    return () => {
      geom.dispose();
    };
  }, [geom]);

  return (
    <mesh geometry={geom} position={position}>
      {children}
      {showEdges && xrayOverlay && fillOpacity > 0 && (
        <mesh geometry={geom} raycast={() => null} renderOrder={28}>
          <meshBasicMaterial
            color={edgeColor}
            transparent
            opacity={fillOpacity}
            depthTest={false}
            depthWrite={false}
            side={THREE.FrontSide}
          />
        </mesh>
      )}
      {showEdges && (
        <CadOutline
          geometry={geom}
          color={edgeColor}
          threshold={15}
          opacity={edgeOpacity}
          xrayOverlay={xrayOverlay}
        />
      )}
    </mesh>
  );
};

const CadRoundedSlab: React.FC<{
  w: number;
  h: number;
  r: number;
  d: number;
  bevel?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  showEdges: boolean;
  edgeColor: string;
  edgeOpacity?: number;
  fillOpacity?: number;
  xrayOverlay?: boolean;
  children: React.ReactNode;
}> = ({
  w,
  h,
  r,
  d,
  bevel = 0.025,
  position,
  rotation,
  showEdges,
  edgeColor,
  edgeOpacity = 0.92,
  fillOpacity = 0.08,
  xrayOverlay = false,
  children,
}) => {
  const geom = useMemo(
    () => createRoundedSlabGeometry(w, h, r, d, bevel),
    [w, h, r, d, bevel]
  );

  useEffect(() => {
    return () => {
      geom.dispose();
    };
  }, [geom]);

  return (
    <mesh geometry={geom} position={position} rotation={rotation}>
      {children}
      {showEdges && xrayOverlay && fillOpacity > 0 && (
        <mesh geometry={geom} raycast={() => null} renderOrder={28}>
          <meshBasicMaterial
            color={edgeColor}
            transparent
            opacity={fillOpacity}
            depthTest={false}
            depthWrite={false}
            side={THREE.FrontSide}
          />
        </mesh>
      )}
      {showEdges && (
        <CadOutline
          geometry={geom}
          color={edgeColor}
          threshold={22}
          opacity={edgeOpacity}
          xrayOverlay={xrayOverlay}
        />
      )}
    </mesh>
  );
};

/**
 * Flush un-mirrored rounded plane decal (used for front +Z battery label so Front Cutaway
 * reads crisply left-to-right just like the rear -Z face).
 */
const RoundedFaceDecal: React.FC<{
  w: number;
  h: number;
  r: number;
  position: [number, number, number];
  texture: THREE.Texture;
  color: string;
  roughness?: number;
  metalness?: number;
}> = ({ w, h, r, position, texture, color, roughness = 0.44, metalness = 0.22 }) => {
  const geom = useMemo(() => createRoundedPlaneGeometry(w, h, r), [w, h, r]);

  useEffect(() => {
    return () => {
      geom.dispose();
    };
  }, [geom]);

  return (
    <mesh geometry={geom} position={position}>
      <meshStandardMaterial
        map={texture}
        color={color}
        roughness={roughness}
        metalness={metalness}
      />
    </mesh>
  );
};

/**
 * Reusable single illuminated Glyph LED light-guide strip:
 * Seamless frosted milky polycarbonate diffuser + crisp luminous micro-LED core + true concentric optical halo.
 * Zero dark backing rails and zero radial X/Y scaling so curved arcs never show misaligned black lines!
 */
const GlyphSegmentMesh: React.FC<{
  geometry: THREE.BufferGeometry;
  haloGeometry?: THREE.BufferGeometry;
  position?: [number, number, number];
  rotation?: [number, number, number];
  colorHex: string;
  brightness: number;
  isCad: boolean;
}> = ({ geometry, haloGeometry, position, rotation, colorHex, brightness, isCad }) => {
  const { coreHex, diffuserHex, rimHex } = useMemo(() => {
    const base = new THREE.Color(colorHex || '#f0f9ff');
    const lumScale = 0.62 + 0.38 * Math.max(0.25, Math.min(1, brightness));
    // Hot frosted LED center (pure crisp white-tinted micro-LED core)
    const hotCore = base.clone().lerp(new THREE.Color('#ffffff'), 0.78).multiplyScalar(lumScale);
    // Milky frosted polycarbonate diffuser jacket
    const diffuser = base
      .clone()
      .lerp(new THREE.Color('#f8fafc'), 0.56)
      .multiplyScalar(0.84 + 0.16 * lumScale);
    const rim = base.clone().multiplyScalar(0.75 + 0.25 * lumScale);
    return {
      coreHex: `#${hotCore.getHexString()}`,
      diffuserHex: `#${diffuser.getHexString()}`,
      rimHex: `#${rim.getHexString()}`,
    };
  }, [colorHex, brightness]);

  return (
    <group position={position} rotation={rotation}>
      {/* Smooth milky-white frosted polycarbonate light-guide body */}
      <mesh geometry={geometry} position={[0, 0, 0.002]} renderOrder={5}>
        <meshStandardMaterial
          color={diffuserHex}
          emissive={rimHex}
          emissiveIntensity={isCad ? 0.38 : 1.05 * brightness}
          roughness={0.2}
          metalness={0.02}
          toneMapped={false}
        />
      </mesh>
      {/* Razor-sharp luminous front micro-LED face (exact 1:1 XY alignment, zero seams!) */}
      <mesh geometry={geometry} position={[0, 0, -0.002]} scale={[1, 1, 0.82]} renderOrder={6}>
        <meshBasicMaterial color={isCad ? rimHex : coreHex} toneMapped={false} />
      </mesh>
      {/* True concentric soft optical halo in Studio mode (zero radial offset!) */}
      {!isCad && haloGeometry && (
        <mesh geometry={haloGeometry} position={[0, 0, -0.004]} renderOrder={7}>
          <meshBasicMaterial
            color={colorHex}
            transparent
            opacity={0.22 * brightness}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * Nothing Phone (2)/(3)-inspired precision segmented LED Glyph Interface & Circular Dot-Matrix cluster.
 * Centers C-ring / Iconic Matrix cleanly around the Pear logo while respecting camera & sensor bounds.
 */
const GlyphLedInterface: React.FC<{
  style: GlyphStyleId;
  colorHex: string;
  brightness: number;
  w: number;
  h: number;
  z: number;
  emblemY: number;
  island: ComputedPhone['cameraIsland'];
  isCad: boolean;
}> = ({ style, colorHex, brightness, w, h, z, emblemY, island, isCad }) => {
  // Compute strict outer exclusion box covering the camera island AND all active aux sensors
  const auxPts = [
    island.flashPos,
    island.micPos,
    ...(island.lidarPos ? [island.lidarPos] : []),
    ...(island.laserAfPos ? [island.laserAfPos] : []),
    ...(island.tempSensorPos ? [island.tempSensorPos] : []),
  ];

  const islandHalfW = (island.w * MM_SCALE) / 2;
  const islandHalfH = (island.h * MM_SCALE) / 2;
  const islandCx = island.x * MM_SCALE;
  const islandCy = island.y * MM_SCALE;

  let exclMinX = islandCx - islandHalfW;
  let exclMaxX = islandCx + islandHalfW;
  let exclMinY = islandCy - islandHalfH;
  let exclMaxY = islandCy + islandHalfH;
  for (const pt of auxPts) {
    exclMinX = Math.min(exclMinX, pt.x * MM_SCALE - 0.24);
    exclMaxX = Math.max(exclMaxX, pt.x * MM_SCALE + 0.24);
    exclMinY = Math.min(exclMinY, pt.y * MM_SCALE - 0.24);
    exclMaxY = Math.max(exclMaxY, pt.y * MM_SCALE + 0.24);
  }

  // Always center Glyph C-ring / Iconic Matrix concentrically around the rear Pear logo!
  const ringCenterY = emblemY;
  const desiredRingR = Math.min(w * 0.295, 1.88);
  const maxSafeRingR = Math.max(1.24, exclMinY - ringCenterY - 0.34);
  const coilR = Math.min(desiredRingR, maxSafeRingR);

  // Bottom USB-C segmented vertical charging progress bar (5 crisp micro-LED ticks + bottom dot)
  const barBottomY = -h / 2 + 0.94;
  const barTopY = Math.min(ringCenterY - coilR - 0.44, -h * 0.23);
  const segAreaH = Math.max(0.74, Math.min(1.42, barTopY - barBottomY));
  const bottomDotY = -h / 2 + 0.64;

  // Sleek precision diffuser width & concentric soft bloom halo width
  const stripW = 0.088;
  const haloW = stripW + 0.068;
  const stripD = 0.018;
  const haloD = 0.008;

  // Camera-underbar width & placement strictly below island with clean clearance
  const isWidePlateau = island.style === 'pill-visor' || island.style === 'rear-screen';
  const underCamBarW = Math.min(
    w * 0.50,
    isWidePlateau ? w * 0.48 : Math.max(1.0, island.w * MM_SCALE * 0.78)
  );
  const underCamBarX =
    isWidePlateau || island.style === 'circular-deco' ? 0 : islandCx;
  const underCamBarY = exclMinY - 0.34;
  const hasRoomForUnderBar = underCamBarY > ringCenterY + coilR + 0.28;

  // Upper-right circular Glyph Dot-Matrix cluster (Nothing Phone (3) inspired!) when clear of cameras
  const dotMatrixR = 0.58;
  const dotMatrixX = -w / 2 + dotMatrixR + 0.48;
  const dotMatrixY = Math.min(h / 2 - dotMatrixR - 0.54, exclMaxY - dotMatrixR - 0.06);
  const hasRoomForDotMatrix =
    !isWidePlateau &&
    island.style !== 'circular-deco' &&
    dotMatrixX + dotMatrixR < exclMinX - 0.34 &&
    dotMatrixY - dotMatrixR > ringCenterY + coilR + 0.28;

  // Subtle vertical status accent pill below the dot matrix when room allows
  const rightAccentH = 0.58;
  const rightAccentY = dotMatrixY - dotMatrixR - 0.50;
  const hasRoomForRightAccent =
    hasRoomForDotMatrix && rightAccentY - rightAccentH / 2 > ringCenterY + coilR + 0.26;

  // 5x5 circular-masked micro-LED dot coordinates for the Nothing Phone (3) Glyph Matrix disc
  const dotMatrixCoords = useMemo(() => {
    const pts: { x: number; y: number; active: boolean }[] = [];
    const spacing = 0.155;
    for (let gx = -2; gx <= 2; gx++) {
      for (let gy = -2; gy <= 2; gy++) {
        if (Math.abs(gx) === 2 && Math.abs(gy) === 2) continue;
        const dist = Math.hypot(gx, gy);
        const lit = dist < 0.2 || (dist >= 1.35 && dist <= 2.25);
        pts.push({ x: gx * spacing, y: gy * spacing, active: lit });
      }
    }
    return pts;
  }, []);

  const geoms = useMemo(() => {
    const list: THREE.BufferGeometry[] = [];
    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      list.push(g);
      return g;
    };
    const makeArcPair = (r: number, a0: number, a1: number, width: number, segs: number) => ({
      core: track(createArcPillGeometry(r, a0, a1, width, stripD, segs)),
      halo: track(createArcPillGeometry(r, a0, a1, width + 0.068, haloD, segs)),
    });
    const makePillPair = (pw: number, ph: number) => ({
      core: track(createPillSlabGeometry(pw, ph, stripD, 0.004, 2)),
      halo: track(createPillSlabGeometry(pw + 0.068, ph + 0.068, haloD, 0.002, 2)),
    });

    // Minimal C-ring: 2 ultra-clean frosted arcs framing the Pear logo concentrically
    const minimalTop = makeArcPair(coilR, Math.PI * 0.10, Math.PI * 0.90, stripW, 44);
    const minimalBot = makeArcPair(coilR, Math.PI * 1.10, Math.PI * 1.90, stripW, 44);

    // Authentic Nothing Phone (2)/(3) segmented 5-piece halo concentrically framing the Pear logo
    const matrixArcs = [
      makeArcPair(coilR, Math.PI * 0.06, Math.PI * 0.50, stripW, 32),
      makeArcPair(coilR, Math.PI * 0.59, Math.PI * 0.95, stripW, 26),
      makeArcPair(coilR, Math.PI * 1.06, Math.PI * 1.48, stripW, 30),
      makeArcPair(coilR, Math.PI * 1.58, Math.PI * 1.84, stripW, 22),
      makeArcPair(coilR, Math.PI * 1.92, Math.PI * 1.97, stripW, 10),
    ];

    // Circular-deco camera lower halo arc strictly outside circular bezel
    const circularHaloR = islandHalfW + 0.28;
    const circularCam = makeArcPair(
      circularHaloR,
      Math.PI * 1.20,
      Math.PI * 1.80,
      stripW * 0.92,
      38
    );

    const underCamBar = makePillPair(underCamBarW, stripW * 0.92);
    const rightAccentBar = makePillPair(stripW * 0.92, rightAccentH);

    // 5-tick segmented bottom USB-C charging progress bar
    const tickH = Math.max(0.11, (segAreaH - 4 * 0.075) / 5);
    const chargeTick = makePillPair(stripW * 0.92, tickH);
    const bottomDot = makePillPair(stripW * 1.18, stripW * 1.18);

    // Cyber telemetry bars strictly below camera exclusion zone
    const cyberLongH = Math.max(
      1.15,
      Math.min(h * 0.24, ringCenterY + coilR - (barBottomY + 0.42))
    );
    const cyberLongBar = makePillPair(stripW * 0.88, cyberLongH);
    const cyberShortBar = makePillPair(stripW * 0.88, 0.82);

    return {
      list,
      minimalTop,
      minimalBot,
      matrixArcs,
      circularCam,
      underCamBar,
      rightAccentBar,
      chargeTick,
      tickH,
      bottomDot,
      cyberLongBar,
      cyberLongH,
      cyberShortBar,
    };
  }, [coilR, islandHalfW, underCamBarW, rightAccentH, segAreaH, h, ringCenterY, barBottomY, haloW]);

  useEffect(() => {
    return () => {
      geoms.list.forEach((g) => g.dispose());
    };
  }, [geoms]);

  if (style === 'none') return null;

  const renderBottomProgress = () => {
    const step = geoms.tickH + 0.075;
    const baseY = barBottomY + geoms.tickH / 2;
    return (
      <>
        {[0, 1, 2, 3, 4].map((idx) => (
          <GlyphSegmentMesh
            key={`chg-${idx}`}
            geometry={geoms.chargeTick.core}
            haloGeometry={geoms.chargeTick.halo}
            position={[0, baseY + idx * step, 0]}
            colorHex={colorHex}
            brightness={brightness}
            isCad={isCad}
          />
        ))}
        <GlyphSegmentMesh
          geometry={geoms.bottomDot.core}
          haloGeometry={geoms.bottomDot.halo}
          position={[0, bottomDotY, 0]}
          colorHex={colorHex}
          brightness={brightness}
          isCad={isCad}
        />
      </>
    );
  };

  const dotCoreHex = useMemo(() => {
    const base = new THREE.Color(colorHex || '#f0f9ff');
    const lumScale = 0.65 + 0.35 * Math.max(0.25, Math.min(1, brightness));
    return `#${base.lerp(new THREE.Color('#ffffff'), 0.76).multiplyScalar(lumScale).getHexString()}`;
  }, [colorHex, brightness]);

  return (
    <group position={[0, 0, z]}>
      {style === 'minimal-ring' && (
        <>
          <GlyphSegmentMesh
            geometry={geoms.minimalTop.core}
            haloGeometry={geoms.minimalTop.halo}
            position={[0, ringCenterY, 0]}
            colorHex={colorHex}
            brightness={brightness}
            isCad={isCad}
          />
          <GlyphSegmentMesh
            geometry={geoms.minimalBot.core}
            haloGeometry={geoms.minimalBot.halo}
            position={[0, ringCenterY, 0]}
            colorHex={colorHex}
            brightness={brightness}
            isCad={isCad}
          />
          {renderBottomProgress()}
        </>
      )}

      {style === 'nothing-matrix' && (
        <>
          {/* Authentic 5-segment Nothing C-ring centered concentrically around the Pear logo */}
          {geoms.matrixArcs.map((pair, idx) => (
            <GlyphSegmentMesh
              key={`m-arc-${idx}`}
              geometry={pair.core}
              haloGeometry={pair.halo}
              position={[0, ringCenterY, 0]}
              colorHex={colorHex}
              brightness={brightness}
              isCad={isCad}
            />
          ))}

          {/* Camera-perimeter accent strictly outside exclusion bounds */}
          {island.style === 'circular-deco' ? (
            islandCy - (islandHalfW + 0.28) > ringCenterY + coilR + 0.22 && (
              <GlyphSegmentMesh
                geometry={geoms.circularCam.core}
                haloGeometry={geoms.circularCam.halo}
                position={[islandCx, islandCy, 0]}
                colorHex={colorHex}
                brightness={brightness}
                isCad={isCad}
              />
            )
          ) : (
            hasRoomForUnderBar && (
              <GlyphSegmentMesh
                geometry={geoms.underCamBar.core}
                haloGeometry={geoms.underCamBar.halo}
                position={[underCamBarX, underCamBarY, 0]}
                colorHex={colorHex}
                brightness={brightness}
                isCad={isCad}
              />
            )
          )}

          {/* Sleek Frosted Circular Dot-Matrix LED Cluster (Nothing Phone (3) inspired, zero harsh black disc!) */}
          {hasRoomForDotMatrix && (
            <group position={[dotMatrixX, dotMatrixY, 0]}>
              {/* Subtle translucent frosted glass aperture disc */}
              <mesh position={[0, 0, 0.006]} rotation={[0, Math.PI, 0]} renderOrder={4}>
                <circleGeometry args={[dotMatrixR, 40]} />
                <meshStandardMaterial
                  color="#94a3b8"
                  roughness={0.28}
                  metalness={0.18}
                  transparent
                  opacity={0.22}
                  depthWrite={false}
                />
              </mesh>
              {/* Whisper-thin frosted satin perimeter ring */}
              <mesh position={[0, 0, 0.003]} renderOrder={5}>
                <torusGeometry args={[dotMatrixR, 0.012, 10, 40]} />
                <meshStandardMaterial
                  color="#e2e8f0"
                  metalness={0.5}
                  roughness={0.26}
                  transparent
                  opacity={0.55}
                />
              </mesh>
              {/* 21 crisp micro-LED dots arranged in a circular matrix with soft additive halos */}
              {dotMatrixCoords.map((pt, idx) => (
                <group key={`dm-${idx}`} position={[pt.x, pt.y, 0]}>
                  <mesh position={[0, 0, -0.002]} rotation={[0, Math.PI, 0]} renderOrder={6}>
                    <circleGeometry args={[pt.active ? 0.042 : 0.026, 14]} />
                    {pt.active ? (
                      <meshBasicMaterial color={isCad ? colorHex : dotCoreHex} toneMapped={false} />
                    ) : (
                      <meshStandardMaterial
                        color="#cbd5e1"
                        roughness={0.4}
                        transparent
                        opacity={0.28}
                        depthWrite={false}
                      />
                    )}
                  </mesh>
                  {pt.active && !isCad && (
                    <mesh position={[0, 0, -0.004]} rotation={[0, Math.PI, 0]} renderOrder={7}>
                      <circleGeometry args={[0.072, 14]} />
                      <meshBasicMaterial
                        color={colorHex}
                        transparent
                        opacity={0.26 * brightness}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                        toneMapped={false}
                      />
                    </mesh>
                  )}
                </group>
              ))}
            </group>
          )}

          {/* Short vertical status pill below the circular dot-matrix */}
          {hasRoomForRightAccent && (
            <GlyphSegmentMesh
              geometry={geoms.rightAccentBar.core}
              haloGeometry={geoms.rightAccentBar.halo}
              position={[dotMatrixX, rightAccentY, 0]}
              colorHex={colorHex}
              brightness={brightness}
              isCad={isCad}
            />
          )}

          {renderBottomProgress()}
        </>
      )}

      {style === 'cyber-bars' && (
        <>
          {/* Symmetrical lower-mid flanking telemetry rails strictly below camera zone */}
          {[-1, 1].map((side) => (
            <group key={`cyber-${side}`}>
              <GlyphSegmentMesh
                geometry={geoms.cyberLongBar.core}
                haloGeometry={geoms.cyberLongBar.halo}
                position={[
                  side * (w / 2 - 0.56),
                  Math.min(exclMinY - 0.5 - geoms.cyberLongH / 2, ringCenterY + 0.15),
                  0,
                ]}
                colorHex={colorHex}
                brightness={brightness}
                isCad={isCad}
              />
              <GlyphSegmentMesh
                geometry={geoms.cyberShortBar.core}
                haloGeometry={geoms.cyberShortBar.halo}
                position={[side * (w / 2 - 0.56), -h / 2 + 1.45, 0]}
                colorHex={colorHex}
                brightness={brightness}
                isCad={isCad}
              />
            </group>
          ))}
          {/* Clean horizontal accent bar strictly below camera island */}
          <GlyphSegmentMesh
            geometry={geoms.underCamBar.core}
            haloGeometry={geoms.underCamBar.halo}
            position={[underCamBarX, underCamBarY, 0]}
            colorHex={colorHex}
            brightness={brightness}
            isCad={isCad}
          />
          {renderBottomProgress()}
        </>
      )}
    </group>
  );
};

/**
 * Precision CNC-machined multi-element camera optical stack facing strictly along -Z.
 * Supports standardized outer lens ring sizes (outerRingR >= lensR) while keeping true inner optics!
 */
const PrecisionCameraLens: React.FC<{
  lensR: number;
  outerRingR: number;
  turretHeight: number;
  localBaseZ: number;
  isMain: boolean;
  isPeriscope: boolean;
  flushGlassMode?: boolean;
  isCad: boolean;
  isDark: boolean;
  frameColor: string;
  edgeColor: string;
}> = ({
  lensR,
  outerRingR,
  turretHeight,
  localBaseZ,
  isMain,
  isPeriscope,
  flushGlassMode = false,
  isCad,
  isDark,
  frameColor,
  edgeColor,
}) => {
  const effectiveOuterR = flushGlassMode ? lensR : Math.max(lensR, outerRingR);
  const outerBezelR = effectiveOuterR + 0.072;
  const bezelInnerR = effectiveOuterR * 0.90;
  const opticalInnerR = lensR * 0.90;
  const hasStepDownFiller = !flushGlassMode && effectiveOuterR > lensR + 0.025;

  const machinedRingGeom = useMemo(
    () => createMachinedLensRingGeometry(bezelInnerR, outerBezelR, turretHeight, 0.019),
    [bezelInnerR, outerBezelR, turretHeight]
  );

  const steppedBarrelGeom = useMemo(
    () => createSteppedLensBarrelGeometry(lensR * 0.34, opticalInnerR * 0.99, turretHeight * 0.74),
    [lensR, opticalInnerR, turretHeight]
  );

  // True inner optical lens dome (STRICTLY sized to real sensor opticalInnerR, never inflated!)
  const trueLensDomeGeom = useMemo(
    () =>
      createOpticalDomeGeometry(
        opticalInnerR * 0.98,
        isPeriscope ? 0.010 : Math.min(0.026, lensR * 0.052),
        40,
        14
      ),
    [opticalInnerR, isPeriscope, lensR]
  );

  // Neutral protective outer cover disc when outer CNC ring is standardized larger than true inner sensor
  const outerCoverGlassGeom = useMemo(
    () =>
      hasStepDownFiller
        ? createOpticalDomeGeometry(bezelInnerR * 0.985, 0.008, 44, 10)
        : null,
    [hasStepDownFiller, bezelInnerR]
  );

  const innerPupilDomeGeom = useMemo(
    () => createOpticalDomeGeometry(lensR * 0.34, Math.min(0.022, lensR * 0.045), 32, 10),
    [lensR]
  );

  const prismFrameGeom = useMemo(
    () =>
      isPeriscope
        ? createRoundedSlabGeometry(lensR * 1.24, lensR * 0.98, 0.05, 0.03, 0.007)
        : null,
    [isPeriscope, lensR]
  );

  const prismGlassGeom = useMemo(
    () =>
      isPeriscope
        ? createRoundedSlabGeometry(lensR * 0.94, lensR * 0.70, 0.028, 0.02, 0.004)
        : null,
    [isPeriscope, lensR]
  );

  useEffect(() => {
    return () => {
      machinedRingGeom.dispose();
      steppedBarrelGeom.dispose();
      trueLensDomeGeom.dispose();
      outerCoverGlassGeom?.dispose();
      innerPupilDomeGeom.dispose();
      prismFrameGeom?.dispose();
      prismGlassGeom?.dispose();
    };
  }, [
    machinedRingGeom,
    steppedBarrelGeom,
    trueLensDomeGeom,
    outerCoverGlassGeom,
    innerPupilDomeGeom,
    prismFrameGeom,
    prismGlassGeom,
  ]);

  const frontLipZ = localBaseZ - turretHeight;

  // Dedicated Pixel 11-style FLUSH All-Glass optical renderer:
  // Zero protruding outer metallic ring, yet every optical element (recessed optical chamber, chamfered
  // micro-aperture catchlight, multi-stepped iris rings, deep sapphire AR dome, and periscope prism)
  // gleams vividly right beneath the piano-black obsidian glass surface!
  if (flushGlassMode) {
    return (
      <group>
        {/* 1. Deep piano-black optical cavity well cleanly flush on the -Z obsidian glass face */}
        <mesh position={[0, 0, localBaseZ - 0.003]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[opticalInnerR * 1.04, 48]} />
          <meshStandardMaterial color="#010204" roughness={0.28} metalness={0.18} />
        </mesh>

        {/* 2. Subtle dark-anodized precision optical aperture chamfer (catches crisp studio rim light) */}
        <mesh position={[0, 0, localBaseZ - 0.005]}>
          <torusGeometry args={[opticalInnerR * 1.02, 0.010, 12, 48]} />
          <meshStandardMaterial color="#273142" metalness={0.86} roughness={0.22} />
        </mesh>

        {/* 3. Internal optical detail: folded periscope prism OR multi-element circular aperture & AR sapphire core */}
        {isPeriscope ? (
          <group position={[0, 0, localBaseZ - 0.007]}>
            {/* Recessed gunmetal rectangular prism shield */}
            <mesh position={[0, 0, 0]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[lensR * 1.18, lensR * 0.90]} />
              <meshStandardMaterial color="#121926" metalness={0.78} roughness={0.26} />
            </mesh>
            {/* Machined metallic inner prism bezel */}
            <mesh position={[0, 0, -0.002]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[lensR * 1.03, lensR * 0.76]} />
              <meshStandardMaterial color="#3c4f6b" metalness={0.9} roughness={0.18} />
            </mesh>
            {/* Deep multi-coated sapphire folded prism optical glass */}
            <mesh position={[0, 0, -0.005]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[lensR * 0.90, lensR * 0.64]} />
              <meshPhysicalMaterial
                color="#093b6b"
                metalness={0.22}
                roughness={0.02}
                clearcoat={1}
                clearcoatRoughness={0.02}
                iridescence={1.0}
                iridescenceIOR={1.45}
                iridescenceThicknessRange={[180, 460]}
              />
            </mesh>
            {/* Subtle diagonal prism internal mirror reflection */}
            <mesh position={[lensR * 0.14, 0, -0.007]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[lensR * 0.24, lensR * 0.54]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.26} depthWrite={false} />
            </mesh>
          </group>
        ) : (
          <group>
            {/* Stepped matte-charcoal internal optical baffle ring */}
            <mesh position={[0, 0, localBaseZ - 0.006]}>
              <torusGeometry args={[lensR * 0.78, 0.014, 12, 44]} />
              <meshStandardMaterial color="#1b2433" metalness={0.78} roughness={0.26} />
            </mesh>
            {/* Machined metallic aperture iris ring */}
            <mesh position={[0, 0, localBaseZ - 0.008]}>
              <torusGeometry args={[lensR * (isMain ? 0.54 : 0.48), 0.015, 12, 40]} />
              <meshStandardMaterial color="#364a68" metalness={0.86} roughness={0.2} />
            </mesh>
            {/* Deep sapphire-cyan/violet AR-coated internal lens meniscus */}
            <mesh position={[0, 0, localBaseZ - 0.009]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[lensR * (isMain ? 0.47 : 0.41), 40]} />
              <meshPhysicalMaterial
                color="#07315c"
                metalness={0.18}
                roughness={0.02}
                clearcoat={1}
                clearcoatRoughness={0.02}
                iridescence={1.0}
                iridescenceIOR={1.48}
                iridescenceThicknessRange={[200, 480]}
              />
            </mesh>
            {/* Inner AR-coated cyan micro-ring */}
            <mesh position={[0, 0, localBaseZ - 0.011]}>
              <torusGeometry args={[lensR * 0.30, 0.007, 8, 32]} />
              <meshStandardMaterial color="#1d5f8a" metalness={0.75} roughness={0.18} />
            </mesh>
            {/* Deep jet-black central optical pupil */}
            <mesh position={[0, 0, localBaseZ - 0.012]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[lensR * 0.19, 28]} />
              <meshStandardMaterial color="#01040a" roughness={0.14} metalness={0.25} />
            </mesh>
            {/* Dual off-center sapphire specular glints (gives realistic curved multi-element lens depth!) */}
            <mesh
              position={[lensR * 0.19, lensR * 0.19, localBaseZ - 0.014]}
              rotation={[0, Math.PI, 0]}
            >
              <circleGeometry args={[Math.max(0.024, lensR * 0.08), 16]} />
              <meshBasicMaterial color="#e0f2fe" transparent opacity={0.62} depthWrite={false} />
            </mesh>
            <mesh
              position={[-lensR * 0.16, -lensR * 0.17, localBaseZ - 0.014]}
              rotation={[0, Math.PI, 0]}
            >
              <circleGeometry args={[Math.max(0.015, lensR * 0.045), 14]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.42} depthWrite={false} />
            </mesh>
          </group>
        )}

        {/* 4. Ultra-subtle flush sapphire AR top glaze */}
        <mesh position={[0, 0, localBaseZ - 0.015]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[opticalInnerR * 0.99, 44]} />
          <meshPhysicalMaterial
            color="#0b3454"
            metalness={0.05}
            roughness={0.03}
            clearcoat={0.5}
            clearcoatRoughness={0.04}
            transparent
            opacity={0.18}
            iridescence={0.85}
            iridescenceIOR={1.42}
            depthWrite={false}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {/* 1. CNC-machined outer metallic lens bezel (omitted in Flush All-Glass mode so glass bar sits seamlessly flush!) */}
      {!flushGlassMode && (
        <mesh geometry={machinedRingGeom} position={[0, 0, localBaseZ]} castShadow={!isCad}>
          <meshStandardMaterial
            color={isCad ? (isDark ? '#64748b' : '#94a3b8') : frameColor}
            metalness={isCad ? 0.25 : 0.92}
            roughness={isCad ? 0.58 : 0.18}
          />
          {isCad && (
            <CadOutline
              geometry={machinedRingGeom}
              color={edgeColor}
              threshold={34}
              opacity={0.85}
            />
          )}
        </mesh>
      )}

      {/* 2. Deep matte black optical backplane disc cleanly behind stepped barrel (zero Z-fighting) */}
      <mesh position={[0, 0, localBaseZ - turretHeight * 0.06]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[flushGlassMode ? opticalInnerR * 1.02 : bezelInnerR * 0.98, 44]} />
        <meshStandardMaterial
          color="#020407"
          roughness={0.55}
          metalness={0.1}
          polygonOffset
          polygonOffsetFactor={2}
          polygonOffsetUnits={2}
        />
      </mesh>

      {/* 2b. Opaque jet-black ceramic optical mask around smaller TRUE inner aperture when outer ring is standardized */}
      {hasStepDownFiller && (
        <group>
          <mesh position={[0, 0, frontLipZ + 0.024]} rotation={[0, Math.PI, 0]}>
            <ringGeometry args={[opticalInnerR * 0.99, bezelInnerR * 1.0, 44]} />
            <meshStandardMaterial
              color="#050608"
              metalness={0.08}
              roughness={0.86}
              polygonOffset
              polygonOffsetFactor={1}
              polygonOffsetUnits={1}
            />
          </mesh>
          {/* Crisp dark-gunmetal inner aperture ring clearly delineating the real smaller lens size */}
          <mesh position={[0, 0, frontLipZ + 0.015]}>
            <torusGeometry args={[opticalInnerR * 1.01, 0.009, 10, 40]} />
            <meshStandardMaterial color="#2b3648" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* 3. Multi-stepped dark anodized internal optical baffle barrel (strictly true to real lensR!) */}
      <mesh geometry={steppedBarrelGeom} position={[0, 0, localBaseZ - turretHeight * 0.15]}>
        <meshStandardMaterial color="#0e1218" metalness={0.52} roughness={0.36} />
      </mesh>

      {/* 4. Concentric optical internal rings OR folded periscope prism assembly (strictly true to real lensR!) */}
      {isPeriscope ? (
        <group position={[0, 0, localBaseZ - turretHeight * 0.56]}>
          {prismFrameGeom && (
            <mesh geometry={prismFrameGeom} position={[0, 0, 0.014]}>
              <meshStandardMaterial color="#0b0f15" metalness={0.55} roughness={0.32} />
            </mesh>
          )}
          <mesh position={[0, 0, -0.002]}>
            <boxGeometry args={[lensR * 1.04, lensR * 0.80, 0.016]} />
            <meshStandardMaterial color="#1b2432" metalness={0.8} roughness={0.24} />
          </mesh>
          {prismGlassGeom && (
            <mesh geometry={prismGlassGeom} position={[0, 0, -0.016]}>
              <meshPhysicalMaterial
                color="#062946"
                metalness={0.22}
                roughness={0.025}
                clearcoat={1}
                clearcoatRoughness={0.02}
                iridescence={0.95}
                iridescenceIOR={1.44}
                iridescenceThicknessRange={[180, 460]}
              />
            </mesh>
          )}
          {!isCad && (
            <mesh position={[lensR * 0.14, 0, -0.030]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[lensR * 0.28, lensR * 0.62]} />
              <meshPhysicalMaterial
                color="#1e6fa3"
                transparent
                opacity={0.22}
                roughness={0.05}
                metalness={0.4}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      ) : (
        <group>
          {/* Outer optical element retainer ring (XY plane, facing -Z) */}
          <mesh position={[0, 0, localBaseZ - turretHeight * 0.72]}>
            <torusGeometry args={[lensR * 0.72, 0.013, 12, 44]} />
            <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.24} />
          </mesh>

          {/* Concentric metallic aperture iris ring (XY plane, facing -Z) */}
          <mesh position={[0, 0, localBaseZ - turretHeight * 0.54]}>
            <torusGeometry args={[lensR * (isMain ? 0.50 : 0.44), 0.018, 12, 40]} />
            <meshStandardMaterial color="#273447" metalness={0.78} roughness={0.28} />
          </mesh>

          {/* Deep internal AR-coated optical element ring */}
          <mesh position={[0, 0, localBaseZ - turretHeight * 0.40]}>
            <torusGeometry args={[lensR * 0.35, 0.009, 10, 36]} />
            <meshStandardMaterial color="#0f4164" metalness={0.62} roughness={0.18} />
          </mesh>

          {/* Recessed optical pupil meniscus with rich cyan/violet AR reflection */}
          <mesh geometry={innerPupilDomeGeom} position={[0, 0, localBaseZ - turretHeight * 0.28]}>
            <meshPhysicalMaterial
              color="#04192e"
              metalness={0.18}
              roughness={0.02}
              clearcoat={1}
              clearcoatRoughness={0.02}
              iridescence={1.0}
              iridescenceIOR={1.46}
              iridescenceThicknessRange={[200, 480]}
            />
          </mesh>
        </group>
      )}

      {/* 5. Flush sapphire cover-glass perimeter seal micro-ring (subtle dark optical edge in flush glass mode) */}
      <mesh position={[0, 0, flushGlassMode ? frontLipZ + 0.002 : frontLipZ + 0.009]}>
        <torusGeometry
          args={[
            flushGlassMode ? opticalInnerR * 1.01 : bezelInnerR * 0.985,
            flushGlassMode ? 0.009 : 0.006,
            10,
            44,
          ]}
        />
        <meshStandardMaterial
          color={flushGlassMode ? '#1e2736' : '#151922'}
          metalness={0.82}
          roughness={0.22}
        />
      </mesh>

      {/* 6. AR-coated sapphire optical lens element strictly sized to TRUE inner sensor lensR! */}
      {!isCad && (
        <mesh geometry={trueLensDomeGeom} position={[0, 0, flushGlassMode ? frontLipZ + 0.005 : frontLipZ + 0.015]}>
          <meshPhysicalMaterial
            color="#0b3454"
            metalness={0.08}
            roughness={0.02}
            clearcoat={1}
            clearcoatRoughness={0.02}
            reflectivity={1}
            transparent
            opacity={flushGlassMode ? 0.44 : 0.38}
            iridescence={0.94}
            iridescenceIOR={1.4}
            iridescenceThicknessRange={[160, 420]}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* 6b. Crystal-clear neutral protective cover glass over full standardized bezel (no fake lens tint!) */}
      {!isCad && outerCoverGlassGeom && (
        <mesh geometry={outerCoverGlassGeom} position={[0, 0, frontLipZ + 0.011]}>
          <meshPhysicalMaterial
            color="#ffffff"
            metalness={0.02}
            roughness={0.03}
            clearcoat={1}
            clearcoatRoughness={0.02}
            transparent
            opacity={0.07}
            iridescence={0.08}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
};

function darkenHex(hex: string, factor = 0.86): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

function tintHex(hex: string, mixHex: string, ratio: number): string {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(mixHex), ratio);
  return `#${c.getHexString()}`;
}

export const PhoneAssembly: React.FC<PhoneAssemblyProps> = ({
  config,
  computed,
  renderMode,
  isHybridOverlay = false,
  isDark,
  explode,
  xray,
  hideFrontScreen = false,
  assemblyStage = null,
  selectedPartId,
  hoveredPartId,
  isTouchInspectMode = false,
  onSelectPart,
  onHoverPart,
}) => {
  const isCadMode = renderMode === 'cad';
  // In Hybrid mode, keep the solid non-transparent photorealistic Studio shell while projecting color-coded 3D component outlines & very subtle fills!
  const isCad = isCadMode && !isHybridOverlay;
  const showCadEdges = isCadMode || isHybridOverlay;
  const internalEdgeOpacity = isHybridOverlay ? (isDark ? 0.56 : 0.48) : 0.92;
  const internalFillOpacity = isHybridOverlay ? (isDark ? 0.09 : 0.075) : 0;

  // Mobile/touch long-press controller: prevents component names popping up on tap, drag, or synthetic hover
  const longPressRef = useRef<{
    timer: number;
    startX: number;
    startY: number;
  } | null>(null);

  const cancelLongPress = () => {
    if (longPressRef.current) {
      window.clearTimeout(longPressRef.current.timer);
      longPressRef.current = null;
    }
  };

  useEffect(() => {
    const onWinMove = (ev: PointerEvent) => {
      if (!longPressRef.current) return;
      const dist = Math.hypot(
        ev.clientX - longPressRef.current.startX,
        ev.clientY - longPressRef.current.startY
      );
      if (dist > 10) cancelLongPress();
    };
    const onWinEnd = () => cancelLongPress();
    window.addEventListener('pointermove', onWinMove, { passive: true });
    window.addEventListener('pointerup', onWinEnd, { passive: true });
    window.addEventListener('pointercancel', onWinEnd, { passive: true });
    return () => {
      cancelLongPress();
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinEnd);
      window.removeEventListener('pointercancel', onWinEnd);
    };
  }, []);

  // Progressive 3D assembly visibility flags matching the Guided Build order:
  // 0: Size & Rails | 1: +Cameras & Rear | 2: +Chipset & Cooling | 3: +Battery & Power | 4: +Screen & Unlock | 5: +Style & Glyphs | 6/null: All + I/O
  const hasCamerasAndRear = assemblyStage === null || assemblyStage >= 1;
  const hasCompute = assemblyStage === null || assemblyStage >= 2;
  const hasPower = assemblyStage === null || assemblyStage >= 3;
  const hasDisplay = assemblyStage === null || assemblyStage >= 4;
  const hasGlyphs = assemblyStage === null || assemblyStage >= 5;
  const hasIo = assemblyStage === null || assemblyStage >= 6;

  const displaySize = findById(DISPLAY_SIZES, config.displaySizeId);
  const displayPanel = findById(DISPLAY_PANELS, config.displayPanelId);
  const frameOpt = findById(FRAMES, config.frameId);
  const backOpt = findById(BACK_MATERIALS, config.backMaterialId);
  const colorway = findById(COLORWAYS, config.colorwayId);
  const battChem = findById(BATTERY_CHEMISTRIES, config.batteryChemistryId);
  const socOpt = findById(SOCS, config.socId);
  const coolingOpt = findById(COOLING_OPTIONS, config.coolingId);
  const wirelessOpt = findById(WIRELESS_CHARGING, config.wirelessChargingId);

  const isTransparentBack = !isCad && backOpt.textureKind === 'transparent-glass';

  // Resolved colors (supporting custom two-tone overrides!)
  const frameColor = config.customFrameHex ?? colorway.frameHex;
  const backColor = config.customBackHex ?? colorway.backHex;
  const islandColor = config.customBackHex
    ? darkenHex(config.customBackHex, 0.84)
    : colorway.islandHex;
  const accentColor = config.customFrameHex ?? colorway.accentHex;
  const screenGlowColor = getWallpaperGlowColor(config.wallpaperId);

  const w = computed.bodyWidthMm * MM_SCALE;
  const h = computed.bodyHeightMm * MM_SCALE;
  const d = computed.bodyThicknessMm * MM_SCALE;
  const cornerR = computed.cornerRadiusMm * MM_SCALE;
  const screenCornerR = computed.screenCornerRadiusMm * MM_SCALE;
  const wall = Math.max(0.14, frameOpt.wallMm * MM_SCALE);

  const edgeColor = isHybridOverlay
    ? isDark
      ? '#38bdf8'
      : '#0f62fe'
    : isDark
      ? '#7dd3fc'
      : '#1e293b';
  const selectColor = isDark ? '#38bdf8' : '#0f62fe';

  // 1. PROCEDURAL EXTERIOR & HARDWARE DETAIL GEOMETRIES
  const frameGeom = useMemo(
    () => createHollowFrameGeometry(w, h, cornerR, wall, d, config.edgeProfile),
    [w, h, cornerR, wall, d, config.edgeProfile]
  );

  const midplateGeom = useMemo(
    () =>
      createRoundedSlabGeometry(
        w - wall * 1.95,
        h - wall * 1.95,
        Math.max(0.18, cornerR - wall),
        0.04,
        0.004
      ),
    [w, h, cornerR, wall]
  );

  const glassInset = wall * 0.52;
  const frontGlassDepth = 0.052;
  const frontGlassGeom = useMemo(
    () =>
      createRoundedSlabGeometry(
        w - glassInset * 2,
        h - glassInset * 2,
        Math.max(0.16, cornerR - glassInset),
        frontGlassDepth,
        0.007
      ),
    [w, h, cornerR, glassInset]
  );

  const screenPlaneGeom = useMemo(
    () =>
      createRoundedPlaneGeometry(
        computed.screenWidthMm * MM_SCALE,
        computed.screenHeightMm * MM_SCALE,
        screenCornerR
      ),
    [computed.screenWidthMm, computed.screenHeightMm, screenCornerR]
  );

  const frontGlazeGeom = useMemo(
    () =>
      createRoundedPlaneGeometry(
        w - glassInset * 2.08,
        h - glassInset * 2.08,
        Math.max(0.15, cornerR - glassInset * 1.04)
      ),
    [w, h, cornerR, glassInset]
  );

  const earpieceSlitGeom = useMemo(
    () => createPillSlabGeometry(1.06, 0.032, 0.010, 0.003, 2),
    []
  );

  const backPanelDepth = Math.max(0.052, backOpt.thicknessMm * MM_SCALE);
  const backPanelGeom = useMemo(
    () =>
      createRoundedSlabGeometry(
        w - glassInset * 2,
        h - glassInset * 2,
        Math.max(0.16, cornerR - glassInset),
        backPanelDepth,
        0.009
      ),
    [w, h, cornerR, glassInset, backPanelDepth]
  );

  const island = computed.cameraIsland;
  const isFrameless = island.style === 'frameless-rings';
  const isCornerMatrix = island.style === 'corner-matrix';
  const isCircular = island.style === 'circular-deco';
  const isRearScreen = island.style === 'rear-screen';
  const isWidePlateau = island.style === 'pill-visor' || isRearScreen;
  const hasBump = computed.cameraBumpMm > 0.15;
  const showIslandPlateau =
    !isFrameless && (hasBump || isCornerMatrix || isCircular || isWidePlateau);
  const isAllGlassFlush =
    !isCad && showIslandPlateau && config.cameraIslandFinish === 'all-glass';
  const baseIslandDepth = Math.max(
    isCircular || isWidePlateau ? 0.082 : 0.062,
    island.protrusionMm * MM_SCALE
  );
  // In All-Glass mode, give the obsidian glass plateau a clean flush profile slightly proud of the body
  const islandDepth = isAllGlassFlush ? baseIslandDepth + 0.036 : baseIslandDepth;
  const allGlassRimWall = 0.068;
  const allGlassRecess = 0.024;

  const islandGeom = useMemo(
    () =>
      createRoundedSlabGeometry(
        island.w * MM_SCALE,
        island.h * MM_SCALE,
        island.cornerRadiusMm * MM_SCALE,
        islandDepth,
        0.018
      ),
    [island.w, island.h, island.cornerRadiusMm, islandDepth]
  );

  // CNC-machined hollow metallic perimeter rail matching phone frame material for All-Glass island
  const islandMetalRimGeom = useMemo(
    () =>
      createIslandFrameGeometry(
        island.w * MM_SCALE,
        island.h * MM_SCALE,
        island.cornerRadiusMm * MM_SCALE,
        allGlassRimWall,
        islandDepth
      ),
    [island.w, island.h, island.cornerRadiusMm, islandDepth]
  );

  // Recessed jet-black optical chamber backing seated inside the CNC metal rail
  const islandGlassBackingGeom = useMemo(
    () =>
      createRoundedSlabGeometry(
        Math.max(0.2, island.w * MM_SCALE - allGlassRimWall * 1.88),
        Math.max(0.2, island.h * MM_SCALE - allGlassRimWall * 1.88),
        Math.max(0.04, island.cornerRadiusMm * MM_SCALE - allGlassRimWall * 0.94),
        Math.max(0.024, islandDepth - allGlassRecess),
        0.008
      ),
    [island.w, island.h, island.cornerRadiusMm, islandDepth]
  );

  // Flush continuous optical cover-glass sheet seated cleanly inside the CNC metal rail
  const islandGlassPaneGeom = useMemo(
    () =>
      createRoundedPlaneGeometry(
        Math.max(0.2, island.w * MM_SCALE - allGlassRimWall * 1.86),
        Math.max(0.2, island.h * MM_SCALE - allGlassRimWall * 1.86),
        Math.max(0.04, island.cornerRadiusMm * MM_SCALE - allGlassRimWall * 0.93)
      ),
    [island.w, island.h, island.cornerRadiusMm]
  );

  const islandCollarGeom = useMemo(
    () =>
      createRoundedSlabGeometry(
        island.w * MM_SCALE + 0.062,
        island.h * MM_SCALE + 0.062,
        island.cornerRadiusMm * MM_SCALE + 0.031,
        Math.min(0.042, islandDepth * 0.52),
        0.011
      ),
    [island.w, island.h, island.cornerRadiusMm, islandDepth]
  );

  // Bezel-less Xiaomi 17 Pro-style secondary Rear AMOLED display plane (zero black frame!)
  const rsBox = island.rearScreenBox ?? null;
  const rearScreenPlaneGeom = useMemo(
    () =>
      rsBox
        ? createRoundedPlaneGeometry(
            rsBox.w * MM_SCALE,
            rsBox.h * MM_SCALE,
            rsBox.cornerRadiusMm * MM_SCALE
          )
        : null,
    [rsBox?.w, rsBox?.h, rsBox?.cornerRadiusMm]
  );

  // Laser Autofocus stadium/pill optical window geometries
  const laserAfBezelGeom = useMemo(
    () => createPillRingGeometry(0.36, 0.165, 0.022, 0.020, 0.004),
    []
  );
  const laserAfGlassGeom = useMemo(
    () => createPillSlabGeometry(0.32, 0.125, 0.014, 0.004, 2),
    []
  );

  // Machined side buttons & recessed slot channels (pill-shaped!)
  const btnThickness = Math.min(0.22, d * 0.34);
  const powerBtnGeom = useMemo(
    () => createPillSlabGeometry(btnThickness, 1.24, 0.105, 0.022, 3),
    [btnThickness]
  );
  const powerSlotGeom = useMemo(
    () => createPillSlabGeometry(btnThickness + 0.052, 1.32, 0.026, 0.007, 2),
    [btnThickness]
  );
  const volBtnGeom = useMemo(
    () => createPillSlabGeometry(btnThickness, 0.90, 0.105, 0.022, 3),
    [btnThickness]
  );
  const volSlotGeom = useMemo(
    () => createPillSlabGeometry(btnThickness + 0.052, 0.98, 0.026, 0.007, 2),
    [btnThickness]
  );
  const actionBtnGeom = useMemo(
    () => createPillSlabGeometry(btnThickness * 0.94, 0.60, 0.10, 0.02, 3),
    [btnThickness]
  );
  const actionSlotGeom = useMemo(
    () => createPillSlabGeometry(btnThickness + 0.044, 0.68, 0.025, 0.007, 2),
    [btnThickness]
  );

  // Engraved SIM tray pill outline on -X rail
  const simTrayW = Math.min(0.22, d * 0.34);
  const simTrayH = 1.52;
  const simTrayRingGeom = useMemo(
    () => createPillRingGeometry(simTrayW, simTrayH, 0.021, 0.015, 0.003),
    [simTrayW, simTrayH]
  );

  // Rounded stadium/pill USB-C port geometries
  const usbcPortW = 0.88;
  const usbcPortH = Math.min(0.29, d * 0.40);
  const usbcBezelGeom = useMemo(
    () => createPillRingGeometry(usbcPortW + 0.095, usbcPortH + 0.085, 0.05, 0.034, 0.008),
    [usbcPortH]
  );
  const usbcCavityGeom = useMemo(
    () => createPillSlabGeometry(usbcPortW, usbcPortH, 0.024, 0.006, 2),
    [usbcPortH]
  );
  const usbcTongueGeom = useMemo(
    () => createPillSlabGeometry(0.62, Math.min(0.066, usbcPortH * 0.25), 0.016, 0.005, 2),
    [usbcPortH]
  );

  useEffect(() => {
    return () => {
      frameGeom.dispose();
      midplateGeom.dispose();
      frontGlassGeom.dispose();
      screenPlaneGeom.dispose();
      frontGlazeGeom.dispose();
      earpieceSlitGeom.dispose();
      backPanelGeom.dispose();
      islandGeom.dispose();
      islandMetalRimGeom.dispose();
      islandGlassBackingGeom.dispose();
      islandGlassPaneGeom.dispose();
      islandCollarGeom.dispose();
      rearScreenPlaneGeom?.dispose();
      laserAfBezelGeom.dispose();
      laserAfGlassGeom.dispose();
      powerBtnGeom.dispose();
      powerSlotGeom.dispose();
      volBtnGeom.dispose();
      volSlotGeom.dispose();
      actionBtnGeom.dispose();
      actionSlotGeom.dispose();
      simTrayRingGeom.dispose();
      usbcBezelGeom.dispose();
      usbcCavityGeom.dispose();
      usbcTongueGeom.dispose();
    };
  }, [
    frameGeom,
    midplateGeom,
    frontGlassGeom,
    screenPlaneGeom,
    frontGlazeGeom,
    earpieceSlitGeom,
    backPanelGeom,
    islandGeom,
    islandMetalRimGeom,
    islandGlassBackingGeom,
    islandGlassPaneGeom,
    islandCollarGeom,
    rearScreenPlaneGeom,
    laserAfBezelGeom,
    laserAfGlassGeom,
    powerBtnGeom,
    powerSlotGeom,
    volBtnGeom,
    volSlotGeom,
    actionBtnGeom,
    actionSlotGeom,
    simTrayRingGeom,
    usbcBezelGeom,
    usbcCavityGeom,
    usbcTongueGeom,
  ]);

  // 2. PROCEDURAL TEXTURES & PBR MATERIAL MAPS
  const screenTexture = useMemo(
    () =>
      createScreenTexture(
        accentColor,
        displayPanel.type,
        `${displaySize.inches}" ${displayPanel.type}`,
        displayPanel.refreshRate,
        config.frontCameraCutout,
        config.wallpaperId
      ),
    [
      accentColor,
      displayPanel.type,
      displaySize.inches,
      displayPanel.refreshRate,
      config.frontCameraCutout,
      config.wallpaperId,
    ]
  );

  const rearScreenTexture = useMemo(
    () =>
      rsBox
        ? createRearScreenTexture(
            accentColor,
            config.wallpaperId,
            rsBox.w / Math.max(1, rsBox.h)
          )
        : null,
    [rsBox ? `${Math.round(rsBox.w)}x${Math.round(rsBox.h)}` : 'none', accentColor, config.wallpaperId]
  );

  useEffect(() => () => rearScreenTexture?.dispose(), [rearScreenTexture]);

  const backMaps = useMemo(
    () => createBackMaterialMaps(backOpt.textureKind, backColor),
    [backOpt.textureKind, backColor]
  );

  const brushedRailBump = useMemo(() => createBrushedMetalBumpMap(), []);
  const opticalGlassSheenTexture = useMemo(() => createOpticalGlassSheenTexture(), []);

  const batteryTexture = useMemo(
    () =>
      createBatteryTexture(
        config.targetBatteryMah,
        computed.batteryEnergyWh,
        battChem.shortName,
        isDark
      ),
    [config.targetBatteryMah, computed.batteryEnergyWh, battChem.shortName, isDark]
  );

  const pcbTexture = useMemo(() => createPcbTexture(), []);

  const pearLogoGeoms = useMemo(() => createPearLogoGeometries(1.46), []);

  const socTexture = useMemo(
    () => createSocDieTexture(socOpt.id, socOpt.name, socOpt.processNm),
    [socOpt.id, socOpt.name, socOpt.processNm]
  );

  const vcTexture = useMemo(
    () =>
      createVaporChamberTexture(
        coolingOpt.shortName,
        coolingOpt.coolingCapacityW,
        coolingOpt.id === 'graphite'
      ),
    [coolingOpt.shortName, coolingOpt.coolingCapacityW, coolingOpt.id]
  );

  useEffect(() => () => screenTexture.dispose(), [screenTexture]);
  useEffect(
    () => () => {
      backMaps.map?.dispose();
      backMaps.bumpMap?.dispose();
    },
    [backMaps]
  );
  useEffect(() => () => brushedRailBump.dispose(), [brushedRailBump]);
  useEffect(() => () => opticalGlassSheenTexture.dispose(), [opticalGlassSheenTexture]);
  useEffect(() => () => batteryTexture.dispose(), [batteryTexture]);
  useEffect(() => () => pcbTexture.dispose(), [pcbTexture]);
  useEffect(() => () => {
    pearLogoGeoms.body.dispose();
    pearLogoGeoms.leaf.dispose();
  }, [pearLogoGeoms]);
  useEffect(() => () => socTexture.dispose(), [socTexture]);
  useEffect(() => () => vcTexture.dispose(), [vcTexture]);

  // 3. SHELL TRANSPARENCY, TRANSPARENT GLASS, FRONT CUTAWAY & EXPLODE STACK
  const isExploded = explode > 0.02;
  const effectiveXray = isHybridOverlay ? 0 : isCad ? Math.max(0.2, xray) : xray;
  const baseBackOpacity = Math.max(0.1, 1 - effectiveXray * 0.88);
  const baseFrontOpacity = Math.max(0.14, 1 - effectiveXray * 0.84);
  const isShellTransparent = effectiveXray > 0.05;
  // While Explode mode is active: black layer behind screen becomes 90% transparent (0.10 opacity)
  // and back panel becomes subtly translucent (0.72 opacity / 28% transparent) so its finish stays rich!
  const frontBackingOpacity = !isCad && isExploded ? Math.min(baseFrontOpacity, 0.1) : baseFrontOpacity;
  const isFrontBackingTransparent = isShellTransparent || (!isCad && isExploded);
  const backOpacity = !isCad && isExploded ? Math.min(baseBackOpacity, 0.72) : baseBackOpacity;
  const isBackPanelTransparent = isShellTransparent || (!isCad && isExploded);
  const frontOpacity = baseFrontOpacity;
  // Pure CAD mode automatically enables No Screen front cutaway when unexploded; Hybrid keeps the solid body!
  const effectiveHideFront = hideFrontScreen || (isCad && explode < 0.08);
  // In Guided Build before Step 5 (Screen), show realistic internal hardware through the open front even in Studio mode!
  const isOpenFrontBuild = assemblyStage !== null && !hasDisplay;
  const showInternals =
    isCadMode ||
    isHybridOverlay ||
    isShellTransparent ||
    explode > 0.02 ||
    effectiveHideFront ||
    isTransparentBack ||
    isOpenFrontBuild;

  const frontGlassZ = d / 2 - frontGlassDepth / 2 + 0.008 + explode * 4.7;
  const midplateZ = d / 2 - displayPanel.stackMm * MM_SCALE - 0.035 + explode * 0.8;
  const backPanelZ = -d / 2 + backPanelDepth / 2 - 0.008 - explode * 4.45;
  const backOuterZ = backPanelZ - backPanelDepth / 2;
  const islandZ = -d / 2 - islandDepth / 2 - 0.004 - explode * 4.45;
  const islandOuterZ = islandZ - islandDepth / 2;

  // Glyph LED depth: seated just beneath Transparent Glass (clear reflections over LEDs!)
  // or flush on the outer surface of opaque backs so they never vanish behind opaque glass!
  const glyphZ = isTransparentBack || isShellTransparent
    ? backPanelZ + backPanelDepth / 2 + 0.016
    : backOuterZ - 0.008;

  // Compute earpiece micro-slit Y strictly inside the top black bezel band (clears 0.78mm M15 bezel!)
  const screenTopY =
    computed.screenOffsetYMm * MM_SCALE + (computed.screenHeightMm * MM_SCALE) / 2;
  const frameInnerTopY = h / 2 - wall * 0.56;
  const earpieceSlitY = Math.min(
    frameInnerTopY - 0.012,
    Math.max(screenTopY + 0.026, (screenTopY + frameInnerTopY) / 2 + 0.008)
  );

  const isPolishedSteel = frameOpt.id === 'stainless-steel';
  const isAluminum = frameOpt.id === 'aluminum';
  const railSurfaceColor = isPolishedSteel
    ? tintHex(frameColor, '#ffffff', 0.12)
    : frameColor;

  const btnMatProps = isCad
    ? { color: isDark ? '#475569' : '#94a3b8', roughness: 0.72, metalness: 0.18 }
    : isPolishedSteel
      ? {
          color: railSurfaceColor,
          metalness: 0.97,
          roughness: 0.075,
          clearcoat: 0.85,
          clearcoatRoughness: 0.06,
          reflectivity: 1.0,
          envMapIntensity: 1.65,
        }
      : isAluminum
        ? {
            color: frameColor,
            metalness: 0.9,
            roughness: 0.19,
            clearcoat: 0.34,
            clearcoatRoughness: 0.18,
            envMapIntensity: 1.32,
          }
        : {
            color: frameColor,
            metalness: 0.88,
            roughness: 0.31,
            clearcoat: 0.1,
            clearcoatRoughness: 0.3,
            envMapIntensity: 1.08,
          };

  const antennaColor = isCad
    ? edgeColor
    : tintHex(darkenHex(frameColor, 0.72), '#334155', 0.25);
  const simGrooveColor = isCad ? edgeColor : darkenHex(frameColor, 0.44);
  const usbcCollarColor = isCad ? '#475569' : darkenHex(frameColor, 0.78);

  // Keep SIM tray on lower-mid -X rail with guaranteed clearance from Action Button & antenna bands
  const actionBtnY = h * 0.25;
  const microSdPart = computed.parts.find((p) => p.category === 'microsd');
  const candidateSimY = microSdPart ? microSdPart.box.y * MM_SCALE : -h * 0.14;
  const minActionClearance = (simTrayH + 0.68) / 2 + 0.55;
  const simTrayY =
    Math.abs(candidateSimY - actionBtnY) < minActionClearance ||
    candidateSimY > actionBtnY - minActionClearance ||
    candidateSimY < -h * 0.37 + simTrayH / 2 + 0.4
      ? -h * 0.14
      : candidateSimY;

  const maxStraightHalfW = Math.max(1.2, w / 2 - cornerR - 0.22);
  const speakerHoleXs = [0.98, 1.18, 1.38, 1.58, 1.78, 1.98].filter(
    (sx) => sx <= maxStraightHalfW
  );
  const jackPart = computed.parts.find((p) => p.category === 'jack');
  const jackX = jackPart
    ? jackPart.box.x * MM_SCALE
    : -(w / 2 - cornerR - 0.34);
  const bottomMicX = config.hasHeadphoneJack
    ? Math.max(jackX + 0.42, -1.16)
    : -1.18;

  const pcbPart = computed.parts.find((p) => p.category === 'pcb');

  // 4. ENGINE-SOLVED COLLISION-FREE REAR FLASH, LIDAR, LASER AF, TEMP SENSOR & MIC COORDS
  const getRearAuxPos = (pt: { x: number; y: number }): [number, number, number] => {
    const insidePlateau =
      showIslandPlateau &&
      (isCircular
        ? Math.hypot(pt.x - island.x, pt.y - island.y) <= island.w / 2 - 0.7
        : Math.abs(pt.x - island.x) <= island.w / 2 - 0.5 &&
          Math.abs(pt.y - island.y) <= island.h / 2 - 0.5);
    const zSurface = insidePlateau
      ? (isAllGlassFlush ? islandOuterZ + allGlassRecess : islandOuterZ) - 0.002
      : backOuterZ - 0.002;
    return [pt.x * MM_SCALE, pt.y * MM_SCALE, zSurface];
  };

  const flashWorldPos = getRearAuxPos(island.flashPos);
  const lidarWorldPos = island.lidarPos ? getRearAuxPos(island.lidarPos) : null;
  const laserAfWorldPos = island.laserAfPos ? getRearAuxPos(island.laserAfPos) : null;
  const tempSensorWorldPos = island.tempSensorPos ? getRearAuxPos(island.tempSensorPos) : null;
  const micWorldPos = getRearAuxPos(island.micPos);

  const emblemY = 0.06;
  const emblemColor = useMemo(() => {
    const c = new THREE.Color(backColor);
    const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
    // Subtle iPhone-style tonal shift: close to phone color so it catches mirror specular light gracefully
    return lum > 0.45 ? darkenHex(backColor, 0.85) : tintHex(backColor, '#ffffff', 0.16);
  }, [backColor]);

  // Nothing-style cosmetic perimeter micro-screw positions for Transparent Glass back
  const transparentScrewCoords: [number, number][] = useMemo(
    () => [
      [-w * 0.41, h * 0.41],
      [-w * 0.41, -h * 0.41],
      [w * 0.41, -h * 0.41],
      [-w * 0.41, 0],
      [w * 0.41, -h * 0.08],
      [0, -h * 0.43],
    ],
    [w, h]
  );

  // 5. PARAMETRIC INTERNAL & CAMERA PART RENDERER
  const renderPart = (part: PartPlacement) => {
    const isCamera =
      part.category === 'camera-main' ||
      part.category === 'camera-uw' ||
      part.category === 'camera-tele' ||
      part.category === 'camera-extra';

    // Progressive guided-build part gating
    if (assemblyStage !== null) {
      if (isCamera && !hasCamerasAndRear) return null;
      if (
        (part.category === 'display' ||
          part.category === 'camera-selfie' ||
          part.category === 'earpiece') &&
        !hasDisplay
      ) {
        return null;
      }
      if (
        (part.category === 'pcb' ||
          part.category === 'soc' ||
          part.category === 'cooling' ||
          part.category === 'flex-cable') &&
        !hasCompute
      ) {
        return null;
      }
      if ((part.category === 'battery' || part.category === 'wireless') && !hasPower) {
        return null;
      }
      if (part.category === 'fingerprint' && !hasDisplay) {
        return null;
      }
      if (
        (part.category === 'usb' ||
          part.category === 'speaker' ||
          part.category === 'haptics' ||
          part.category === 'jack' ||
          part.category === 'microsd') &&
        !hasIo
      ) {
        return null;
      }
    }

    if (!showInternals && !isCamera) return null;
    if (effectiveHideFront && part.category === 'display') return null;

    const isSelected = selectedPartId === part.id;
    const isHovered = hoveredPartId === part.id;
    const active = isSelected || isHovered;

    const px = part.box.x * MM_SCALE;
    const py = part.box.y * MM_SCALE;
    const pz = (part.box.z + part.explodeZOffset * explode) * MM_SCALE;
    const pw = part.box.w * MM_SCALE;
    const ph = part.box.h * MM_SCALE;
    const pd = part.box.d * MM_SCALE;

    const interactiveProps = {
      onPointerDown: (e: {
        stopPropagation: () => void;
        nativeEvent?: PointerEvent;
        clientX?: number;
        clientY?: number;
      }) => {
        const isTouch = isTouchInspectMode || e.nativeEvent?.pointerType === 'touch';
        if (!isTouch) return;
        e.stopPropagation();
        cancelLongPress();
        const startX = e.nativeEvent?.clientX ?? e.clientX ?? 0;
        const startY = e.nativeEvent?.clientY ?? e.clientY ?? 0;
        const timer = window.setTimeout(() => {
          longPressRef.current = null;
          soundEngine.vibrate(14);
          onSelectPart(part.id);
        }, 430);
        longPressRef.current = { timer, startX, startY };
      },
      onPointerUp: () => {
        cancelLongPress();
      },
      onClick: (e: { stopPropagation: () => void; nativeEvent?: MouseEvent & { pointerType?: string } }) => {
        if (isTouchInspectMode || e.nativeEvent?.pointerType === 'touch') return;
        e.stopPropagation();
        onSelectPart(isSelected ? null : part.id);
      },
      onPointerOver: (e: { stopPropagation: () => void; nativeEvent?: PointerEvent }) => {
        if (isTouchInspectMode || e.nativeEvent?.pointerType === 'touch') return;
        e.stopPropagation();
        onHoverPart(part.id);
        document.body.style.cursor = 'pointer';
      },
      onPointerOut: (e: { nativeEvent?: PointerEvent }) => {
        if (isTouchInspectMode || e.nativeEvent?.pointerType === 'touch') return;
        onHoverPart(null);
        document.body.style.cursor = 'auto';
      },
    };

    const currentEdgeColor = active
      ? selectColor
      : isHybridOverlay
        ? getHybridCategoryColor(part.category, isDark)
        : edgeColor;

    // 1. DISPLAY INTERNAL STACK (90% transparent black layer behind screen while exploded!)
    if (part.category === 'display') {
      const displayTransparent = isCad || isExploded;
      return (
        <group key={part.id} {...interactiveProps}>
          <CadRoundedSlab
            w={pw}
            h={ph}
            r={Math.max(0.12, screenCornerR)}
            d={pd}
            bevel={0.012}
            position={[px, py, pz]}
            showEdges={isCad}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial
              key={`display-stack-${displayTransparent}`}
              color={isCad ? (active ? '#3b82f6' : isDark ? '#1e3a5f' : '#dbeafe') : '#0b0f17'}
              transparent={displayTransparent}
              opacity={isCad ? (active ? 0.55 : 0.2) : isExploded ? 0.1 : 0.95}
              depthWrite={!displayTransparent}
              roughness={0.35}
            />
          </CadRoundedSlab>
          {showInternals && (
            <mesh position={[px, py - ph / 2 + 0.16, pz - pd / 2 - 0.012]}>
              <boxGeometry args={[pw * 0.42, 0.22, 0.025]} />
              <meshStandardMaterial color="#b45309" metalness={0.5} roughness={0.4} />
            </mesh>
          )}
        </group>
      );
    }

    // 2. ROUNDED-EDGE BATTERY POUCH WITH DUAL-SIDED READABLE LABEL, SILVER BMS & PULL-TABS
    if (part.category === 'battery') {
      const battCornerR = Math.min(0.24, pw * 0.07);
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadRoundedSlab
            w={pw}
            h={ph}
            r={battCornerR}
            d={pd}
            bevel={Math.min(0.036, pd * 0.18)}
            rotation={[0, Math.PI, 0]}
            showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial
              map={batteryTexture}
              color={active ? '#fde68a' : '#ffffff'}
              roughness={0.44}
              metalness={0.22}
            />
          </CadRoundedSlab>

          <RoundedFaceDecal
            w={pw * 0.95}
            h={ph * 0.95}
            r={Math.max(0.08, battCornerR * 0.85)}
            position={[0, 0, pd / 2 + 0.004]}
            texture={batteryTexture}
            color={active ? '#fde68a' : '#ffffff'}
          />

          <CadBox
            args={[pw * 0.78, 0.14, pd * 0.62]}
            position={[0, ph / 2 + 0.055, 0]}
            showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.78} />
          </CadBox>
          {[-1, 1].map((zSign) => (
            <mesh key={`kapton-${zSign}`} position={[0, ph / 2 + 0.01, zSign * pd * 0.34]}>
              <boxGeometry args={[pw * 0.84, 0.12, 0.018]} />
              <meshStandardMaterial color="#d97706" roughness={0.38} metalness={0.35} transparent opacity={0.88} />
            </mesh>
          ))}

          <mesh position={[-pw * 0.26, ph / 2 + 0.20, 0]}>
            <boxGeometry args={[0.28, 0.34, pd * 0.52]} />
            <meshStandardMaterial color="#1f1b18" roughness={0.48} metalness={0.25} />
          </mesh>
          <mesh position={[-pw * 0.26, ph / 2 + 0.36, 0]}>
            <boxGeometry args={[0.34, 0.16, pd * 0.64]} />
            <meshStandardMaterial color="#d4af37" metalness={0.88} roughness={0.22} />
          </mesh>

          {[-0.18, 0.18].map((xFrac, idx) => (
            <mesh key={`tab-${idx}`} position={[pw * xFrac, -ph / 2 - 0.045, 0]}>
              <boxGeometry args={[0.50, 0.12, pd * 0.45]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.55} metalness={0.05} />
            </mesh>
          ))}
        </group>
      );
    }

    // 3. ROUTED FPC FLEX RIBBON CABLE
    if (part.category === 'flex-cable') {
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadBox args={[pw, ph, pd]} showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity} edgeColor={currentEdgeColor}>
            <meshStandardMaterial
              color={active ? '#f59e0b' : '#23201e'}
              roughness={0.42}
              metalness={0.28}
            />
          </CadBox>
          {[-1, 1].map((zSign) => (
            <mesh key={`trace-${zSign}`} position={[0, 0, zSign * (pd / 2 + 0.005)]}>
              <boxGeometry args={[pw * 0.56, ph * 0.88, 0.006]} />
              <meshStandardMaterial color="#b45309" metalness={0.72} roughness={0.32} />
            </mesh>
          ))}
          <mesh position={[0, -ph * 0.22, -pd / 2 - 0.012]}>
            <boxGeometry args={[pw * 1.04, 0.28, 0.02]} />
            <meshStandardMaterial color="#374151" roughness={0.5} metalness={0.35} />
          </mesh>
          {[ph / 2 - 0.16, -ph / 2 + 0.16].map((cy, idx) => (
            <group key={idx} position={[0, cy, 0]}>
              <mesh>
                <boxGeometry args={[pw * 1.16, 0.28, pd + 0.055]} />
                <meshStandardMaterial color="#1e242c" metalness={0.35} roughness={0.4} />
              </mesh>
              <mesh>
                <boxGeometry args={[pw * 1.24, 0.20, pd + 0.036]} />
                <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          ))}
        </group>
      );
    }

    // 4. L-SHAPED / HORIZONTAL PCB MAINBOARD WITH DUAL-SIDED EMI SHIELDS & GOLD B2B HEADERS
    if (part.category === 'pcb') {
      const sec = part.extra?.pcbSecondaryBox;
      const emiHeight = 0.07;
      const rearShieldZ = pz - pd / 2 - emiHeight / 2;
      const frontShieldZ = pz + pd / 2 + emiHeight / 2;
      const showPrimaryLowerShield = ph > 2.0;
      const showPrimaryUpperShield = ph > 3.0;

      return (
        <group key={part.id} {...interactiveProps}>
          <CadBox
            args={[pw, ph, pd]}
            position={[px, py, pz]}
            showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial
              map={pcbTexture}
              color={active ? '#86efac' : isCad ? '#a7f3d0' : '#ffffff'}
              roughness={0.52}
              metalness={0.22}
            />
          </CadBox>

          {showPrimaryLowerShield &&
            [rearShieldZ, frontShieldZ].map((sz, sideIdx) => (
              <group key={`low-emi-${sideIdx}`} position={[px, py - ph * 0.32, sz]}>
                <CadBox
                  args={[Math.min(pw * 0.72, 1.32), Math.min(ph * 0.24, 0.90), emiHeight]}
                  showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
                  edgeColor={currentEdgeColor}
                >
                  <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.26} />
                </CadBox>
                <mesh position={[0, 0, (sideIdx === 0 ? -1 : 1) * (emiHeight / 2 + 0.004)]}>
                  <boxGeometry args={[Math.min(pw * 0.50, 0.90), Math.min(ph * 0.14, 0.52), 0.008]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.34} />
                </mesh>
              </group>
            ))}

          {showPrimaryUpperShield &&
            [rearShieldZ, frontShieldZ].map((sz, sideIdx) => (
              <CadBox
                key={`up-emi-${sideIdx}`}
                args={[Math.min(pw * 0.68, 1.15), Math.min(ph * 0.16, 0.58), emiHeight * 0.85]}
                position={[px, py + ph * 0.38, sz]}
                showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
                edgeColor={currentEdgeColor}
              >
                <meshStandardMaterial color="#bfc8d4" metalness={0.84} roughness={0.28} />
              </CadBox>
            ))}

          {[-1, 1].map((zSign) => (
            <group
              key={`b2b-pri-${zSign}`}
              position={[px, py - ph / 2 + 0.18, pz + zSign * (pd / 2 + 0.024)]}
            >
              <mesh>
                <boxGeometry args={[Math.min(pw * 0.62, 1.05), 0.17, 0.044]} />
                <meshStandardMaterial color="#181d24" roughness={0.4} metalness={0.3} />
              </mesh>
              <mesh position={[0, 0, zSign * 0.01]}>
                <boxGeometry args={[Math.min(pw * 0.68, 1.12), 0.10, 0.028]} />
                <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          ))}

          {sec && (
            <group>
              <CadBox
                args={[sec.w * MM_SCALE, sec.h * MM_SCALE, sec.d * MM_SCALE]}
                position={[
                  sec.x * MM_SCALE,
                  sec.y * MM_SCALE,
                  (sec.z + part.explodeZOffset * explode) * MM_SCALE,
                ]}
                showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
                edgeColor={currentEdgeColor}
              >
                <meshStandardMaterial
                  map={pcbTexture}
                  color={active ? '#86efac' : isCad ? '#a7f3d0' : '#ffffff'}
                  roughness={0.52}
                  metalness={0.22}
                />
              </CadBox>
              {[-1, 1].map((zSign) => {
                const secZ = (sec.z + part.explodeZOffset * explode) * MM_SCALE;
                const secD = sec.d * MM_SCALE;
                return (
                  <group key={`sec-side-${zSign}`}>
                    <CadBox
                      args={[
                        Math.min(sec.w * MM_SCALE * 0.34, 1.60),
                        Math.min(sec.h * MM_SCALE * 0.66, 0.78),
                        emiHeight,
                      ]}
                      position={[
                        sec.x * MM_SCALE + sec.w * MM_SCALE * 0.22,
                        sec.y * MM_SCALE,
                        secZ + zSign * (secD / 2 + emiHeight / 2),
                      ]}
                      showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
                      edgeColor={currentEdgeColor}
                    >
                      <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.25} />
                    </CadBox>
                    {zSign === 1 && (
                      <mesh
                        position={[
                          sec.x * MM_SCALE - sec.w * MM_SCALE * 0.16,
                          sec.y * MM_SCALE + (sec.h * MM_SCALE) * 0.08,
                          secZ + secD / 2 + 0.032,
                        ]}
                      >
                        <boxGeometry args={[0.76, 0.56, 0.056]} />
                        <meshStandardMaterial color="#18202c" metalness={0.45} roughness={0.32} />
                      </mesh>
                    )}
                    <mesh
                      position={[
                        sec.x * MM_SCALE - sec.w * MM_SCALE * 0.24,
                        sec.y * MM_SCALE - (sec.h * MM_SCALE) * 0.22,
                        secZ + zSign * (secD / 2 + 0.022),
                      ]}
                    >
                      <boxGeometry args={[0.66, 0.15, 0.042]} />
                      <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
                    </mesh>
                  </group>
                );
              })}
            </group>
          )}
        </group>
      );
    }

    // 5. DUAL-SIDED LASER-ETCHED SOC SILICON PACKAGE
    if (part.category === 'soc') {
      const pcbFrontWorldZ = pcbPart
        ? (pcbPart.box.z + pcbPart.explodeZOffset * explode + pcbPart.box.d / 2) * MM_SCALE
        : pz + pd;
      const frontDieLocalZ = pcbFrontWorldZ - pz + 0.036;

      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <mesh position={[0, 0, pd * 0.24]}>
            <boxGeometry args={[pw * 1.07, ph * 1.07, pd * 0.45]} />
            <meshStandardMaterial color="#14532d" roughness={0.5} metalness={0.25} />
          </mesh>
          <CadBox args={[pw, ph, pd * 0.72]} position={[0, 0, -pd * 0.14]} showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity} edgeColor={currentEdgeColor}>
            <meshStandardMaterial
              map={socTexture}
              emissiveMap={socTexture}
              emissive="#ffffff"
              emissiveIntensity={isCad ? 0.34 : 0.45}
              color={active ? '#93c5fd' : '#ffffff'}
              roughness={0.22}
              metalness={0.42}
            />
          </CadBox>
          {[-0.36, -0.12, 0.12, 0.36].map((frac, idx) => (
            <mesh key={`rear-cap-${idx}`} position={[pw * frac, ph * 0.56, 0]}>
              <boxGeometry args={[0.072, 0.042, 0.038]} />
              <meshStandardMaterial color="#c28e5c" metalness={0.65} roughness={0.3} />
            </mesh>
          ))}

          <group position={[0, 0, frontDieLocalZ]}>
            <mesh position={[0, 0, -0.022]}>
              <boxGeometry args={[pw * 1.06, ph * 1.06, 0.024]} />
              <meshStandardMaterial color="#14532d" roughness={0.5} metalness={0.25} />
            </mesh>
            <CadBox args={[pw * 0.96, ph * 0.96, 0.056]} showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity} edgeColor={currentEdgeColor}>
              <meshStandardMaterial
                map={socTexture}
                emissiveMap={socTexture}
                emissive="#ffffff"
                emissiveIntensity={isCad ? 0.34 : 0.45}
                color={active ? '#93c5fd' : '#ffffff'}
                roughness={0.22}
                metalness={0.42}
              />
            </CadBox>
            {[-0.36, -0.12, 0.12, 0.36].map((frac, idx) => (
              <mesh key={`front-cap-${idx}`} position={[pw * frac, -ph * 0.55, -0.01]}>
                <boxGeometry args={[0.072, 0.042, 0.032]} />
                <meshStandardMaterial color="#c28e5c" metalness={0.65} roughness={0.3} />
              </mesh>
            ))}
          </group>
        </group>
      );
    }

    // 6. MULTI-ELEMENT CAMERA MODULES & PRECISION CNC OPTICAL LENSES (WITH STANDARDIZED RING SUPPORT!)
    if (isCamera) {
      const lensDiam = (part.extra?.lensDiameterMm ?? 9.5) * MM_SCALE;
      const outerRingDiam =
        (part.extra?.outerRingDiameterMm ?? part.extra?.lensDiameterMm ?? 9.5) * MM_SCALE;
      const lensR = lensDiam / 2;
      const outerRingR = outerRingDiam / 2;
      const isPeri = part.extra?.isPeriscope ?? false;
      const isMain = part.category === 'camera-main';

      const periBarrelOffsetX =
        isPeri && pw > lensDiam + 0.08
          ? (px >= 0 ? -1 : 1) * Math.min((pw - lensDiam) * 0.38, 0.38)
          : 0;

      const turretHeight = isAllGlassFlush
        ? 0.02
        : isFrameless && hasBump
          ? Math.max(0.135, islandDepth + 0.035)
          : 0.112;
      const worldRearFaceZ = isAllGlassFlush
        ? islandOuterZ + allGlassRecess
        : showIslandPlateau
          ? islandOuterZ + 0.014
          : backOuterZ + 0.014;
      const localBaseZ =
        explode > 0.02 ? -pd / 2 + 0.008 : worldRearFaceZ - pz;

      // Strictly clamp internal camera housing box inside the rear backplate when unexploded so it NEVER clips out the back!
      const backInnerLocalZ = backPanelZ + backPanelDepth / 2 + 0.022 - pz;
      const housingRearZ =
        explode > 0.02
          ? Math.max(-pd / 2, localBaseZ + 0.022)
          : Math.max(-pd / 2, backInnerLocalZ, localBaseZ + 0.028);
      const housingFrontZ = Math.min(pd / 2, d / 2 - displayPanel.stackMm * MM_SCALE - 0.05 - pz);
      const housingDepth = Math.max(0.06, housingFrontZ - housingRearZ);
      const housingCenterZ = (housingFrontZ + housingRearZ) / 2;

      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          {showInternals && (
            <group>
              {/* Main CNC stainless-steel EMI camera sensor shield cage */}
              <CadBox
                args={[pw, ph, housingDepth]}
                position={[periBarrelOffsetX, 0, housingCenterZ]}
                showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
                edgeColor={currentEdgeColor}
              >
                <meshStandardMaterial
                  color={
                    active
                      ? '#2dd4bf'
                      : isCad
                        ? isDark
                          ? '#134e4a'
                          : '#ccfbf1'
                        : '#1d2430'
                  }
                  roughness={isCad ? 0.72 : 0.34}
                  metalness={isCad ? 0.15 : 0.76}
                />
              </CadBox>

              {/* Brushed stainless-steel EMI top frame trim + corner laser-weld tabs (front +Z & rear -Z) */}
              <mesh position={[periBarrelOffsetX, 0, housingFrontZ + 0.008]}>
                <boxGeometry args={[pw * 0.94, ph * 0.94, 0.014]} />
                <meshStandardMaterial color="#8c98a9" metalness={0.88} roughness={0.24} />
              </mesh>
              {/* Recessed dark CMOS sensor PCB substrate on front (+Z) face */}
              <mesh position={[periBarrelOffsetX, 0, housingFrontZ + 0.017]}>
                <boxGeometry args={[pw * 0.78, ph * 0.78, 0.008]} />
                <meshStandardMaterial color="#0f2922" metalness={0.35} roughness={0.44} />
              </mesh>
              {/* Central gold/copper CMOS sensor die thermal pad & micro-capacitors on front (+Z) */}
              <mesh position={[periBarrelOffsetX, 0, housingFrontZ + 0.023]}>
                <boxGeometry args={[pw * 0.44, ph * 0.44, 0.008]} />
                <meshStandardMaterial color="#c48a3a" metalness={0.86} roughness={0.24} />
              </mesh>
              {[-0.28, 0, 0.28].map((frac, idx) => (
                <mesh
                  key={`cam-smd-${idx}`}
                  position={[periBarrelOffsetX + pw * frac, ph * 0.34, housingFrontZ + 0.023]}
                >
                  <boxGeometry args={[0.055, 0.032, 0.01]} />
                  <meshStandardMaterial color="#e5c158" metalness={0.92} roughness={0.2} />
                </mesh>
              ))}

              {/* Circular VCM / OIS voice-coil copper actuator ring (visible on exploded rear & front cutaway!) */}
              <mesh position={[0, 0, housingFrontZ + 0.025]}>
                <torusGeometry args={[Math.min(pw, ph) * 0.31, 0.024, 10, 32]} />
                <meshStandardMaterial color="#b45309" metalness={0.86} roughness={0.26} />
              </mesh>
              {explode > 0.02 && (
                <group position={[0, 0, housingRearZ - 0.010]}>
                  <mesh>
                    <boxGeometry args={[Math.min(pw * 0.86, lensDiam * 1.12), ph * 0.84, 0.016]} />
                    <meshStandardMaterial color="#64748b" metalness={0.86} roughness={0.24} />
                  </mesh>
                  <mesh position={[0, 0, -0.01]}>
                    <torusGeometry args={[Math.min(pw, ph) * 0.32, 0.022, 10, 32]} />
                    <meshStandardMaterial color="#c26825" metalness={0.88} roughness={0.24} />
                  </mesh>
                </group>
              )}

              {/* Folded Periscope optical tunnel housing + 45° silvered mirror prism assembly */}
              {isPeri && (
                <group position={[periBarrelOffsetX * 1.12, 0, housingCenterZ]}>
                  <mesh position={[0, 0, 0.01]}>
                    <boxGeometry args={[pw * 0.56, ph * 0.72, housingDepth * 0.74]} />
                    <meshStandardMaterial color="#2c394d" metalness={0.82} roughness={0.26} />
                  </mesh>
                  {/* Angled prism rail accent */}
                  <mesh position={[0, 0, housingDepth * 0.38]}>
                    <boxGeometry args={[pw * 0.42, ph * 0.22, 0.018]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.92} roughness={0.18} />
                  </mesh>
                </group>
              )}

              {/* Routed polyimide FPC flex ribbon tail + gold B2B board-to-board plug connector */}
              <mesh position={[periBarrelOffsetX, -ph / 2 - 0.085, housingCenterZ + housingDepth * 0.12]}>
                <boxGeometry args={[Math.min(pw * 0.38, 0.44), 0.18, 0.018]} />
                <meshStandardMaterial color="#27211d" metalness={0.32} roughness={0.42} />
              </mesh>
              <mesh position={[periBarrelOffsetX, -ph / 2 - 0.16, housingCenterZ + housingDepth * 0.12]}>
                <boxGeometry args={[Math.min(pw * 0.42, 0.48), 0.08, 0.032]} />
                <meshStandardMaterial color="#d4af37" metalness={0.92} roughness={0.2} />
              </mesh>
            </group>
          )}

          <PrecisionCameraLens
            lensR={lensR}
            outerRingR={outerRingR}
            turretHeight={turretHeight}
            localBaseZ={localBaseZ}
            isMain={isMain}
            isPeriscope={isPeri}
            flushGlassMode={isAllGlassFlush && explode <= 0.02}
            isCad={isCad}
            isDark={isDark}
            frameColor={frameColor}
            edgeColor={currentEdgeColor}
          />
        </group>
      );
    }

    // 7. WIRELESS CHARGING COPPER LITZ COIL & MAGSAFE N52 MAGNET ARRAY
    if (part.shape === 'coil') {
      const radius = pw / 2;
      const hasCoil = wirelessOpt.watts > 0;
      const hasMagnets = config.hasMagSafe;
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          {hasCoil && (
            <mesh position={[0, 0, 0.018]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[radius * 1.02, 48]} />
              <meshStandardMaterial
                color="#1c2026"
                roughness={0.65}
                metalness={0.25}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
          {hasCoil &&
            [0.56, 0.66, 0.76, 0.86, 0.96].map((ratio, idx) => (
              <mesh key={idx}>
                <torusGeometry args={[radius * ratio, 0.034, 10, 52]} />
                <meshStandardMaterial
                  color={active ? '#fb923c' : '#c76d2c'}
                  metalness={isCad ? 0.38 : 0.9}
                  roughness={isCad ? 0.52 : 0.22}
                />
              </mesh>
            ))}
          {hasMagnets && (
            <>
              <mesh position={[0, 0, -0.02]}>
                <torusGeometry args={[radius * 1.09, 0.068, 10, 52]} />
                <meshStandardMaterial
                  color={active ? '#38bdf8' : isCad ? '#475569' : '#64748b'}
                  metalness={0.82}
                  roughness={0.28}
                />
              </mesh>
              <CadBox
                args={[0.16, 0.54, 0.062]}
                position={[0, -radius * 1.32, -0.02]}
                showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
                edgeColor={currentEdgeColor}
              >
                <meshStandardMaterial
                  color={active ? '#38bdf8' : '#64748b'}
                  metalness={0.82}
                  roughness={0.28}
                />
              </CadBox>
            </>
          )}
        </group>
      );
    }

    // 8. 3.5MM HI-FI AUDIO JACK BARREL
    if (part.shape === 'cylinder-y') {
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadBox args={[pw, ph, pd]} showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity} edgeColor={currentEdgeColor}>
            <meshStandardMaterial
              color={active ? '#fb7185' : isCad ? '#ffe4e6' : '#1f2630'}
              roughness={0.45}
              metalness={0.35}
            />
          </CadBox>
          <mesh position={[0, -ph / 2 - 0.06, 0]}>
            <cylinderGeometry args={[0.19, 0.19, 0.15, 24]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0, -ph / 2 - 0.08, 0]}>
            <cylinderGeometry args={[0.145, 0.145, 0.14, 20]} />
            <meshStandardMaterial color="#090d12" roughness={0.3} />
          </mesh>
          {[-0.3, 0, 0.3].map((yf, idx) => (
            <mesh key={idx} position={[pw / 2 + 0.015, ph * yf, 0]}>
              <boxGeometry args={[0.03, 0.12, pd * 0.45]} />
              <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.22} />
            </mesh>
          ))}
        </group>
      );
    }

    // 9. LASER-ETCHED COOLING VAPOR CHAMBER / GRAPHITE SPREADER
    if (part.category === 'cooling') {
      const ghostForFrontCutaway = effectiveHideFront && explode < 0.15;
      return (
        <group key={part.id} {...interactiveProps}>
          <CadRoundedSlab
            w={pw}
            h={ph}
            r={0.18}
            d={pd}
            bevel={0.01}
            position={[px, py, pz]}
            rotation={[0, Math.PI, 0]}
            showEdges={showCadEdges || ghostForFrontCutaway}
            xrayOverlay={isHybridOverlay}
            edgeOpacity={internalEdgeOpacity}
            fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial
              key={ghostForFrontCutaway ? 'vc-ghost' : 'vc-mapped'}
              map={ghostForFrontCutaway ? null : vcTexture}
              color={
                active
                  ? '#fde68a'
                  : ghostForFrontCutaway
                    ? config.coolingId === 'graphite'
                      ? '#475569'
                      : '#d97706'
                    : '#ffffff'
              }
              metalness={config.coolingId === 'graphite' ? 0.22 : isCad ? 0.38 : 0.84}
              roughness={isCad ? 0.52 : 0.28}
              transparent={isCad || ghostForFrontCutaway}
              opacity={ghostForFrontCutaway ? 0.16 : isCad ? 0.86 : 0.96}
              depthWrite={!ghostForFrontCutaway}
            />
          </CadRoundedSlab>
        </group>
      );
    }

    // 10. TAPTIC / LINEAR HAPTIC MOTOR
    if (part.category === 'haptics') {
      const isCoin = config.hapticsId === 'z-axis';
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          {isCoin ? (
            <>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[Math.min(pw, ph) / 2, Math.min(pw, ph) / 2, pd, 32]} />
                <meshStandardMaterial
                  color={active ? selectColor : isCad ? '#f9a8d4' : '#94a3b8'}
                  metalness={isCad ? 0.25 : 0.88}
                  roughness={isCad ? 0.55 : 0.22}
                />
              </mesh>
              <mesh position={[pw * 0.48, 0, 0]}>
                <boxGeometry args={[0.18, 0.22, pd * 0.3]} />
                <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
              </mesh>
            </>
          ) : (
            <>
              <CadRoundedSlab
                w={pw}
                h={ph}
                r={0.08}
                d={pd}
                bevel={0.015}
                showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
                edgeColor={currentEdgeColor}
              >
                <meshStandardMaterial
                  color={active ? selectColor : isCad ? '#f472b6' : '#262d38'}
                  metalness={isCad ? 0.2 : 0.78}
                  roughness={isCad ? 0.6 : 0.28}
                />
              </CadRoundedSlab>
              {[-1, 1].map((zSign) => (
                <group key={`hap-face-${zSign}`}>
                  <mesh position={[0, 0, zSign * (pd / 2 + 0.008)]}>
                    <boxGeometry args={[pw * 0.56, ph * 0.52, 0.014]} />
                    <meshStandardMaterial color="#c76d2c" metalness={0.86} roughness={0.25} />
                  </mesh>
                  <mesh position={[pw * 0.38, 0, zSign * (pd / 2 + 0.01)]}>
                    <boxGeometry args={[0.14, ph * 0.42, 0.016]} />
                    <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
                  </mesh>
                </group>
              ))}
            </>
          )}
        </group>
      );
    }

    // 11. ACOUSTIC SPEAKER CHAMBER
    if (part.category === 'speaker') {
      const ventR = Math.min(pw, ph) * 0.34;
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadRoundedSlab
            w={pw}
            h={ph}
            r={0.09}
            d={pd}
            bevel={0.014}
            showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial
              color={active ? selectColor : isCad ? '#a78bfa' : '#1b2028'}
              roughness={isCad ? 0.68 : 0.48}
              metalness={isCad ? 0.15 : 0.28}
            />
          </CadRoundedSlab>
          {[-1, 1].map((zSign) => (
            <group key={`spk-face-${zSign}`}>
              <mesh
                position={[-pw * 0.14, 0, zSign * (pd / 2 + 0.008)]}
                rotation={[0, zSign === -1 ? Math.PI : 0, 0]}
              >
                <circleGeometry args={[ventR, 24]} />
                <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.42} />
              </mesh>
              <mesh position={[-pw * 0.14, 0, zSign * (pd / 2 + 0.01)]}>
                <torusGeometry args={[ventR, 0.016, 8, 24]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.24} />
              </mesh>
              <mesh position={[pw * 0.28, ph * 0.32, zSign * (pd / 2 + 0.01)]}>
                <boxGeometry args={[0.26, 0.10, 0.02]} />
                <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          ))}
        </group>
      );
    }

    // 12. INTERNAL USB-C RECEPTACLE SHELL & CHARGING DAUGHTERBOARD
    if (part.category === 'usb') {
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadBox
            args={[pw * 1.12, ph * 0.72, pd * 0.42]}
            position={[0, ph * 0.14, pd * 0.15]}
            showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial
              color={active ? selectColor : isCad ? '#64748b' : '#14532d'}
              roughness={0.5}
              metalness={0.25}
            />
          </CadBox>
          <CadRoundedSlab
            w={0.90}
            h={ph * 0.85}
            r={0.08}
            d={Math.min(0.30, pd)}
            bevel={0.012}
            position={[0, -ph * 0.08, 0]}
            showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
          </CadRoundedSlab>
          {[-1, 1].map((zSign) => (
            <mesh key={`usb-pins-${zSign}`} position={[0, ph * 0.38, zSign * pd * 0.22]}>
              <boxGeometry args={[0.66, 0.12, 0.028]} />
              <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      );
    }

    // 13. TOP EARPIECE & FRONT SELFIE MODULE
    if (part.category === 'earpiece') {
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadRoundedSlab
            w={pw}
            h={ph}
            r={0.06}
            d={pd}
            bevel={0.01}
            showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial
              color={active ? selectColor : isCad ? '#818cf8' : '#1e242e'}
              roughness={0.48}
              metalness={0.35}
            />
          </CadRoundedSlab>
          <mesh position={[0, 0, pd / 2 + 0.008]}>
            <boxGeometry args={[pw * 0.74, ph * 0.36, 0.012]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.4} />
          </mesh>
        </group>
      );
    }

    if (part.category === 'camera-selfie') {
      const isPill = config.frontCameraCutout === 'dynamic-pill';
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadRoundedSlab
            w={pw}
            h={ph}
            r={0.06}
            d={pd}
            bevel={0.01}
            showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
            edgeColor={currentEdgeColor}
          >
            <meshStandardMaterial
              color={active ? selectColor : isCad ? '#38bdf8' : '#171c24'}
              roughness={0.38}
              metalness={0.62}
            />
          </CadRoundedSlab>
          {(isPill ? [-pw * 0.26, pw * 0.26] : [0]).map((ox, idx) => (
            <group key={idx} position={[ox, 0, pd / 2 + 0.015]}>
              <mesh>
                <torusGeometry args={[0.14, 0.022, 10, 24]} />
                <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0, 0.006]}>
                <circleGeometry args={[0.125, 24]} />
                <meshPhysicalMaterial
                  color={idx === 0 && isPill ? '#1e1b4b' : '#0b3556'}
                  roughness={0.04}
                  clearcoat={1}
                  iridescence={0.8}
                />
              </mesh>
            </group>
          ))}
        </group>
      );
    }

    // 14. ULTRASONIC FINGERPRINT SENSOR
    if (part.category === 'fingerprint') {
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadBox args={[pw, ph, pd]} showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity} edgeColor={currentEdgeColor}>
            <meshStandardMaterial
              color={active ? selectColor : isCad ? '#22d3ee' : '#0f293a'}
              roughness={0.32}
              metalness={0.55}
            />
          </CadBox>
          <mesh position={[0, 0, pd / 2 + 0.006]}>
            <boxGeometry args={[pw * 0.92, ph * 0.92, 0.008]} />
            <meshStandardMaterial color="#d4af37" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0, pd / 2 + 0.01]}>
            <boxGeometry args={[pw * 0.76, ph * 0.76, 0.008]} />
            <meshStandardMaterial color="#0e7490" metalness={0.45} roughness={0.2} />
          </mesh>
        </group>
      );
    }

    // 15. MICROSD + SIM CARD STAMPED STAINLESS READER CAGE
    if (part.category === 'microsd') {
      return (
        <group key={part.id} position={[px, py, pz]} {...interactiveProps}>
          <CadBox args={[pw, ph, pd]} showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity} edgeColor={currentEdgeColor}>
            <meshStandardMaterial
              color={active ? selectColor : isCad ? '#c084fc' : '#cbd5e1'}
              roughness={isCad ? 0.6 : 0.25}
              metalness={isCad ? 0.2 : 0.88}
            />
          </CadBox>
          {[-1, 1].map((zSign) => (
            <mesh key={`sd-slot-${zSign}`} position={[0, 0, zSign * (pd / 2 + 0.006)]}>
              <boxGeometry args={[pw * 0.62, ph * 0.48, 0.012]} />
              <meshStandardMaterial color="#1e293b" roughness={0.5} />
            </mesh>
          ))}
        </group>
      );
    }

    return (
      <group key={part.id} {...interactiveProps}>
        <CadBox
          args={[pw, ph, pd]}
          position={[px, py, pz]}
          showEdges={showCadEdges} xrayOverlay={isHybridOverlay} edgeOpacity={internalEdgeOpacity} fillOpacity={internalFillOpacity}
          edgeColor={currentEdgeColor}
        >
          <meshStandardMaterial
            color={active ? selectColor : isCad ? part.cadColor : '#334155'}
            roughness={isCad ? 0.72 : 0.4}
            metalness={isCad ? 0.15 : 0.7}
          />
        </CadBox>
      </group>
    );
  };

  return (
    <group>
      {/* REAL PHYSICAL BOUNCE POINT LIGHTS FOR STUDIO REFLECTIVE FLOOR & CHASSIS GLOW */}
      {!isCad && !effectiveHideFront && hasDisplay && (
        <pointLight
          position={[0, -h * 0.16, d / 2 + 2.4 + explode * 4.7]}
          color={screenGlowColor}
          intensity={28}
          distance={32}
          decay={1.4}
        />
      )}
      {!isCad && hasGlyphs && config.glyphStyle !== 'none' && (
        <pointLight
          position={[0, -h * 0.10, -d / 2 - 2.4 - explode * 4.45]}
          color={config.glyphColorHex}
          intensity={36 * config.glyphBrightness}
          distance={32}
          decay={1.4}
        />
      )}

      {/* 1. SOLID MACHINED PERIMETER CHASSIS SIDE RAILS (ALWAYS OPAQUE!) */}
      <mesh geometry={frameGeom} castShadow receiveShadow>
        {isCad ? (
          <meshStandardMaterial
            color={isDark ? '#334155' : '#cbd5e1'}
            roughness={0.68}
            metalness={0.18}
          />
        ) : (
          <meshPhysicalMaterial
            key={`chassis-rail-${frameOpt.id}`}
            color={railSurfaceColor}
            metalness={frameOpt.metalness}
            roughness={frameOpt.roughness}
            bumpMap={!isPolishedSteel && frameOpt.metalness > 0.5 ? brushedRailBump : null}
            bumpScale={isAluminum ? 0.0022 : 0.0065}
            clearcoat={isPolishedSteel ? 0.85 : isAluminum ? 0.34 : 0.1}
            clearcoatRoughness={isPolishedSteel ? 0.06 : isAluminum ? 0.18 : 0.3}
            reflectivity={1.0}
            envMapIntensity={isPolishedSteel ? 1.65 : isAluminum ? 1.32 : 1.08}
          />
        )}
        {showCadEdges && (
          <CadOutline
            geometry={frameGeom}
            color={isHybridOverlay ? (isDark ? '#94a3b8' : '#64748b') : edgeColor}
            threshold={24}
            opacity={isHybridOverlay ? 0.28 : 0.92}
          />
        )}
      </mesh>

      {/* FLUSH 5G ANTENNA DIELECTRIC BANDS ON ALL 4 RAILS */}
      {[-1, 1].map((side) =>
        [-0.37, 0.37].map((yFrac, idx) => (
          <mesh
            key={`ant-side-${side}-${idx}`}
            position={[side * (w / 2 - 0.004), h * yFrac, 0]}
          >
            <boxGeometry args={[0.012, 0.105, d * 0.80]} />
            <meshStandardMaterial color={antennaColor} roughness={0.55} metalness={0.08} />
          </mesh>
        ))
      )}
      {[-0.27, 0.27].map((xFrac, idx) => (
        <mesh key={`ant-top-${idx}`} position={[w * xFrac, h / 2 - 0.004, 0]}>
          <boxGeometry args={[0.105, 0.012, d * 0.80]} />
          <meshStandardMaterial color={antennaColor} roughness={0.55} metalness={0.08} />
        </mesh>
      ))}
      <mesh position={[w * 0.27, -h / 2 + 0.004, 0]}>
        <boxGeometry args={[0.105, 0.012, d * 0.80]} />
        <meshStandardMaterial color={antennaColor} roughness={0.55} metalness={0.08} />
      </mesh>

      {/* TOP RAIL SECONDARY NOISE-CANCELLING MIC PINHOLE */}
      <group position={[-w * 0.19, h / 2 + 0.002, 0]}>
        <mesh>
          <cylinderGeometry args={[0.044, 0.044, 0.016, 16]} />
          <meshStandardMaterial color="#090c11" roughness={0.35} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <torusGeometry args={[0.048, 0.009, 8, 18]} />
          <meshStandardMaterial color={usbcCollarColor} metalness={0.82} roughness={0.28} />
        </mesh>
      </group>

      {/* PRECISION-MACHINED SIDE BUTTONS ON +X RAIL */}
      <group position={[w / 2, h * 0.075, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={powerSlotGeom} position={[0, 0, -0.004]}>
          <meshStandardMaterial color="#0c1016" roughness={0.75} metalness={0.15} />
        </mesh>
        <mesh geometry={powerBtnGeom} position={[0, 0, 0.034]} castShadow={!isCad}>
          <meshPhysicalMaterial {...btnMatProps} />
          {showCadEdges && <CadOutline geometry={powerBtnGeom} color={edgeColor} threshold={22} />}
        </mesh>
      </group>

      <group position={[w / 2, h * 0.21, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={volSlotGeom} position={[0, 0, -0.004]}>
          <meshStandardMaterial color="#0c1016" roughness={0.75} metalness={0.15} />
        </mesh>
        <mesh geometry={volBtnGeom} position={[0, 0, 0.034]} castShadow={!isCad}>
          <meshPhysicalMaterial {...btnMatProps} />
          {showCadEdges && <CadOutline geometry={volBtnGeom} color={edgeColor} threshold={22} />}
        </mesh>
      </group>

      <group position={[w / 2, h * 0.295, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={volSlotGeom} position={[0, 0, -0.004]}>
          <meshStandardMaterial color="#0c1016" roughness={0.75} metalness={0.15} />
        </mesh>
        <mesh geometry={volBtnGeom} position={[0, 0, 0.034]} castShadow={!isCad}>
          <meshPhysicalMaterial {...btnMatProps} />
          {showCadEdges && <CadOutline geometry={volBtnGeom} color={edgeColor} threshold={22} />}
        </mesh>
      </group>

      {/* OPPOSITE RAIL (-X): ACTION BUTTON + ENGRAVED SIM TRAY PILL OUTLINE & EJECT PINHOLE */}
      <group position={[-w / 2, actionBtnY, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh geometry={actionSlotGeom} position={[0, 0, -0.004]}>
          <meshStandardMaterial color="#0c1016" roughness={0.75} metalness={0.15} />
        </mesh>
        <mesh geometry={actionBtnGeom} position={[0, 0, 0.032]} castShadow={!isCad}>
          <meshPhysicalMaterial {...btnMatProps} />
          {showCadEdges && <CadOutline geometry={actionBtnGeom} color={edgeColor} threshold={22} />}
        </mesh>
      </group>

      <group position={[-w / 2, simTrayY, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh geometry={simTrayRingGeom} position={[0, 0, 0.002]}>
          <meshStandardMaterial color={simGrooveColor} roughness={0.62} metalness={0.3} />
        </mesh>
        <mesh position={[0, -simTrayH * 0.34, 0.005]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.018, 16]} />
          <meshStandardMaterial color="#06080c" roughness={0.4} />
        </mesh>
      </group>

      {/* BOTTOM RAIL DETAIL: ROUNDED PILL USB-C + TONGUE + FLANK SCREWS + SPEAKER HOLES + MIC + 3.5MM JACK */}
      <group position={[0, -h / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={usbcBezelGeom} position={[0, 0, 0.002]}>
          <meshStandardMaterial
            color={usbcCollarColor}
            metalness={isCad ? 0.3 : 0.9}
            roughness={isCad ? 0.55 : 0.22}
          />
        </mesh>
        <mesh geometry={usbcCavityGeom} position={[0, 0, 0.001]}>
          <meshStandardMaterial color="#05070a" roughness={0.5} metalness={0.15} />
        </mesh>
        <mesh geometry={usbcTongueGeom} position={[0, 0, 0.011]}>
          <meshStandardMaterial color="#475569" metalness={0.76} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.0185]}>
          <boxGeometry args={[0.50, 0.024, 0.004]} />
          <meshStandardMaterial color="#d4af37" metalness={0.92} roughness={0.2} />
        </mesh>
      </group>

      {[-0.66, 0.66].map((sx, idx) => (
        <group key={`screw-${idx}`} position={[sx, -h / 2 - 0.002, 0]}>
          <mesh>
            <cylinderGeometry args={[0.054, 0.054, 0.014, 16]} />
            <meshStandardMaterial color={usbcCollarColor} metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.005, 0]}>
            <cylinderGeometry args={[0.023, 0.023, 0.01, 6]} />
            <meshStandardMaterial color="#0c1016" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {speakerHoleXs.map((sx, idx) => (
        <group key={`spk-${idx}`} position={[sx, -h / 2 - 0.002, 0]}>
          <mesh>
            <cylinderGeometry args={[0.044, 0.044, 0.018, 16]} />
            <meshStandardMaterial color="#06080c" roughness={0.45} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
            <torusGeometry args={[0.048, 0.008, 8, 16]} />
            <meshStandardMaterial color={usbcCollarColor} metalness={0.84} roughness={0.28} />
          </mesh>
        </group>
      ))}

      <group position={[bottomMicX, -h / 2 - 0.002, 0]}>
        <mesh>
          <cylinderGeometry args={[0.042, 0.042, 0.018, 16]} />
          <meshStandardMaterial color="#06080c" roughness={0.45} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
          <torusGeometry args={[0.046, 0.008, 8, 16]} />
          <meshStandardMaterial color={usbcCollarColor} metalness={0.84} roughness={0.28} />
        </mesh>
      </group>

      {config.hasHeadphoneJack && (
        <group position={[jackX, -h / 2 - 0.002, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.008, 0]}>
            <torusGeometry args={[0.175, 0.026, 12, 28]} />
            <meshStandardMaterial
              color={isCad ? '#64748b' : darkenHex(frameColor, 0.85)}
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.155, 0.155, 0.036, 24]} />
            <meshStandardMaterial color="#05070a" roughness={0.35} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
            <torusGeometry args={[0.142, 0.012, 8, 24]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* 2. INTERNAL MIDFRAME STRUCTURAL PLATE (hidden in Front Cutaway & Steps 1–3 Studio open-front so internals shine cleanly!) */}
      {(showInternals || assemblyStage === 0) &&
        !effectiveHideFront &&
        !(isOpenFrontBuild && !isCad && assemblyStage !== 0) && (
        <mesh geometry={midplateGeom} position={[0, 0, midplateZ]}>
          <meshStandardMaterial
            color={
              isCad
                ? isDark
                  ? '#1e293b'
                  : '#cbd5e1'
                : assemblyStage === 0
                  ? darkenHex(frameColor, 0.85)
                  : '#64748b'
            }
            transparent
            opacity={isCad ? 0.18 : assemblyStage === 0 ? 0.42 : 0.22}
            roughness={assemblyStage === 0 ? 0.36 : 0.6}
            metalness={assemblyStage === 0 ? 0.72 : 0.45}
            depthWrite={false}
          />
          {showCadEdges && (
            <CadOutline
              geometry={midplateGeom}
              color={edgeColor}
              threshold={25}
              opacity={0.45}
            />
          )}
        </mesh>
      )}

      {/* 3. ALL PARAMETRIC INTERNAL HARDWARE MODULES & CAMERA OPTICS */}
      {computed.parts.map(renderPart)}

      {/* NOTHING-STYLE SCULPTED INTERNAL SHROUDS, PERIMETER FRIT & MICRO-SCREWS FOR REALISTIC TRANSPARENT BACK */}
      {isTransparentBack && hasCamerasAndRear && (
        <group position={[0, 0, backPanelZ + backPanelDepth / 2 + 0.042]}>
          {/* Opaque ceramic-ink inner perimeter bezel mask hiding frame glue seam (real transparent phone construction!) */}
          <mesh position={[0, h * 0.468, 0.002]}>
            <boxGeometry args={[w * 0.86, 0.24, 0.014]} />
            <meshStandardMaterial color={darkenHex(backColor, 0.42)} roughness={0.62} metalness={0.2} />
          </mesh>
          <mesh position={[0, -h * 0.468, 0.002]}>
            <boxGeometry args={[w * 0.86, 0.24, 0.014]} />
            <meshStandardMaterial color={darkenHex(backColor, 0.42)} roughness={0.62} metalness={0.2} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={`t-rail-frit-${side}`} position={[side * (w * 0.462), 0, 0.002]}>
              <boxGeometry args={[0.20, h * 0.88, 0.014]} />
              <meshStandardMaterial color={darkenHex(backColor, 0.42)} roughness={0.62} metalness={0.2} />
            </mesh>
          ))}

          {/* Sculpted matte architectural lower daughterboard shroud + twin flank trim plates */}
          <mesh position={[0, -h * 0.405, 0.014]}>
            <boxGeometry args={[w * 0.78, 0.72, 0.022]} />
            <meshStandardMaterial
              color={darkenHex(backColor, 0.66)}
              roughness={0.58}
              metalness={0.22}
            />
          </mesh>
          {/* Matte upper right decorative ribbon bridge plate (leaves SoC & coils cleanly visible) */}
          <mesh position={[-w * 0.28, h * 0.28, 0.014]}>
            <boxGeometry args={[w * 0.28, 1.35, 0.02]} />
            <meshStandardMaterial
              color={darkenHex(backColor, 0.72)}
              roughness={0.54}
              metalness={0.24}
            />
          </mesh>
          {/* Side matte structural fastener flanges framing the battery bay */}
          {[-1, 1].map((side) => (
            <mesh key={`t-flange-${side}`} position={[side * (w * 0.405), -h * 0.06, 0.014]}>
              <boxGeometry args={[0.38, h * 0.48, 0.02]} />
              <meshStandardMaterial
                color={darkenHex(backColor, 0.68)}
                roughness={0.6}
                metalness={0.2}
              />
            </mesh>
          ))}

          {/* Perimeter precision silver micro-screw heads visible through smoked rear glass */}
          {transparentScrewCoords.map(([sx, sy], idx) => (
            <group key={`t-screw-${idx}`} position={[sx, sy, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.09, 0.09, 0.022, 18]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0, -0.012]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[0.095, 0.02]} />
                <meshStandardMaterial color="#1e293b" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0, -0.012]} rotation={[0, Math.PI, Math.PI / 2]}>
                <planeGeometry args={[0.095, 0.02]} />
                <meshStandardMaterial color="#1e293b" roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* 4. FRONT JET-BLACK COVER GLASS, LUMINOUS ACTIVE DISPLAY & SUBTLE GRAZING GLAZE (+Z) */}
      {!effectiveHideFront && hasDisplay && (
        <group position={[0, 0, frontGlassZ]}>
          <mesh geometry={frontGlassGeom}>
            {isCad ? (
              <meshStandardMaterial
                color={isDark ? '#0f172a' : '#f8fafc'}
                transparent
                opacity={frontOpacity * 0.38}
                roughness={0.3}
                depthWrite={false}
              />
            ) : (
              <meshPhysicalMaterial
                key={`front-glass-backing-${isFrontBackingTransparent}`}
                color="#020304"
                roughness={0.14}
                metalness={0.04}
                clearcoat={0.32}
                clearcoatRoughness={0.08}
                envMapIntensity={0.28}
                transparent={isFrontBackingTransparent}
                opacity={frontBackingOpacity}
                depthWrite={!isFrontBackingTransparent}
              />
            )}
            {showCadEdges && (
              <CadOutline
                geometry={frontGlassGeom}
                color={isHybridOverlay ? (isDark ? '#94a3b8' : '#64748b') : edgeColor}
                threshold={24}
                opacity={isHybridOverlay ? 0.22 : 0.65}
              />
            )}
          </mesh>

          {!isCad && (
            <mesh
              geometry={earpieceSlitGeom}
              position={[0, earpieceSlitY, frontGlassDepth / 2 + 0.005]}
            >
              <meshStandardMaterial color="#10131a" roughness={0.78} metalness={0.2} />
            </mesh>
          )}

          {!isCad && (
            <mesh
              geometry={screenPlaneGeom}
              position={[0, computed.screenOffsetYMm * MM_SCALE, frontGlassDepth / 2 + 0.006]}
            >
              <meshStandardMaterial
                color="#000000"
                emissive="#ffffff"
                emissiveMap={screenTexture}
                emissiveIntensity={displayPanel.type === 'OLED' ? 1.36 : 1.15}
                roughness={0.18}
                metalness={0}
                transparent={isShellTransparent}
                opacity={frontOpacity}
                toneMapped={false}
              />
            </mesh>
          )}

          {!isCad && !isShellTransparent && (
            <mesh
              geometry={frontGlazeGeom}
              position={[0, 0, frontGlassDepth / 2 + 0.011]}
            >
              <meshPhysicalMaterial
                color="#ffffff"
                transparent
                opacity={0.016}
                roughness={0.04}
                metalness={0.02}
                clearcoat={0.55}
                clearcoatRoughness={0.04}
                envMapIntensity={0.28}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      )}

      {/* 5. REAR BACK PANEL (OPAQUE OR CRYSTAL-CLEAR TRANSPARENT GLASS) + GLYPH LEDS + CAMERA ISLAND (-Z) */}
      {hasCamerasAndRear && (
      <group>
        {/* Illuminated Glyph LED Interface */}
        {hasGlyphs && config.glyphStyle !== 'none' && (
          <GlyphLedInterface
            style={config.glyphStyle}
            colorHex={config.glyphColorHex}
            brightness={config.glyphBrightness}
            w={w}
            h={h}
            z={glyphZ}
            emblemY={emblemY}
            island={island}
            isCad={isCad}
          />
        )}

        <mesh
          geometry={backPanelGeom}
          position={[0, 0, backPanelZ]}
          castShadow={!isBackPanelTransparent && !isTransparentBack}
          receiveShadow
          renderOrder={isTransparentBack || isBackPanelTransparent ? 10 : 0}
        >
          {isCad ? (
            <meshStandardMaterial
              color={isDark ? '#17202e' : '#ffffff'}
              transparent
              opacity={backOpacity * 0.42}
              roughness={0.75}
              depthWrite={false}
            />
          ) : isTransparentBack ? (
            <meshPhysicalMaterial
              key={`back-transparent-${isBackPanelTransparent}`}
              color="#ffffff"
              map={backMaps.map}
              roughness={0.11}
              metalness={0.05}
              clearcoat={1}
              clearcoatRoughness={0.03}
              reflectivity={1}
              envMapIntensity={1.5}
              transparent
              opacity={isBackPanelTransparent ? Math.min(0.36, backOpacity) : 0.36}
              depthWrite={false}
            />
          ) : (
            <meshPhysicalMaterial
              key={`back-${backOpt.textureKind}-${isBackPanelTransparent}`}
              color={backMaps.map ? '#ffffff' : backColor}
              map={backMaps.map}
              bumpMap={backMaps.bumpMap}
              bumpScale={backMaps.bumpScale}
              roughness={backOpt.roughness}
              metalness={backOpt.metalness}
              clearcoat={backOpt.clearcoat}
              transparent={isBackPanelTransparent}
              opacity={backOpacity}
              depthWrite={!isBackPanelTransparent}
            />
          )}
          {showCadEdges && (
            <CadOutline
              geometry={backPanelGeom}
              color={isHybridOverlay ? (isDark ? '#94a3b8' : '#64748b') : edgeColor}
              threshold={24}
              opacity={isHybridOverlay ? 0.22 : 0.65}
            />
          )}
        </mesh>

        {/* Centered Subtle Glossy Pear Logo (iPhone Apple-Logo Scale & Mirror-Etched Sheen!) */}
        {!isCad && !isShellTransparent && !isTransparentBack && (
          <group position={[0, emblemY, backOuterZ - 0.005]} rotation={[0, Math.PI, 0]}>
            <mesh geometry={pearLogoGeoms.body}>
              <meshPhysicalMaterial
                color={emblemColor}
                roughness={0.03}
                metalness={0.58}
                clearcoat={1}
                clearcoatRoughness={0.02}
                reflectivity={1}
                envMapIntensity={1.55}
                transparent
                opacity={0.62}
              />
            </mesh>
            <mesh geometry={pearLogoGeoms.leaf}>
              <meshPhysicalMaterial
                color={emblemColor}
                roughness={0.03}
                metalness={0.58}
                clearcoat={1}
                clearcoatRoughness={0.02}
                reflectivity={1}
                envMapIntensity={1.55}
                transparent
                opacity={0.62}
              />
            </mesh>
          </group>
        )}

        {/* Camera Island Plateau + Precision Machined Metallic Rail/Collar (ALWAYS OPAQUE on Transparent Back!) */}
        {showIslandPlateau && (
          <group position={[island.x * MM_SCALE, island.y * MM_SCALE, islandZ]}>
            {isAllGlassFlush ? (
              <group>
                {/* 1. CNC-Machined Metallic Outer Rail matching the phone's side rail material! */}
                <mesh
                  geometry={islandMetalRimGeom}
                  castShadow={!isShellTransparent}
                  receiveShadow
                >
                  <meshPhysicalMaterial
                    key={`island-metal-rail-${frameOpt.id}-${isShellTransparent}`}
                    color={railSurfaceColor}
                    metalness={frameOpt.metalness}
                    roughness={isPolishedSteel ? 0.04 : Math.max(0.14, frameOpt.roughness - 0.03)}
                    bumpMap={!isPolishedSteel && frameOpt.metalness > 0.5 ? brushedRailBump : null}
                    bumpScale={0.0045}
                    clearcoat={isPolishedSteel ? 1.0 : 0.28}
                    clearcoatRoughness={isPolishedSteel ? 0.02 : 0.2}
                    reflectivity={1.0}
                    envMapIntensity={isPolishedSteel ? 1.9 : 1.25}
                    transparent={isShellTransparent}
                    opacity={backOpacity}
                    depthWrite={!isShellTransparent}
                  />
                </mesh>

                {/* 2. Recessed Deep Light-Trapping Optical Chamber Backing inside the metal rail */}
                <mesh
                  geometry={islandGlassBackingGeom}
                  position={[0, 0, allGlassRecess / 2]}
                  receiveShadow
                >
                  <meshStandardMaterial
                    color="#020306"
                    roughness={0.54}
                    metalness={0.14}
                    transparent={isShellTransparent}
                    opacity={backOpacity}
                    depthWrite={!isShellTransparent}
                  />
                </mesh>

                {/* 3. Unified Photorealistic Flush 2.5D Optical Cover Glass over lenses, sensors & rear screen */}
                {!isShellTransparent && (
                  <>
                    <mesh
                      geometry={islandGlassPaneGeom}
                      position={[0, 0, -islandDepth / 2 + 0.002]}
                      rotation={[0, Math.PI, 0]}
                      renderOrder={14}
                    >
                      <meshPhysicalMaterial
                        color="#070c16"
                        transparent
                        opacity={0.14}
                        roughness={0.025}
                        metalness={0.08}
                        clearcoat={1}
                        clearcoatRoughness={0.02}
                        reflectivity={1}
                        envMapIntensity={1.15}
                        iridescence={0.26}
                        iridescenceIOR={1.5}
                        depthWrite={false}
                      />
                    </mesh>
                    {/* Crisp diagonal studio softbox specular reflection & 2.5D edge catchlight */}
                    <mesh
                      geometry={islandGlassPaneGeom}
                      position={[0, 0, -islandDepth / 2 + 0.0005]}
                      rotation={[0, Math.PI, 0]}
                      renderOrder={15}
                    >
                      <meshBasicMaterial
                        map={opticalGlassSheenTexture}
                        transparent
                        opacity={isDark ? 0.50 : 0.38}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                      />
                    </mesh>
                  </>
                )}
              </group>
            ) : (
              <mesh geometry={islandGeom} castShadow={!isShellTransparent} receiveShadow>
                {isCad ? (
                  <meshStandardMaterial
                    color={isDark ? '#1e293b' : '#e2e8f0'}
                    transparent
                    opacity={backOpacity * 0.45}
                    roughness={0.7}
                    depthWrite={false}
                  />
                ) : config.cameraIslandFinish === 'match-rail' ? (
                  <meshPhysicalMaterial
                    key={`island-match-rail-${frameOpt.id}-${isShellTransparent}`}
                    color={railSurfaceColor}
                    metalness={frameOpt.metalness}
                    roughness={frameOpt.roughness}
                    bumpMap={!isPolishedSteel && frameOpt.metalness > 0.5 ? brushedRailBump : null}
                    bumpScale={0.0045}
                    clearcoat={isPolishedSteel ? 1.0 : 0.22}
                    clearcoatRoughness={isPolishedSteel ? 0.02 : 0.28}
                    reflectivity={1.0}
                    envMapIntensity={isPolishedSteel ? 1.9 : 1.15}
                    transparent={isShellTransparent}
                    opacity={backOpacity}
                    depthWrite={!isShellTransparent}
                  />
                ) : (
                  <meshPhysicalMaterial
                    key={`island-match-back-${backOpt.textureKind}-${isTransparentBack}-${isShellTransparent}`}
                    color={
                      isTransparentBack
                        ? darkenHex(backColor, 0.78)
                        : backMaps.map
                          ? '#ffffff'
                          : islandColor
                    }
                    map={!isTransparentBack ? backMaps.map : null}
                    bumpMap={!isTransparentBack ? backMaps.bumpMap : null}
                    bumpScale={!isTransparentBack ? backMaps.bumpScale * 0.85 : 0}
                    roughness={isTransparentBack ? 0.22 : Math.max(0.12, backOpt.roughness - 0.08)}
                    metalness={isTransparentBack ? 0.34 : backOpt.metalness}
                    clearcoat={isTransparentBack ? 0.92 : Math.max(0.45, backOpt.clearcoat)}
                    clearcoatRoughness={0.08}
                    transparent={isShellTransparent}
                    opacity={backOpacity}
                    depthWrite={!isShellTransparent}
                  />
                )}
                {showCadEdges && (
                  <CadOutline
                    geometry={islandGeom}
                    color={isHybridOverlay ? (isDark ? '#2dd4bf' : '#0d9488') : edgeColor}
                    threshold={24}
                    opacity={isHybridOverlay ? 0.38 : 0.75}
                  />
                )}
              </mesh>
            )}

            {!isCad && !isShellTransparent && !isAllGlassFlush && (
              <mesh
                geometry={islandCollarGeom}
                position={[0, 0, islandDepth / 2 - Math.min(0.020, islandDepth * 0.28)]}
              >
                <meshStandardMaterial
                  color={
                    config.cameraIslandFinish === 'match-rail'
                      ? darkenHex(frameColor, 0.82)
                      : frameColor
                  }
                  metalness={Math.min(0.95, frameOpt.metalness + 0.06)}
                  roughness={Math.max(0.16, frameOpt.roughness - 0.08)}
                />
              </mesh>
            )}

            {isCircular && !isCad && !isAllGlassFlush && (
              <mesh position={[0, 0, -islandDepth / 2 + 0.016]}>
                <torusGeometry args={[(island.w * MM_SCALE) / 2 - 0.014, 0.04, 14, 56]} />
                <meshStandardMaterial
                  color={frameColor}
                  metalness={0.92}
                  roughness={0.2}
                />
              </mesh>
            )}

            {/* BEZEL-LESS XIAOMI 17 PRO-STYLE BRIGHT SECONDARY REAR AMOLED DISPLAY */}
            {isRearScreen && rsBox && rearScreenPlaneGeom && (
              <group
                position={[
                  (rsBox.x - island.x) * MM_SCALE,
                  (rsBox.y - island.y) * MM_SCALE,
                  isAllGlassFlush ? -islandDepth / 2 + allGlassRecess - 0.006 : -islandDepth / 2 - 0.005,
                ]}
              >
                {isCad ? (
                  <mesh
                    geometry={rearScreenPlaneGeom}
                    position={[0, 0, 0]}
                    rotation={[0, Math.PI, 0]}
                  >
                    <meshStandardMaterial
                      color={isDark ? '#0ea5e9' : '#3b82f6'}
                      transparent
                      opacity={0.34}
                      roughness={0.35}
                    />
                    <CadOutline
                      geometry={rearScreenPlaneGeom}
                      color={selectColor}
                      threshold={18}
                      opacity={0.85}
                    />
                  </mesh>
                ) : (
                  rearScreenTexture && (
                    <>
                      <mesh
                        geometry={rearScreenPlaneGeom}
                        position={[0, 0, 0]}
                        rotation={[0, Math.PI, 0]}
                      >
                        <meshStandardMaterial
                          color="#000000"
                          emissive="#ffffff"
                          emissiveMap={rearScreenTexture}
                          emissiveIntensity={isAllGlassFlush ? 1.50 : 1.42}
                          roughness={0.14}
                          metalness={0}
                          transparent={isShellTransparent}
                          opacity={backOpacity}
                          toneMapped={false}
                        />
                      </mesh>
                      {/* Glossy sapphire laminated glass sheen over Rear AMOLED when not already under All-Glass pane */}
                      {!isShellTransparent && !isAllGlassFlush && (
                        <>
                          <mesh
                            geometry={rearScreenPlaneGeom}
                            position={[0, 0, -0.004]}
                            rotation={[0, Math.PI, 0]}
                            renderOrder={12}
                          >
                            <meshPhysicalMaterial
                              color="#ffffff"
                              transparent
                              opacity={0.03}
                              roughness={0.03}
                              metalness={0.04}
                              clearcoat={0.95}
                              clearcoatRoughness={0.03}
                              envMapIntensity={0.75}
                              depthWrite={false}
                            />
                          </mesh>
                          <mesh
                            geometry={rearScreenPlaneGeom}
                            position={[0, 0, -0.006]}
                            rotation={[0, Math.PI, 0]}
                            renderOrder={13}
                          >
                            <meshBasicMaterial
                              map={opticalGlassSheenTexture}
                              transparent
                              opacity={isDark ? 0.34 : 0.24}
                              blending={THREE.AdditiveBlending}
                              depthWrite={false}
                            />
                          </mesh>
                        </>
                      )}
                    </>
                  )
                )}
              </group>
            )}
          </group>
        )}

        {/* True Tone Adaptive Quad-LED Parabolic Fresnel Flash (stacked strictly outward in -Z so never buried!) */}
        <group position={flashWorldPos}>
          {/* Precision chamfered outer aluminum/titanium micro-bezel */}
          <mesh position={[0, 0, -0.003]}>
            <torusGeometry args={[0.152, 0.016, 12, 36]} />
            <meshStandardMaterial
              color={isCad ? '#64748b' : tintHex(frameColor, '#f8fafc', 0.28)}
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>
          {/* Deep brushed metallic parabolic reflector cavity */}
          <mesh position={[0, 0, -0.002]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.140, 32]} />
            <meshStandardMaterial
              color="#e2e8f0"
              metalness={0.82}
              roughness={0.22}
            />
          </mesh>
          {/* Upper half: Cool-white high-CRI LED phosphor zone */}
          <mesh position={[0, 0.022, -0.004]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.078, 22, 0, Math.PI]} />
            <meshStandardMaterial
              color="#fffef7"
              emissive="#fef9c3"
              emissiveIntensity={0.42}
              roughness={0.18}
            />
          </mesh>
          {/* Lower half: Warm-amber True Tone LED phosphor zone */}
          <mesh position={[0, -0.022, -0.004]} rotation={[0, Math.PI, Math.PI]}>
            <circleGeometry args={[0.078, 22, 0, Math.PI]} />
            <meshStandardMaterial
              color="#fde08c"
              emissive="#f59e0b"
              emissiveIntensity={0.34}
              roughness={0.2}
            />
          </mesh>
          {/* Precision concentric micro-Fresnel diffuser lens ridges */}
          {[0.110, 0.074, 0.038].map((fr, idx) => (
            <mesh key={`fresnel-${idx}`} position={[0, 0, -0.007 - idx * 0.0006]}>
              <torusGeometry args={[fr, 0.0045, 8, 28]} />
              <meshStandardMaterial
                color="#f7eed3"
                roughness={0.22}
                metalness={0.16}
                transparent
                opacity={0.82}
              />
            </mesh>
          ))}
          {/* Crystal-clear glossy sapphire cover glass */}
          {!isCad && (
            <mesh position={[0, 0, -0.011]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.142, 32]} />
              <meshPhysicalMaterial
                color="#fffdf5"
                transparent
                opacity={0.22}
                roughness={0.04}
                clearcoat={0.75}
                clearcoatRoughness={0.03}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>

        {/* OPTIONAL EXTRA SENSOR 1: iPhone-Pro dToF LiDAR Scanner (stacked strictly outward in -Z!) */}
        {lidarWorldPos && (
          <group position={lidarWorldPos}>
            {/* Flush dark-anodized precision CNC outer ring */}
            <mesh position={[0, 0, -0.003]}>
              <torusGeometry args={[0.164, 0.015, 12, 36]} />
              <meshStandardMaterial color="#273040" metalness={0.88} roughness={0.22} />
            </mesh>
            {/* Deep jet-black recessed optical baffle cavity */}
            <mesh position={[0, 0, -0.002]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.154, 32]} />
              <meshStandardMaterial color="#05030a" roughness={0.48} metalness={0.18} />
            </mesh>
            {/* Recessed VCSEL emitter micro-ring & deep violet-ruby central IR pupil */}
            <mesh position={[0, 0, -0.006]}>
              <torusGeometry args={[0.082, 0.010, 8, 28]} />
              <meshStandardMaterial color="#3b1d63" metalness={0.78} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0, -0.007]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.042, 22]} />
              <meshStandardMaterial
                color="#4c1d95"
                emissive="#7e22ce"
                emissiveIntensity={isCad ? 0.2 : 0.45}
                roughness={0.14}
                metalness={0.45}
              />
            </mesh>
            {/* Flush burgundy-tinted IR-pass sapphire cover lens */}
            <mesh position={[0, 0, -0.011]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.155, 32]} />
              <meshPhysicalMaterial
                color="#12061f"
                metalness={0.12}
                roughness={0.03}
                clearcoat={0.65}
                clearcoatRoughness={0.03}
                iridescence={0.9}
                iridescenceIOR={1.5}
                transparent
                opacity={0.42}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}

        {/* OPTIONAL EXTRA SENSOR 2: Multi-Zone Laser Autofocus (pill dual-aperture IR window) */}
        {laserAfWorldPos && (
          <group position={laserAfWorldPos}>
            <mesh geometry={laserAfBezelGeom} position={[0, 0, -0.003]}>
              <meshStandardMaterial color="#283244" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh geometry={laserAfGlassGeom} position={[0, 0, -0.002]}>
              <meshPhysicalMaterial
                color="#14050c"
                metalness={0.18}
                roughness={0.04}
                clearcoat={0.6}
                iridescence={0.65}
              />
            </mesh>
            {/* Twin recessed crimson-IR emitter/receiver optics facing -Z */}
            {[-0.078, 0.078].map((ox, idx) => (
              <group key={`laf-${idx}`} position={[ox, 0, -0.010]}>
                <mesh>
                  <torusGeometry args={[0.043, 0.006, 8, 20]} />
                  <meshStandardMaterial color="#475569" metalness={0.86} roughness={0.22} />
                </mesh>
                <mesh position={[0, 0, -0.002]} rotation={[0, Math.PI, 0]}>
                  <circleGeometry args={[0.036, 18]} />
                  <meshStandardMaterial
                    color="#6b0724"
                    emissive="#be123c"
                    emissiveIntensity={isCad ? 0.25 : 0.6}
                    roughness={0.12}
                    metalness={0.35}
                  />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {/* OPTIONAL EXTRA SENSOR 3: Pixel-Pro Non-Contact IR Temperature Sensor (stacked strictly outward in -Z!) */}
        {tempSensorWorldPos && (
          <group position={tempSensorWorldPos}>
            {/* Machined brushed silver/titanium precision outer bezel */}
            <mesh position={[0, 0, -0.003]}>
              <torusGeometry args={[0.150, 0.021, 12, 36]} />
              <meshStandardMaterial
                color={isCad ? '#94a3b8' : tintHex(frameColor, '#f8fafc', 0.45)}
                metalness={0.94}
                roughness={0.16}
              />
            </mesh>
            {/* Inner dark chamfer seat */}
            <mesh position={[0, 0, -0.004]}>
              <torusGeometry args={[0.128, 0.008, 8, 28]} />
              <meshStandardMaterial color="#1e293b" metalness={0.84} roughness={0.24} />
            </mesh>
            {/* Deep recessed dark-cobalt sensor chamber */}
            <mesh position={[0, 0, -0.002]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.134, 28]} />
              <meshStandardMaterial color="#070d18" roughness={0.38} metalness={0.22} />
            </mesh>
            {/* Recessed 2x2 silicon/gold thermopile micro-die grid */}
            <mesh position={[0, 0, -0.006]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.090, 0.090]} />
              <meshStandardMaterial color="#334155" metalness={0.88} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0, -0.008]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.088, 0.011]} />
              <meshStandardMaterial color="#e5c158" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0, -0.008]} rotation={[0, Math.PI, Math.PI / 2]}>
              <planeGeometry args={[0.088, 0.011]} />
              <meshStandardMaterial color="#e5c158" metalness={0.92} roughness={0.18} />
            </mesh>
            {/* Dark sapphire IR-pass cover lens over the thermopile */}
            {!isCad && (
              <mesh position={[0, 0, -0.011]} rotation={[0, Math.PI, 0]}>
                <circleGeometry args={[0.134, 28]} />
                <meshPhysicalMaterial
                  color="#0a1628"
                  roughness={0.04}
                  metalness={0.12}
                  clearcoat={0.65}
                  clearcoatRoughness={0.03}
                  iridescence={0.5}
                  transparent
                  opacity={0.38}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>
        )}

        {/* Rear Noise-Cancelling Microphone Pinhole */}
        <group position={micWorldPos}>
          <mesh position={[0, 0, -0.003]}>
            <torusGeometry args={[0.040, 0.007, 8, 18]} />
            <meshStandardMaterial
              color={isCad ? '#64748b' : darkenHex(frameColor, 0.78)}
              metalness={0.84}
              roughness={0.26}
            />
          </mesh>
          <mesh position={[0, 0, -0.002]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.034, 16]} />
            <meshStandardMaterial color="#05070a" roughness={0.5} />
          </mesh>
        </group>
      </group>
      )}
    </group>
  );
};
