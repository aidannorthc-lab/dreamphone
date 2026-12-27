import * as THREE from 'three';
import { SOC_VISUAL_STYLES } from '../../data/components';
import { BackTextureKind, FrontCameraCutout, WallpaperStyleId } from '../../types';

/**
 * Deterministic LCG pseudo-random generator for reproducible procedural textures.
 */
function createSeededRandom(initialSeed: number) {
  let seed = initialSeed % 2147483647;
  if (seed <= 0) seed += 2147483646;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * Returns the dominant luminous bounce-light hex color for each flagship wallpaper,
 * used by real-time Studio screen bounce lights and floor reflections.
 */
export function getWallpaperGlowColor(
  wallpaperId: WallpaperStyleId | string,
  fallbackAccent = '#7dd3fc'
): string {
  switch (wallpaperId) {
    case 'aurora-mesh':
      return '#34d399';
    case 'topo-cad':
      return '#38bdf8';
    case 'solar-horizon':
      return '#fb923c';
    case 'obsidian-rings':
      return '#cbd5e1';
    case 'botanical-glass':
      return '#6ee7b7';
    case 'titanium-wave':
      return '#7dd3fc';
    default:
      return fallbackAccent;
  }
}

/**
 * Generates an ultra-crisp 1024x2048 flagship lock-screen texture for Realistic Studio mode,
 * supporting 6 distinct wallpapers and adapting to Punch-Hole, Dynamic Pill, or Under-Display cutouts.
 */
export function createScreenTexture(
  accentHex: string,
  panelType: 'OLED' | 'LCD',
  displayLabel: string,
  refreshRate: string,
  cutout: FrontCameraCutout = 'punch-hole',
  wallpaperId: WallpaperStyleId | string = 'titanium-wave',
  hasUltrasonicFp = false
): THREE.CanvasTexture {
  const W = 1024;
  const H = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const accent = new THREE.Color(accentHex || '#38bdf8');
  const accentCss = `#${accent.getHexString()}`;
  const accentLight = `#${accent.clone().lerp(new THREE.Color('#ffffff'), 0.56).getHexString()}`;
  const accentMid = `#${accent.clone().lerp(new THREE.Color('#38bdf8'), 0.35).getHexString()}`;

  // 1. RENDER SELECTED FLAGSHIP WALLPAPER FACE (bright, luminous, HDR-lit showroom look)
  switch (wallpaperId) {
    case 'aurora-mesh':
      drawAuroraMeshWallpaper(ctx, W, H, accentCss, accentLight);
      break;
    case 'topo-cad':
      drawTopoCadWallpaper(ctx, W, H, accentCss, accentLight);
      break;
    case 'solar-horizon':
      drawSolarHorizonWallpaper(ctx, W, H, accentCss, accentLight);
      break;
    case 'obsidian-rings':
      drawObsidianRingsWallpaper(ctx, W, H, accentCss, accentLight, accentMid);
      break;
    case 'botanical-glass':
      drawBotanicalGlassWallpaper(ctx, W, H, accentCss, accentLight);
      break;
    case 'titanium-wave':
    default:
      drawTitaniumWaveWallpaper(ctx, W, H, accentCss, accentLight, accentMid);
      break;
  }

  // Subtle backlit OLED brightness boost + LCD characteristic
  if (panelType === 'OLED') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const oledGlow = ctx.createRadialGradient(W * 0.5, H * 0.45, 60, W * 0.5, H * 0.45, H * 0.65);
    oledGlow.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    oledGlow.addColorStop(0.65, 'rgba(220, 238, 255, 0.08)');
    oledGlow.addColorStop(1, 'rgba(200, 225, 255, 0.03)');
    ctx.fillStyle = oledGlow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(205, 222, 245, 0.14)';
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle luminous inner edge highlight so active display separates unmistakably from jet-black bezel
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);
  ctx.restore();

  // Whisper-light top & bottom scrims (keeps wallpapers vibrant & luminous all the way to the edges)
  const topScrim = ctx.createLinearGradient(0, 0, 0, 420);
  topScrim.addColorStop(0, 'rgba(6, 10, 20, 0.14)');
  topScrim.addColorStop(0.6, 'rgba(6, 10, 20, 0.04)');
  topScrim.addColorStop(1, 'rgba(6, 10, 20, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, W, 420);

  const botScrim = ctx.createLinearGradient(0, H - 280, 0, H);
  botScrim.addColorStop(0, 'rgba(6, 10, 20, 0)');
  botScrim.addColorStop(0.7, 'rgba(6, 10, 20, 0.08)');
  botScrim.addColorStop(1, 'rgba(6, 10, 20, 0.16)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, H - 280, W, 280);

  // 2. FRONT CAMERA CUTOUT (Punch-Hole, Dynamic Pill, or Under-Display)
  drawFrontCameraCutout(ctx, W, cutout);

  // 3. REALISTIC STATUS BAR (5G+, Signal Bars, Wi-Fi Arcs, Battery Pill)
  drawStatusBar(ctx, W);

  // 4. LOCK / FACE ID ICON + DATE / WEATHER LINE
  drawLockAndDate(ctx, W, cutout === 'dynamic-pill');

  // 5. HERO FLAGSHIP CLOCK ("09:41") — pure radiant white with subtle dual depth/glow
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 232px "Space Grotesk", system-ui, sans-serif';
  // Crisp grounding shadow for readability on bright wallpapers
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('09:41', W / 2, 470);
  // Subtle luminous OLED white bloom pass
  ctx.shadowColor = 'rgba(255, 255, 255, 0.42)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 0;
  ctx.fillText('09:41', W / 2, 470);
  ctx.restore();

  // 6. SLEEK FROSTED GLASS WIDGET PILL
  drawGlassWidgetPill(ctx, W, displayLabel, refreshRate, accentLight);

  // 6b. UNDER-DISPLAY ULTRASONIC FINGERPRINT ICON (aligned directly over physical sensor at y = 77%!)
  if (hasUltrasonicFp) {
    drawFingerprintScannerIcon(ctx, W / 2, Math.round(H * 0.77), accentLight);
  }

  // 7. BOTTOM QUICK-ACTION GLASS BUTTONS (FLASHLIGHT + CAMERA)
  drawQuickActionButton(ctx, 146, H - 208, 56, 'flashlight');
  drawQuickActionButton(ctx, W - 146, H - 208, 56, 'camera');

  // Crisp prototype caption between quick actions
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
  ctx.shadowBlur = 8;
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillText(`PHONECAD · ${refreshRate}`, W / 2, H - 196);
  ctx.restore();

  // 8. HOME GESTURE INDICATOR BAR
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 10;
  roundRect(ctx, W / 2 - 172, H - 64, 344, 12, 6);
  ctx.fill();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a bright, luminous Xiaomi 17 Pro-style secondary Rear AMOLED display texture
 * matching the phone's active wallpaper with a crisp rear clock & selfie/battery widget.
 */
export function createRearScreenTexture(
  accentHex: string,
  wallpaperId: WallpaperStyleId = 'titanium-wave',
  aspectRatio = 1.15
): THREE.CanvasTexture {
  // 1. Render the full-resolution matching wallpaper onto an offscreen canvas so all 6 wallpapers align 1:1
  const srcW = 1024;
  const srcH = 2048;
  const src = document.createElement('canvas');
  src.width = srcW;
  src.height = srcH;
  const sCtx = src.getContext('2d')!;

  const baseAccent = new THREE.Color(accentHex || '#38bdf8');
  const accentLight = `#${baseAccent.clone().lerp(new THREE.Color('#ffffff'), 0.45).getHexString()}`;
  const accentMid = `#${baseAccent.clone().lerp(new THREE.Color('#38bdf8'), 0.3).getHexString()}`;
  const accentCss = `#${baseAccent.getHexString()}`;

  switch (wallpaperId) {
    case 'aurora-mesh':
      drawAuroraMeshWallpaper(sCtx, srcW, srcH, accentCss, accentLight);
      break;
    case 'topo-cad':
      drawTopoCadWallpaper(sCtx, srcW, srcH, accentCss, accentLight);
      break;
    case 'solar-horizon':
      drawSolarHorizonWallpaper(sCtx, srcW, srcH, accentCss, accentLight);
      break;
    case 'obsidian-rings':
      drawObsidianRingsWallpaper(sCtx, srcW, srcH, accentCss, accentLight, accentMid);
      break;
    case 'botanical-glass':
      drawBotanicalGlassWallpaper(sCtx, srcW, srcH, accentCss, accentLight);
      break;
    case 'titanium-wave':
    default:
      drawTitaniumWaveWallpaper(sCtx, srcW, srcH, accentCss, accentLight, accentMid);
      break;
  }

  // 2. Crop the vivid hero region of the wallpaper into the crisp bezel-less AMOLED canvas
  const clampedAspect = Math.max(0.65, Math.min(1.75, aspectRatio));
  const outH = 768;
  const outW = Math.round(outH * clampedAspect);
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;

  const cropH = Math.min(srcH, Math.round(srcW / clampedAspect));
  const cropY = Math.round((srcH - cropH) * 0.54);
  ctx.drawImage(src, 0, cropY, srcW, cropH, 0, 0, outW, outH);

  // Bright luminous OLED radiance boost so the rear display glows vividly in Studio view
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const oledGlow = ctx.createRadialGradient(
    outW * 0.5,
    outH * 0.44,
    28,
    outW * 0.5,
    outH * 0.44,
    Math.max(outW, outH) * 0.78
  );
  oledGlow.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  oledGlow.addColorStop(0.58, 'rgba(224, 242, 254, 0.11)');
  oledGlow.addColorStop(1, 'rgba(200, 225, 255, 0.03)');
  ctx.fillStyle = oledGlow;
  ctx.fillRect(0, 0, outW, outH);
  ctx.restore();

  // Whisper-soft top & bottom editorial scrim for crisp lockscreen readability (zero boxy borders!)
  const scrim = ctx.createLinearGradient(0, 0, 0, outH);
  scrim.addColorStop(0, 'rgba(4, 8, 18, 0.26)');
  scrim.addColorStop(0.26, 'rgba(4, 8, 18, 0.04)');
  scrim.addColorStop(0.66, 'rgba(4, 8, 18, 0.06)');
  scrim.addColorStop(1, 'rgba(4, 8, 18, 0.34)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, outW, outH);

  // Subtle 2.5D curved-edge optical depth vignette right at the outer glass perimeter
  const edgeVig = ctx.createRadialGradient(
    outW * 0.5,
    outH * 0.5,
    Math.min(outW, outH) * 0.38,
    outW * 0.5,
    outH * 0.5,
    Math.max(outW, outH) * 0.72
  );
  edgeVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  edgeVig.addColorStop(0.82, 'rgba(2, 6, 14, 0.08)');
  edgeVig.addColorStop(1, 'rgba(2, 6, 14, 0.26)');
  ctx.fillStyle = edgeVig;
  ctx.fillRect(0, 0, outW, outH);

  // Top status row: clean date + warm weather sun dot on left, authentic rounded battery pill on right
  const statusY = 66;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 10;

  // Mini glowing sun icon beside date
  const sunX = 58;
  const sunY = statusY - 4;
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(254, 240, 138, 0.42)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '600 32px "Space Grotesk", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TUE 19 · 21°', 86, statusY - 2);

  // Authentic vector battery icon + 92% charge bar on top-right
  const batW = 54;
  const batH = 26;
  const batX = outW - batW - 52;
  const batY = statusY - batH / 2 - 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.76)';
  ctx.lineWidth = 2.8;
  roundRect(ctx, batX, batY, batW, batH, 7);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
  roundRect(ctx, batX + batW + 3.5, batY + 7, 4.5, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#4ade80';
  roundRect(ctx, batX + 4.5, batY + 4.5, (batW - 9) * 0.92, batH - 9, 3.5);
  ctx.fill();
  ctx.restore();

  // Hero flagship HyperOS / Xiaomi 17 Pro-style luminous full-bleed clock ("09:41")
  const clockSize = Math.round(Math.min(outW * 0.30, 232));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${clockSize}px "Space Grotesk", system-ui, sans-serif`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 7;
  // Crisp glass-white clock gradient
  const clockGrad = ctx.createLinearGradient(0, outH * 0.36, 0, outH * 0.62);
  clockGrad.addColorStop(0, '#ffffff');
  clockGrad.addColorStop(0.75, 'rgba(248, 250, 252, 0.96)');
  clockGrad.addColorStop(1, 'rgba(226, 232, 240, 0.88)');
  ctx.fillStyle = clockGrad;
  ctx.fillText('09:41', outW / 2, outH * 0.48);
  // Second soft OLED white glow pass
  ctx.shadowColor = 'rgba(255, 255, 255, 0.42)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 0;
  ctx.fillText('09:41', outW / 2, outH * 0.48);
  ctx.restore();

  // Sleek translucent Liquid-Glass bottom live-activity dock (camera preview trigger + equalizer bars)
  const pillW = Math.min(outW - 84, 460);
  const pillH = 78;
  const pillX = (outW - pillW) / 2;
  const pillY = outH - pillH - 44;
  ctx.save();
  const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX, pillY + pillH);
  pillGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  pillGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.32)');
  pillGrad.addColorStop(1, 'rgba(10, 15, 28, 0.46)');
  ctx.fillStyle = pillGrad;
  roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Top liquid-glass specular rim along pill
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(pillX + 34, pillY + 2);
  ctx.lineTo(pillX + pillW - 34, pillY + 2);
  ctx.stroke();

  // Left circular translucent camera viewfinder icon
  const icoX = pillX + 42;
  const icoY = pillY + pillH / 2;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  roundRect(ctx, icoX - 18, icoY - 12, 36, 25, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.arc(icoX, icoY + 0.5, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(icoX, icoY + 0.5, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Center crisp caption
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = '600 26px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(pillW >= 340 ? 'Rear Viewfinder' : 'Viewfinder', pillX + 76, icoY + 1);

  // Right live audio/sensor pulse bars
  const barBaseX = pillX + pillW - 56;
  const barHeights = [14, 28, 20, 12];
  ctx.fillStyle = accentLight;
  barHeights.forEach((bh, idx) => {
    roundRect(ctx, barBaseX + idx * 10, icoY - bh / 2, 5.5, bh, 3);
    ctx.fill();
  });
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Photorealistic optical cover-glass studio reflection & curved-edge specular glaze texture
 * for the All-Glass camera plateau (alpha-blended cleanly over the recessed optical chamber
 * so lenses, AR domes, aux sensors, and bezel-less Rear Screen gleam underneath real glass!).
 */
export function createOpticalGlassSheenTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);

  // 1. Primary sleek diagonal studio softbox reflection sweeping gently across upper-left glass
  ctx.save();
  const diag = ctx.createLinearGradient(0, 0, W * 0.95, H * 0.85);
  diag.addColorStop(0.0, 'rgba(255, 255, 255, 0.22)');
  diag.addColorStop(0.14, 'rgba(241, 248, 255, 0.14)');
  diag.addColorStop(0.28, 'rgba(224, 242, 254, 0.03)');
  diag.addColorStop(0.46, 'rgba(255, 255, 255, 0.0)');
  diag.addColorStop(0.64, 'rgba(186, 230, 253, 0.05)');
  diag.addColorStop(0.74, 'rgba(255, 255, 255, 0.09)');
  diag.addColorStop(0.84, 'rgba(255, 255, 255, 0.0)');
  diag.addColorStop(1.0, 'rgba(203, 213, 225, 0.08)');
  ctx.fillStyle = diag;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // 2. Crisp curved-edge top & side optical glass rim catchlight (simulates 2.5D sapphire edge refraction!)
  const topLip = ctx.createLinearGradient(0, 0, 0, H * 0.14);
  topLip.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
  topLip.addColorStop(0.28, 'rgba(226, 232, 240, 0.08)');
  topLip.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topLip;
  ctx.fillRect(0, 0, W, H * 0.14);

  const botLip = ctx.createLinearGradient(0, H, 0, H * 0.88);
  botLip.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
  botLip.addColorStop(0.4, 'rgba(186, 230, 253, 0.03)');
  botLip.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = botLip;
  ctx.fillRect(0, H * 0.88, W, H * 0.12);

  // 3. Subtle sapphire AR micro-sheen bloom near upper-right edge
  const arBloom = ctx.createRadialGradient(W * 0.82, H * 0.16, 10, W * 0.82, H * 0.16, W * 0.42);
  arBloom.addColorStop(0, 'rgba(125, 211, 252, 0.14)');
  arBloom.addColorStop(0.55, 'rgba(167, 139, 250, 0.04)');
  arBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = arBloom;
  ctx.fillRect(0, 0, W, H);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/* ============================================================================
 * 6 FLAGSHIP WALLPAPER RENDERERS
 * ============================================================================ */

function drawTitaniumWaveWallpaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  accentHex: string,
  accentLight: string,
  accentMid: string
) {
  // Apple/Pixel-grade "Liquid Glass" — deep midnight indigo base with luminous iridescent glass folds
  const bg = ctx.createLinearGradient(0, 0, W * 0.65, H);
  bg.addColorStop(0, '#070f24');
  bg.addColorStop(0.28, '#102454');
  bg.addColorStop(0.58, '#1e3a78');
  bg.addColorStop(0.84, '#13244a');
  bg.addColorStop(1, '#081126');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Sculpted volumetric glass light fields (soft studio bloom behind clock + luminous central fold)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const topBloom = ctx.createRadialGradient(W * 0.5, H * 0.24, 10, W * 0.5, H * 0.24, 720);
  topBloom.addColorStop(0, 'rgba(186, 230, 253, 0.58)');
  topBloom.addColorStop(0.45, hexAlpha(accentMid, 0.36));
  topBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topBloom;
  ctx.fillRect(0, 0, W, H);

  const prismLeft = ctx.createRadialGradient(W * 0.16, H * 0.64, 20, W * 0.16, H * 0.64, 680);
  prismLeft.addColorStop(0, 'rgba(240, 171, 252, 0.62)');
  prismLeft.addColorStop(0.45, 'rgba(99, 102, 241, 0.38)');
  prismLeft.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = prismLeft;
  ctx.fillRect(0, 0, W, H);

  const prismRight = ctx.createRadialGradient(W * 0.84, H * 0.52, 20, W * 0.84, H * 0.52, 740);
  prismRight.addColorStop(0, 'rgba(103, 232, 249, 0.72)');
  prismRight.addColorStop(0.42, hexAlpha(accentLight, 0.45));
  prismRight.addColorStop(0.75, hexAlpha(accentHex, 0.22));
  prismRight.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = prismRight;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Layered sculptural liquid-glass S-waves with pearlescent caustics
  const folds = [
    { y0: 960, y1: 1480, cp1x: 240, cp1y: 660, cp2x: 820, cp2y: 1580, w: 340, c1: '#1d4ed8', c2: '#38bdf8', c3: '#f5d0fe', rim: '#ffffff' },
    { y0: 1180, y1: 1700, cp1x: 340, cp1y: 920, cp2x: 720, cp2y: 1820, w: 280, c1: '#4338ca', c2: '#67e8f9', c3: '#e0f2fe', rim: '#f8fafc' },
    { y0: 1420, y1: 1940, cp1x: 180, cp1y: 1180, cp2x: 860, cp2y: 1960, w: 250, c1: '#0369a1', c2: '#818cf8', c3: '#ffffff', rim: '#e0f2fe' },
  ];

  folds.forEach((f, idx) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-120, f.y0);
    ctx.bezierCurveTo(f.cp1x, f.cp1y, f.cp2x, f.cp2y, W + 120, f.y1);
    ctx.lineTo(W + 120, f.y1 + f.w);
    ctx.bezierCurveTo(f.cp2x - 50, f.cp2y + f.w * 0.88, f.cp1x + 50, f.cp1y + f.w * 1.06, -120, f.y0 + f.w);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, f.y0 - 120, W, f.y1 + f.w);
    grad.addColorStop(0, f.c1);
    grad.addColorStop(0.35, f.c2);
    grad.addColorStop(0.68, f.c3);
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(5, 11, 28, 0.55)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    ctx.fill();

    // Crisp luminous glass refraction crest along top curve
    ctx.shadowBlur = 22;
    ctx.shadowColor = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-120, f.y0);
    ctx.bezierCurveTo(f.cp1x, f.cp1y, f.cp2x, f.cp2y, W + 120, f.y1);
    const rimGrad = ctx.createLinearGradient(0, f.y0, W, f.y1);
    rimGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
    rimGrad.addColorStop(0.42, hexAlpha(f.rim, 0.98 - idx * 0.1));
    rimGrad.addColorStop(0.75, 'rgba(186,230,253,0.85)');
    rimGrad.addColorStop(1, 'rgba(255,255,255,0.25)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 7 - idx;
    ctx.stroke();
    ctx.restore();
  });

  // Subtle crystalline specular orb accent
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const orb = ctx.createRadialGradient(W * 0.66, H * 0.58, 12, W * 0.66, H * 0.58, 220);
  orb.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
  orb.addColorStop(0.35, 'rgba(125, 211, 252, 0.32)');
  orb.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(W * 0.66, H * 0.58, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAuroraMeshWallpaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  accentHex: string,
  accentLight: string
) {
  // Luminous twilight indigo-teal base (clearly glowing, never black)
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, '#0d1b3e');
  bg.addColorStop(0.36, '#13315c');
  bg.addColorStop(0.72, '#241c54');
  bg.addColorStop(1, '#11183a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Vivid HDR mesh gradient orbs (electric cyan, emerald, bright violet, hot magenta)
  const meshBlobs: Array<[number, number, number, string, number]> = [
    [W * 0.2, H * 0.34, 720, '#22d3ee', 0.78],
    [W * 0.82, H * 0.3, 680, '#34d399', 0.72],
    [W * 0.54, H * 0.58, 760, '#a78bfa', 0.76],
    [W * 0.22, H * 0.76, 660, '#f472b6', 0.68],
    [W * 0.78, H * 0.76, 620, accentLight, 0.66],
    [W * 0.48, H * 0.48, 520, '#5eead4', 0.64],
    [W * 0.5, H * 0.18, 540, accentHex, 0.45],
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [cx, cy, r, col, alpha] of meshBlobs) {
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
    g.addColorStop(0, hexAlpha(col, alpha));
    g.addColorStop(0.48, hexAlpha(col, alpha * 0.52));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Sweeping luminous vertical aurora curtains
  for (let i = 0; i < 6; i++) {
    const startX = -80 + i * 210;
    const curtainGrad = ctx.createLinearGradient(startX, 420, startX + 220, 1780);
    curtainGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
    curtainGrad.addColorStop(0.25, i % 2 === 0 ? 'rgba(94, 234, 212, 0.48)' : 'rgba(196, 181, 253, 0.46)');
    curtainGrad.addColorStop(0.55, i % 2 === 0 ? 'rgba(240, 253, 250, 0.42)' : 'rgba(249, 168, 212, 0.44)');
    curtainGrad.addColorStop(0.82, 'rgba(125, 211, 252, 0.34)');
    curtainGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.beginPath();
    ctx.moveTo(startX, 420);
    ctx.bezierCurveTo(startX + 180, 820, startX - 90, 1260, startX + 140, 1780);
    ctx.lineTo(startX + 290, 1780);
    ctx.bezierCurveTo(startX + 50, 1240, startX + 310, 800, startX + 120, 420);
    ctx.closePath();
    ctx.fillStyle = curtainGrad;
    ctx.fill();
  }
  ctx.restore();

  // Crisp bright starlight dust speckles
  const rand = createSeededRandom(9012);
  for (let i = 0; i < 150; i++) {
    const sx = rand() * W;
    const sy = rand() * H * 0.85;
    const sr = 1.0 + rand() * 2.5;
    const op = 0.35 + rand() * 0.6;
    ctx.fillStyle = `rgba(255, 255, 255, ${op.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTopoCadWallpaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  accentHex: string,
  accentLight: string
) {
  // Illuminated electric-blueprint sapphire canvas
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0d2647');
  bg.addColorStop(0.45, '#133b6b');
  bg.addColorStop(0.8, '#0f2f57');
  bg.addColorStop(1, '#091d38');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Radiant backlit elevation peak blooms
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const peakGlow = ctx.createRadialGradient(W * 0.56, H * 0.62, 20, W * 0.56, H * 0.62, 680);
  peakGlow.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
  peakGlow.addColorStop(0.35, hexAlpha(accentLight, 0.45));
  peakGlow.addColorStop(0.68, hexAlpha(accentHex, 0.24));
  peakGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = peakGlow;
  ctx.fillRect(0, 0, W, H);

  const upperGlow = ctx.createRadialGradient(W * 0.26, H * 0.32, 20, W * 0.26, H * 0.32, 540);
  upperGlow.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
  upperGlow.addColorStop(0.6, 'rgba(14, 165, 233, 0.18)');
  upperGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = upperGlow;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Fine millimeter drafting grid
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.11)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Major 128px engineering grid lines
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
  ctx.lineWidth = 1.6;
  for (let x = 0; x <= W; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Illuminated topographic elevation contour peaks
  const peaks = [
    { cx: W * 0.56, cy: H * 0.63, rings: 16, step: 42, phase: 0.4, highlight: true },
    { cx: W * 0.22, cy: H * 0.4, rings: 10, step: 38, phase: 2.1, highlight: false },
    { cx: W * 0.84, cy: H * 0.84, rings: 9, step: 40, phase: 4.0, highlight: false },
  ];

  for (const peak of peaks) {
    for (let rIdx = 1; rIdx <= peak.rings; rIdx++) {
      const baseR = rIdx * peak.step;
      const isMajor = rIdx % 4 === 0;
      ctx.beginPath();
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const warp =
          1 +
          0.16 * Math.sin(theta * 2 + peak.phase + rIdx * 0.12) +
          0.09 * Math.cos(theta * 3 - peak.phase * 1.4 + rIdx * 0.08) +
          0.05 * Math.sin(theta * 5 + rIdx * 0.18);
        const radX = baseR * warp * 1.06;
        const radY = baseR * warp * 1.24;
        const px = peak.cx + Math.cos(theta) * radX;
        const py = peak.cy + Math.sin(theta) * radY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      if (peak.highlight && isMajor) {
        ctx.strokeStyle = 'rgba(240, 249, 255, 0.92)';
        ctx.lineWidth = 3.2;
      } else if (isMajor) {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.68)';
        ctx.lineWidth = 2.4;
      } else {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
        ctx.lineWidth = 1.4;
      }
      ctx.stroke();
    }
  }

  // Crisp glowing registration crosshairs & elevation telemetry markers
  const markers: Array<[number, number, string]> = [
    [W * 0.56, H * 0.63, 'ELV 1840M'],
    [W * 0.22, H * 0.4, 'ELV 1420M'],
    [W * 0.72, H * 0.78, 'DATUM // WGS84'],
  ];

  ctx.save();
  ctx.font = '600 19px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  for (const [mx, my, label] of markers) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(mx - 18, my);
    ctx.lineTo(mx + 18, my);
    ctx.moveTo(mx, my - 18);
    ctx.lineTo(mx, my + 18);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
    ctx.fillText(label, mx + 24, my + 7);
  }
  ctx.restore();
}

function drawSolarHorizonWallpaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  accentHex: string,
  accentLight: string
) {
  // Sculpted "Dusk Dunes" — rich violet-magenta twilight sky over sunlit coral & amber desert ridges
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.68);
  sky.addColorStop(0, '#1c0f38');
  sky.addColorStop(0.32, '#5c184c');
  sky.addColorStop(0.62, '#c23b56');
  sky.addColorStop(0.84, '#f97316');
  sky.addColorStop(1, '#fde047');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft radiant sunset halo behind the ridges
  const sunX = W * 0.58;
  const sunY = H * 0.54;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const corona = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 720);
  corona.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  corona.addColorStop(0.25, 'rgba(254, 240, 138, 0.85)');
  corona.addColorStop(0.55, 'rgba(251, 146, 60, 0.52)');
  corona.addColorStop(0.82, hexAlpha(accentHex, 0.24));
  corona.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = corona;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // 4 layered minimalist desert dunes with glowing warm-lit crests and deep velvet shadow slopes
  const dunes = [
    { yL: 1080, yR: 1160, cp1x: 340, cp1y: 940, cp2x: 720, cp2y: 1210, top: '#fb923c', bot: '#7c2d12', rim: '#fef08a' },
    { yL: 1260, yR: 1320, cp1x: 280, cp1y: 1360, cp2x: 680, cp2y: 1120, top: '#ea580c', bot: '#4a1525', rim: '#fed7aa' },
    { yL: 1470, yR: 1520, cp1x: 380, cp1y: 1340, cp2x: 760, cp2y: 1620, top: '#9a2a42', bot: '#280d22', rim: hexAlpha(accentLight, 0.72) },
    { yL: 1690, yR: 1740, cp1x: 260, cp1y: 1790, cp2x: 700, cp2y: 1580, top: '#4c1432', bot: '#120718', rim: 'rgba(251, 146, 60, 0.55)' },
  ];

  for (const d of dunes) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-40, d.yL);
    ctx.bezierCurveTo(d.cp1x, d.cp1y, d.cp2x, d.cp2y, W + 40, d.yR);
    ctx.lineTo(W + 40, H + 40);
    ctx.lineTo(-40, H + 40);
    ctx.closePath();

    const g = ctx.createLinearGradient(0, Math.min(d.yL, d.cp1y) - 40, 0, H);
    g.addColorStop(0, d.top);
    g.addColorStop(0.45, d.bot);
    g.addColorStop(1, '#0e0614');
    ctx.fillStyle = g;
    ctx.fill();

    // Sunlit ridge crest highlight
    ctx.beginPath();
    ctx.moveTo(-40, d.yL);
    ctx.bezierCurveTo(d.cp1x, d.cp1y, d.cp2x, d.cp2y, W + 40, d.yR);
    ctx.strokeStyle = d.rim;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawObsidianRingsWallpaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  accentHex: string,
  accentLight: string,
  accentMid: string
) {
  // Rich illuminated slate-graphite studio gradient (unmistakably lit, never dead black)
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#161c28');
  bg.addColorStop(0.4, '#1e2738');
  bg.addColorStop(0.72, '#141a26');
  bg.addColorStop(1, '#0d111a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * 0.61;

  // Dramatic bright diagonal studio light beam across rings
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const sweep = ctx.createLinearGradient(0, H * 0.14, W, H * 0.92);
  sweep.addColorStop(0, 'rgba(255,255,255,0)');
  sweep.addColorStop(0.32, 'rgba(226, 232, 240, 0.28)');
  sweep.addColorStop(0.48, hexAlpha(accentLight, 0.44));
  sweep.addColorStop(0.64, 'rgba(248, 250, 252, 0.26)');
  sweep.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sweep;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Machined concentric titanium-obsidian rings with bright specular bevel arcs
  const ringRadii = [560, 470, 385, 308, 236, 170, 112];
  ringRadii.forEach((r, idx) => {
    const ringGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    ringGrad.addColorStop(0, idx % 2 === 0 ? '#475569' : '#334155');
    ringGrad.addColorStop(0.38, '#1e293b');
    ringGrad.addColorStop(0.72, idx % 2 === 0 ? '#3b4a61' : '#263143');
    ringGrad.addColorStop(1, '#111827');

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = ringGrad;
    ctx.fill();

    // Bright chamfered rim specular reflection (upper-left & lower-right)
    const rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rimGrad.addColorStop(0, idx === 2 ? '#ffffff' : 'rgba(248, 250, 252, 0.88)');
    rimGrad.addColorStop(0.28, hexAlpha(accentLight, 0.46));
    rimGrad.addColorStop(0.54, 'rgba(148, 163, 184, 0.14)');
    rimGrad.addColorStop(0.82, idx === 3 ? hexAlpha(accentHex, 0.85) : 'rgba(226, 232, 240, 0.62)');
    rimGrad.addColorStop(1, 'rgba(255, 255, 255, 0.28)');

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = idx === 2 ? 5.5 : 3.2;
    ctx.stroke();
  });

  // Luminous glowing optical lens core orb
  const core = ctx.createRadialGradient(cx - 26, cy - 28, 6, cx, cy, 112);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.26, accentLight);
  core.addColorStop(0.58, accentMid);
  core.addColorStop(0.88, '#1e293b');
  core.addColorStop(1, '#0f172a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, 112, 0, Math.PI * 2);
  ctx.fill();
}

function drawBotanicalGlassWallpaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  accentHex: string,
  accentLight: string
) {
  // Sunlit morning conservatory botanical composition onto offscreen canvas
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const oCtx = off.getContext('2d')!;

  const base = oCtx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, '#134e4a');
  base.addColorStop(0.35, '#1f7a68');
  base.addColorStop(0.7, '#2da687');
  base.addColorStop(1, '#114742');
  oCtx.fillStyle = base;
  oCtx.fillRect(0, 0, W, H);

  // Bright warm sunlit conservatory glow behind botanical petals
  const sun = oCtx.createRadialGradient(W * 0.62, H * 0.42, 30, W * 0.62, H * 0.42, 780);
  sun.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
  sun.addColorStop(0.35, 'rgba(167, 243, 208, 0.78)');
  sun.addColorStop(0.7, 'rgba(45, 212, 191, 0.48)');
  sun.addColorStop(1, 'rgba(0,0,0,0)');
  oCtx.fillStyle = sun;
  oCtx.fillRect(0, 0, W, H);

  // Layered luminous botanical leaves / petals
  const petals = [
    { x: 240, y: 1280, rx: 320, ry: 590, rot: -0.34, c1: '#6ee7b7', c2: '#0d9488' },
    { x: 760, y: 1100, rx: 350, ry: 640, rot: 0.42, c1: '#fef9c3', c2: '#14b8a6' },
    { x: 520, y: 1460, rx: 370, ry: 560, rot: 0.08, c1: '#d1fae5', c2: '#0f766e' },
    { x: 180, y: 800, rx: 290, ry: 500, rot: -0.52, c1: accentLight, c2: '#059669' },
    { x: 840, y: 1580, rx: 320, ry: 520, rot: 0.28, c1: '#99f6e4', c2: accentHex },
  ];

  for (const p of petals) {
    oCtx.save();
    oCtx.translate(p.x, p.y);
    oCtx.rotate(p.rot);
    const pg = oCtx.createLinearGradient(0, -p.ry, 0, p.ry);
    pg.addColorStop(0, hexAlpha(p.c1, 0.9));
    pg.addColorStop(0.55, hexAlpha(p.c2, 0.72));
    pg.addColorStop(1, 'rgba(15, 76, 68, 0.22)');
    oCtx.fillStyle = pg;
    oCtx.beginPath();
    oCtx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
    oCtx.fill();

    // Bright botanical midrib highlight
    oCtx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    oCtx.lineWidth = 5;
    oCtx.beginPath();
    oCtx.moveTo(0, -p.ry * 0.85);
    oCtx.lineTo(0, p.ry * 0.85);
    oCtx.stroke();
    oCtx.restore();
  }

  // Render sunlit fluted/reeded glass vertical refraction strips onto main canvas
  const fluteCount = 24;
  const fluteW = W / fluteCount;

  for (let i = 0; i < fluteCount; i++) {
    const dx = i * fluteW;
    const sx = Math.max(0, Math.min(W - fluteW * 1.4, dx - fluteW * 0.18));
    ctx.drawImage(off, sx, 0, fluteW * 1.36, H, dx, 0, fluteW, H);

    // Crisp sunlit glass flute specular highlight & subtle edge depth
    const fluteGrad = ctx.createLinearGradient(dx, 0, dx + fluteW, 0);
    fluteGrad.addColorStop(0, 'rgba(0, 20, 18, 0.18)');
    fluteGrad.addColorStop(0.16, 'rgba(255, 255, 255, 0.34)');
    fluteGrad.addColorStop(0.36, 'rgba(255, 255, 255, 0.08)');
    fluteGrad.addColorStop(0.76, 'rgba(0, 20, 18, 0.04)');
    fluteGrad.addColorStop(0.92, 'rgba(255, 255, 255, 0.24)');
    fluteGrad.addColorStop(1, 'rgba(0, 20, 18, 0.14)');
    ctx.fillStyle = fluteGrad;
    ctx.fillRect(dx, 0, fluteW, H);
  }
}

