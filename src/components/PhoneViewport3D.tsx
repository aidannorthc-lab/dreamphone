import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
} from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  AlertTriangle,
  Box,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Eye,
  Layers,
  Moon,
  RotateCw,
  Ruler,
  Sparkles,
  Sun,
  Video,
  X,
} from 'lucide-react';
import { COLORWAYS } from '../data/components';
import { soundEngine } from '../utils/soundEngine';
import {
  CameraPreset,
  ComputedPhone,
  ConfigTab,
  PartCategory,
  PhoneConfig,
  RenderMode,
  StudioLightingPreset,
} from '../types';
import { DimensionAnnotations } from './phone3d/DimensionAnnotations';
import { PhoneAssembly } from './phone3d/PhoneAssembly';

interface PhoneViewport3DProps {
  config: PhoneConfig;
  computed: ComputedPhone;
  renderMode: RenderMode;
  isDark: boolean;
  explode: number;
  xray: number;
  showDimensions: boolean;
  cameraPreset: CameraPreset;
  presetTick: number;
  selectedPartId: string | null;
  hoveredPartId: string | null;
  /** Progressive 3D assembly visibility for Guided Build Mode (null = full phone) */
  assemblyStage?: number | null;
  /** Force smooth showcase turntable rotation (used on Start Screen, Scanner & Reveal) */
  forceAutoRotate?: boolean;
  /** Hide top/bottom HUD chrome (used on Start Screen, Scanner & Reveal) */
  hideHud?: boolean;
  /** Replace bottom dock with compact live telemetry strip during Guided Build steps */
  showGuidedTelemetry?: boolean;
  /** Exposes the high-res PNG exporter to external UI buttons (e.g. Reveal screen) */
  exportTriggerRef?: React.MutableRefObject<(() => void) | null>;
  onExplodeChange: (val: number) => void;
  onToggleExplode: () => void;
  onToggleDark: () => void;
  onXrayChange: (val: number) => void;
  onToggleDimensions: () => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onSelectPart: (id: string | null) => void;
  onHoverPart: (id: string | null) => void;
  onColorwayChange: (id: string) => void;
  onJumpToTab: (tab: ConfigTab) => void;
}

const PRESET_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  'iso-rear': [20.0, 8.8, -28.5],
  'iso-front': [20.0, 8.6, 28.5],
  front: [0, 0.5, 36.0],
  back: [0, 0.5, -36.0],
  side: [-35.0, 2.0, -3.5],
  bottom: [3.6, -18.5, -13.5],
  exploded: [31.5, 10.8, -29.0],
};

const PRESET_TARGETS: Partial<Record<CameraPreset, [number, number, number]>> = {
  bottom: [0, -5.8, 0],
};

const VIEW_PRESET_OPTIONS: {
  id: CameraPreset;
  label: string;
  sub: string;
  shortcut: string;
}[] = [
  { id: 'iso-rear', label: '3/4 Rear', sub: 'Isometric back & cameras', shortcut: '1' },
  { id: 'iso-front', label: '3/4 Front', sub: 'Isometric display & rails', shortcut: '2' },
  { id: 'back', label: 'Rear Straight', sub: 'Flat rear elevation', shortcut: '3' },
  { id: 'front', label: 'Front Straight', sub: 'Flat display elevation', shortcut: '4' },
  { id: 'side', label: 'Side Profile', sub: 'Thickness, buttons & bump', shortcut: '5' },
  { id: 'bottom', label: 'Bottom / USB-C', sub: 'Pill port, grille & 3.5mm', shortcut: '6' },
];

interface StudioStageConfig {
  horizonHex: string;
  floorHex: string;
  fogNear: number;
  fogFar: number;
  exposure: number;
  roughness: number;
  metalness: number;
  mirror: number;
  mixBlur: number;
  mixStrength: number;
  mixContrast: number;
  blur: [number, number];
  shadowOpacity: number;
}

function getStudioStageConfig(
  preset: StudioLightingPreset,
  isDark: boolean
): StudioStageConfig {
  switch (preset) {
    case 'dramatic-rim':
      return {
        horizonHex: '#090e18',
        floorHex: '#3e4c68',
        fogNear: 76,
        fogFar: 140,
        exposure: 1.32,
        roughness: 0.30,
        metalness: 0.14,
        mirror: 0.88,
        mixBlur: 0.88,
        mixStrength: 8.5,
        mixContrast: 1.08,
        blur: [512, 512],
        shadowOpacity: 0.38,
      };
    case 'warm-daylight':
      return {
        horizonHex: isDark ? '#201a14' : '#f5ede2',
        floorHex: isDark ? '#54473a' : '#d7cbbd',
        fogNear: 76,
        fogFar: 142,
        exposure: isDark ? 1.24 : 1.2,
        roughness: isDark ? 0.34 : 0.36,
        metalness: isDark ? 0.12 : 0.1,
        mirror: isDark ? 0.78 : 0.68,
        mixBlur: 0.9,
        mixStrength: isDark ? 5.2 : 1.45,
        mixContrast: 1.04,
        blur: [512, 512],
        shadowOpacity: isDark ? 0.32 : 0.2,
      };
    case 'tech-cool':
      return {
        horizonHex: isDark ? '#0b1829' : '#e0eefc',
        floorHex: isDark ? '#425b7c' : '#b9cfe8',
        fogNear: 76,
        fogFar: 140,
        exposure: isDark ? 1.3 : 1.24,
        roughness: isDark ? 0.30 : 0.32,
        metalness: isDark ? 0.14 : 0.14,
        mirror: isDark ? 0.85 : 0.74,
        mixBlur: 0.88,
        mixStrength: isDark ? 6.8 : 1.55,
        mixContrast: 1.06,
        blur: [512, 512],
        shadowOpacity: isDark ? 0.34 : 0.22,
      };
    case 'clean-studio':
    default:
      return {
        horizonHex: isDark ? '#151e2c' : '#eef2f7',
        floorHex: isDark ? '#4a5a75' : '#cfd8e4',
        fogNear: 76,
        fogFar: 142,
        exposure: isDark ? 1.26 : 1.22,
        roughness: isDark ? 0.32 : 0.34,
        metalness: isDark ? 0.12 : 0.12,
        mirror: isDark ? 0.82 : 0.72,
        mixBlur: 0.9,
        mixStrength: isDark ? 5.8 : 1.5,
        mixContrast: 1.05,
        blur: [512, 512],
        shadowOpacity: isDark ? 0.34 : 0.2,
      };
  }
}

