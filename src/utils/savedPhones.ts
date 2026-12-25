import {
  BACK_MATERIALS,
  BATTERY_CHEMISTRIES,
  COLORWAYS,
  COOLING_OPTIONS,
  DEFAULT_CONFIG,
  DISPLAY_PANELS,
  DISPLAY_SIZES,
  EXTRA_CAMERAS,
  FRAMES,
  GLYPH_STYLES,
  HAPTICS_OPTIONS,
  MAIN_CAMERAS,
  MEMORY_OPTIONS,
  SOCS,
  SPEAKER_OPTIONS,
  TELEPHOTO_CAMERAS,
  ULTRAWIDE_CAMERAS,
  USB_OPTIONS,
  WALLPAPERS,
  WIRELESS_CHARGING,
  findById,
} from '../data/components';
import {
  CameraIslandFinish,
  CameraLayoutStyle,
  ComputedPhone,
  EdgeProfile,
  FrontCameraCutout,
  GlyphStyleId,
  PhoneConfig,
  WallpaperStyleId,
} from '../types';

export interface SavedPhoneEntry {
  id: string;
  name: string;
  savedAt: number;
  config: PhoneConfig;
  summary: {
    inches: number;
    thicknessMm: number;
    weightG: number;
    retailUsd: number;
    matchName: string;
    matchPercent: number;
    backHex: string;
    frameHex: string;
  };
}

const SAVED_PHONES_KEY = 'phonecad-saved-phones-v1';
const MAX_SAVED_PHONES = 24;

// Short keys for compact URL encoding
const CONFIG_KEY_TO_SHORT: Record<keyof PhoneConfig, string> = {
  displaySizeId: 'ds',
  displayPanelId: 'dp',
  cornerRadiusMm: 'cr',
  edgeProfile: 'ep',
  frontCameraCutout: 'fc',
  frameId: 'fr',
  backMaterialId: 'bm',
  colorwayId: 'cw',
  wallpaperId: 'wp',
  customBackHex: 'cb',
  customFrameHex: 'cf',
  socId: 'sc',
  memoryId: 'mm',
  coolingId: 'cl',
  cameraLayout: 'ly',
  cameraIslandFinish: 'if',
  uniformLensRings: 'ur',
  mainCameraId: 'mc',
  ultrawideId: 'uw',
  telephotoId: 'tl',
  extraCameraId: 'ex',
  hasLidarScanner: 'ld',
  hasLaserAutofocus: 'la',
  hasTempSensor: 'ts',
  glyphStyle: 'gs',
  glyphColorHex: 'gc',
  glyphBrightness: 'gb',
  batteryChemistryId: 'bc',
  targetBatteryMah: 'bt',
  wirelessChargingId: 'wc',
  hasMagSafe: 'ms',
  hapticsId: 'hp',
  speakerId: 'sp',
  usbId: 'ub',
  hasHeadphoneJack: 'hj',
  hasMicroSd: 'sd',
  hasUltrasonicFp: 'fp',
  hasSatelliteSos: 'ss',
};

const SHORT_TO_CONFIG_KEY: Record<string, keyof PhoneConfig> = Object.fromEntries(
  Object.entries(CONFIG_KEY_TO_SHORT).map(([k, v]) => [v, k as keyof PhoneConfig])
);

const VALID_EDGE_PROFILES: EdgeProfile[] = ['flat', 'chamfered', 'contoured'];
const VALID_CUTOUTS: FrontCameraCutout[] = ['punch-hole', 'dynamic-pill', 'under-display'];
const VALID_CAMERA_LAYOUTS: CameraLayoutStyle[] = [
  'corner-matrix',
  'vertical-pill',
  'pill-visor',
  'rear-screen',
  'circular-deco',
  'frameless-rings',
];
const VALID_ISLAND_FINISHES: CameraIslandFinish[] = ['all-glass', 'match-rail', 'match-back'];
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function pickValidId<T extends { id: string }>(list: T[], val: unknown, fallback: string): string {
  return typeof val === 'string' && list.some((item) => item.id === val) ? val : fallback;
}