/* ============================================================================
 * LOCK-SCREEN OVERLAY HELPERS
 * ============================================================================ */

function drawFrontCameraCutout(ctx: CanvasRenderingContext2D, W: number, cutout: FrontCameraCutout) {
  if (cutout === 'punch-hole') {
    const cx = W / 2;
    const cy = 66;
    const r = 22;
    ctx.save();
    ctx.fillStyle = '#020305';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Multi-coated optical selfie lens reflection
    const lens = ctx.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, 11);
    lens.addColorStop(0, '#38bdf8');
    lens.addColorStop(0.35, '#0c4a6e');
    lens.addColorStop(0.75, '#081b2c');
    lens.addColorStop(1, '#020408');
    ctx.fillStyle = lens;
    ctx.beginPath();
    ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle specular rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (cutout === 'dynamic-pill') {
    // Authentic iPhone-style compact glossy obsidian Dynamic Island pill
    const pw = 244;
    const ph = 54;
    const px = W / 2 - pw / 2;
    const py = 36;
    const cy = py + ph / 2;

    ctx.save();
    // Subtle outer ambient occlusion shadow around pill edge
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#010204';
    roundRect(ctx, px, py, pw, ph, ph / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Subtle recessed obsidian glass top-rim highlight
    const pillSheen = ctx.createLinearGradient(px, py, px, py + ph);
    pillSheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    pillSheen.addColorStop(0.28, 'rgba(255, 255, 255, 0.015)');
    pillSheen.addColorStop(0.85, 'rgba(0, 0, 0, 0)');
    pillSheen.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
    ctx.fillStyle = pillSheen;
    roundRect(ctx, px + 2, py + 2, pw - 4, ph - 4, (ph - 4) / 2);
    ctx.fill();

    // Crisp hairline dark-glass perimeter lip
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, px + 0.8, py + 0.8, pw - 1.6, ph - 1.6, (ph - 1.6) / 2);
    ctx.stroke();

    // Left Face ID TrueDepth structured-light IR flood illuminator & dot projector recess
    const irX = px + 56;
    ctx.fillStyle = '#080710';
    ctx.beginPath();
    ctx.arc(irX, cy, 13.5, 0, Math.PI * 2);
    ctx.fill();

    const irGrad = ctx.createRadialGradient(irX - 3, cy - 3, 1, irX, cy, 11.5);
    irGrad.addColorStop(0, '#5b21b6');
    irGrad.addColorStop(0.32, '#2e1065');
    irGrad.addColorStop(0.72, '#130b24');
    irGrad.addColorStop(1, '#040308');
    ctx.fillStyle = irGrad;
    ctx.beginPath();
    ctx.arc(irX, cy, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle secondary dot-projector micro-aperture beside IR flood
    ctx.fillStyle = '#110f1d';
    ctx.beginPath();
    ctx.arc(px + 96, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(139, 92, 246, 0.28)';
    ctx.beginPath();
    ctx.arc(px + 95, cy - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Right multi-coated sapphire selfie camera optics
    const camX = px + pw - 52;
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(camX, cy, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const cam = ctx.createRadialGradient(camX - 3.5, cy - 3.5, 1, camX, cy, 12.5);
    cam.addColorStop(0, '#38bdf8');
    cam.addColorStop(0.24, '#0369a1');
    cam.addColorStop(0.58, '#0c2340');
    cam.addColorStop(0.86, '#050b16');
    cam.addColorStop(1, '#010306');
    ctx.fillStyle = cam;
    ctx.beginPath();
    ctx.arc(camX, cy, 12, 0, Math.PI * 2);
    ctx.fill();

    // Inner dark lens pupil + crisp AR specular glint
    ctx.fillStyle = '#02050c';
    ctx.beginPath();
    ctx.arc(camX, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.beginPath();
    ctx.arc(camX - 4.2, cy - 4.2, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // 'under-display' renders a completely uninterrupted edge-to-edge screen
}

function drawStatusBar(ctx: CanvasRenderingContext2D, W: number) {
  const y = 76;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';

  // Left: Carrier / 5G+ badge
  ctx.font = '600 28px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('5G+', 76, y + 4);

  // Right: 4-bar ascending cellular signal icon
  const sigX = W - 260;
  const sigBaseY = y + 5;
  for (let i = 0; i < 4; i++) {
    const bh = 9 + i * 5;
    roundRect(ctx, sigX + i * 11, sigBaseY - bh, 7, bh, 2.5);
    ctx.fillStyle = i < 3 ? 'rgba(255,255,255,0.94)' : 'rgba(255,255,255,0.45)';
    ctx.fill();
  }

  // Wi-Fi 3-arc vector icon
  const wifiX = W - 186;
  const wifiY = y + 2;
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(wifiX, wifiY, i * 8.5, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.beginPath();
  ctx.arc(wifiX, wifiY + 1, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Realistic rounded pill battery icon with positive nub
  const batX = W - 144;
  const batY = y - 19;
  const batW = 58;
  const batH = 26;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2.6;
  roundRect(ctx, batX, batY, batW, batH, 7);
  ctx.stroke();

  // Positive terminal nub
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  roundRect(ctx, batX + batW + 3, batY + 7, 4.5, 12, 2);
  ctx.fill();

  // Inner charge bar (~92%)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  roundRect(ctx, batX + 4.5, batY + 4.5, (batW - 9) * 0.92, batH - 9, 3.5);
  ctx.fill();
  ctx.restore();
}

function drawLockAndDate(ctx: CanvasRenderingContext2D, W: number, hasFaceId = false) {
  const cx = W / 2;
  ctx.save();

  if (hasFaceId) {
    // Crisp Apple-style Face ID bracket icon under the Dynamic Pill
    const fy = 192;
    const s = 22; // half-box size
    const arm = 10;
    const r = 6;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
    ctx.shadowBlur = 10;

    // 4 rounded corner brackets
    const corners: [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    corners.forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + sx * (s - arm), fy + sy * s);
      ctx.lineTo(cx + sx * (s - r), fy + sy * s);
      ctx.quadraticCurveTo(cx + sx * s, fy + sy * s, cx + sx * s, fy + sy * (s - r));
      ctx.lineTo(cx + sx * s, fy + sy * (s - arm));
      ctx.stroke();
    });

    // Minimalist Face ID eyes, nose bridge & gentle smile
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(cx - 8, fy - 7);
    ctx.lineTo(cx - 8, fy - 2);
    ctx.moveTo(cx + 8, fy - 7);
    ctx.lineTo(cx + 8, fy - 2);
    ctx.moveTo(cx + 0.5, fy - 7);
    ctx.lineTo(cx + 0.5, fy + 2);
    ctx.lineTo(cx - 2.5, fy + 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, fy + 2, 8.5, Math.PI * 0.22, Math.PI * 0.78, false);
    ctx.stroke();
  } else {
    // Crisp vector padlock icon
    const lockY = 186;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, lockY - 6, 11, Math.PI, 0, false);
    ctx.lineTo(cx + 11, lockY + 4);
    ctx.moveTo(cx - 11, lockY - 6);
    ctx.lineTo(cx - 11, lockY + 4);
    ctx.stroke();

    roundRect(ctx, cx - 16, lockY + 3, 32, 24, 6);
    ctx.fill();
  }

  // Date & Weather line
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.font = '500 32px "Space Grotesk", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 12;
  ctx.fillText('TUESDAY, MAY 19   ·   21° CLEAR', cx, 270);
  ctx.restore();
}

function drawFingerprintScannerIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  accentLight: string
) {
  ctx.save();

  // Subtle ambient halo behind the under-display optical/ultrasonic scanner ring
  const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 94);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  halo.addColorStop(0.6, 'rgba(186, 230, 253, 0.10)');
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.fill();

  // Frosted glass target circle
  const r = 64;
  ctx.fillStyle = 'rgba(10, 18, 32, 0.34)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp vector fingerprint ridges inside the scanner circle
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.shadowColor = accentLight;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';

  // Innermost core loop
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 10, Math.PI * 1.05, Math.PI * 2.15, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 10, Math.PI * 0.12, Math.PI * 0.88, false);
  ctx.stroke();

  // Mid ridge rings (broken naturally like a real biometric icon)
  ctx.beginPath();
  ctx.arc(cx, cy - 1, 20, Math.PI * 0.92, Math.PI * 1.85, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + 1, 20, Math.PI * 0.04, Math.PI * 0.72, false);
  ctx.stroke();

  // Outer-mid ridge rings
  ctx.beginPath();
  ctx.arc(cx, cy, 31, Math.PI * 1.08, Math.PI * 1.94, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 31, Math.PI * 0.14, Math.PI * 0.82, false);
  ctx.stroke();

  // Outermost ridge arcs
  ctx.beginPath();
  ctx.arc(cx, cy, 42, Math.PI * 1.18, Math.PI * 1.82, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 42, Math.PI * 0.22, Math.PI * 0.74, false);
  ctx.stroke();

  ctx.restore();
}

function drawGlassWidgetPill(
  ctx: CanvasRenderingContext2D,
  W: number,
  displayLabel: string,
  refreshRate: string,
  accentLight: string
) {
  const pw = 804;
  const ph = 114;
  const px = (W - pw) / 2;
  const py = 528;

  ctx.save();
  // Bright luminous frosted glass background
  const pillGrad = ctx.createLinearGradient(px, py, px, py + ph);
  pillGrad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  pillGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.32)');
  pillGrad.addColorStop(1, 'rgba(15, 23, 42, 0.42)');
  ctx.fillStyle = pillGrad;
  roundRect(ctx, px, py, pw, ph, 32);
  ctx.fill();

  // Crisp bright hairline glass border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Top edge specular reflection line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 34, py + 2);
  ctx.lineTo(px + pw - 34, py + 2);
  ctx.stroke();

  // Dividers between 3 widgets
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px + 225, py + 24);
  ctx.lineTo(px + 225, py + ph - 24);
  ctx.moveTo(px + 575, py + 24);
  ctx.lineTo(px + 575, py + ph - 24);
  ctx.stroke();

  // Widget 1: Circular Battery Ring Gauge
  const ringX = px + 68;
  const ringY = py + ph / 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(ringX, ringY, 27, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#4ade80';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(ringX, ringY, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.92);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = '600 28px "Space Grotesk", sans-serif';
  ctx.fillText('92%', px + 112, py + 54);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillText('BATTERY', px + 112, py + 82);

  // Widget 2: Display Spec Center
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = '600 28px "Space Grotesk", sans-serif';
  ctx.fillText(displayLabel, px + 400, py + 54);
  ctx.fillStyle = accentLight;
  ctx.font = '500 19px "IBM Plex Mono", monospace';
  ctx.fillText(`${refreshRate} PRO DISPLAY`, px + 400, py + 82);

  // Widget 3: Signal / Prototype Telemetry
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = '600 26px "Space Grotesk", sans-serif';
  ctx.fillText('STUDIO', px + 690, py + 54);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.68)';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillText('REV 2.0 CAD', px + 690, py + 82);
  ctx.restore();
}

function drawQuickActionButton(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  kind: 'flashlight' | 'camera'
) {
  ctx.save();
  // Luminous frosted glass circular button
  const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 4, cx, cy, r);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.38)');
  grad.addColorStop(1, 'rgba(10, 14, 24, 0.5)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';

  if (kind === 'flashlight') {
    // Clean minimal flashlight glyph
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 22);
    ctx.lineTo(cx + 13, cy - 22);
    ctx.lineTo(cx + 13, cy - 15);
    ctx.lineTo(cx + 8, cy - 6);
    ctx.lineTo(cx + 8, cy + 20);
    ctx.quadraticCurveTo(cx + 8, cy + 24, cx + 4, cy + 24);
    ctx.lineTo(cx - 4, cy + 24);
    ctx.quadraticCurveTo(cx - 8, cy + 24, cx - 8, cy + 20);
    ctx.lineTo(cx - 8, cy - 6);
    ctx.lineTo(cx - 13, cy - 15);
    ctx.closePath();
    ctx.fill();

    // Small dark switch indicator on torch handle
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    roundRect(ctx, cx - 3, cy - 1, 6, 10, 3);
    ctx.fill();
  } else {
    // Clean minimal camera glyph
    roundRect(ctx, cx - 23, cy - 13, 46, 31, 7);
    ctx.fill();
    // Top viewfinder hump
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 13);
    ctx.lineTo(cx - 7, cy - 20);
    ctx.lineTo(cx + 7, cy - 20);
    ctx.lineTo(cx + 11, cy - 13);
    ctx.closePath();
    ctx.fill();
    // Lens ring cutout
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.arc(cx, cy + 2.5, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy + 2.5, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Tiny flash dot
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.beginPath();
    ctx.arc(cx + 15, cy - 6, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ============================================================================
 * HYPER-REALISTIC STUDIO BACK-MATERIAL & RAIL PBR MAPS
 * ============================================================================ */

/**
 * Generates high-resolution procedural PBR maps (color diffuse + bump texture) for the rear
 * enclosure material so Matte Glass frost, Glossy Glass, Smoked Transparent Glass, Eco-Leather
 * pebble grain, Aramid Carbon 2x2 twill weave, and Matte Polycarbonate look unmistakably realistic.
 */
export function createBackMaterialMaps(
  kind: BackTextureKind,
  baseHex: string
): { map: THREE.CanvasTexture | null; bumpMap: THREE.CanvasTexture | null; bumpScale: number } {
  const size = 512;
  const rand = createSeededRandom(1337);
  const base = new THREE.Color(baseHex);
  const [srgbR, srgbG, srgbB] = toSrgb255(base);

  // 0. SMOKED SEMI-TRANSLUCENT TRANSPARENT GLASS (realistic ceramic-ink perimeter frit + soft satin tint)
  if (kind === 'transparent-glass') {
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext('2d')!;

    // Subtle smoked glass tint derived from colorway
    const tint = base.clone().lerp(new THREE.Color('#64748b'), 0.35);
    const [tr, tg, tb] = toSrgb255(tint);
    const bgGrad = cCtx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, `rgb(${Math.min(255, tr + 22)}, ${Math.min(255, tg + 24)}, ${Math.min(255, tb + 28)})`);
    bgGrad.addColorStop(0.5, `rgb(${tr}, ${tg}, ${tb})`);
    bgGrad.addColorStop(1, `rgb(${Math.max(10, tr - 20)}, ${Math.max(12, tg - 20)}, ${Math.max(16, tb - 18)})`);
    cCtx.fillStyle = bgGrad;
    cCtx.fillRect(0, 0, size, size);

    // Subtle diagonal glass specular reflection veil
    const sheen = cCtx.createLinearGradient(0, 0, size * 0.9, size * 0.7);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    sheen.addColorStop(0.35, 'rgba(255, 255, 255, 0.04)');
    sheen.addColorStop(0.7, 'rgba(255, 255, 255, 0.10)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    cCtx.fillStyle = sheen;
    cCtx.fillRect(0, 0, size, size);

    // Subtle dark-smoked perimeter adhesive frit border around outer edge of rear glass
    const borderGrad = cCtx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.34,
      size / 2,
      size / 2,
      size * 0.68
    );
    borderGrad.addColorStop(0, 'rgba(10, 14, 22, 0)');
    borderGrad.addColorStop(0.82, 'rgba(10, 14, 22, 0.18)');
    borderGrad.addColorStop(1, 'rgba(10, 14, 22, 0.58)');
    cCtx.fillStyle = borderGrad;
    cCtx.fillRect(0, 0, size, size);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
    return { map, bumpMap: null, bumpScale: 0 };
  }

  // 1. GLOSSY GLASS (mirror-smooth optical depth sheen, zero tile seams)
  if (kind === 'glossy-glass') {
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext('2d')!;

    const hi = base.clone().lerp(new THREE.Color('#ffffff'), 0.1);
    const lo = base.clone().multiplyScalar(0.82);

    // Subtle luxury vertical depth & subsurface sheen gradient
    const g = cCtx.createLinearGradient(0, 0, size * 0.85, size);
    g.addColorStop(0, `#${hi.getHexString()}`);
    g.addColorStop(0.42, `#${base.getHexString()}`);
    g.addColorStop(0.78, `#${lo.getHexString()}`);
    g.addColorStop(1, `#${base.clone().lerp(hi, 0.35).getHexString()}`);
    cCtx.fillStyle = g;
    cCtx.fillRect(0, 0, size, size);

    // Subtle optical liquid-glass sheen highlight band for glossy glass
    const sheen = cCtx.createRadialGradient(
      size * 0.32,
      size * 0.28,
      20,
      size * 0.32,
      size * 0.28,
      size * 0.72
    );
    sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    cCtx.fillStyle = sheen;
    cCtx.fillRect(0, 0, size, size);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;

    return { map, bumpMap: null, bumpScale: 0 };
  }

  // 2. ARAMID / CARBON FIBER 2x2 DIAGONAL TWILL WEAVE (cylindrical fiber tows + micro-filaments)
  if (kind === 'aramid') {
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext('2d')!;
    const cImg = cCtx.createImageData(size, size);

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d')!;
    const bImg = bCtx.createImageData(size, size);

    // Subtle tinted dark carbon base derived from chosen colorway (in true sRGB space)
    const baseR = Math.max(24, Math.round(srgbR * 0.72));
    const baseG = Math.max(26, Math.round(srgbG * 0.72));
    const baseB = Math.max(30, Math.round(srgbB * 0.75));

    const cell = 16; // 32x32 tows per 512px tile
    for (let y = 0; y < size; y++) {
      const iy = Math.floor(y / cell);
      const ly = (y % cell) / cell; // 0..1 across cell Y

      for (let x = 0; x < size; x++) {
        const ix = Math.floor(x / cell);
        const lx = (x % cell) / cell; // 0..1 across cell X

        // True 2x2 diagonal twill weave: 2 warp over, 2 weft over, shifting by 1 each row
        const phase = (ix + iy) & 3;
        const isWarp = phase < 2;

        // Coordinate along tow (u) and across tow width (v)
        const u = isWarp ? ly : lx;
        const v = isWarp ? lx : ly;

        // Smooth cylindrical arch across tow width + dive-under taper at crossings
        const archAcross = Math.sin(v * Math.PI);
        const diveAlong = 0.62 + 0.38 * Math.sin((phase % 2 === 0 ? u * 0.5 : 0.5 + u * 0.5) * Math.PI);
        // Fine parallel carbon micro-filaments (5 filaments per tow)
        const filament = 0.92 + 0.08 * Math.sin(v * Math.PI * 10);

        // Interstitial resin gap darkening near cell borders
        const gapEdge = Math.min(v, 1 - v) < 0.08 ? 0.45 : 1.0;

        // Directional anisotropic sheen difference between warp and weft tows
        const dirSheen = isWarp ? 1.24 : 0.72;
        const height = Math.pow(archAcross, 0.55) * diveAlong * gapEdge;
        const lum = (0.28 + 0.72 * height * filament) * dirSheen;

        const idx = (y * size + x) * 4;
        cImg.data[idx] = Math.min(255, Math.round(baseR * lum + (isWarp ? 16 * height : 4)));
        cImg.data[idx + 1] = Math.min(255, Math.round(baseG * lum + (isWarp ? 17 * height : 5)));
        cImg.data[idx + 2] = Math.min(255, Math.round(baseB * lum + (isWarp ? 20 * height : 6)));
        cImg.data[idx + 3] = 255;

        const bv = Math.max(0, Math.min(255, Math.round(height * filament * 245)));
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 6);
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3, 6);
    bumpMap.anisotropy = 8;

    return { map, bumpMap, bumpScale: 0.026 };
  }

  // 3. VEGAN ECO-LEATHER (100% seamlessly tileable periodic Voronoi organic pebble grain)
  if (kind === 'eco-leather') {
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext('2d')!;
    const cImg = cCtx.createImageData(size, size);

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d')!;
    const bImg = bCtx.createImageData(size, size);

    // 22x22 periodic jittered Voronoi seed grid for authentic full-grain leather pebbles
    const gridN = 22;
    const ptX = new Float32Array(gridN * gridN);
    const ptY = new Float32Array(gridN * gridN);
    for (let gy = 0; gy < gridN; gy++) {
      for (let gx = 0; gx < gridN; gx++) {
        const i = gy * gridN + gx;
        ptX[i] = gx + 0.14 + rand() * 0.72;
        ptY[i] = gy + 0.14 + rand() * 0.72;
      }
    }

    const rBase = srgbR;
    const gBase = srgbG;
    const bBase = srgbB;

    for (let y = 0; y < size; y++) {
      const fy = (y / size) * gridN;
      const cy = Math.floor(fy);

      for (let x = 0; x < size; x++) {
        const fx = (x / size) * gridN;
        const cx = Math.floor(fx);

        let d1 = 99;
        let d2 = 99;

        for (let oy = -1; oy <= 1; oy++) {
          const ny = (cy + oy + gridN) % gridN;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = (cx + ox + gridN) % gridN;
            const i = ny * gridN + nx;
            const dx = ptX[i] + (cx + ox - nx) - fx;
            const dy = ptY[i] + (cy + oy - ny) - fy;
            // Slight organic anisotropy in leather pebbles
            const dist = Math.sqrt(dx * dx + dy * dy * 1.12);
            if (dist < d1) {
              d2 = d1;
              d1 = dist;
            } else if (dist < d2) {
              d2 = dist;
            }
          }
        }

        // Valley crease = small (d2 - d1); domed pebble crown = smooth plateau
        const edge = Math.min(1, (d2 - d1) * 3.1);
        const dome = Math.pow(edge, 0.58);
        // Subtle organic leather micro-pore texture
        const micro = (Math.sin(x * 0.9 + y * 0.4) * Math.cos(y * 0.8 - x * 0.3)) * 0.04;
        const hVal = Math.max(0, Math.min(1, dome * 0.94 + micro));

        // Realistic leather tonal variation: darker warm crevices + subtle satin crown lift
        // so pebble grain stays crisp and tactile even on dark finishes like Obsidian
        const shade = 0.74 + 0.34 * hVal;
        const crownLift = Math.pow(hVal, 2.2) * 14;
        const idx = (y * size + x) * 4;
        cImg.data[idx] = Math.min(255, Math.round(rBase * shade + crownLift));
        cImg.data[idx + 1] = Math.min(255, Math.round(gBase * shade + crownLift));
        cImg.data[idx + 2] = Math.min(255, Math.round(bBase * shade + crownLift));
        cImg.data[idx + 3] = 255;

        const bv = Math.round(hVal * 255);
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 6);
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3, 6);
    bumpMap.anisotropy = 8;

    return { map, bumpMap, bumpScale: 0.032 };
  }

  // 4. MATTE ACID-ETCHED FROSTED GLASS or MATTE SOFT-TOUCH POLYCARBONATE
  const isMatteGlass = kind === 'matte-glass';
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  // Multi-octave silky micro-crystalline frost (Gaussian sum of uniform noise)
  const strength = isMatteGlass ? 48 : 38;
  for (let i = 0; i < size * size; i++) {
    const gNoise = (rand() + rand() + rand() - 1.5) * 0.67; // smooth bell-curve grain
    const sparkle = isMatteGlass && rand() > 0.965 ? 18 : 0; // subtle acid-etched frost micro-crystal glints
    const bv = Math.max(0, Math.min(255, Math.round(128 + gNoise * strength + sparkle)));

    const tintShift = 1 + gNoise * (isMatteGlass ? 0.045 : 0.03);
    const sparkleLift = sparkle > 0 ? 6 : 0;
    const px = i * 4;
    cImg.data[px] = Math.min(255, Math.round(srgbR * tintShift + sparkleLift));
    cImg.data[px + 1] = Math.min(255, Math.round(srgbG * tintShift + sparkleLift));
    cImg.data[px + 2] = Math.min(255, Math.round(srgbB * tintShift + sparkleLift));
    cImg.data[px + 3] = 255;

    bImg.data[px] = bv;
    bImg.data[px + 1] = bv;
    bImg.data[px + 2] = bv;
    bImg.data[px + 3] = 255;
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 8);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 8);
  bumpMap.anisotropy = 8;

  return {
    map,
    bumpMap,
    bumpScale: isMatteGlass ? 0.0085 : 0.0095,
  };
}