function categoryToTab(cat: PartCategory): ConfigTab {
  switch (cat) {
    case 'frame':
      return 'size';
    case 'display':
    case 'camera-selfie':
    case 'fingerprint':
      return 'display';
    case 'back':
      return 'materials';
    case 'soc':
    case 'pcb':
    case 'cooling':
    case 'flex-cable':
      return 'chipset';
    case 'camera-main':
    case 'camera-uw':
    case 'camera-tele':
    case 'camera-extra':
      return 'cameras';
    case 'battery':
    case 'wireless':
      return 'battery';
    default:
      return 'extras';
  }
}

const CameraRig: React.FC<{
  preset: CameraPreset;
  presetTick: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  cancelAnimRef: React.MutableRefObject<(() => void) | null>;
  onAnimatingChange: (animating: boolean) => void;
}> = ({ preset, presetTick, controlsRef, cancelAnimRef, onAnimatingChange }) => {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(...PRESET_POSITIONS['iso-rear']));
  const originTarget = useRef(new THREE.Vector3(0, 0, 0));
  const animating = useRef(false);

  useEffect(() => {
    cancelAnimRef.current = () => {
      if (animating.current) {
        animating.current = false;
        onAnimatingChange(false);
      }
    };
    return () => {
      cancelAnimRef.current = null;
    };
  }, [cancelAnimRef, onAnimatingChange]);

  useEffect(() => {
    const pos = PRESET_POSITIONS[preset];
    const tgt = PRESET_TARGETS[preset] ?? [0, 0, 0];
    targetPos.current.set(pos[0], pos[1], pos[2]);
    originTarget.current.set(tgt[0], tgt[1], tgt[2]);
    animating.current = true;
    onAnimatingChange(true);
  }, [preset, presetTick, onAnimatingChange]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    const step = 1 - Math.exp(-7 * delta);
    camera.position.lerp(targetPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(originTarget.current, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(targetPos.current) < 0.08) {
      animating.current = false;
      onAnimatingChange(false);
    }
  });

  return null;
};

/**
 * Synchronizes WebGL tone-mapping, Studio infinity-cove background/fog vs CAD transparent canvas,
 * and exposes a synchronous frame-flush helper for crisp PNG snapshot exports.
 */
const RendererBridge: React.FC<{
  isCad: boolean;
  isDark: boolean;
  studioLighting: StudioLightingPreset;
  captureRef: React.MutableRefObject<(() => HTMLCanvasElement | null) | null>;
}> = ({ isCad, isDark, studioLighting, captureRef }) => {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    if (isCad) {
      gl.toneMappingExposure = 1.0;
      gl.setClearAlpha(0);
      scene.background = null;
      scene.fog = null;
    } else {
      const cfg = getStudioStageConfig(studioLighting, isDark);
      gl.toneMappingExposure = cfg.exposure;
      gl.setClearAlpha(1);
      scene.background = new THREE.Color(cfg.horizonHex);
      scene.fog = new THREE.Fog(cfg.horizonHex, cfg.fogNear, cfg.fogFar);
    }
  }, [gl, scene, isCad, isDark, studioLighting]);

  useEffect(() => {
    captureRef.current = () => {
      gl.render(scene, camera);
      return gl.domElement;
    };
    return () => {
      captureRef.current = null;
    };
  }, [gl, scene, camera, captureRef]);

  return null;
};

/**
 * Generates a feather-soft radial-alpha contact shadow texture so the phone is
 * gently grounded on the reflective tabletop with zero opaque square FBO artifacts.
 */