export function sanitizePhoneConfig(raw: Partial<Record<keyof PhoneConfig, unknown>>): PhoneConfig {
  const base = { ...DEFAULT_CONFIG };
  return {
    displaySizeId: pickValidId(DISPLAY_SIZES, raw.displaySizeId, base.displaySizeId),
    displayPanelId: pickValidId(DISPLAY_PANELS, raw.displayPanelId, base.displayPanelId),
    cornerRadiusMm:
      typeof raw.cornerRadiusMm === 'number' && Number.isFinite(raw.cornerRadiusMm)
        ? Math.max(3, Math.min(14, raw.cornerRadiusMm))
        : base.cornerRadiusMm,
    edgeProfile:
      typeof raw.edgeProfile === 'string' &&
      VALID_EDGE_PROFILES.includes(raw.edgeProfile as EdgeProfile)
        ? (raw.edgeProfile as EdgeProfile)
        : base.edgeProfile,
    frontCameraCutout:
      typeof raw.frontCameraCutout === 'string' &&
      VALID_CUTOUTS.includes(raw.frontCameraCutout as FrontCameraCutout)
        ? (raw.frontCameraCutout as FrontCameraCutout)
        : base.frontCameraCutout,
    frameId: pickValidId(FRAMES, raw.frameId, base.frameId),
    backMaterialId: pickValidId(BACK_MATERIALS, raw.backMaterialId, base.backMaterialId),
    colorwayId: pickValidId(COLORWAYS, raw.colorwayId, base.colorwayId),
    wallpaperId: pickValidId(WALLPAPERS, raw.wallpaperId, base.wallpaperId) as WallpaperStyleId,
    customBackHex:
      typeof raw.customBackHex === 'string' && HEX_COLOR_RE.test(raw.customBackHex)
        ? raw.customBackHex
        : null,
    customFrameHex:
      typeof raw.customFrameHex === 'string' && HEX_COLOR_RE.test(raw.customFrameHex)
        ? raw.customFrameHex
        : null,
    socId: pickValidId(SOCS, raw.socId, base.socId),
    memoryId: pickValidId(MEMORY_OPTIONS, raw.memoryId, base.memoryId),
    coolingId: pickValidId(COOLING_OPTIONS, raw.coolingId, base.coolingId),
    cameraLayout:
      typeof raw.cameraLayout === 'string' &&
      VALID_CAMERA_LAYOUTS.includes(raw.cameraLayout as CameraLayoutStyle)
        ? (raw.cameraLayout as CameraLayoutStyle)
        : base.cameraLayout,
    cameraIslandFinish:
      typeof raw.cameraIslandFinish === 'string' &&
      VALID_ISLAND_FINISHES.includes(raw.cameraIslandFinish as CameraIslandFinish)
        ? (raw.cameraIslandFinish as CameraIslandFinish)
        : base.cameraIslandFinish,
    uniformLensRings:
      typeof raw.uniformLensRings === 'boolean' ? raw.uniformLensRings : base.uniformLensRings,
    mainCameraId: pickValidId(MAIN_CAMERAS, raw.mainCameraId, base.mainCameraId),
    ultrawideId: pickValidId(ULTRAWIDE_CAMERAS, raw.ultrawideId, base.ultrawideId),
    telephotoId: pickValidId(TELEPHOTO_CAMERAS, raw.telephotoId, base.telephotoId),
    extraCameraId: pickValidId(EXTRA_CAMERAS, raw.extraCameraId, base.extraCameraId),
    hasLidarScanner:
      typeof raw.hasLidarScanner === 'boolean' ? raw.hasLidarScanner : base.hasLidarScanner,
    hasLaserAutofocus:
      typeof raw.hasLaserAutofocus === 'boolean' ? raw.hasLaserAutofocus : base.hasLaserAutofocus,
    hasTempSensor:
      typeof raw.hasTempSensor === 'boolean' ? raw.hasTempSensor : base.hasTempSensor,
    glyphStyle: pickValidId(GLYPH_STYLES, raw.glyphStyle, base.glyphStyle) as GlyphStyleId,
    glyphColorHex:
      typeof raw.glyphColorHex === 'string' && HEX_COLOR_RE.test(raw.glyphColorHex)
        ? raw.glyphColorHex
        : base.glyphColorHex,
    glyphBrightness:
      typeof raw.glyphBrightness === 'number' && Number.isFinite(raw.glyphBrightness)
        ? Math.max(0.2, Math.min(1, raw.glyphBrightness))
        : base.glyphBrightness,
    batteryChemistryId: pickValidId(
      BATTERY_CHEMISTRIES,
      raw.batteryChemistryId,
      base.batteryChemistryId
    ),
    targetBatteryMah:
      typeof raw.targetBatteryMah === 'number' && Number.isFinite(raw.targetBatteryMah)
        ? Math.max(3000, Math.min(8000, Math.round(raw.targetBatteryMah / 100) * 100))
        : base.targetBatteryMah,
    wirelessChargingId: pickValidId(
      WIRELESS_CHARGING,
      raw.wirelessChargingId,
      base.wirelessChargingId
    ),
    hasMagSafe: typeof raw.hasMagSafe === 'boolean' ? raw.hasMagSafe : base.hasMagSafe,
    hapticsId: pickValidId(HAPTICS_OPTIONS, raw.hapticsId, base.hapticsId),
    speakerId: pickValidId(SPEAKER_OPTIONS, raw.speakerId, base.speakerId),
    usbId: pickValidId(USB_OPTIONS, raw.usbId, base.usbId),
    hasHeadphoneJack:
      typeof raw.hasHeadphoneJack === 'boolean' ? raw.hasHeadphoneJack : base.hasHeadphoneJack,
    hasMicroSd: typeof raw.hasMicroSd === 'boolean' ? raw.hasMicroSd : base.hasMicroSd,
    hasUltrasonicFp:
      typeof raw.hasUltrasonicFp === 'boolean' ? raw.hasUltrasonicFp : base.hasUltrasonicFp,
    hasSatelliteSos:
      typeof raw.hasSatelliteSos === 'boolean' ? raw.hasSatelliteSos : base.hasSatelliteSos,
  };
}