/**
 * Procedural 512x512 seamless anisotropic brushed titanium / aluminum hairline bump map
 * for machined side rails.
 */
export function createBrushedMetalBumpMap(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const rand = createSeededRandom(4242);

  // Subtle alloy sheen horizontal bands
  for (let y = 0; y < size; y++) {
    const band = Math.round(124 + Math.sin((y / size) * Math.PI * 16) * 5 + (rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${band},${band},${band})`;
    ctx.fillRect(0, y, size, 1);
  }

  // Fine tapering brushed hairline strokes wrapping seamlessly in X
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 45 + rand() * 195;
    const bright = rand() > 0.48;
    const v = bright ? Math.round(148 + rand() * 52) : Math.round(68 + rand() * 44);
    const alpha = 0.16 + rand() * 0.28;
    const lw = rand() > 0.78 ? 1.5 : 1;

    const drawStroke = (ox: number) => {
      const grad = ctx.createLinearGradient(ox, y, ox + len, y);
      grad.addColorStop(0, `rgba(${v},${v},${v},0)`);
      grad.addColorStop(0.25, `rgba(${v},${v},${v},${alpha.toFixed(2)})`);
      grad.addColorStop(0.75, `rgba(${v},${v},${v},${alpha.toFixed(2)})`);
      grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(ox, y);
      ctx.lineTo(ox + len, y);
      ctx.stroke();
    };

    drawStroke(x);
    if (x + len > size) drawStroke(x - size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/* ============================================================================
 * INTERNAL CAD & TEARDOWN HARDWARE TEXTURES
 * ============================================================================ */

/**
 * Bright, unmistakable 512x512 SoC silicon package texture styled after flagship keynote
 * chip reveals (e.g. luminous Apple iridescent A18 Pro gradient, Snapdragon crimson flame,
 * Google Tensor 4-color bar, MediaTek amber-cyan prism) with BGA SMD caps & micro-details.
 */
export function createSocDieTexture(
  socId: string,
  socName: string,
  processNm: string
): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const style = SOC_VISUAL_STYLES[socId] ?? SOC_VISUAL_STYLES['sd-7pg3'];

  // Clean dark satin organic BGA package substrate
  ctx.fillStyle = '#0c121b';
  ctx.fillRect(0, 0, S, S);

  // Subtle substrate metallic trace grid
  ctx.strokeStyle = hexAlpha(style.glowHex, 0.14);
  ctx.lineWidth = 2;
  for (let i = 20; i < S; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 12);
    ctx.lineTo(i, S - 12);
    ctx.stroke();
  }

  // Outer package border with subtle tinted gleam
  ctx.strokeStyle = hexAlpha(style.borderHex, 0.45);
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, S - 20, S - 20);

  // Perimeter 01005 SMD decoupling capacitors around the silicon die
  const drawCap = (x: number, y: number, horiz: boolean) => {
    const cw = horiz ? 20 : 10;
    const ch = horiz ? 10 : 20;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x, y, cw, ch);
    ctx.fillStyle = '#b45309';
    if (horiz) ctx.fillRect(x + 4, y + 1, cw - 8, ch - 2);
    else ctx.fillRect(x + 1, y + 4, cw - 2, ch - 8);
  };

  for (let i = 0; i < 10; i++) {
    const pos = 74 + i * 38;
    drawCap(pos, 22, true);
    drawCap(pos, S - 32, true);
    drawCap(22, pos, false);
    drawCap(S - 32, pos, false);
  }

  // Central bright, distinct flagship silicon die
  const diePad = 52;
  const dieS = S - diePad * 2;
  const [c0, c1, c2, c3] = style.dieStops;

  ctx.save();
  roundRect(ctx, diePad, diePad, dieS, dieS, 16);
  ctx.clip();

  if (socId === 'a20-pro') {
    // Iconic Apple A20 Pro (2nm) bright iridescent keynote style: luminous cyan->violet->magenta->gold glow!
    const bg = ctx.createLinearGradient(diePad, diePad, diePad + dieS, diePad + dieS);
    bg.addColorStop(0, '#06b6d4');
    bg.addColorStop(0.32, '#6366f1');
    bg.addColorStop(0.68, '#d946ef');
    bg.addColorStop(1, '#fb923c');
    ctx.fillStyle = bg;
    ctx.fillRect(diePad, diePad, dieS, dieS);

    // Sleek central brushed dark-glass silicon tile leaving a bright glowing Apple rainbow rim!
    const innerPad = diePad + 24;
    const innerS = dieS - 48;
    const coreGrad = ctx.createLinearGradient(innerPad, innerPad, innerPad + innerS, innerPad + innerS);
    coreGrad.addColorStop(0, '#1e1b4b');
    coreGrad.addColorStop(0.5, '#11102a');
    coreGrad.addColorStop(1, '#2a1238');
    ctx.fillStyle = coreGrad;
    roundRect(ctx, innerPad, innerPad, innerS, innerS, 14);
    ctx.fill();

    // Luminous diagonal Apple sheen bloom across center
    ctx.globalCompositeOperation = 'screen';
    const sheen = ctx.createRadialGradient(S * 0.34, S * 0.32, 10, S * 0.5, S * 0.5, dieS * 0.72);
    sheen.addColorStop(0, 'rgba(125, 211, 252, 0.78)');
    sheen.addColorStop(0.45, 'rgba(232, 121, 249, 0.44)');
    sheen.addColorStop(0.78, 'rgba(251, 146, 60, 0.30)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(diePad, diePad, dieS, dieS);
    ctx.globalCompositeOperation = 'source-over';
  } else if (socId === 'a19') {
    // Sleek Apple A19 (3nm) keynote style: crisp sapphire-cobalt->indigo->violet luminous border & brushed dark core
    const bg = ctx.createLinearGradient(diePad, diePad, diePad + dieS, diePad + dieS);
    bg.addColorStop(0, '#38bdf8');
    bg.addColorStop(0.48, '#6366f1');
    bg.addColorStop(1, '#a855f7');
    ctx.fillStyle = bg;
    ctx.fillRect(diePad, diePad, dieS, dieS);

    const innerPad = diePad + 22;
    const innerS = dieS - 44;
    const coreGrad = ctx.createLinearGradient(innerPad, innerPad, innerPad + innerS, innerPad + innerS);
    coreGrad.addColorStop(0, '#0f1d3a');
    coreGrad.addColorStop(0.5, '#11182f');
    coreGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = coreGrad;
    roundRect(ctx, innerPad, innerPad, innerS, innerS, 14);
    ctx.fill();

    ctx.globalCompositeOperation = 'screen';
    const sheen = ctx.createRadialGradient(S * 0.36, S * 0.30, 10, S * 0.5, S * 0.5, dieS * 0.68);
    sheen.addColorStop(0, 'rgba(186, 230, 253, 0.72)');
    sheen.addColorStop(0.5, 'rgba(129, 140, 248, 0.38)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(diePad, diePad, dieS, dieS);
    ctx.globalCompositeOperation = 'source-over';
  } else if (socId === 'tensor-g4') {
    // Google Tensor G4: sleek bright titanium-slate die with iconic vivid 4-color Google bar
    const bg = ctx.createLinearGradient(diePad, diePad, diePad + dieS, diePad + dieS);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(0.5, '#0f172a');
    bg.addColorStop(1, '#1e3a5f');
    ctx.fillStyle = bg;
    ctx.fillRect(diePad, diePad, dieS, dieS);

    // Vivid 4-color top & bottom signature Google Tensor bars
    const gColors = ['#4285f4', '#ea4335', '#fbbc05', '#34a853'];
    const segW = dieS / 4;
    gColors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(diePad + i * segW, diePad, segW + 1, 28);
      ctx.fillRect(diePad + i * segW, diePad + dieS - 22, segW + 1, 22);
    });

    ctx.globalCompositeOperation = 'screen';
    const glow = ctx.createRadialGradient(S * 0.5, S * 0.48, 20, S * 0.5, S * 0.48, dieS * 0.55);
    glow.addColorStop(0, 'rgba(96, 165, 250, 0.38)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(diePad, diePad, dieS, dieS);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    // Vivid full-gradient Snapdragon / Dimensity flagship silicon package
    const bg = ctx.createLinearGradient(diePad, diePad, diePad + dieS, diePad + dieS);
    bg.addColorStop(0, c0);
    bg.addColorStop(0.38, c1);
    bg.addColorStop(0.72, c2);
    bg.addColorStop(1, c3);
    ctx.fillStyle = bg;
    ctx.fillRect(diePad, diePad, dieS, dieS);

    // Luminous radial keynote highlight + crisp geometric wafer facets
    ctx.globalCompositeOperation = 'screen';
    const rad = ctx.createRadialGradient(S * 0.36, S * 0.34, 15, S * 0.5, S * 0.5, dieS * 0.7);
    rad.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
    rad.addColorStop(0.5, hexAlpha(style.glowHex, 0.32));
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(diePad, diePad, dieS, dieS);
    ctx.globalCompositeOperation = 'source-over';

    // Subtle dark satin vignette behind typography so lettering pops unmistakably
    const textPlate = ctx.createRadialGradient(S / 2, S / 2, 30, S / 2, S / 2, dieS * 0.52);
    textPlate.addColorStop(0, 'rgba(8, 12, 22, 0.52)');
    textPlate.addColorStop(1, 'rgba(8, 12, 22, 0.14)');
    ctx.fillStyle = textPlate;
    ctx.fillRect(diePad, diePad, dieS, dieS);
  }
  ctx.restore();

  // Bright machined metallic edge bevel
  ctx.strokeStyle = style.borderHex;
  ctx.lineWidth = 5;
  roundRect(ctx, diePad, diePad, dieS, dieS, 16);
  ctx.stroke();

  // Gold Pin-1 corner fiducial dot
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(32, 32, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Bright Keynote Typography
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 16;

  if (socId === 'a20-pro') {
    const txtGrad = ctx.createLinearGradient(S * 0.25, 165, S * 0.75, 290);
    txtGrad.addColorStop(0, '#cffafe');
    txtGrad.addColorStop(0.45, '#ffffff');
    txtGrad.addColorStop(0.75, '#f5d0fe');
    txtGrad.addColorStop(1, '#fed7aa');
    ctx.fillStyle = txtGrad;
    ctx.font = '800 112px "Space Grotesk", sans-serif';
    ctx.fillText('A20', S / 2, 252);
    ctx.font = '700 52px "Space Grotesk", sans-serif';
    ctx.fillText('PRO', S / 2, 312);
  } else if (socId === 'a19') {
    const txtGrad = ctx.createLinearGradient(S * 0.25, 170, S * 0.75, 300);
    txtGrad.addColorStop(0, '#e0f2fe');
    txtGrad.addColorStop(0.5, '#ffffff');
    txtGrad.addColorStop(1, '#ddd6fe');
    ctx.fillStyle = txtGrad;
    ctx.font = '800 124px "Space Grotesk", sans-serif';
    ctx.fillText('A19', S / 2, 276);
  } else if (socId === 'sd-8-elite') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px "Space Grotesk", sans-serif';
    ctx.fillText('SNAPDRAGON', S / 2, 184);
    ctx.font = '800 106px "Space Grotesk", sans-serif';
    ctx.fillText('8', S / 2, 276);
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 44px "Space Grotesk", sans-serif';
    ctx.fillText('ELITE', S / 2, 324);
  } else if (socId === 'dimensity-9400') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px "Space Grotesk", sans-serif';
    ctx.fillText('DIMENSITY', S / 2, 198);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 92px "Space Grotesk", sans-serif';
    ctx.fillText('9400', S / 2, 290);
  } else if (socId === 'tensor-g4') {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 34px "Space Grotesk", sans-serif';
    ctx.fillText('TENSOR', S / 2, 200);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 104px "Space Grotesk", sans-serif';
    ctx.fillText('G4', S / 2, 296);
  } else {
    const words = socName.split(' ');
    const line1 = words.slice(0, 1).join(' ').toUpperCase();
    const line2 = words.slice(1).join(' ').toUpperCase();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = '700 34px "Space Grotesk", sans-serif';
    ctx.fillText(line1, S / 2, 208);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 58px "Space Grotesk", sans-serif';
    ctx.fillText(line2, S / 2, 274);
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = '600 24px "IBM Plex Mono", monospace';
  ctx.fillText(`${processNm.toUpperCase()} SILICON`, S / 2, 368);
  ctx.restore();

  // Micro 2D DataMatrix laser code in bottom-right
  drawMiniDataMatrix(
    ctx,
    diePad + dieS - 78,
    diePad + dieS - 78,
    52,
    10,
    7731,
    'rgba(255, 255, 255, 0.65)'
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Laser-etched 512x768 Copper Vapor Chamber / Pyrolytic Graphite texture with stamped
 * capillary channels, vacuum-sealed weld flange, dimple pillar grid, and TDP badge.
 */
export function createVaporChamberTexture(
  shortName: string,
  capacityW: number,
  isGraphite: boolean
): THREE.CanvasTexture {
  const W = 512;
  const H = 768;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Metallic annealed copper or pyrolytic graphite base gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (isGraphite) {
    bg.addColorStop(0, '#2a3441');
    bg.addColorStop(0.45, '#1d2530');
    bg.addColorStop(0.85, '#252e3a');
    bg.addColorStop(1, '#181f29');
  } else {
    bg.addColorStop(0, '#c87a44');
    bg.addColorStop(0.35, '#a85a2a');
    bg.addColorStop(0.7, '#bf6e3a');
    bg.addColorStop(1, '#8c471e');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle brushed metal / graphite grain
  const rand = createSeededRandom(6123);
  for (let i = 0; i < 420; i++) {
    const y = rand() * H;
    ctx.fillStyle = isGraphite ? 'rgba(255,255,255,0.025)' : 'rgba(255,230,200,0.04)';
    ctx.fillRect(0, y, W, 1.5);
  }

  // Crimped vacuum-sealed outer flange border + laser spot-weld dots
  ctx.strokeStyle = isGraphite ? 'rgba(148, 163, 184, 0.4)' : 'rgba(255, 232, 205, 0.52)';
  ctx.lineWidth = 6;
  roundRect(ctx, 18, 18, W - 36, H - 36, 20);
  ctx.stroke();

  ctx.strokeStyle = isGraphite ? 'rgba(15, 23, 42, 0.5)' : 'rgba(92, 40, 12, 0.45)';
  ctx.lineWidth = 3;
  roundRect(ctx, 30, 30, W - 60, H - 60, 14);
  ctx.stroke();

  // Perimeter laser spot-weld marks
  ctx.fillStyle = isGraphite ? 'rgba(203, 213, 225, 0.35)' : 'rgba(255, 237, 213, 0.55)';
  for (let y = 52; y <= H - 52; y += 36) {
    ctx.beginPath();
    ctx.arc(24, y, 3.2, 0, Math.PI * 2);
    ctx.arc(W - 24, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let x = 52; x <= W - 52; x += 36) {
    ctx.beginPath();
    ctx.arc(x, 24, 3.2, 0, Math.PI * 2);
    ctx.arc(x, H - 24, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stamped longitudinal capillary fluid channels
  for (let x = 66; x <= W - 66; x += 42) {
    ctx.strokeStyle = isGraphite ? 'rgba(0, 0, 0, 0.22)' : 'rgba(92, 38, 10, 0.32)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, 62);
    ctx.lineTo(x, H - 62);
    ctx.stroke();

    ctx.strokeStyle = isGraphite ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 228, 196, 0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 2, 62);
    ctx.lineTo(x - 2, H - 62);
    ctx.stroke();
  }

  // Sintered copper micro-pillar dimple matrix (vapor chamber support dots)
  if (!isGraphite) {
    for (let y = 84; y <= H - 84; y += 34) {
      for (let x = 87; x <= W - 87; x += 42) {
        ctx.fillStyle = 'rgba(92, 38, 10, 0.28)';
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 232, 204, 0.34)';
        ctx.beginPath();
        ctx.arc(x - 1, y - 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Center laser-etched technical nameplate
  ctx.fillStyle = isGraphite ? 'rgba(15, 23, 42, 0.65)' : 'rgba(78, 32, 10, 0.44)';
  roundRect(ctx, 74, 296, W - 148, 176, 14);
  ctx.fill();
  ctx.strokeStyle = isGraphite ? 'rgba(226, 232, 240, 0.32)' : 'rgba(255, 237, 213, 0.48)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = isGraphite ? 'rgba(241, 245, 249, 0.94)' : 'rgba(255, 247, 237, 0.96)';
  ctx.font = '700 36px "Space Grotesk", sans-serif';
  ctx.fillText(shortName.toUpperCase(), W / 2, 358);

  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillText(`THERMAL: ${capacityW}W TDP`, W / 2, 404);

  ctx.fillStyle = isGraphite ? 'rgba(148, 163, 184, 0.82)' : 'rgba(254, 215, 170, 0.86)';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText(isGraphite ? 'MULTI-LAYER PYRO-GRAPHITE' : '2-PHASE VACUUM COPPER VC', W / 2, 444);

  // Subtle thermal flow chevrons top & bottom
  ctx.strokeStyle = isGraphite ? 'rgba(226, 232, 240, 0.35)' : 'rgba(255, 240, 220, 0.5)';
  ctx.lineWidth = 3;
  [164, 594].forEach((cy, idx) => {
    const dir = idx === 0 ? -1 : 1;
    for (let k = 0; k < 2; k++) {
      const y = cy + k * 20 * dir;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 26, y - 10 * dir);
      ctx.lineTo(W / 2, y + 6 * dir);
      ctx.lineTo(W / 2 + 26, y - 10 * dir);
      ctx.stroke();
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an ultra-realistic 768x1152 laminated lithium pouch battery texture
 * with foil creases, Kapton BMS tape, warnings, CE/UL/WEEE/Recycle icons, and DataMatrix.
 */
export function createBatteryTexture(
  mah: number,
  wh: number,
  chemShort: string,
  isDarkCad: boolean
): THREE.CanvasTexture {
  const W = 768;
  const H = 1152;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Matte dark aluminum-polymer pouch foil base
  const foil = ctx.createLinearGradient(0, 0, W, H);
  if (isDarkCad) {
    foil.addColorStop(0, '#1e2736');
    foil.addColorStop(0.35, '#18202c');
    foil.addColorStop(0.7, '#202a38');
    foil.addColorStop(1, '#141a24');
  } else {
    foil.addColorStop(0, '#2a303a');
    foil.addColorStop(0.4, '#21262e');
    foil.addColorStop(0.75, '#2b313c');
    foil.addColorStop(1, '#1c2128');
  }
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, W, H);

  // Subtle foil pouch pillowing & diagonal laminated creases
  const pillow = ctx.createRadialGradient(W * 0.48, H * 0.52, 80, W * 0.5, H * 0.5, W * 0.72);
  pillow.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
  pillow.addColorStop(0.72, 'rgba(255, 255, 255, 0.01)');
  pillow.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = pillow;
  ctx.fillRect(0, 0, W, H);

  // Realistic corner foil fold creases
  const creases: Array<[number, number, number, number]> = [
    [0, 140, 140, 62],
    [W, 180, W - 130, 88],
    [0, H - 190, 165, H - 80],
    [W, H - 220, W - 150, H - 95],
    [110, 420, 660, 560],
  ];
  creases.forEach(([x1, y1, x2, y2], idx) => {
    const cg = ctx.createLinearGradient(x1, y1, x2, y2);
    cg.addColorStop(0, 'rgba(255,255,255,0)');
    cg.addColorStop(0.5, idx === 4 ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.075)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = cg;
    ctx.lineWidth = idx === 4 ? 26 : 12;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  // Crimped pouch side-seam borders
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  // Translucent Amber Kapton BMS insulation tape along top edge
  const kapton = ctx.createLinearGradient(0, 0, 0, 74);
  kapton.addColorStop(0, '#f59e0b');
  kapton.addColorStop(0.55, '#d97706');
  kapton.addColorStop(1, '#b45309');
  ctx.fillStyle = kapton;
  ctx.fillRect(0, 0, W, 68);
  ctx.fillStyle = 'rgba(255, 251, 235, 0.25)';
  ctx.fillRect(0, 12, W, 6);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(0, 66, W, 4);

  // Header & Spec Typography
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillText('LI-POLYMER CELL // PHONECAD', 52, 150);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 92px "Space Grotesk", sans-serif';
  ctx.fillText(`${mah} mAh`, 52, 264);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
  ctx.font = '600 36px "IBM Plex Mono", monospace';
  ctx.fillText(`${wh} Wh · ${chemShort.toUpperCase()}`, 52, 326);

  // Technical divider
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(52, 368, W - 104, 3);

  // Electrical specification table
  ctx.fillStyle = 'rgba(203, 213, 225, 0.82)';
  ctx.font = '500 24px "IBM Plex Mono", monospace';
  ctx.fillText('NOMINAL VOLTAGE : 3.88 Vdc', 52, 424);
  ctx.fillText('LIMITED CHARGE  : 4.48 Vdc', 52, 462);
  ctx.fillText('PACK MODEL      : PC-2026-HP', 52, 500);
  ctx.fillText('BMS PROTECTION  : OCP / OVP / NTC', 52, 538);

  // Caution warning box with vector triangle
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.48)';
  ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
  ctx.lineWidth = 2.5;
  roundRect(ctx, 52, 584, W - 104, 126, 12);
  ctx.fill();
  ctx.stroke();

  // Warning triangle icon
  ctx.strokeStyle = '#fbbf24';
  ctx.fillStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(106, 614);
  ctx.lineTo(138, 674);
  ctx.lineTo(74, 674);
  ctx.closePath();
  ctx.stroke();
  ctx.font = '700 32px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 106, 666);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(254, 243, 199, 0.9)';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillText('CAUTION // HIGH ENERGY DENSITY', 164, 632);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.font = '400 19px "IBM Plex Mono", monospace';
  ctx.fillText('Do not crush, puncture, short-circuit,', 164, 664);
  ctx.fillText('incinerate or heat above 60°C (140°F).', 164, 690);

  // Regulatory & Technical Compliance Icons row (CE, UL, Li-ion Recycle, WEEE bin)
  const iconY = 788;
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';

  // 1. CE mark
  ctx.font = '700 54px "Space Grotesk", sans-serif';
  ctx.fillText('CE', 54, iconY + 46);

  // 2. UL-style circular mark
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(196, iconY + 26, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 28px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UL', 196, iconY + 35);
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText('LISTED', 196, iconY + 72);

  // 3. Crossed-out WEEE Wheelie Bin
  const binX = 286;
  ctx.strokeRect(binX, iconY + 4, 34, 42);
  ctx.beginPath();
  ctx.moveTo(binX - 4, iconY + 4);
  ctx.lineTo(binX + 38, iconY + 4);
  ctx.moveTo(binX - 8, iconY - 4);
  ctx.lineTo(binX + 42, iconY + 52);
  ctx.moveTo(binX + 42, iconY - 4);
  ctx.lineTo(binX - 8, iconY + 52);
  ctx.stroke();
  ctx.fillRect(binX - 4, iconY + 54, 42, 5);

  // 4. Li-ion Recycle Emblem
  const recX = 398;
  ctx.beginPath();
  ctx.arc(recX, iconY + 26, 28, 0.2, Math.PI * 1.85);
  ctx.stroke();
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('Li-ion', recX, iconY + 32);
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText('RECYCLE', recX, iconY + 72);

  // 2D DataMatrix QR code on right side of icons
  drawMiniDataMatrix(ctx, W - 184, iconY - 12, 132, 14, 3091, 'rgba(241, 245, 249, 0.85)');

  // Bottom Barcode + Serial Number
  ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
  const bcRand = createSeededRandom(5510);
  let bx = 52;
  while (bx < W - 64) {
    const bw = bcRand() > 0.6 ? 8 : 4;
    ctx.fillRect(bx, 954, bw, 94);
    bx += bw + (bcRand() > 0.5 ? 6 : 4);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText(`SN: PC-${mah}-2026-0941A-LOT08`, W / 2, 1084);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates an ultra-detailed 512x1024 PCB mainboard texture with FR-4 weave,
 * 45° copper bus traces, serpentine differential pairs, SMD resistor/capacitor clusters,
 * ENIG gold pads & vias, EMI shield mounting frames, and crisp white silkscreen.
 */
export function createPcbTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(8088);

  // Rich flagship emerald-slate solder mask
  const maskGrad = ctx.createLinearGradient(0, 0, W, H);
  maskGrad.addColorStop(0, '#0f3d26');
  maskGrad.addColorStop(0.5, '#134e31');
  maskGrad.addColorStop(1, '#0b321e');
  ctx.fillStyle = maskGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle internal FR-4 fiberglass micro-weave
  ctx.strokeStyle = 'rgba(134, 239, 172, 0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i < H; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(W, i);
    ctx.stroke();
  }
  for (let i = 0; i < W; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, H);
    ctx.stroke();
  }

  // Copper ground pours (slightly lighter green regions beneath solder mask)
  ctx.fillStyle = 'rgba(34, 197, 94, 0.14)';
  roundRect(ctx, 24, 30, 464, 260, 12);
  ctx.fill();
  roundRect(ctx, 28, 360, 456, 310, 12);
  ctx.fill();
  roundRect(ctx, 32, 720, 448, 265, 12);
  ctx.fill();

  // High-speed 45° chamfered copper bus trace bundles
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.34)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 24; i++) {
    const x = 22 + i * 19.5;
    const bendY = 180 + (i % 6) * 44;
    const shift = i % 2 === 0 ? 18 : -16;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, bendY);
    ctx.lineTo(x + shift, bendY + 28);
    ctx.lineTo(x + shift, bendY + 260);
    ctx.lineTo(x, bendY + 288);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  // Serpentine length-matched DDR / MIPI differential bus traces
  ctx.strokeStyle = 'rgba(134, 239, 172, 0.44)';
  ctx.lineWidth = 2;
  for (let lane = 0; lane < 4; lane++) {
    const baseY = 304 + lane * 12;
    ctx.beginPath();
    ctx.moveTo(40, baseY);
    for (let x = 70; x < 440; x += 26) {
      ctx.lineTo(x, baseY);
      ctx.lineTo(x + 6, baseY - 6);
      ctx.lineTo(x + 14, baseY + 6);
      ctx.lineTo(x + 20, baseY);
    }
    ctx.lineTo(472, baseY);
    ctx.stroke();
  }

  // Gold ENIG EMI shield mounting frames (broken perimeter solder pads)
  const drawShieldFrame = (x: number, y: number, w: number, h: number) => {
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 5;
    ctx.setLineDash([18, 10]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
  };
  drawShieldFrame(42, 62, 428, 210);
  drawShieldFrame(48, 392, 416, 250);
  drawShieldFrame(56, 756, 400, 198);

  // Miniature QFN / PMIC / RF IC packages inside shield zones
  const ics: Array<[number, number, number, number, string]> = [
    [82, 106, 118, 118, 'PMIC-84'],
    [276, 102, 154, 126, 'UFS-4.0'],
    [94, 434, 134, 152, 'RF-5G'],
    [282, 444, 140, 128, 'MODEM'],
    [104, 796, 116, 114, 'AUDIO'],
    [274, 792, 136, 122, 'CHG-IC'],
  ];

  for (const [ix, iy, iw, ih, tag] of ics) {
    // Silver QFN lead pins
    ctx.fillStyle = '#cbd5e1';
    for (let px = ix + 10; px < ix + iw - 10; px += 12) {
      ctx.fillRect(px, iy - 5, 5, 5);
      ctx.fillRect(px, iy + ih, 5, 5);
    }
    for (let py = iy + 10; py < iy + ih - 10; py += 12) {
      ctx.fillRect(ix - 5, py, 5, 5);
      ctx.fillRect(ix + iw, py, 5, 5);
    }
    // Dark epoxy package body
    ctx.fillStyle = '#181c24';
    roundRect(ctx, ix, iy, iw, ih, 4);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pin-1 laser dot & silkscreen label
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(ix + 14, iy + 14, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.fillText(tag, ix + iw / 2, iy + ih / 2 + 6);
  }

  // Realistic SMD 0402 ceramic capacitor & black resistor clusters
  const smdZones: Array<[number, number, number, number]> = [
    [60, 236, 390, 28],
    [60, 354, 390, 26],
    [60, 662, 390, 34],
    [60, 964, 390, 34],
  ];

  for (const [zx, zy, zw, zh] of smdZones) {
    for (let cx = zx; cx < zx + zw; cx += 24) {
      if (rand() > 0.82) continue;
      const isResistor = rand() > 0.55;
      const yOff = zy + rand() * Math.max(2, zh - 12);
      // Silver solder terminations
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx, yOff, 16, 8);
      // Center body: warm tan for MLCC capacitor, dark charcoal for SMD resistor
      ctx.fillStyle = isResistor ? '#1e242c' : '#b4742a';
      ctx.fillRect(cx + 3.5, yOff + 0.5, 9, 7);
    }
  }

  // ENIG Gold ringed vias & BGA test-point pads
  for (let y = 36; y < H - 30; y += 44) {
    for (let x = 28; x < W - 24; x += 52) {
      if ((x + y) % 3 !== 0 && rand() > 0.35) continue;
      // Gold annular ring
      ctx.fillStyle = '#e2be4b';
      ctx.beginPath();
      ctx.arc(x, y, 5.2, 0, Math.PI * 2);
      ctx.fill();
      // Dark drilled via hole
      ctx.fillStyle = '#091f14';
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Gold fiducial registration targets at board corners
  [
    [24, 24],
    [W - 24, 24],
    [24, H - 24],
    [W - 24, H - 24],
  ].forEach(([fx, fy]) => {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fx, fy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Crisp White Engineering Silkscreen Markings
  ctx.fillStyle = 'rgba(248, 250, 252, 0.82)';
  ctx.textAlign = 'left';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillText('PHONECAD-MLB-R2.4 // 10-LAYER HDI', 48, 48);
  ctx.fillText('J1-CAM   U101   R42   C118', 48, 384);
  ctx.fillText('J3-DISP  J4-BATT  TP14  GND', 48, 742);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/* ============================================================================
 * SHARED CANVAS DRAWING UTILITIES
 * ============================================================================ */

function drawMiniDataMatrix(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  cells: number,
  seed: number,
  color: string
) {
  const rand = createSeededRandom(seed);
  const cell = size / cells;
  ctx.save();
  ctx.fillStyle = color;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      // Solid finder L-border on left and bottom, alternating clock on top/right
      const isFinder =
        gx === 0 ||
        gy === cells - 1 ||
        (gy === 0 && gx % 2 === 0) ||
        (gx === cells - 1 && gy % 2 === 1);
      if (isFinder || rand() > 0.48) {
        ctx.fillRect(x + gx * cell, y + gy * cell, Math.ceil(cell - 0.5), Math.ceil(cell - 0.5));
      }
    }
  }
  ctx.restore();
}

function toSrgb255(color: THREE.Color): [number, number, number] {
  const rgb = { r: 0, g: 0, b: 0 };
  color.getRGB(rgb, THREE.SRGBColorSpace);
  return [
    Math.round(Math.max(0, Math.min(1, rgb.r)) * 255),
    Math.round(Math.max(0, Math.min(1, rgb.g)) * 255),
    Math.round(Math.max(0, Math.min(1, rgb.b)) * 255),
  ];
}

function hexAlpha(hex: string, alpha: number): string {
  const [r, g, b] = toSrgb255(new THREE.Color(hex));
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