function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, 'rgba(2, 6, 14, 0.85)');
  grad.addColorStop(0.32, 'rgba(2, 6, 14, 0.42)');
  grad.addColorStop(0.68, 'rgba(2, 6, 14, 0.10)');
  grad.addColorStop(1, 'rgba(2, 6, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Luxury product-photography reflective infinity-cove stage + 4 distinct Studio lighting rigs.
 * Bright OLED screens, glowing Glyph LEDs, brushed titanium rails, and glossy lenses cast
 * genuine real-time blurry reflections and colored bounce pools onto the studio floor.
 */
const StudioLightingRig: React.FC<{
  preset: StudioLightingPreset;
  isDark: boolean;
  floorY: number;
  hideFloor?: boolean;
}> = ({ preset, isDark, floorY, hideFloor = false }) => {
  const cfg = getStudioStageConfig(preset, isDark);
  const shadowTex = useMemo(() => createSoftContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      shadowTex.dispose();
    };
  }, [shadowTex]);

  const reflectiveFloor = hideFloor ? null : (
    <>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, floorY, 0]}
        receiveShadow
      >
        <circleGeometry args={[145, 64]} />
        <MeshReflectorMaterial
          key={`reflector-${preset}-${isDark}`}
          blur={cfg.blur}
          resolution={1024}
          mixBlur={cfg.mixBlur}
          mixStrength={cfg.mixStrength}
          mixContrast={cfg.mixContrast}
          roughness={cfg.roughness}
          metalness={cfg.metalness}
          depthScale={0}
          color={cfg.floorHex}
          mirror={cfg.mirror}
        />
      </mesh>
      {/* Whisper-soft radial-alpha contact penumbra directly beneath the phone footprint */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, floorY + 0.014, 0]}
        renderOrder={1}
        raycast={() => null}
      >
        <planeGeometry args={[10.5, 4.8]} />
        <meshBasicMaterial
          map={shadowTex}
          transparent
          opacity={cfg.shadowOpacity}
          depthWrite={false}
        />
      </mesh>
    </>
  );

  if (preset === 'dramatic-rim') {
    return (
      <>
        <ambientLight intensity={0.42} />
        <hemisphereLight args={['#dbeafe', '#1e293b', 0.56]} />
        {/* Sculpted overhead keynote spotlight pooling on the obsidian tabletop */}
        <spotLight
          position={[8, 22, 12]}
          angle={0.58}
          penumbra={0.88}
          intensity={2.45}
          decay={1.1}
          color="#ffffff"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
        />
        {/* Sculpted front-angle key fill so dark phone chassis & transparent internals stay crisp */}
        <directionalLight position={[14, 10, 16]} intensity={1.35} color="#f8fafc" />
        {/* Intense cool-silver edge kicker from rear-left */}
        <directionalLight position={[-16, 12, -16]} intensity={2.45} color="#bae6fd" />
        {/* Crisp opposing warm-white rim kicker */}
        <directionalLight position={[16, 4, -14]} intensity={1.65} color="#fff7ed" />

        <Environment key="studio-env-dramatic-rim" resolution={512} frames={1}>
          {/* Deep obsidian launch stage dome */}
          <mesh scale={44}>
            <sphereGeometry args={[1, 24, 24]} />
            <meshBasicMaterial color="#0c1220" side={THREE.BackSide} />
          </mesh>
          {/* Bright overhead halo strip */}
          <Lightformer
            form="rect"
            intensity={6.5}
            color="#ffffff"
            position={[0, 16, -2]}
            scale={[22, 3.4, 1]}
            target={[0, 0, 0]}
          />
          {/* Intense narrow +X vertical rim-light strip */}
          <Lightformer
            form="rect"
            intensity={8.4}
            color="#ffffff"
            position={[18, 1, -2]}
            scale={[2.6, 28, 1]}
            target={[0, 0, 0]}
          />
          {/* Negative-fill dark flag next to +X rim for crisp titanium specular contrast */}
          <Lightformer
            form="rect"
            intensity={0.8}
            color="#04070d"
            position={[18, 1, 6]}
            scale={[4, 28, 1]}
            target={[0, 0, 0]}
          />
          {/* Intense narrow -X icy-blue vertical rim-light strip */}
          <Lightformer
            form="rect"
            intensity={7.6}
            color="#bae6fd"
            position={[-18, 1, 2]}
            scale={[2.6, 28, 1]}
            target={[0, 0, 0]}
          />
          {/* Rear studio specular sweep across lenses & transparent glass */}
          <Lightformer
            form="rect"
            intensity={6.2}
            color="#e0f2fe"
            position={[-4, 10, -18]}
            scale={[18, 4.2, 1]}
            target={[0, 0, 0]}
          />
          {/* Clean front fill softbox for front glass & bezels */}
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#f8fafc"
            position={[4, 6, 18]}
            scale={[18, 12, 1]}
            target={[0, 0, 0]}
          />
          {/* Floor specular ring for bottom USB-C chamfer */}
          <Lightformer
            form="ring"
            intensity={2.4}
            color="#cbd5e1"
            position={[0, -16, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={16}
          />
        </Environment>

        {reflectiveFloor}
      </>
    );
  }

  if (preset === 'warm-daylight') {
    return (
      <>
        <ambientLight intensity={isDark ? 0.44 : 0.62} />
        <hemisphereLight
          args={[
            isDark ? '#fef3c7' : '#fffaf2',
            isDark ? '#2a2219' : '#e2d7ca',
            isDark ? 0.56 : 0.72,
          ]}
        />
        {/* Golden sunlit architectural key light */}
        <directionalLight
          position={[14, 19, 14]}
          intensity={2.35}
          color="#fff0d4"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-radius={4}
        />
        {/* Soft overhead warm gallery spotlight */}
        <spotLight
          position={[4, 22, 6]}
          angle={0.64}
          penumbra={0.92}
          intensity={1.75}
          decay={1.1}
          color="#fff7ea"
        />
        {/* Balanced cool sky fill from opposite rear */}
        <directionalLight position={[-15, 11, -15]} intensity={1.55} color="#dbeafe" />

        <Environment key={`studio-env-warm-${isDark}`} resolution={512} frames={1}>
          <mesh scale={44}>
            <sphereGeometry args={[1, 24, 24]} />
            <meshBasicMaterial
              color={isDark ? '#322920' : '#f2eae0'}
              side={THREE.BackSide}
            />
          </mesh>
          <Lightformer
            form="rect"
            intensity={4.8}
            color="#fff7e6"
            position={[4, 16, -2]}
            scale={[24, 12, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={5.8}
            color="#fef08a"
            position={[19, 2, -2]}
            scale={[3.8, 26, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={4.0}
            color="#dbeafe"
            position={[-19, 3, 4]}
            scale={[10, 24, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={4.6}
            color="#fff7ed"
            position={[-4, 11, -18]}
            scale={[18, 5.5, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#fffbeb"
            position={[2, 5, 19]}
            scale={[18, 12, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={2.2}
            color="#fde68a"
            position={[0, -15, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={18}
          />
        </Environment>

        {reflectiveFloor}
      </>
    );
  }

  if (preset === 'tech-cool') {
    return (
      <>
        <ambientLight intensity={isDark ? 0.42 : 0.58} />
        <hemisphereLight
          args={[
            isDark ? '#e0f2fe' : '#f0f9ff',
            isDark ? '#0f1f33' : '#d6e3f0',
            isDark ? 0.56 : 0.7,
          ]}
        />
        {/* Crisp cool-white lab key light */}
        <directionalLight
          position={[12, 18, 14]}
          intensity={2.15}
          color="#f0f9ff"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-radius={4}
        />
        <spotLight
          position={[-4, 22, 8]}
          angle={0.6}
          penumbra={0.9}
          intensity={1.85}
          decay={1.1}
          color="#e0f2fe"
        />
        {/* Electric cyan industrial rim directional */}
        <directionalLight position={[-15, 10, -16]} intensity={2.05} color="#7dd3fc" />

        <Environment key={`studio-env-tech-${isDark}`} resolution={512} frames={1}>
          <mesh scale={44}>
            <sphereGeometry args={[1, 24, 24]} />
            <meshBasicMaterial
              color={isDark ? '#12243b' : '#d6e6f7'}
              side={THREE.BackSide}
            />
          </mesh>
          <Lightformer
            form="rect"
            intensity={4.8}
            color="#f0f9ff"
            position={[0, 15, -4]}
            scale={[24, 8.0, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={6.4}
            color="#ffffff"
            position={[19, 1, -2]}
            scale={[3.2, 26, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={6.4}
            color="#7dd3fc"
            position={[-19, 1, 2]}
            scale={[3.2, 26, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={5.4}
            color="#bae6fd"
            position={[-5, 11, -18]}
            scale={[18, 4.5, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#f0f9ff"
            position={[2, 5, 19]}
            scale={[18, 11, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={2.2}
            color="#7dd3fc"
            position={[0, -15, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={18}
          />
        </Environment>

        {reflectiveFloor}
      </>
    );
  }

  // Default: 'clean-studio' — bright flagship gallery infinity-cove with crisp satin reflections
  return (
    <>
      <ambientLight intensity={isDark ? 0.46 : 0.65} />
      <hemisphereLight
        args={[
          isDark ? '#f1f5f9' : '#ffffff',
          isDark ? '#1e293b' : '#d8e0eb',
          isDark ? 0.56 : 0.74,
        ]}
      />
      {/* Bright Neutral-Warm Gallery Key Softbox */}
      <directionalLight
        position={[12, 18, 14]}
        intensity={2.2}
        color="#ffffff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-radius={4}
      />
      {/* Overhead gallery pool spotlight */}
      <spotLight
        position={[0, 22, 6]}
        angle={0.62}
        penumbra={0.92}
        intensity={1.75}
        decay={1.1}
        color="#ffffff"
      />
      {/* Bright Balanced Cool-Neutral Rear Fill */}
      <directionalLight position={[-15, 11, -16]} intensity={1.75} color="#e0f2fe" />

      <Environment key={`studio-env-clean-${isDark}`} resolution={512} frames={1}>
        <mesh scale={44}>
          <sphereGeometry args={[1, 24, 24]} />
          <meshBasicMaterial
            color={isDark ? '#253145' : '#e4eaf2'}
            side={THREE.BackSide}
          />
        </mesh>
        {/* Overhead Flagship Softbox Diffuser */}
        <Lightformer
          form="rect"
          intensity={4.5}
          color="#ffffff"
          position={[0, 15, -4]}
          scale={[26, 10, 1]}
          target={[0, 0, 0]}
        />
        {/* High-Intensity +X Vertical Rim Strip */}
        <Lightformer
          form="rect"
          intensity={5.8}
          color="#ffffff"
          position={[19, 1, -2]}
          scale={[3.4, 26, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#f8fafc"
          position={[22, 3, -9]}
          scale={[14, 22, 1]}
          target={[0, 0, 0]}
        />
        {/* High-Intensity -X Vertical Rim Strip */}
        <Lightformer
          form="rect"
          intensity={5.4}
          color="#e0f2fe"
          position={[-19, 1, 2]}
          scale={[3.4, 26, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#f0f9ff"
          position={[-22, 2, 9]}
          scale={[14, 22, 1]}
          target={[0, 0, 0]}
        />
        {/* Rear-Top Hero Specular Sweep Strip */}
        <Lightformer
          form="rect"
          intensity={5.0}
          color="#ffffff"
          position={[-5, 11, -18]}
          scale={[18, 4.8, 1]}
          target={[0, 0, 0]}
        />
        {/* Bright Soft Front Bounce */}
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#ffffff"
          position={[2, 5, 19]}
          scale={[18, 12, 1]}
          target={[0, 0, 0]}
        />
        {/* Floor Bounce Ring */}
        <Lightformer
          form="ring"
          intensity={2.1}
          color="#f1f5f9"
          position={[0, -15, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={18}
        />
      </Environment>

      {reflectiveFloor}
    </>
  );
};

export const PhoneViewport3D: React.FC<PhoneViewport3DProps> = ({
  config,
  computed,
  renderMode,
  isDark,
  explode,
  xray,
  showDimensions,
  cameraPreset,
  presetTick,
  selectedPartId,
  hoveredPartId,
  assemblyStage = null,
  forceAutoRotate = false,
  hideHud = false,
  showGuidedTelemetry = false,
  exportTriggerRef,
  onExplodeChange,
  onToggleExplode,
  onToggleDark,
  onXrayChange,
  onToggleDimensions,
  onCameraPreset,
  onSelectPart,
  onHoverPart,
  onColorwayChange,
  onJumpToTab,
}) => {
  // Unified Light / Dark studio lighting: Light -> Tech Cool (default), Dark -> Dramatic Rim
  const studioLighting: StudioLightingPreset = isDark ? 'dramatic-rim' : 'tech-cool';
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const cancelAnimRef = useRef<(() => void) | null>(null);
  const captureRef = useRef<(() => HTMLCanvasElement | null) | null>(null);
  const viewMenuRef = useRef<HTMLDivElement | null>(null);

  const [autoRotate, setAutoRotate] = useState(false);
  const [isPresetAnimating, setIsPresetAnimating] = useState(false);
  const [snapshotSaved, setSnapshotSaved] = useState(false);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);

  useEffect(() => {
    if (!isViewMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (viewMenuRef.current && !viewMenuRef.current.contains(e.target as Node)) {
        setIsViewMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsViewMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isViewMenuOpen]);

  const isCad = renderMode === 'cad';
  const isDarkStage = isDark || (!isCad && studioLighting === 'dramatic-rim');
  const stageCfg = getStudioStageConfig(studioLighting, isDark);
  const currentViewOption =
    VIEW_PRESET_OPTIONS.find((v) => v.id === cameraPreset) ?? VIEW_PRESET_OPTIONS[0];

  const inspectedPart =
    computed.parts.find((p) => p.id === selectedPartId) ??
    computed.parts.find((p) => p.id === hoveredPartId) ??
    null;

  const bgClass = isCad ? (isDark ? 'drafting-grid-dark' : 'drafting-grid-light') : '';
  const studioBgStyle: React.CSSProperties | undefined = isCad
    ? undefined
    : { backgroundColor: stageCfg.horizonHex };

  const handleExportSnapshot = useCallback(() => {
    const glCanvas = captureRef.current?.();
    if (!glCanvas) return;

    try {
      const out = document.createElement('canvas');
      out.width = glCanvas.width;
      out.height = glCanvas.height;
      const ctx = out.getContext('2d');
      if (!ctx) return;

      // In CAD mode, paint crisp drafting-paper grid behind transparent WebGL canvas.
      // In Studio mode, glCanvas already contains the opaque infinity-cove stage + reflective floor.
      if (isCad) {
        ctx.fillStyle = isDark ? '#0e1318' : '#f6f5f0';
        ctx.fillRect(0, 0, out.width, out.height);
        const gridStep = Math.max(24, Math.round(out.width / 22));
        ctx.strokeStyle = isDark ? 'rgba(148, 197, 255, 0.08)' : 'rgba(20, 23, 26, 0.06)';
        ctx.lineWidth = 1;
        for (let x = 0; x < out.width; x += gridStep) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, out.height);
          ctx.stroke();
        }
        for (let y = 0; y < out.height; y += gridStep) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(out.width, y);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = stageCfg.horizonHex;
        ctx.fillRect(0, 0, out.width, out.height);
      }

      // Composite rendered WebGL frame
      ctx.drawImage(glCanvas, 0, 0);

      // Subtle bottom-right engineering watermark caption
      const fontSize = Math.max(12, Math.round(out.width * 0.012));
      ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.fillStyle = isDarkStage ? 'rgba(226, 232, 240, 0.62)' : 'rgba(30, 41, 59, 0.56)';
      const modeLabel = isCad ? 'CAD' : isDark ? 'STUDIO · DARK' : 'STUDIO · LIGHT';
      ctx.fillText(
        `PHONECAD ${modeLabel} · ${computed.bodyHeightMm}×${computed.bodyWidthMm}×${computed.bodyThicknessMm} mm · ${computed.totalWeightG}g`,
        out.width - fontSize * 1.4,
        out.height - fontSize * 1.2
      );

      const dataUrl = out.toDataURL('image/png');
      const link = document.createElement('a');
      const modeTag = isCad ? 'cad' : `studio-${studioLighting}`;
      link.download = `phonecad-${modeTag}-${computed.bodyHeightMm.toFixed(0)}x${computed.bodyWidthMm.toFixed(0)}mm.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setSnapshotSaved(true);
      soundEngine.playShutter();
      window.setTimeout(() => setSnapshotSaved(false), 1800);
    } catch {
      // Ignore export errors gracefully
    }
  }, [
    isCad,
    isDark,
    isDarkStage,
    stageCfg.horizonHex,
    studioLighting,
    computed.bodyHeightMm,
    computed.bodyWidthMm,
    computed.bodyThicknessMm,
    computed.totalWeightG,
  ]);

  useEffect(() => {
    if (!exportTriggerRef) return;
    exportTriggerRef.current = handleExportSnapshot;
    return () => {
      exportTriggerRef.current = null;
    };
  }, [exportTriggerRef, handleExportSnapshot]);

  // Seat reflective studio tabletop closely beneath the phone's lower edge so OLED & Glyph reflections shine vividly
  const floorY = 0.75 - computed.bodyHeightMm * 0.05 - 0.42;
  const errorWarnings = computed.warnings.filter((w) => w.severity === 'error');

  return (
    <div
      className={`relative h-full w-full overflow-hidden select-none transition-colors duration-300 ${bgClass}`}
      style={studioBgStyle}
    >
      {/* Subtle CAD Corner Registration Marks */}
      {isCad && !hideHud && (
        <>
          <div className="pointer-events-none absolute top-14 left-3.5 z-10 hidden sm:flex items-center gap-1.5 font-mono-tech text-[10px] tracking-wider text-slate-500/85 dark:text-sky-300/60">
            <Compass className="h-3.5 w-3.5" />
            <span>DWG // SCALE 1:1 MM</span>
          </div>
          {!inspectedPart && (
            <div className="pointer-events-none absolute top-14 right-3.5 z-10 hidden xl:block font-mono-tech text-[10px] text-slate-400 dark:text-slate-500">
              ORBIT · ZOOM · CLICK PART TO INSPECT
            </div>
          )}
        </>
      )}

      {/* TOP-CENTER VIEWPORT TOOLS BAR (COMPACT CAMERA VIEW DROPDOWN + ACTIONS) */}
      {!hideHud && (
      <div
        className={`absolute top-3 left-1/2 z-30 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1 rounded-lg border p-1 shadow-sm backdrop-blur-md ${
          isDarkStage
            ? 'border-slate-700/85 bg-[#111824]/92'
            : 'border-slate-300/80 bg-white/92 dark:border-slate-700/80 dark:bg-[#131a23]/92'
        }`}
      >
        {/* Camera View Dropdown Menu */}
        <div ref={viewMenuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              soundEngine.playDropdown(!isViewMenuOpen);
              setIsViewMenuOpen((o) => !o);
            }}
            aria-expanded={isViewMenuOpen}
            aria-haspopup="listbox"
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 font-mono-tech text-[11px] font-semibold transition ${
              isDarkStage
                ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                : 'bg-[#0f62fe] text-white hover:bg-[#0b53dc] dark:bg-sky-500 dark:text-slate-950'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span>{currentViewOption.label}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                isViewMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isViewMenuOpen && (
            <div
              role="listbox"
              aria-label="Camera View Position"
              className={`absolute top-full left-0 z-40 mt-1.5 w-56 rounded-xl border p-1.5 shadow-xl backdrop-blur-md ${
                isDarkStage
                  ? 'border-slate-700 bg-[#111824]/96 text-slate-100'
                  : 'border-slate-200 bg-white/96 text-slate-900 dark:border-slate-700 dark:bg-[#111824]/96 dark:text-slate-100'
              }`}
            >
              <div className="px-2 py-1 font-mono-tech text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                Camera View Position
              </div>
              {VIEW_PRESET_OPTIONS.map((opt) => {
                const active = cameraPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      soundEngine.playModeSwitch();
                      onCameraPreset(opt.id);
                      setIsViewMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition ${
                      active
                        ? isDarkStage
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-[#0f62fe]/10 text-[#0f62fe] dark:bg-sky-500/20 dark:text-sky-300'
                        : isDarkStage
                          ? 'hover:bg-slate-800/90'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-tight">{opt.label}</div>
                      <div className="font-mono-tech text-[10px] text-slate-400">{opt.sub}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <kbd
                        className={`rounded border px-1 py-0.2 font-mono-tech text-[9px] ${
                          isDarkStage
                            ? 'border-slate-700 bg-slate-800 text-slate-400'
                            : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      >
                        {opt.shortcut}
                      </kbd>
                      {active && <Check className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div
          className={`mx-0.5 h-4 w-px shrink-0 ${
            isDarkStage ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-700'
          }`}
        />

        {/* Standalone Explode Toggle */}
        <button
          onClick={() => {
            soundEngine.playToggle(explode < 0.05);
            onToggleExplode();
          }}
          title={
            explode > 0.05
              ? 'Collapse Exploded Layers (E)'
              : 'Explode Internal Hardware Layers (E)'
          }
          aria-pressed={explode > 0.05}
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 font-mono-tech text-[11px] font-medium transition ${
            explode > 0.05
              ? isDarkStage
                ? 'bg-sky-500 text-slate-950 shadow-2xs'
                : 'bg-[#0f62fe] text-white shadow-2xs dark:bg-sky-500 dark:text-slate-950'
              : isDarkStage
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Explode</span>
        </button>

        {/* Light / Dark Studio Theme Toggle (Right next to Explode!) */}
        <button
          onClick={onToggleDark}
          title={
            isDark
              ? 'Switch to Light Theme (Tech Cool Studio)'
              : 'Switch to Dark Theme (Dramatic Rim Studio)'
          }
          aria-pressed={isDark}
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 font-mono-tech text-[11px] font-medium transition ${
            isDark
              ? 'bg-amber-400/15 text-amber-300 hover:bg-amber-400/25'
              : isDarkStage
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{isDark ? 'Dark' : 'Light'}</span>
        </button>

        {/* Dimensions Toggle */}
        <button
          onClick={() => {
            soundEngine.playToggle(!showDimensions);
            onToggleDimensions();
          }}
          title="Toggle 3D Millimeter Dimensions"
          aria-pressed={showDimensions}
          className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-mono-tech text-[11px] font-medium transition ${
            showDimensions
              ? isDarkStage
                ? 'bg-sky-400/20 text-sky-300'
                : 'bg-slate-900 text-white dark:bg-sky-400/20 dark:text-sky-300'
              : isDarkStage
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Ruler className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Dims</span>
        </button>

        {/* Turntable Auto-Rotate Toggle */}
        <button
          onClick={() => {
            soundEngine.playToggle(!autoRotate);
            setAutoRotate((v) => !v);
          }}
          title={autoRotate ? 'Stop Turntable Auto-Rotate' : 'Start Turntable Auto-Rotate'}
          aria-pressed={autoRotate}
          className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-mono-tech text-[11px] font-medium transition ${
            autoRotate
              ? isDarkStage
                ? 'bg-sky-500 text-slate-950'
                : 'bg-[#0f62fe] text-white dark:bg-sky-500 dark:text-slate-950'
              : isDarkStage
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <RotateCw
            className={`h-3.5 w-3.5 ${autoRotate ? 'animate-[spin_5s_linear_infinite]' : ''}`}
          />
          <span className="hidden md:inline">Turntable</span>
        </button>

        {/* Export Snapshot PNG Button */}
        <button
          onClick={handleExportSnapshot}
          title="Export High-Res PNG Snapshot"
          className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-mono-tech text-[11px] font-medium transition ${
            snapshotSaved
              ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
              : isDarkStage
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          {snapshotSaved ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Camera className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">{snapshotSaved ? 'Saved' : 'PNG'}</span>
        </button>
      </div>
      )}

      {/* FLOATING PART INSPECTOR CALLOUT (WHEN HOVERED / CLICKED) */}
      {!hideHud && inspectedPart && (
        <div className="absolute top-15 right-3.5 z-30 w-64 rounded-xl border border-slate-300/90 bg-white/96 p-3 shadow-lg backdrop-blur-md dark:border-sky-500/35 dark:bg-[#111822]/96">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-xs"
                style={{ backgroundColor: inspectedPart.cadColor }}
              />
              <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-sky-300/80">
                {inspectedPart.category.replace('-', ' ')}
              </span>
            </div>
            {selectedPartId && (
              <button
                onClick={() => onSelectPart(null)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
            {inspectedPart.label}
          </div>
          <div className="mt-0.5 font-mono-tech text-[11px] text-slate-500 dark:text-slate-400">
            {inspectedPart.specText}
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-slate-200/80 pt-2 font-mono-tech text-[11px] dark:border-slate-700/70">
            <div>
              <div className="text-[9px] uppercase text-slate-400">Size (mm)</div>
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                {inspectedPart.box.w.toFixed(0)}×{inspectedPart.box.h.toFixed(0)}×
                {inspectedPart.box.d.toFixed(1)}
              </div>
            </div>
            <div>
              <div className="text-[9px] uppercase text-slate-400">BOM</div>
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                ${inspectedPart.bomCost}
              </div>
            </div>
            <div>
              <div className="text-[9px] uppercase text-slate-400">Mass</div>
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                {inspectedPart.weightG}g
              </div>
            </div>
          </div>
          {selectedPartId && (
            <button
              onClick={() => onJumpToTab(categoryToTab(inspectedPart.category))}
              className="mt-2.5 w-full rounded-md bg-slate-900 py-1.5 text-center font-mono-tech text-[11px] font-medium text-white transition hover:bg-[#0f62fe] dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30"
            >
              Configure Component →
            </button>
          )}
        </div>
      )}

      {/* THREE.JS INTERACTIVE CANVAS */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: PRESET_POSITIONS['iso-rear'], fov: 34, near: 0.5, far: 250 }}
        gl={{
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
        onPointerMissed={() => onSelectPart(null)}
      >
        <RendererBridge
          isCad={isCad}
          isDark={isDark}
          studioLighting={studioLighting}
          captureRef={captureRef}
        />
        <CameraRig
          preset={cameraPreset}
          presetTick={presetTick}
          controlsRef={controlsRef}
          cancelAnimRef={cancelAnimRef}
          onAnimatingChange={setIsPresetAnimating}
        />

        {/* Lighting setup: Technical 3-point + metal fill in CAD; Reflective Infinity-Cove Stage in Studio */}
        {isCad ? (
          <>
            <ambientLight intensity={isDark ? 1.05 : 1.35} />
            <hemisphereLight
              args={[isDark ? '#bae6fd' : '#ffffff', isDark ? '#0f172a' : '#cbd5e1', 0.42]}
            />
            <directionalLight position={[14, 18, 12]} intensity={0.95} />
            <directionalLight position={[-12, -10, -14]} intensity={0.58} color="#dbeafe" />
            <Environment key={`cad-env-${isDark}`} resolution={256} frames={1}>
              <Lightformer
                form="rect"
                intensity={1.15}
                position={[0, 14, 8]}
                scale={[20, 12, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.0}
                position={[16, 4, -8]}
                scale={[8, 18, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={0.9}
                position={[-16, -2, 6]}
                scale={[8, 18, 1]}
                target={[0, 0, 0]}
              />
            </Environment>
          </>
        ) : (
          <StudioLightingRig
            preset={studioLighting}
            isDark={isDark}
            floorY={floorY}
            hideFloor={cameraPreset === 'bottom'}
          />
        )}

        <group position={[0, 0.75, 0]}>
          <PhoneAssembly
            config={config}
            computed={computed}
            renderMode={renderMode}
            isDark={isDark}
            explode={explode}
            xray={xray}
            assemblyStage={assemblyStage}
            selectedPartId={selectedPartId}
            hoveredPartId={hoveredPartId}
            onSelectPart={onSelectPart}
            onHoverPart={onHoverPart}
          />

          <DimensionAnnotations
            computed={computed}
            isDark={isDark}
            explode={explode}
            visible={showDimensions}
          />
        </group>

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.08}
          minDistance={12}
          maxDistance={66}
          maxPolarAngle={
            isCad || cameraPreset === 'bottom' ? Math.PI * 0.92 : Math.PI * 0.57
          }
          rotateSpeed={0.75}
          autoRotate={(forceAutoRotate || autoRotate) && !isPresetAnimating}
          autoRotateSpeed={forceAutoRotate ? 1.15 : 1.65}
          onStart={() => cancelAnimRef.current?.()}
        />
      </Canvas>

      {/* BOTTOM FLOATING STACK: GUIDED LIVE TELEMETRY PILL OR SANDBOX CONTROL DOCK */}
      {!hideHud && showGuidedTelemetry && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-col items-center gap-1.5">
          {errorWarnings.length > 0 && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-rose-400/55 bg-rose-600/95 px-3.5 py-1 text-[11px] font-semibold text-white shadow-lg backdrop-blur-md">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorWarnings[0].title}: {errorWarnings[0].detail}</span>
            </div>
          )}
          <div
            className={`pointer-events-auto flex flex-wrap items-center justify-center gap-3.5 rounded-2xl border px-4 py-2 shadow-lg backdrop-blur-md ${
              isDarkStage
                ? 'border-slate-700/85 bg-[#111824]/92 text-slate-100'
                : 'border-slate-300/85 bg-white/92 text-slate-900 dark:border-slate-700/85 dark:bg-[#131a23]/92 dark:text-slate-100'
            }`}
          >
            <div className="flex flex-col">
              <span className="font-mono-tech text-[9px] uppercase tracking-wider text-slate-400">
                Est. Retail
              </span>
              <span className="font-mono-tech text-sm font-bold leading-tight">
                ${computed.estimatedRetailUsd}
              </span>
            </div>

            <div className={`h-6 w-px ${isDarkStage ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-700'}`} />

            <div className="flex flex-col">
              <span className="font-mono-tech text-[9px] uppercase tracking-wider text-slate-400">
                Thickness
              </span>
              <span className="font-mono-tech text-sm font-bold leading-tight">
                {computed.bodyThicknessMm}mm
                <span className="ml-1 text-[10px] font-medium text-slate-400">
                  +{computed.cameraBumpMm}
                </span>
              </span>
            </div>

            <div className={`h-6 w-px ${isDarkStage ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-700'}`} />

            <div className="flex flex-col">
              <span className="font-mono-tech text-[9px] uppercase tracking-wider text-slate-400">
                Weight
              </span>
              <span className="font-mono-tech text-sm font-bold leading-tight">
                {computed.totalWeightG}g
              </span>
            </div>

            <div className={`h-6 w-px ${isDarkStage ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-700'}`} />

            <div className="flex flex-col">
              <span className="font-mono-tech text-[9px] uppercase tracking-wider text-slate-400">
                Est. SoT
              </span>
              <span className="font-mono-tech text-sm font-bold leading-tight">
                {computed.estimatedSotHours}h
              </span>
            </div>

            <div className={`h-6 w-px ${isDarkStage ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-700'}`} />

            {computed.isFeasible ? (
              <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-emerald-600 ring-1 ring-emerald-500/25 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> FEASIBLE
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-rose-600 ring-1 ring-rose-500/25 dark:text-rose-400">
                <AlertTriangle className="h-3.5 w-3.5" /> CONFLICT
              </span>
            )}
          </div>
        </div>
      )}

      {!hideHud && !showGuidedTelemetry && (
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-col items-center gap-2">
        <div
          className={`pointer-events-auto flex flex-wrap items-center justify-center gap-4 rounded-xl border px-4 py-2.5 shadow-md backdrop-blur-md ${
            isDarkStage
              ? 'border-slate-700/85 bg-[#111824]/92'
              : 'border-slate-300/85 bg-white/92 dark:border-slate-700/85 dark:bg-[#131a23]/92'
          }`}
        >
          {/* Exploded View Slider */}
          <div className="flex items-center gap-2.5">
            <Layers
              className={`h-4 w-4 ${isDarkStage ? 'text-sky-400' : 'text-[#0f62fe] dark:text-sky-400'}`}
            />
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono-tech text-[10px] font-semibold uppercase tracking-wider ${
                    isDarkStage ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Explode
                </span>
                <span
                  className={`font-mono-tech text-[10px] ${
                    isDarkStage ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {Math.round(explode * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => {
                  soundEngine.playSliderTick();
                  onExplodeChange(parseFloat(e.target.value));
                }}
                className="tech-slider w-28"
              />
            </div>
          </div>

          <div
            className={`h-7 w-px ${isDarkStage ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-700'}`}
          />

          {/* X-Ray / Cutaway Slider */}
          <div className="flex items-center gap-2.5">
            <Eye
              className={`h-4 w-4 ${isDarkStage ? 'text-teal-400' : 'text-teal-600 dark:text-teal-400'}`}
            />
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono-tech text-[10px] font-semibold uppercase tracking-wider ${
                    isDarkStage ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  X-Ray Shell
                </span>
                <span
                  className={`font-mono-tech text-[10px] ${
                    isDarkStage ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {Math.round(xray * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={xray}
                onChange={(e) => {
                  soundEngine.playSliderTick();
                  onXrayChange(parseFloat(e.target.value));
                }}
                className="tech-slider w-28"
              />
            </div>
          </div>

          {/* Colorway Swatches (Always handy, highlighted in Realistic mode) */}
          <div
            className={`h-7 w-px ${isDarkStage ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-700'}`}
          />
          <div className="flex items-center gap-2">
            {isCad ? (
              <Box className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            )}
            <div className="flex items-center gap-1.5">
              {COLORWAYS.map((cw) => {
                const active =
                  !config.customBackHex && !config.customFrameHex && config.colorwayId === cw.id;
                return (
                  <button
                    key={cw.id}
                    title={`Finish: ${cw.name}`}
                    onClick={() => {
                      soundEngine.playSelect();
                      onColorwayChange(cw.id);
                    }}
                    className={`h-5 w-5 rounded-full border-2 transition-transform ${
                      active
                        ? 'scale-115 ring-2 ring-[#0f62fe]/45 dark:ring-sky-400/50'
                        : 'hover:scale-105'
                    }`}
                    style={{
                      backgroundColor: cw.backHex,
                      borderColor: active ? '#0f62fe' : cw.frameHex,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