/**
 * Encode a PhoneConfig (and optional custom name) into a compact shareable URL (`?b=...`).
 * Only fields that differ from DEFAULT_CONFIG are stored to keep links short.
 */
export function buildShareUrl(config: PhoneConfig, name?: string): string {
  const diff: Record<string, unknown> = {};
  (Object.keys(CONFIG_KEY_TO_SHORT) as (keyof PhoneConfig)[]).forEach((key) => {
    const val = config[key];
    // Always preserve colorwayId so shared links don't randomize the pale default colorway
    if (key === 'colorwayId' || val !== DEFAULT_CONFIG[key]) {
      diff[CONFIG_KEY_TO_SHORT[key]] = val;
    }
  });
  const trimmedName = name?.trim();
  if (trimmedName) {
    diff.n = trimmedName.slice(0, 42);
  }
  const encoded = toBase64Url(JSON.stringify(diff));
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('b', encoded);
  return url.toString();
}

export function parseSharedBuildFromUrl(): { config: PhoneConfig; name: string | null } | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('b');
    if (!encoded) return null;
    const json = fromBase64Url(encoded);
    const parsed = JSON.parse(json) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    const expanded: Partial<Record<keyof PhoneConfig, unknown>> = {};
    for (const [shortKey, val] of Object.entries(parsed)) {
      const fullKey = SHORT_TO_CONFIG_KEY[shortKey];
      if (fullKey) {
        expanded[fullKey] = val;
      }
    }
    const name =
      typeof parsed.n === 'string' && parsed.n.trim().length > 0
        ? parsed.n.trim().slice(0, 42)
        : null;
    return {
      config: sanitizePhoneConfig(expanded),
      name,
    };
  } catch {
    return null;
  }
}

export async function copyOrShareBuildLink(
  config: PhoneConfig,
  name?: string
): Promise<{ url: string; shared: boolean }> {
  const url = buildShareUrl(config, name);
  const title = name?.trim() ? `${name.trim()} — PhoneCAD Build` : 'My Custom PhoneCAD Build';
  const text = `Check out this custom smartphone I designed in PhoneCAD!`;

  // Prefer clipboard first for instant copy feedback on desktop, or Web Share on touch mobile if available
  const isCoarsePointer =
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

  if (isCoarsePointer && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return { url, shared: true };
    } catch (err) {
      // User cancelled native share sheet — fall through to silent clipboard copy only if not AbortError
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { url, shared: false };
      }
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return { url, shared: true };
  } catch {
    // Legacy execCommand fallback
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return { url, shared: true };
    } catch {
      return { url, shared: false };
    }
  }
}

export function generateDefaultPhoneName(config: PhoneConfig): string {
  const sz = findById(DISPLAY_SIZES, config.displaySizeId);
  const cw = findById(COLORWAYS, config.colorwayId);
  const soc = findById(SOCS, config.socId);
  const shortChip =
    soc.id === 'a20-pro'
      ? 'A20 Pro'
      : soc.id === 'a19'
        ? 'A19'
        : soc.id === 'sd-8-elite'
          ? '8 Elite'
          : soc.id === 'dimensity-9400'
            ? 'D9400'
            : soc.id === 'tensor-g4'
              ? 'Tensor G4'
              : soc.id === 'sd-7pg3'
                ? '7+ Gen 3'
                : '6 Gen 3';
  const finishLabel = config.customBackHex ? 'Custom' : cw.name;
  return `${sz.inches}" ${finishLabel} · ${shortChip}`;
}

export function loadSavedPhones(): SavedPhoneEntry[] {
  try {
    const raw = window.localStorage.getItem(SAVED_PHONES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is SavedPhoneEntry => Boolean(item && item.id && item.config))
      .map((item) => ({
        ...item,
        config: sanitizePhoneConfig(item.config),
      }))
      .slice(0, MAX_SAVED_PHONES);
  } catch {
    return [];
  }
}

export function persistSavedPhones(entries: SavedPhoneEntry[]): void {
  try {
    window.localStorage.setItem(SAVED_PHONES_KEY, JSON.stringify(entries.slice(0, MAX_SAVED_PHONES)));
  } catch {
    // Ignore quota errors
  }
}

export function createSavedPhoneEntry(
  config: PhoneConfig,
  computed: ComputedPhone,
  matchName: string,
  matchPercent: number,
  customName?: string
): SavedPhoneEntry {
  const sz = findById(DISPLAY_SIZES, config.displaySizeId);
  const cw = findById(COLORWAYS, config.colorwayId);
  const name = customName?.trim() || generateDefaultPhoneName(config);
  return {
    id: `phone-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.slice(0, 42),
    savedAt: Date.now(),
    config: { ...config },
    summary: {
      inches: sz.inches,
      thicknessMm: computed.bodyThicknessMm,
      weightG: computed.totalWeightG,
      retailUsd: computed.estimatedRetailUsd,
      matchName,
      matchPercent,
      backHex: config.customBackHex ?? cw.backHex,
      frameHex: config.customFrameHex ?? cw.frameHex,
    },
  };
}
