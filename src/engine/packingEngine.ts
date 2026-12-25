import {
  BACK_MATERIALS,
  BATTERY_CHEMISTRIES,
  CAMERA_AUX_SENSORS,
  COOLING_OPTIONS,
  DISPLAY_PANELS,
  DISPLAY_SIZES,
  EXTRA_CAMERAS,
  FACE_ID_BOM_COST,
  FRAMES,
  GLYPH_STYLES,
  HAPTICS_OPTIONS,
  MAGSAFE_RING_SPEC,
  MAIN_CAMERAS,
  MEMORY_OPTIONS,
  REAR_SCREEN_SPEC,
  SOCS,
  SPEAKER_OPTIONS,
  TELEPHOTO_CAMERAS,
  ULTRAWIDE_CAMERAS,
  USB_OPTIONS,
  WIRELESS_CHARGING,
  findById,
  getScaledFrameBomCost,
} from '../data/components';
import {
  ComputedPhone,
  CostBreakdownItem,
  EngineeringWarning,
  PartPlacement,
  PhoneConfig,
  PhoneRadarScores,
} from '../types';

const BASE_RF_AND_ASSEMBLY_BOM = 34;
const BASE_MISC_WEIGHT_G = 14.5;

export function computePhone(config: PhoneConfig): ComputedPhone {
  const displaySize = findById(DISPLAY_SIZES, config.displaySizeId);
  const displayPanel = findById(DISPLAY_PANELS, config.displayPanelId);
  const frame = findById(FRAMES, config.frameId);
  const backMat = findById(BACK_MATERIALS, config.backMaterialId);
  const glyph = findById(GLYPH_STYLES, config.glyphStyle);
  const soc = findById(SOCS, config.socId);
  const memory = findById(MEMORY_OPTIONS, config.memoryId);
  const cooling = findById(COOLING_OPTIONS, config.coolingId);
  const mainCam = findById(MAIN_CAMERAS, config.mainCameraId);
  const uwCam = findById(ULTRAWIDE_CAMERAS, config.ultrawideId);
  const teleCam = findById(TELEPHOTO_CAMERAS, config.telephotoId);
  const extraCam = findById(EXTRA_CAMERAS, config.extraCameraId ?? 'extra-none');
  const battChem = findById(BATTERY_CHEMISTRIES, config.batteryChemistryId);
  const wireless = findById(WIRELESS_CHARGING, config.wirelessChargingId);
  const haptics = findById(HAPTICS_OPTIONS, config.hapticsId);
  const speaker = findById(SPEAKER_OPTIONS, config.speakerId);
  const usb = findById(USB_OPTIONS, config.usbId);

  // 1. OUTER X / Y DIMENSIONS FROM DISPLAY + BEZELS + FRAME WALLS
  const screenWidthMm = displaySize.activeWidthMm;
  const screenHeightMm = displaySize.activeHeightMm;
  const bezelWidthMm = displayPanel.bezelSideMm;
  const topBezel = displayPanel.bezelTopMm + speaker.extraBezelMm;
  const bottomBezel = displayPanel.bezelBottomMm + speaker.extraBezelMm;

  const bodyWidthMm = round2(screenWidthMm + displayPanel.bezelSideMm * 2 + frame.wallMm * 2);
  const bodyHeightMm = round2(screenHeightMm + topBezel + bottomBezel + frame.wallMm * 2);
  const screenOffsetYMm = round2((bottomBezel - topBezel) / 2);

  // User-controlled corner rounding + concentric active display corner radius
  const cornerRadiusMm = round2(
    Math.min(13.5, Math.max(2.5, config.cornerRadiusMm, 2.5))
  );
  const screenCornerRadiusMm = round2(
    Math.max(0.8, cornerRadiusMm - (displayPanel.bezelSideMm + frame.wallMm * 0.65))
  );
  const screenToBodyRatio = round1(
    ((screenWidthMm * screenHeightMm) / (bodyWidthMm * bodyHeightMm)) * 100
  );

  // 2. INTERNAL CAVITY DIMENSIONS (tight modern CNC structural wall clearance)
  const cavityWidthMm = round2(bodyWidthMm - frame.wallMm * 2 - 1.8);
  const cavityHeightMm = round2(bodyHeightMm - frame.wallMm * 2 - 2.0);

  const cavTopY = cavityHeightMm / 2;
  const cavBotY = -cavityHeightMm / 2;
  const cavLeftX = -cavityWidthMm / 2;
  const cavRightX = cavityWidthMm / 2;

  // Dynamic corner clearance based on user's chosen corner radius
  const cornerSafeInsetMm = round2(Math.max(2.0, cornerRadiusMm * 0.34));

  // 3. PRECISION EVEN-SPACING CAMERA BAY SOLVER (RING-FIRST + BOX-SAFE + QUAD-LENS + MULTI-SENSOR)
  const hasUw = uwCam.widthMm > 0;
  const hasTele = teleCam.widthMm > 0;
  const hasExtra = extraCam.widthMm > 0;

  // Outer metallic CNC bezel ring adds 1.8mm to outer ring base diameter (0.9mm radial wall)
  const RING_BEZEL_ADD_MM = 1.8;
  const maxActiveLensDiam = Math.max(
    mainCam.lensDiameterMm,
    hasUw ? uwCam.lensDiameterMm : 0,
    hasTele ? teleCam.lensDiameterMm : 0,
    hasExtra ? extraCam.lensDiameterMm : 0
  );

  const mainOuterDiam = config.uniformLensRings ? maxActiveLensDiam : mainCam.lensDiameterMm;
  const uwOuterDiam = hasUw
    ? config.uniformLensRings
      ? maxActiveLensDiam
      : uwCam.lensDiameterMm
    : 0;
  const teleOuterDiam = hasTele
    ? config.uniformLensRings
      ? maxActiveLensDiam
      : teleCam.lensDiameterMm
    : 0;
  const extraOuterDiam = hasExtra
    ? config.uniformLensRings
      ? maxActiveLensDiam
      : extraCam.lensDiameterMm
    : 0;

  const mainRingR = (mainOuterDiam + RING_BEZEL_ADD_MM) / 2;
  const uwRingR = hasUw ? (uwOuterDiam + RING_BEZEL_ADD_MM) / 2 : 0;
  const teleRingR = hasTele ? (teleOuterDiam + RING_BEZEL_ADD_MM) / 2 : 0;
  const extraRingR = hasExtra ? (extraOuterDiam + RING_BEZEL_ADD_MM) / 2 : 0;

  // Orient folded periscope tunnel along the open axis of each camera layout
  const isVisorLayout = config.cameraLayout === 'pill-visor';
  const isRearScreenLayout = config.cameraLayout === 'rear-screen';
  const rotatePeriscopeVertical =
    hasTele &&
    teleCam.isPeriscope &&
    (config.cameraLayout === 'corner-matrix' ||
      isVisorLayout ||
      isRearScreenLayout ||
      (config.cameraLayout === 'circular-deco' && !hasUw));

  const rotateExtraPeriVertical =
    hasExtra &&
    extraCam.isPeriscope &&
    (config.cameraLayout === 'corner-matrix' ||
      isVisorLayout ||
      isRearScreenLayout ||
      config.cameraLayout === 'circular-deco');

  const mainBoxW = mainCam.widthMm;
  const mainBoxH = mainCam.heightMm;
  const uwBoxW = uwCam.widthMm;
  const uwBoxH = uwCam.heightMm;
  const teleBoxW = rotatePeriscopeVertical ? teleCam.heightMm : teleCam.widthMm;
  const teleBoxH = rotatePeriscopeVertical ? teleCam.widthMm : teleCam.heightMm;
  const extraBoxW = rotateExtraPeriVertical ? extraCam.heightMm : extraCam.widthMm;
  const extraBoxH = rotateExtraPeriVertical ? extraCam.widthMm : extraCam.heightMm;

  let mainCamX = 0;
  let mainCamY = 0;
  let uwCamX = 0;
  let uwCamY = 0;
  let teleCamX = 0;
  let teleCamY = 0;
  let extraCamX = 0;
  let extraCamY = 0;

  let islandX = 0;
  let islandY = 0;
  let islandW = 0;
  let islandH = 0;
  let islandCornerR = 0;
  let flashPos = { x: 0, y: 0 };
  let lidarPos: { x: number; y: number } | null = null;
  let laserAfPos: { x: number; y: number } | null = null;
  let tempSensorPos: { x: number; y: number } | null = null;
  let micPos = { x: 0, y: 0 };
  let rearScreenBox: {
    x: number;
    y: number;
    w: number;
    h: number;
    cornerRadiusMm: number;
  } | null = null;
  let rearScreenTooNarrow = false;

  const topSafeY = cavTopY - Math.max(4.4, cornerSafeInsetMm + 1.2);
  const rightSafeX = cavRightX - Math.max(3.2, cornerSafeInsetMm * 0.92);
  const TARGET_RING_GAP = config.uniformLensRings ? 2.15 : 2.6;
  const ISLAND_PAD = 2.5;

  // Helper to stack active aux items cleanly down a vertical column
  const layoutVerticalAuxColumn = (colX: number, centerY: number, maxTopY: number) => {
    const items: { key: 'flash' | 'lidar' | 'laserAf' | 'temp' | 'mic'; r: number }[] = [
      { key: 'flash', r: 1.9 },
    ];
    if (config.hasLidarScanner) items.push({ key: 'lidar', r: 1.65 });
    if (config.hasLaserAutofocus) items.push({ key: 'laserAf', r: 1.5 });
    if (config.hasTempSensor) items.push({ key: 'temp', r: 1.65 });
    items.push({ key: 'mic', r: 0.9 });

    const gapY = 1.65;
    const relYs: number[] = [0];
    for (let i = 1; i < items.length; i++) {
      relYs.push(relYs[i - 1] - (items[i - 1].r + items[i].r + gapY));
    }
    const topExt = items[0].r;
    const botExt = relYs[relYs.length - 1] - items[items.length - 1].r;
    const midRel = (topExt + botExt) / 2;
    let shiftY = centerY - midRel;
    if (shiftY + topExt > maxTopY) {
      shiftY = maxTopY - topExt;
    }

    const out: Record<string, { x: number; y: number }> = {};
    items.forEach((it, idx) => {
      out[it.key] = { x: round2(colX), y: round2(relYs[idx] + shiftY) };
    });
    return {
      positions: out,
      topY: round2(shiftY + topExt),
      botY: round2(shiftY + botExt),
    };
  };

  let visorOverflowMm = 0;

  if (config.cameraLayout === 'vertical-pill' || config.cameraLayout === 'frameless-rings') {
    // Primary vertical column on shared X; when 4th extra camera is active, place it in a
    // sleek Galaxy S26 Ultra-style 3+1 staggered 2nd column beside the primary stack!
    const isFrameless = config.cameraLayout === 'frameless-rings';
    const useStaggered3Plus1 = hasExtra && hasUw && hasTele;

    const col1RingRs = [mainRingR];
    const col1BoxWs = [mainBoxW];
    if (hasUw) {
      col1RingRs.push(uwRingR);
      col1BoxWs.push(uwBoxW);
    }
    if (hasTele) {
      col1RingRs.push(teleRingR);
      col1BoxWs.push(teleBoxW);
    }
    if (hasExtra && !useStaggered3Plus1) {
      col1RingRs.push(extraRingR);
      col1BoxWs.push(extraBoxW);
    }

    const maxRingR = Math.max(...col1RingRs);
    const maxHalfBoxW = Math.max(...col1BoxWs) / 2;

    const colX = Math.min(rightSafeX - maxRingR - 1.0, cavRightX - 1.0 - maxHalfBoxW);

    const topCamTopClear = Math.max(mainRingR, mainBoxH / 2);
    mainCamX = colX;
    mainCamY = topSafeY - topCamTopClear;

    let prevY = mainCamY;
    let prevRingR = mainRingR;
    let prevHalfH = mainBoxH / 2;

    if (hasUw) {
      const step = Math.max(prevRingR + uwRingR + TARGET_RING_GAP, prevHalfH + uwBoxH / 2 + 0.8);
      uwCamX = colX;
      uwCamY = prevY - step;
      prevY = uwCamY;
      prevRingR = uwRingR;
      prevHalfH = uwBoxH / 2;
    }

    if (hasTele) {
      const step = Math.max(prevRingR + teleRingR + TARGET_RING_GAP, prevHalfH + teleBoxH / 2 + 0.8);
      teleCamX = colX;
      teleCamY = prevY - step;
      prevY = teleCamY;
      prevRingR = teleRingR;
      prevHalfH = teleBoxH / 2;
    }

    if (hasExtra && !useStaggered3Plus1) {
      const step = Math.max(prevRingR + extraRingR + TARGET_RING_GAP, prevHalfH + extraBoxH / 2 + 0.8);
      extraCamX = colX;
      extraCamY = prevY - step;
      prevY = extraCamY;
      prevRingR = extraRingR;
    }

    const ringTopY = mainCamY + mainRingR;
    const ringBotY = prevY - prevRingR;

    if (useStaggered3Plus1) {
      // Galaxy S26 Ultra-style 3+1 staggered column: Extra lens sits neatly beside UW in col2!
      const col2StepX = Math.max(
        maxRingR + extraRingR + TARGET_RING_GAP,
        maxHalfBoxW + extraBoxW / 2 + 0.9
      );
      extraCamX = round2(colX - col2StepX);
      extraCamY = round2(uwCamY);

      if (isFrameless) {
        islandX = round2((colX + extraCamX) / 2);
        islandY = round2((ringTopY + ringBotY) / 2);
        islandW = round2(colX + maxRingR - (extraCamX - extraRingR) + 4.4);
        islandH = round2(ringTopY - ringBotY + 4.4);
        islandCornerR = round2(Math.min(islandW, islandH) * 0.28);
      } else {
        // Vertical pill wraps the primary 3-lens column cleanly while extra lens sits neatly in the 2nd column
        const pillMaxX = colX + maxRingR + 2.2;
        const pillMinX = extraCamX - extraRingR - 2.2;
        islandX = round2((pillMaxX + pillMinX) / 2);
        islandY = round2((ringTopY + ringBotY) / 2);
        islandW = round2(pillMaxX - pillMinX);
        islandH = round2(ringTopY - ringBotY + 4.4);
        islandCornerR = round2(Math.min(islandW, islandH) * 0.30);
      }

      // Aux sensors stack cleanly above & below Extra lens in col2!
      flashPos = { x: extraCamX, y: round2(mainCamY + 0.4) };
      const lowerAuxStartY = extraCamY - extraRingR - 2.6;
      const lowerAuxItems: Array<'lidar' | 'laserAf' | 'temp' | 'mic'> = [];
      if (config.hasLidarScanner) lowerAuxItems.push('lidar');
      if (config.hasLaserAutofocus) lowerAuxItems.push('laserAf');
      if (config.hasTempSensor) lowerAuxItems.push('temp');
      lowerAuxItems.push('mic');

      lowerAuxItems.forEach((key, idx) => {
        const pt = { x: extraCamX, y: round2(lowerAuxStartY - idx * 3.8) };
        if (key === 'lidar') lidarPos = pt;
        else if (key === 'laserAf') laserAfPos = pt;
        else if (key === 'temp') tempSensorPos = pt;
        else micPos = pt;
      });
    } else {
      islandX = round2(colX);
      islandY = round2((ringTopY + ringBotY) / 2);
      islandW = round2(maxRingR * 2 + 4.4);
      islandH = round2(ringTopY - ringBotY + 4.4);
      islandCornerR = round2(Math.min(islandW, islandH) * 0.48);

      // Place all active aux sensors cleanly in a vertical telemetry strip beside the lens column (-X)
      const auxBaseEdgeX = isFrameless ? colX - maxRingR : islandX - islandW / 2;
      const auxX = auxBaseEdgeX - (isFrameless ? 4.4 : 4.2);
      const midY = (ringTopY + ringBotY) / 2;
      const auxCol = layoutVerticalAuxColumn(auxX, midY, topSafeY - 0.8);

      flashPos = auxCol.positions.flash;
      lidarPos = auxCol.positions.lidar ?? null;
      laserAfPos = auxCol.positions.laserAf ?? null;
      tempSensorPos = auxCol.positions.temp ?? null;
      micPos = auxCol.positions.mic;
    }
  } else if (config.cameraLayout === 'pill-visor') {
    // Pill Visor (Pixel 9/10 floating rounded bar inset cleanly from side rails)
    const maxRingR = Math.max(mainRingR, uwRingR, teleRingR, extraRingR);
    const maxHalfBoxH = Math.max(mainBoxH / 2, uwBoxH / 2, teleBoxH / 2, extraBoxH / 2);

    islandX = 0;
    islandW = round2(bodyWidthMm - frame.wallMm * 2 - 7.8);
    islandH = round2(Math.max(maxRingR * 2 + 5.2, 17.6));
    islandCornerR = round2(islandH * 0.48);

    // Keep visor bar cleanly below the phone's rounded upper corners and top earpiece
    const visorY = Math.min(
      topSafeY - maxHalfBoxH - 0.8,
      bodyHeightMm / 2 - frame.wallMm - Math.max(7.6, cornerRadiusMm * 0.78) - islandH / 2
    );

    const camList: { kind: 'main' | 'uw' | 'tele' | 'extra'; ringR: number; halfW: number }[] = [
      { kind: 'main', ringR: mainRingR, halfW: mainBoxW / 2 },
    ];
    if (hasUw) camList.push({ kind: 'uw', ringR: uwRingR, halfW: uwBoxW / 2 });
    if (hasTele) camList.push({ kind: 'tele', ringR: teleRingR, halfW: teleBoxW / 2 });
    if (hasExtra) camList.push({ kind: 'extra', ringR: extraRingR, halfW: extraBoxW / 2 });

    // Reserve clean 2-column micro-cluster zone on the right (-X) end for Flash + aux sensors
    const capCenterX = -(islandW / 2 - islandCornerR);
    const baseAuxCol1X = Math.min(capCenterX, -(islandW / 2 - Math.max(8.2, islandH * 0.42)));
    const maxLeftLensEdge = Math.min(
      islandW / 2 - 2.4,
      cavRightX - 1.0 - Math.max(0, mainBoxW / 2 - mainRingR)
    );
    const minRightLensEdge = baseAuxCol1X + 3.0;

    const sumRingD = camList.reduce((acc, c) => acc + c.ringR * 2, 0);
    const availSpan = maxLeftLensEdge - minRightLensEdge;
    const visorGap =
      camList.length > 1
        ? Math.max(1.2, Math.min(TARGET_RING_GAP, (availSpan - sumRingD) / (camList.length - 1)))
        : 0;

    // Compute relative positions along X (from +X rear-left to -X rear-right) with identical gaps
    const relX: number[] = [0];
    for (let i = 1; i < camList.length; i++) {
      const prev = camList[i - 1];
      const curr = camList[i];
      const step = Math.max(prev.ringR + curr.ringR + visorGap, prev.halfW + curr.halfW + 0.5);
      relX.push(relX[i - 1] - step);
    }

    const relMaxX = relX[0] + camList[0].ringR;
    const relMinX = relX[relX.length - 1] - camList[camList.length - 1].ringR;
    const requiredLensSpan = relMaxX - relMinX;
    if (requiredLensSpan > availSpan + 0.6) {
      visorOverflowMm = round2(requiredLensSpan - availSpan);
    }

    // Align cameras cleanly to the rear-left (+X) side of the visor whenever possible
    const leftAlignedShiftX = maxLeftLensEdge - relMaxX;
    const minAllowedShiftX = minRightLensEdge - relMinX;
    const shiftX = Math.max(minAllowedShiftX, leftAlignedShiftX);

    let rightmostLensEdge = 999;
    camList.forEach((cam, idx) => {
      const cx = relX[idx] + shiftX;
      rightmostLensEdge = Math.min(rightmostLensEdge, cx - cam.ringR);
      if (cam.kind === 'main') {
        mainCamX = cx;
        mainCamY = visorY;
      } else if (cam.kind === 'uw') {
        uwCamX = cx;
        uwCamY = visorY;
      } else if (cam.kind === 'tele') {
        teleCamX = cx;
        teleCamY = visorY;
      } else {
        extraCamX = cx;
        extraCamY = visorY;
      }
    });

    // Place Flash + active extra sensors + Mic in a balanced, cleanly inset cluster inside the -X pill cap
    const maxSafeAuxRightX = -(islandW / 2 - Math.max(4.4, islandCornerR * 0.56));
    const hasRightCol = config.hasTempSensor;
    const auxCol1X = round2(
      Math.max(
        maxSafeAuxRightX + (hasRightCol ? 4.2 : 0),
        Math.min(baseAuxCol1X + 1.0, rightmostLensEdge - 3.8)
      )
    );
    const auxCol2X = round2(Math.max(maxSafeAuxRightX, auxCol1X - 4.1));
    const hasMiddleSensor = config.hasLaserAutofocus;
    const topOffY = hasMiddleSensor ? 4.4 : 2.9;
    const botOffY = hasMiddleSensor ? -4.4 : -2.9;

    islandY = round2(visorY);
    flashPos = { x: auxCol1X, y: round2(visorY + topOffY) };
    laserAfPos = config.hasLaserAutofocus ? { x: auxCol1X, y: round2(visorY) } : null;
    lidarPos = config.hasLidarScanner ? { x: auxCol1X, y: round2(visorY + botOffY) } : null;
    tempSensorPos = config.hasTempSensor ? { x: auxCol2X, y: round2(visorY + 2.2) } : null;
    micPos = { x: hasRightCol ? auxCol2X : auxCol1X - 3.4, y: round2(visorY + (hasRightCol ? -2.4 : 0)) };
  } else if (config.cameraLayout === 'rear-screen') {
    // Xiaomi 17 Pro-style full-width rounded camera plateau with bright secondary AMOLED display on the rear-right (-X)!
    const activeExtras: { kind: 'uw' | 'tele' | 'extra'; ringR: number; boxW: number; boxH: number }[] = [];
    if (hasUw) activeExtras.push({ kind: 'uw', ringR: uwRingR, boxW: uwBoxW, boxH: uwBoxH });
    if (hasTele) activeExtras.push({ kind: 'tele', ringR: teleRingR, boxW: teleBoxW, boxH: teleBoxH });
    if (hasExtra) activeExtras.push({ kind: 'extra', ringR: extraRingR, boxW: extraBoxW, boxH: extraBoxH });

    const setSecPos = (kind: 'uw' | 'tele' | 'extra', x: number, y: number) => {
      if (kind === 'uw') {
        uwCamX = x;
        uwCamY = y;
      } else if (kind === 'tele') {
        teleCamX = x;
        teleCamY = y;
      } else {
        extraCamX = x;
        extraCamY = y;
      }
    };

    islandX = 0;
    islandW = round2(bodyWidthMm - frame.wallMm * 2 - 4.8);
    const islandRightEdgeX = islandW / 2; // rear-left (+X) edge of plateau
    const islandLeftEdgeX = -islandW / 2; // rear-right (-X) edge of plateau

    const firstBot = activeExtras[0];
    const col1MaxRingR = firstBot ? Math.max(mainRingR, firstBot.ringR) : mainRingR;
    const col1MaxHalfBoxW = firstBot ? Math.max(mainBoxW / 2, firstBot.boxW / 2) : mainBoxW / 2;
    const col1X = Math.min(islandRightEdgeX - col1MaxRingR - 2.6, cavRightX - 1.2 - col1MaxHalfBoxW);

    const rowGap = Math.max(2.0, TARGET_RING_GAP - 0.35);
    const vertStep1 = firstBot
      ? Math.max(mainRingR + firstBot.ringR + rowGap, mainBoxH / 2 + firstBot.boxH / 2 + 0.65)
      : 0;
    const c2Top = activeExtras[1];
    const c2Bot = activeExtras[2];
    const isTriangle3Cam = activeExtras.length === 2;

    const vertStep2 =
      c2Top && c2Bot
        ? Math.max(c2Top.ringR + c2Bot.ringR + rowGap, c2Top.boxH / 2 + c2Bot.boxH / 2 + 0.65)
        : 0;
    const sharedVertStep = Math.max(vertStep1, vertStep2);

    const topMaxR = c2Top && c2Bot ? Math.max(mainRingR, c2Top.ringR) : mainRingR;
    const botMaxR = firstBot
      ? c2Bot
        ? Math.max(firstBot.ringR, c2Bot.ringR)
        : firstBot.ringR
      : mainRingR;
    const lensStackH = firstBot ? sharedVertStep + topMaxR + botMaxR : mainRingR * 2;
    const minTriAuxH = isTriangle3Cam
      ? (c2Top?.ringR ?? 5) * 2 + (config.hasLidarScanner && config.hasTempSensor ? 15.0 : 13.4)
      : 0;
    islandH = round2(Math.max(30.5, lensStackH + 5.6, minTriAuxH));
    islandCornerR = round2(Math.min(8.4, islandH * 0.24));

    const plateauTopY = Math.min(
      topSafeY + 0.2,
      bodyHeightMm / 2 - frame.wallMm - Math.max(4.4, cornerRadiusMm * 0.48)
    );
    islandY = round2(plateauTopY - islandH / 2);

    const camCenterOffsetY = firstBot ? (botMaxR - topMaxR) / 2 : 0;
    const rowTopY = firstBot ? round2(islandY + sharedVertStep / 2 + camCenterOffsetY) : islandY;
    const rowBotY = firstBot ? round2(islandY - sharedVertStep / 2 + camCenterOffsetY) : islandY;

    mainCamX = round2(col1X);
    mainCamY = rowTopY;
    if (firstBot) {
      setSecPos(firstBot.kind, round2(col1X), rowBotY);
    }

    let camAreaMinX = col1X - col1MaxRingR;

    if (isTriangle3Cam && firstBot && c2Top) {
      // Classic Corner Matrix iPhone Pro 3-camera staggered triangle beside the Rear Screen!
      const c3Y = round2((rowTopY + rowBotY) / 2);
      const dyToMain = Math.abs(rowTopY - c3Y);
      const dyToC2 = Math.abs(rowBotY - c3Y);
      const triGap = Math.max(1.8, TARGET_RING_GAP - 0.3);

      const dxRingMain = Math.sqrt(
        Math.max(0, Math.pow(mainRingR + c2Top.ringR + triGap, 2) - dyToMain * dyToMain)
      );
      const dxRingC2 = Math.sqrt(
        Math.max(0, Math.pow(firstBot.ringR + c2Top.ringR + triGap, 2) - dyToC2 * dyToC2)
      );
      const dxBoxMain =
        dyToMain < mainBoxH / 2 + c2Top.boxH / 2 + 0.5 ? mainBoxW / 2 + c2Top.boxW / 2 + 0.65 : 0;
      const dxBoxC2 =
        dyToC2 < firstBot.boxH / 2 + c2Top.boxH / 2 + 0.5
          ? firstBot.boxW / 2 + c2Top.boxW / 2 + 0.65
          : 0;

      const c3X = round2(col1X - Math.max(dxRingMain, dxRingC2, dxBoxMain, dxBoxC2));
      setSecPos(c2Top.kind, c3X, c3Y);

      const islandTopY = islandY + islandH / 2;
      const islandBotY = islandY - islandH / 2;
      const upperY = round2((c3Y + c2Top.ringR + islandTopY) / 2);
      const lowerCenterY = round2((c3Y - c2Top.ringR + islandBotY) / 2);

      // Corner-matrix style Flash + Laser AF neatly above 3rd lens, LiDAR + IR Temp + Mic below!
      flashPos = { x: round2(c3X + (config.hasLaserAutofocus ? 2.4 : 0)), y: upperY };
      laserAfPos = config.hasLaserAutofocus ? { x: round2(c3X - 2.4), y: upperY } : null;

      const bothLower = config.hasLidarScanner && config.hasTempSensor;
      const lowerRowY = bothLower ? round2(lowerCenterY + 0.9) : lowerCenterY;
      lidarPos = config.hasLidarScanner
        ? { x: round2(c3X + (bothLower ? 2.4 : 0)), y: lowerRowY }
        : null;
      tempSensorPos = config.hasTempSensor
        ? { x: round2(c3X - (bothLower ? 2.4 : 0)), y: lowerRowY }
        : null;
      micPos = bothLower
        ? { x: round2(c3X), y: round2(Math.max(islandBotY + 1.8, lowerRowY - 2.5)) }
        : {
            x: round2(c3X + (config.hasTempSensor ? 3.2 : -3.2)),
            y: lowerRowY,
          };

      const auxMinX = Math.min(
        flashPos.x - 1.9,
        laserAfPos ? laserAfPos.x - 1.8 : 999,
        lidarPos ? lidarPos.x - 1.8 : 999,
        tempSensorPos ? tempSensorPos.x - 1.8 : 999,
        micPos.x - 0.9
      );
      camAreaMinX = Math.min(c3X - c2Top.ringR, auxMinX);
    } else if (c2Top && c2Bot) {
      // All 4 lenses occupy 2x2 grid: place Flash + aux sensors in a clean horizontal micro-strip just below the plateau!
      const col2MaxRingR = Math.max(c2Top.ringR, c2Bot.ringR);
      const col2MaxHalfBoxW = Math.max(c2Top.boxW / 2, c2Bot.boxW / 2);
      const colStep = Math.max(
        col1MaxRingR + col2MaxRingR + Math.max(1.8, TARGET_RING_GAP - 0.5),
        col1MaxHalfBoxW + col2MaxHalfBoxW + 0.65
      );
      const col2X = round2(col1X - colStep);

      setSecPos(c2Top.kind, col2X, rowTopY);
      setSecPos(c2Bot.kind, col2X, rowBotY);
      camAreaMinX = col2X - col2MaxRingR;

      const stripY = round2(islandY - islandH / 2 - 2.6);
      const auxItems: Array<'flash' | 'lidar' | 'laserAf' | 'temp' | 'mic'> = ['flash'];
      if (config.hasLidarScanner) auxItems.push('lidar');
      if (config.hasLaserAutofocus) auxItems.push('laserAf');
      if (config.hasTempSensor) auxItems.push('temp');
      auxItems.push('mic');
      const spacingX = 4.6;
      const startX = round2(col1X - 1.0);
      auxItems.forEach((k, idx) => {
        const pt = { x: round2(startX - idx * spacingX), y: stripY };
        if (k === 'flash') flashPos = pt;
        else if (k === 'lidar') lidarPos = pt;
        else if (k === 'laserAf') laserAfPos = pt;
        else if (k === 'temp') tempSensorPos = pt;
        else micPos = pt;
      });
    } else {
      // 1 or 2 lenses in col1: tuck Flash + aux sensors neatly in a centered vertical strip beside col1
      // with comfortable clearance from both the lenses and the secondary AMOLED display!
      const auxX = round2(col1X - col1MaxRingR - 3.6);
      const auxCol = layoutVerticalAuxColumn(auxX, islandY, islandY + islandH / 2 - 2.8);
      flashPos = auxCol.positions.flash;
      lidarPos = auxCol.positions.lidar ?? null;
      laserAfPos = auxCol.positions.laserAf ?? null;
      tempSensorPos = auxCol.positions.temp ?? null;
      micPos = auxCol.positions.mic;
      camAreaMinX = auxX - 2.6;
    }

    // Solve bezel-less Xiaomi 17 Pro secondary AMOLED rear display cleanly inset from plateau edges
    const scrPad = 1.85;
    const scrMaxX = camAreaMinX - 2.3;
    const scrMinX = islandLeftEdgeX + scrPad;
    const scrW = round2(scrMaxX - scrMinX);
    const scrH = round2(islandH - scrPad * 2);

    if (scrW < 14.5) {
      rearScreenTooNarrow = true;
    }

    rearScreenBox = {
      x: round2((scrMaxX + scrMinX) / 2),
      y: islandY,
      w: Math.max(12, scrW),
      h: Math.max(16, scrH),
      cornerRadiusMm: round2(Math.max(3.6, islandCornerR - scrPad * 0.85)),
    };
  } else if (config.cameraLayout === 'circular-deco') {
    // Centered circular camera ring with true radial containment & symmetric 1 / 2 / 3 / 4 (2×2) geometry
    const maxCircleDiam = round2(Math.min(cavityWidthMm - 3.6, bodyWidthMm - frame.wallMm * 2 - 5.2));
    const maxCircleR = maxCircleDiam / 2;

    const activeExtras: { kind: 'uw' | 'tele' | 'extra'; ringR: number; boxW: number; boxH: number }[] = [];
    if (hasUw) activeExtras.push({ kind: 'uw', ringR: uwRingR, boxW: uwBoxW, boxH: uwBoxH });
    if (hasTele) activeExtras.push({ kind: 'tele', ringR: teleRingR, boxW: teleBoxW, boxH: teleBoxH });
    if (hasExtra) activeExtras.push({ kind: 'extra', ringR: extraRingR, boxW: extraBoxW, boxH: extraBoxH });

    let circleR = 14;
    let relMain = { x: 0, y: 0 };
    let relUw = { x: 0, y: 0 };
    let relTele = { x: 0, y: 0 };
    let relExtra = { x: 0, y: 0 };
    let relFlash = { x: 0, y: 0 };
    let relLidar: { x: number; y: number } | null = null;
    let relLaserAf: { x: number; y: number } | null = null;
    let relTemp: { x: number; y: number } | null = null;
    let relMic = { x: 0, y: 0 };

    const assignSecondary = (kind: 'uw' | 'tele' | 'extra', pt: { x: number; y: number }) => {
      if (kind === 'uw') relUw = pt;
      else if (kind === 'tele') relTele = pt;
      else relExtra = pt;
    };

    if (activeExtras.length === 0) {
      relMain = { x: 0, y: 0 };
      circleR = Math.max(mainRingR + 7.4, 13.4);
      const rAux = circleR - 3.4;
      relFlash = { x: -rAux, y: 0 };
      relLidar = config.hasLidarScanner ? { x: rAux, y: 0 } : null;
      relLaserAf = config.hasLaserAutofocus ? { x: 0, y: rAux } : null;
      relTemp = config.hasTempSensor ? { x: -rAux * 0.62, y: -rAux * 0.78 } : null;
      relMic = { x: rAux * 0.62, y: -rAux * 0.78 };
    } else if (activeExtras.length === 1) {
      const sec = activeExtras[0];
      const step = Math.max(mainRingR + sec.ringR + TARGET_RING_GAP, mainBoxW / 2 + sec.boxW / 2 + 0.8);
      const totalSpan = step + mainRingR + sec.ringR;
      const x1 = totalSpan / 2 - mainRingR;
      const x2 = -(totalSpan / 2 - sec.ringR);

      relMain = { x: x1, y: 0 };
      assignSecondary(sec.kind, { x: x2, y: 0 });

      const maxReach = Math.max(Math.abs(x1) + mainRingR, Math.abs(x2) + sec.ringR);
      circleR = Math.min(maxCircleR, Math.max(maxReach + 3.2, Math.max(mainRingR, sec.ringR) + 7.6));

      const topSplit = config.hasLaserAutofocus ? 3.4 : 0;
      const topY = Math.min(
        Math.sqrt(Math.max(16, Math.pow(circleR - 3.4, 2) - topSplit * topSplit)),
        Math.max(Math.max(mainRingR, sec.ringR) + 3.2, circleR - 4.0)
      );
      relFlash = { x: -topSplit, y: topY };
      relLaserAf = config.hasLaserAutofocus ? { x: topSplit, y: topY } : null;

      const botSplit = config.hasLidarScanner && config.hasTempSensor ? 3.2 : 0;
      const botY = Math.min(
        Math.sqrt(Math.max(16, Math.pow(circleR - 3.4, 2) - botSplit * botSplit)),
        Math.max(Math.max(mainRingR, sec.ringR) + 3.2, circleR - 4.0)
      );
      relLidar = config.hasLidarScanner ? { x: -botSplit, y: -botY } : null;
      relTemp = config.hasTempSensor ? { x: botSplit, y: -botY } : null;
      relMic =
        config.hasLidarScanner && config.hasTempSensor
          ? { x: -6.4, y: -(botY - 1.6) }
          : { x: config.hasLidarScanner ? 3.6 : -3.6, y: -botY + 0.4 };
    } else if (activeExtras.length === 2) {
      const [c2, c3] = activeExtras;
      const solveTriangle = (gap: number) => {
        const topStep = Math.max(mainRingR + c2.ringR + gap, mainBoxW / 2 + c2.boxW / 2 + 0.8);
        const topSpan = topStep + mainRingR + c2.ringR;
        const xM = topSpan / 2 - mainRingR;
        const x2 = -(topSpan / 2 - c2.ringR);

        const reqDropMain = Math.sqrt(Math.max(0, Math.pow(mainRingR + c3.ringR + gap, 2) - xM * xM));
        const reqDrop2 = Math.sqrt(Math.max(0, Math.pow(c2.ringR + c3.ringR + gap, 2) - x2 * x2));
        const reqDropBox = Math.max(mainBoxH / 2, c2.boxH / 2) + c3.boxH / 2 + 0.8;
        const dropY = Math.max(reqDropMain, reqDrop2, reqDropBox);

        const yTop = (dropY + c3.ringR - mainRingR) / 2;
        const yBot = yTop - dropY;

        const maxReach = Math.max(
          Math.hypot(xM, yTop) + mainRingR,
          Math.hypot(x2, yTop) + c2.ringR,
          Math.abs(yBot) + c3.ringR
        );
        return { xM, x2, yTop, yBot, reqR: maxReach + 2.8 };
      };

      let sol = solveTriangle(TARGET_RING_GAP);
      if (sol.reqR > maxCircleR) {
        for (let g = 2.4; g >= 1.6; g -= 0.2) {
          sol = solveTriangle(g);
          if (sol.reqR <= maxCircleR) break;
        }
      }

      circleR = Math.min(maxCircleR, sol.reqR);
      relMain = { x: sol.xM, y: sol.yTop };
      assignSecondary(c2.kind, { x: sol.x2, y: sol.yTop });
      assignSecondary(c3.kind, { x: 0, y: sol.yBot });

      const rAux = circleR - 3.6;
      const cos18 = Math.cos((18 * Math.PI) / 180);
      const sin18 = Math.sin((18 * Math.PI) / 180);
      const cos48 = Math.cos((48 * Math.PI) / 180);
      const sin48 = Math.sin((48 * Math.PI) / 180);

      relFlash = { x: -rAux * cos18, y: -rAux * sin18 };
      relLidar = config.hasLidarScanner ? { x: rAux * cos18, y: -rAux * sin18 } : null;
      relTemp = config.hasTempSensor ? { x: -rAux * cos48, y: -rAux * sin48 } : null;
      relMic = { x: rAux * cos48, y: -rAux * sin48 };
      relLaserAf = config.hasLaserAutofocus ? { x: 0, y: circleR - 3.3 } : null;
    } else {
      // 4 lenses: Symmetrical 2×2 Quad Grid inside circular Leica medallion!
      const solveQuad = (gap: number) => {
        const colStep = Math.max(
          mainRingR + uwRingR + gap,
          teleRingR + extraRingR + gap,
          mainBoxW / 2 + uwBoxW / 2 + 0.6,
          teleBoxW / 2 + extraBoxW / 2 + 0.6
        );
        const rowStep = Math.max(
          mainRingR + teleRingR + gap,
          uwRingR + extraRingR + gap,
          mainBoxH / 2 + teleBoxH / 2 + 0.6,
          uwBoxH / 2 + extraBoxH / 2 + 0.6
        );
        const hx = colStep / 2;
        const hy = rowStep / 2;
        const maxReach = Math.max(
          Math.hypot(hx, hy) + mainRingR,
          Math.hypot(hx, hy) + uwRingR,
          Math.hypot(hx, hy) + teleRingR,
          Math.hypot(hx, hy) + extraRingR
        );
        return { hx, hy, reqR: maxReach + 2.6 };
      };

      let sol = solveQuad(TARGET_RING_GAP);
      if (sol.reqR > maxCircleR) {
        for (let g = 2.2; g >= 1.2; g -= 0.2) {
          sol = solveQuad(g);
          if (sol.reqR <= maxCircleR) break;
        }
      }

      circleR = Math.min(maxCircleR, sol.reqR);
      relMain = { x: sol.hx, y: sol.hy };
      relUw = { x: -sol.hx, y: sol.hy };
      relTele = { x: sol.hx, y: -sol.hy };
      relExtra = { x: -sol.hx, y: -sol.hy };

      // Clean perimeter cardinal pockets (12 / 6 / 3 / 9 o'clock)
      const rAux = circleR - 3.1;
      relFlash = { x: 0, y: rAux };
      relLidar = config.hasLidarScanner ? { x: 0, y: -rAux } : null;
      relLaserAf = config.hasLaserAutofocus ? { x: -rAux, y: 0 } : null;
      relTemp = config.hasTempSensor ? { x: rAux, y: 0 } : null;
      relMic = { x: -3.2, y: -rAux + 0.6 };
    }

    const maxTopBoxOffset = Math.max(
      relMain.y + mainBoxH / 2,
      hasUw ? relUw.y + uwBoxH / 2 : -99,
      hasTele ? relTele.y + teleBoxH / 2 : -99,
      hasExtra ? relExtra.y + extraBoxH / 2 : -99,
      circleR
    );
    const circleCenterY = topSafeY - maxTopBoxOffset - 0.6;

    mainCamX = relMain.x;
    mainCamY = circleCenterY + relMain.y;
    if (hasUw) {
      uwCamX = relUw.x;
      uwCamY = circleCenterY + relUw.y;
    }
    if (hasTele) {
      teleCamX = relTele.x;
      teleCamY = circleCenterY + relTele.y;
    }
    if (hasExtra) {
      extraCamX = relExtra.x;
      extraCamY = circleCenterY + relExtra.y;
    }

    const circleDiam = round2(circleR * 2);
    islandX = 0;
    islandY = round2(circleCenterY);
    islandW = circleDiam;
    islandH = circleDiam;
    islandCornerR = round2(circleDiam / 2);

    flashPos = { x: round2(relFlash.x), y: round2(circleCenterY + relFlash.y) };
    lidarPos = relLidar ? { x: round2(relLidar.x), y: round2(circleCenterY + relLidar.y) } : null;
    laserAfPos = relLaserAf
      ? { x: round2(relLaserAf.x), y: round2(circleCenterY + relLaserAf.y) }
      : null;
    tempSensorPos = relTemp
      ? { x: round2(relTemp.x), y: round2(circleCenterY + relTemp.y) }
      : null;
    micPos = { x: round2(relMic.x), y: round2(circleCenterY + relMic.y) };
  } else {
    // Default: 'corner-matrix' (balanced 1 / 2 / 3-triangle / 4-lens 2×2 quad grid at rear top-left)
    const activeExtras: { kind: 'uw' | 'tele' | 'extra'; ringR: number; boxW: number; boxH: number }[] = [];
    if (hasUw) activeExtras.push({ kind: 'uw', ringR: uwRingR, boxW: uwBoxW, boxH: uwBoxH });
    if (hasTele) activeExtras.push({ kind: 'tele', ringR: teleRingR, boxW: teleBoxW, boxH: teleBoxH });
    if (hasExtra) activeExtras.push({ kind: 'extra', ringR: extraRingR, boxW: extraBoxW, boxH: extraBoxH });

    const setSecPos = (kind: 'uw' | 'tele' | 'extra', x: number, y: number) => {
      if (kind === 'uw') {
        uwCamX = x;
        uwCamY = y;
      } else if (kind === 'tele') {
        teleCamX = x;
        teleCamY = y;
      } else {
        extraCamX = x;
        extraCamY = y;
      }
    };

    const firstBot = activeExtras[0];
    const col1MaxRingR = firstBot ? Math.max(mainRingR, firstBot.ringR) : mainRingR;
    const col1MaxHalfBoxW = firstBot ? Math.max(mainBoxW / 2, firstBot.boxW / 2) : mainBoxW / 2;

    const col1X = Math.min(rightSafeX - col1MaxRingR - 1.0, cavRightX - 1.0 - col1MaxHalfBoxW);
    const topClear = Math.max(mainRingR, mainBoxH / 2);

    mainCamX = col1X;
    mainCamY = topSafeY - topClear;

    if (activeExtras.length === 3) {
      // 4 lenses: Crisp 2×2 Quad Grid inside square Corner Matrix plateau!
      const rowStep = Math.max(
        mainRingR + uwRingR + TARGET_RING_GAP,
        teleRingR + extraRingR + TARGET_RING_GAP,
        mainBoxH / 2 + uwBoxH / 2 + 0.8,
        teleBoxH / 2 + extraBoxH / 2 + 0.8
      );
      const colStep = Math.max(
        mainRingR + teleRingR + TARGET_RING_GAP,
        uwRingR + extraRingR + TARGET_RING_GAP,
        mainBoxW / 2 + teleBoxW / 2 + 0.8,
        uwBoxW / 2 + extraBoxW / 2 + 0.8
      );

      uwCamX = col1X;
      uwCamY = mainCamY - rowStep;
      const col2X = col1X - colStep;
      teleCamX = col2X;
      teleCamY = mainCamY;
      extraCamX = col2X;
      extraCamY = uwCamY;

      const ringMaxX = col1X + Math.max(mainRingR, uwRingR);
      const ringMinX = col2X - Math.max(teleRingR, extraRingR);
      const ringMaxY = mainCamY + Math.max(mainRingR, teleRingR);
      const ringMinY = uwCamY - Math.max(uwRingR, extraRingR);

      const islandMaxX = ringMaxX + ISLAND_PAD;
      const islandMinX = ringMinX - ISLAND_PAD;
      const islandMaxY = ringMaxY + ISLAND_PAD;
      const islandMinY = ringMinY - ISLAND_PAD;

      islandX = round2((islandMaxX + islandMinX) / 2);
      islandY = round2((islandMaxY + islandMinY) / 2);
      islandW = round2(islandMaxX - islandMinX);
      islandH = round2(islandMaxY - islandMinY);
      islandCornerR = round2(Math.min(islandW, islandH) * 0.24);

      // Clean vertical aux telemetry strip tucked right beside the 2×2 island (-X side)
      const auxX = islandMinX - 3.6;
      const auxCol = layoutVerticalAuxColumn(auxX, islandY, islandMaxY - 0.8);
      flashPos = auxCol.positions.flash;
      lidarPos = auxCol.positions.lidar ?? null;
      laserAfPos = auxCol.positions.laserAf ?? null;
      tempSensorPos = auxCol.positions.temp ?? null;
      micPos = auxCol.positions.mic;
    } else if (activeExtras.length === 2) {
      // Classic iPhone Pro 3-camera triangle
      const [c2, c3] = activeExtras;
      const vertStep = Math.max(
        mainRingR + c2.ringR + TARGET_RING_GAP,
        mainBoxH / 2 + c2.boxH / 2 + 0.8
      );
      const c2Y = mainCamY - vertStep;
      setSecPos(c2.kind, col1X, c2Y);

      const c3Y = (mainCamY + c2Y) / 2;
      const dyToMain = Math.abs(mainCamY - c3Y);
      const dyToC2 = Math.abs(c2Y - c3Y);

      const dxRingMain = Math.sqrt(
        Math.max(0, Math.pow(mainRingR + c3.ringR + TARGET_RING_GAP, 2) - dyToMain * dyToMain)
      );
      const dxRingC2 = Math.sqrt(
        Math.max(0, Math.pow(c2.ringR + c3.ringR + TARGET_RING_GAP, 2) - dyToC2 * dyToC2)
      );
      const dxBoxMain =
        dyToMain < mainBoxH / 2 + c3.boxH / 2 + 0.6 ? mainBoxW / 2 + c3.boxW / 2 + 0.8 : 0;
      const dxBoxC2 =
        dyToC2 < c2.boxH / 2 + c3.boxH / 2 + 0.6 ? c2.boxW / 2 + c3.boxW / 2 + 0.8 : 0;

      const c3X = col1X - Math.max(dxRingMain, dxRingC2, dxBoxMain, dxBoxC2);
      setSecPos(c3.kind, c3X, c3Y);

      const ringMaxX = col1X + Math.max(mainRingR, c2.ringR);
      const ringMinX = c3X - c3.ringR;
      const ringMaxY = Math.max(mainCamY + mainRingR, c3Y + c3.ringR);
      const ringMinY = Math.min(c2Y - c2.ringR, c3Y - c3.ringR);

      const botSlotDepth = config.hasLidarScanner && config.hasTempSensor ? 8.6 : 6.8;
      const islandMaxX = ringMaxX + ISLAND_PAD;
      const islandMinX = ringMinX - Math.max(ISLAND_PAD, 3.0);
      const islandMaxY = Math.max(ringMaxY + ISLAND_PAD, c3Y + c3.ringR + 7.2);
      const islandMinY = Math.min(ringMinY - ISLAND_PAD, c3Y - c3.ringR - botSlotDepth);

      islandX = round2((islandMaxX + islandMinX) / 2);
      islandY = round2((islandMaxY + islandMinY) / 2);
      islandW = round2(islandMaxX - islandMinX);
      islandH = round2(islandMaxY - islandMinY);
      islandCornerR = round2(Math.min(islandW, islandH) * 0.24);

      const upperY = round2((c3Y + c3.ringR + islandMaxY) / 2);
      const lowerCenterY = round2((c3Y - c3.ringR + islandMinY) / 2);

      flashPos = { x: round2(c3X - (config.hasLaserAutofocus ? 2.6 : 0)), y: upperY };
      laserAfPos = config.hasLaserAutofocus ? { x: round2(c3X + 2.6), y: upperY } : null;

      const bothLower = config.hasLidarScanner && config.hasTempSensor;
      const lowerRowY = bothLower ? round2(lowerCenterY + 1.0) : lowerCenterY;
      lidarPos = config.hasLidarScanner
        ? { x: round2(c3X - (bothLower ? 2.5 : 0)), y: lowerRowY }
        : null;
      tempSensorPos = config.hasTempSensor
        ? { x: round2(c3X + (bothLower ? 2.5 : 0)), y: lowerRowY }
        : null;
      micPos = bothLower
        ? { x: round2(c3X), y: round2(lowerRowY - 2.6) }
        : { x: round2(c3X + (config.hasTempSensor ? -3.4 : 3.4)), y: lowerRowY };
    } else if (activeExtras.length === 1) {
      const sec = activeExtras[0];
      const vertStep = Math.max(
        mainRingR + sec.ringR + TARGET_RING_GAP,
        mainBoxH / 2 + sec.boxH / 2 + 0.8
      );
      const secY = mainCamY - vertStep;
      setSecPos(sec.kind, col1X, secY);

      const maxR = Math.max(mainRingR, sec.ringR);
      const auxX = col1X - maxR - 5.0;
      const auxCol = layoutVerticalAuxColumn(auxX, (mainCamY + secY) / 2, mainCamY + mainRingR);

      const islandMaxX = col1X + maxR + ISLAND_PAD;
      const islandMinX = auxX - 3.8;
      const islandMaxY = Math.max(mainCamY + mainRingR + ISLAND_PAD, auxCol.topY + 2.2);
      const islandMinY = Math.min(secY - sec.ringR - ISLAND_PAD, auxCol.botY - 2.2);

      islandX = round2((islandMaxX + islandMinX) / 2);
      islandY = round2((islandMaxY + islandMinY) / 2);
      islandW = round2(islandMaxX - islandMinX);
      islandH = round2(islandMaxY - islandMinY);
      islandCornerR = round2(Math.min(islandW, islandH) * 0.24);

      flashPos = auxCol.positions.flash;
      lidarPos = auxCol.positions.lidar ?? null;
      laserAfPos = auxCol.positions.laserAf ?? null;
      tempSensorPos = auxCol.positions.temp ?? null;
      micPos = auxCol.positions.mic;
    } else {
      const auxX = col1X - mainRingR - 4.8;
      const auxCol = layoutVerticalAuxColumn(auxX, mainCamY, mainCamY + mainRingR + 1.5);

      const islandMaxX = col1X + mainRingR + ISLAND_PAD;
      const islandMinX = auxX - 3.6;
      const islandMaxY = Math.max(mainCamY + mainRingR + ISLAND_PAD, auxCol.topY + 2.2);
      const islandMinY = Math.min(mainCamY - mainRingR - ISLAND_PAD, auxCol.botY - 2.2);

      islandX = round2((islandMaxX + islandMinX) / 2);
      islandY = round2((islandMaxY + islandMinY) / 2);
      islandW = round2(islandMaxX - islandMinX);
      islandH = round2(islandMaxY - islandMinY);
      islandCornerR = round2(Math.min(islandW, islandH) * 0.26);

      flashPos = auxCol.positions.flash;
      lidarPos = auxCol.positions.lidar ?? null;
      laserAfPos = auxCol.positions.laserAf ?? null;
      tempSensorPos = auxCol.positions.temp ?? null;
      micPos = auxCol.positions.mic;
    }
  }

  // Camera internal module bounding box (used for PCB & battery non-overlap)
  let camMinX = mainCamX - mainBoxW / 2;
  let camMaxX = mainCamX + mainBoxW / 2;
  let camMinY = mainCamY - mainBoxH / 2;
  let camMaxY = mainCamY + mainBoxH / 2;

  if (hasUw) {
    camMinX = Math.min(camMinX, uwCamX - uwBoxW / 2);
    camMaxX = Math.max(camMaxX, uwCamX + uwBoxW / 2);
    camMinY = Math.min(camMinY, uwCamY - uwBoxH / 2);
    camMaxY = Math.max(camMaxY, uwCamY + uwBoxH / 2);
  }
  if (hasTele) {
    camMinX = Math.min(camMinX, teleCamX - teleBoxW / 2);
    camMaxX = Math.max(camMaxX, teleCamX + teleBoxW / 2);
    camMinY = Math.min(camMinY, teleCamY - teleBoxH / 2);
    camMaxY = Math.max(camMaxY, teleCamY + teleBoxH / 2);
  }
  if (hasExtra) {
    camMinX = Math.min(camMinX, extraCamX - extraBoxW / 2);
    camMaxX = Math.max(camMaxX, extraCamX + extraBoxW / 2);
    camMinY = Math.min(camMinY, extraCamY - extraBoxH / 2);
    camMaxY = Math.max(camMaxY, extraCamY + extraBoxH / 2);
  }

  const camBayHeight = camMaxY - camMinY;

  // 4. MOTHERBOARD (ADAPTS TO CORNER VS CENTERED/VISOR CAMERA LAYOUTS)
  const requiredPcbArea =
    soc.pcbAreaMm2 +
    memory.extraPcbAreaMm2 +
    (config.hasSatelliteSos ? 140 : 0) +
    (config.hasMicroSd ? 120 : 0);

  const pcbWallInset = Math.max(2.4, cornerSafeInsetMm * 0.78);
  const isCenteredOrVisor =
    isVisorLayout || isRearScreenLayout || config.cameraLayout === 'circular-deco';

  let pcbPrimaryW = 0;
  let pcbPrimaryH = 0;
  let pcbPrimaryX = 0;
  let pcbPrimaryY = 0;
  let pcbSecondaryW = 0;
  let pcbSecondaryH = 0;
  let topOccupiedBottomY = 0;

  if (isCenteredOrVisor) {
    // Full-width horizontal mainboard neatly tucked right below the centered camera bar/ring
    pcbPrimaryW = cavityWidthMm - 4.4;
    pcbPrimaryH = Math.max(15, Math.min(34, requiredPcbArea / pcbPrimaryW));
    pcbPrimaryX = 0;
    pcbPrimaryY = camMinY - 2.4 - pcbPrimaryH / 2;
    topOccupiedBottomY = pcbPrimaryY - pcbPrimaryH / 2;
  } else {
    // Classic L-shaped motherboard running alongside the corner camera bay
    const pcbSideGap = 2.0;
    const availablePcbSideW = Math.max(14, camMinX - pcbSideGap - (cavLeftX + pcbWallInset));
    pcbPrimaryW = Math.min(availablePcbSideW, Math.max(16.5, cavityWidthMm * 0.37));

    const minPcbPrimaryH = Math.max(camBayHeight + 3, 33);
    const primaryArea = pcbPrimaryW * minPcbPrimaryH;
    const remainingPcbArea = Math.max(0, requiredPcbArea - primaryArea);

    if (remainingPcbArea > 40) {
      pcbSecondaryW = cavityWidthMm - 4.4;
      pcbSecondaryH = Math.max(8, Math.min(24, remainingPcbArea / pcbSecondaryW));
    }

    pcbPrimaryH =
      remainingPcbArea > 40
        ? minPcbPrimaryH
        : Math.max(camBayHeight + 2, requiredPcbArea / pcbPrimaryW);

    pcbPrimaryX = cavLeftX + pcbWallInset + pcbPrimaryW / 2;
    pcbPrimaryY = topSafeY - pcbPrimaryH / 2;

    topOccupiedBottomY =
      pcbSecondaryH > 0
        ? Math.min(camMinY - 2.0, pcbPrimaryY - pcbPrimaryH / 2) - pcbSecondaryH
        : Math.min(camMinY - 2.0, pcbPrimaryY - pcbPrimaryH / 2);
  }

  // 5. BOTTOM I/O BAY (USB-C, SPEAKER, HAPTICS, OPTIONAL 3.5MM JACK)
  const jackWidth = 6.4;
  const jackLength = 13.8;
  const bottomEdgeInset = Math.max(2.6, cornerSafeInsetMm * 0.85);
  const bottomBaseHeight =
    Math.max(usb.heightMm, speaker.boxHeightMm, haptics.heightMm) + bottomEdgeInset + 1.2;

  const usableBottomW = cavityWidthMm - cornerSafeInsetMm * 2;
  const requiredBottomRowW =
    usb.widthMm +
    speaker.boxWidthMm +
    haptics.widthMm +
    (config.hasHeadphoneJack ? jackWidth + 2.2 : 0) +
    5.5;

  const bottomCrowded = requiredBottomRowW > usableBottomW;
  const extraBottomHeight =
    (config.hasHeadphoneJack ? (bottomCrowded ? 7.8 : 4.2) : 0) +
    (bottomCrowded && !config.hasHeadphoneJack ? 4.8 : 0);

  const bottomOccupiedH = bottomBaseHeight + extraBottomHeight;
  const bottomOccupiedTopY = cavBotY + bottomOccupiedH;

  // 6. BATTERY CAVITY & TARGET CAPACITY -> DYNAMIC THICKNESS
  const batteryMarginX = 1.9;
  const batteryGapY = 2.0;

  const batteryWidthMm = round2(Math.max(30, cavityWidthMm - batteryMarginX * 2));
  const rawBatteryH = topOccupiedBottomY - bottomOccupiedTopY - batteryGapY * 2;
  const batteryHeightMm = round2(Math.max(28, rawBatteryH));
  const batteryCenterY = round2((topOccupiedBottomY + bottomOccupiedTopY) / 2);

  const batteryEnergyWh = round2((config.targetBatteryMah / 1000) * battChem.nominalVoltage);
  const netCellVolumeMm3 = (batteryEnergyWh / battChem.energyDensityWhL) * 1_000_000;
  const pouchVolumeMm3 = netCellVolumeMm3 * 1.05;
  const batteryThicknessMm = round2(pouchVolumeMm3 / (batteryWidthMm * batteryHeightMm));

  // 7. TOTAL Z-STACK & CAMERA BUMP
  const midframePlateMm = 0.42;
  const fpSensorMm = config.hasUltrasonicFp && displayPanel.type === 'OLED' ? 0.25 : 0;
  const wirelessThicknessMm =
    wireless.thicknessMm + (config.hasMagSafe ? MAGSAFE_RING_SPEC.thicknessMm : 0);
  const minElectronicsZ = Math.max(
    soc.stackedPcb ? 2.9 : 2.2,
    haptics.thicknessMm,
    config.hasHeadphoneJack ? 4.8 : 0,
    usb.id === 'usb-32' ? 3.1 : 2.8
  );
  const coreZMm = Math.max(batteryThicknessMm, minElectronicsZ);

  const bodyThicknessMm = round2(
    displayPanel.stackMm +
      fpSensorMm +
      midframePlateMm +
      cooling.thicknessMm +
      coreZMm +
      wirelessThicknessMm +
      glyph.thicknessMm +
      backMat.thicknessMm
  );

  const maxCamZ = Math.max(
    mainCam.zHeightMm,
    hasUw ? uwCam.zHeightMm : 0,
    hasTele ? teleCam.zHeightMm : 0,
    hasExtra ? extraCam.zHeightMm : 0
  );
  const internalCamClearanceMm = bodyThicknessMm - displayPanel.stackMm - 0.35;
  const rawBumpMm = maxCamZ + 0.85 - internalCamClearanceMm;
  const cameraBumpMm = round2(Math.max(0, rawBumpMm));
  const totalThicknessWithBumpMm = round2(bodyThicknessMm + cameraBumpMm);

  const internalVolMm3 = cavityWidthMm * cavityHeightMm * coreZMm;
  const usedComponentsVolMm3 =
    pouchVolumeMm3 +
    requiredPcbArea * (soc.stackedPcb ? 2.8 : 1.9) +
    mainCam.widthMm * mainCam.heightMm * Math.min(mainCam.zHeightMm, coreZMm) +
    (hasUw ? uwCam.widthMm * uwCam.heightMm * Math.min(uwCam.zHeightMm, coreZMm) : 0) +
    (hasTele ? teleCam.widthMm * teleCam.heightMm * Math.min(teleCam.zHeightMm, coreZMm) : 0) +
    (hasExtra ? extraCam.widthMm * extraCam.heightMm * Math.min(extraCam.zHeightMm, coreZMm) : 0) +
    speaker.boxWidthMm * speaker.boxHeightMm * 3.2 +
    haptics.widthMm * haptics.heightMm * haptics.thicknessMm +
    usb.widthMm * usb.heightMm * 3.0 +
    (config.hasHeadphoneJack ? jackWidth * jackLength * 5.0 : 0) +
    (config.hasMicroSd ? 15 * 12 * 2.0 : 0);

  const internalFillPercent = Math.min(99, Math.round((usedComponentsVolMm3 / internalVolMm3) * 100));

  // 8. WEIGHT CALCULATION
  const displayWeight = displayPanel.weightG * displaySize.sizeWeightFactor;
  const frameWeight =
    frame.weightG * displaySize.sizeWeightFactor * (bodyThicknessMm / 8.0) * 0.55 +
    frame.weightG * 0.45;
  const backWeight = backMat.weightG * displaySize.sizeWeightFactor;
  const batteryWeight = config.targetBatteryMah * battChem.weightPerMahG;
  const pcbWeight = (requiredPcbArea / 1000) * 8.5 + soc.weightG + memory.weightG;
  const auxCameraWeight =
    (config.hasLidarScanner ? CAMERA_AUX_SENSORS.lidar.weightG : 0) +
    (config.hasLaserAutofocus ? CAMERA_AUX_SENSORS.laserAf.weightG : 0) +
    (config.hasTempSensor ? CAMERA_AUX_SENSORS.tempSensor.weightG : 0);
  const camerasWeight =
    mainCam.weightG +
    uwCam.weightG +
    teleCam.weightG +
    extraCam.weightG +
    auxCameraWeight +
    (cameraBumpMm > 0.3 ? (isVisorLayout || isRearScreenLayout ? 4.4 : 3.2) : 0.8) +
    (isRearScreenLayout ? REAR_SCREEN_SPEC.weightG : 0);
  const extrasWeight =
    cooling.weightG +
    glyph.weightG +
    wireless.weightG +
    (config.hasMagSafe ? MAGSAFE_RING_SPEC.weightG : 0) +
    haptics.weightG +
    speaker.weightG +
    usb.weightG +
    (config.hasHeadphoneJack ? 2.6 : 0) +
    (config.hasMicroSd ? 1.8 : 0) +
    (config.hasUltrasonicFp ? 0.6 : 0) +
    (config.hasSatelliteSos ? 2.4 : 0) +
    BASE_MISC_WEIGHT_G;

  const totalWeightG = Math.round(
    displayWeight + frameWeight + backWeight + batteryWeight + pcbWeight + camerasWeight + extrasWeight
  );

  // 9. COST CALCULATION
  const faceIdBom = config.frontCameraCutout === 'dynamic-pill' ? FACE_ID_BOM_COST : 0;
  const rearScreenBom = isRearScreenLayout ? REAR_SCREEN_SPEC.bomCost : 0;
  const displayBom = Math.round(
    displayPanel.bomCost * displaySize.sizePriceFactor +
      faceIdBom +
      rearScreenBom +
      (config.frontCameraCutout === 'under-display' ? 16 : 0)
  );
  const frameBom = getScaledFrameBomCost(frame, displaySize);
  const chassisBom = Math.round(frameBom + backMat.bomCost + glyph.bomCost);
  const computeBom = Math.round(soc.bomCost + memory.bomCost + cooling.bomCost);
  const auxCameraBom =
    (config.hasLidarScanner ? CAMERA_AUX_SENSORS.lidar.bomCost : 0) +
    (config.hasLaserAutofocus ? CAMERA_AUX_SENSORS.laserAf.bomCost : 0) +
    (config.hasTempSensor ? CAMERA_AUX_SENSORS.tempSensor.bomCost : 0);
  const camerasBom = Math.round(
    mainCam.bomCost + uwCam.bomCost + teleCam.bomCost + extraCam.bomCost + auxCameraBom
  );
  const batteryBom = Math.round(config.targetBatteryMah * battChem.costPerMah);
  const ioExtrasBom = Math.round(
    wireless.bomCost +
      (config.hasMagSafe ? MAGSAFE_RING_SPEC.bomCost : 0) +
      haptics.bomCost +
      speaker.bomCost +
      usb.bomCost +
      (config.hasHeadphoneJack ? 4 : 0) +
      (config.hasMicroSd ? 3 : 0) +
      (config.hasUltrasonicFp ? 11 : 0) +
      (config.hasSatelliteSos ? 14 : 0) +
      BASE_RF_AND_ASSEMBLY_BOM
  );

  const bomCostUsd = displayBom + chassisBom + computeBom + camerasBom + batteryBom + ioExtrasBom;
  const estimatedRetailUsd = Math.round((bomCostUsd * 1.58 + 48) / 10) * 10;

  const costBreakdown: CostBreakdownItem[] = [
    { label: 'Compute & Cooling', cost: computeBom, color: '#0f62fe' },
    { label: 'Cameras', cost: camerasBom, color: '#0d9488' },
    { label: 'Display', cost: displayBom, color: '#6366f1' },
    { label: 'Chassis & Back', cost: chassisBom, color: '#64748b' },
    { label: 'I/O, RF & Assembly', cost: ioExtrasBom, color: '#f59e0b' },
    { label: 'Battery', cost: batteryBom, color: '#10b981' },
  ];

  // 10. THERMALS, BATTERY LIFE, SCORES
  const surfaceAreaBonusW = ((bodyWidthMm * bodyHeightMm) / (71 * 150) - 1) * 0.9;
  const coolingCapacityW = round1(
    Math.max(2.0, cooling.coolingCapacityW + frame.passiveThermalW + surfaceAreaBonusW)
  );
  const thermalHeadroomPct = Math.min(100, Math.round((coolingCapacityW / soc.tdpW) * 85));

  const displayDrawW = displayPanel.powerW * displaySize.sizePowerFactor * 0.52;
  const radioAndSystemDrawW =
    0.55 +
    (config.hasSatelliteSos ? 0.04 : 0) +
    (isRearScreenLayout ? REAR_SCREEN_SPEC.powerW : 0);
  const avgActivePowerW = displayDrawW + soc.avgPowerW * 0.72 + radioAndSystemDrawW;
  const estimatedSotHours = round1(batteryEnergyWh / avgActivePowerW);

  const auxCameraScore =
    (config.hasLidarScanner ? CAMERA_AUX_SENSORS.lidar.score : 0) +
    (config.hasLaserAutofocus ? CAMERA_AUX_SENSORS.laserAf.score : 0) +
    (config.hasTempSensor ? CAMERA_AUX_SENSORS.tempSensor.score : 0);
  const cameraScore = Math.min(
    150,
    mainCam.score + uwCam.score + teleCam.score + extraCam.score + auxCameraScore
  );
  const memoryBonus = memory.ramGb >= 16 ? 3 : memory.ramGb >= 12 ? 1 : -2;
  // Smooth thermal throttling penalty: weak cooling on a hot SoC pulls down sustained performance!
  const thermalThrottlePenalty =
    thermalHeadroomPct >= 82
      ? 0
      : Math.min(28, Math.round((82 - thermalHeadroomPct) * 0.65));
  const performanceScore = Math.max(
    10,
    Math.min(100, soc.perfScore + memoryBonus - thermalThrottlePenalty)
  );

  // 5-Axis Radar Polygon Scores (0–100 each)
  const displayRefreshPts = displayPanel.refreshRate.includes('144')
    ? 20
    : displayPanel.refreshRate.includes('120')
      ? 18
      : displayPanel.refreshRate.includes('90')
        ? 13
        : 6;
  const displayTypePts = displayPanel.type === 'OLED' ? 22 : 6;
  const displayNitsPts = Math.min(30, (displayPanel.brightnessNits / 4500) * 30);
  const displayBezelPts = Math.max(
    0,
    Math.min(28, ((3.4 - displayPanel.bezelSideMm) / 2.7) * 28)
  );
  const displayScore = Math.max(
    20,
    Math.min(100, Math.round(displayTypePts + displayRefreshPts + displayNitsPts + displayBezelPts))
  );

  const valueScore = Math.max(
    12,
    Math.min(98, Math.round(118 - (estimatedRetailUsd / 1450) * 100))
  );
  const batteryScore = Math.max(
    20,
    Math.min(100, Math.round(((estimatedSotHours - 2.6) / 7.8) * 100))
  );
  const radarScores: PhoneRadarScores = {
    performance: performanceScore,
    camera: Math.max(15, Math.min(100, Math.round((cameraScore / 145) * 100))),
    display: displayScore,
    value: valueScore,
    battery: batteryScore,
  };

  // 11. BUILD EXACT 3D PART PLACEMENTS
  const frontZ = bodyThicknessMm / 2;
  const backZ = -bodyThicknessMm / 2;

  const displayZ = frontZ - displayPanel.stackMm / 2;
  const coolingZ =
    frontZ - displayPanel.stackMm - fpSensorMm - midframePlateMm - cooling.thicknessMm / 2;
  const coreCenterZ =
    frontZ - displayPanel.stackMm - fpSensorMm - midframePlateMm - cooling.thicknessMm - coreZMm / 2;
  const wirelessZ = backZ + backMat.thicknessMm + wirelessThicknessMm / 2;

  const parts: PartPlacement[] = [];

  // Display assembly
  parts.push({
    id: 'display',
    category: 'display',
    label: displayPanel.name,
    specText: `${displaySize.inches}" · ${displayPanel.refreshRate} · ${displayPanel.stackMm}mm stack`,
    bomCost: displayBom,
    weightG: Math.round(displayWeight),
    box: {
      x: 0,
      y: screenOffsetYMm,
      z: displayZ,
      w: screenWidthMm,
      h: screenHeightMm,
      d: displayPanel.stackMm,
    },
    cadColor: '#3b82f6',
    explodeZOffset: 40,
  });

  // Top Earpiece Speaker + Front Selfie Camera (internal CAD detail!)
  parts.push({
    id: 'earpiece',
    category: 'earpiece',
    label: 'Top Earpiece Acoustic Driver',
    specText: `${speaker.isStereo ? 'Amplified Stereo' : 'Voice Receiver'} · 14×3.4mm`,
    bomCost: 3,
    weightG: 1.4,
    box: {
      x: 0,
      y: cavTopY - 2.4,
      z: coreCenterZ + coreZMm * 0.2,
      w: 14.5,
      h: 3.4,
      d: 2.2,
    },
    cadColor: '#6366f1',
    explodeZOffset: 10,
  });

  parts.push({
    id: 'camera-selfie',
    category: 'camera-selfie',
    label:
      config.frontCameraCutout === 'under-display'
        ? 'Under-Display Selfie Module'
        : config.frontCameraCutout === 'dynamic-pill'
          ? 'Dual-Sensor Face ID / Selfie Pill'
          : 'Front Punch-Hole Selfie Module',
    specText:
      config.frontCameraCutout === 'dynamic-pill'
        ? '12MP + IR Depth Array · 15×5.6mm'
        : '12MP f/2.0 · 6.2×6.2mm',
    bomCost: config.frontCameraCutout === 'dynamic-pill' ? 8 + FACE_ID_BOM_COST : 8,
    weightG: 1.5,
    box: {
      x: 0,
      y: cavTopY - 6.8,
      z: coreCenterZ + coreZMm * 0.28,
      w: config.frontCameraCutout === 'dynamic-pill' ? 15.0 : 6.2,
      h: 5.6,
      d: 3.0,
    },
    cadColor: '#0284c7',
    explodeZOffset: 13,
  });

  // Ultrasonic fingerprint
  if (config.hasUltrasonicFp) {
    parts.push({
      id: 'fingerprint',
      category: 'fingerprint',
      label: 'Ultrasonic Fingerprint Sensor',
      specText: 'Qualcomm 3D Sonic · 10×10×0.25mm',
      bomCost: 11,
      weightG: 1,
      box: {
        x: 0,
        y: -screenHeightMm * 0.27,
        z: displayZ - displayPanel.stackMm / 2 - 0.2,
        w: 10.5,
        h: 10.5,
        d: 0.45,
      },
      cadColor: '#06b6d4',
      explodeZOffset: 30,
    });
  }

  // Optional Thermal Cooling (omitted completely if 'cooling-none'!)
  if (cooling.coverageRatio > 0) {
    const vcWidth = cavityWidthMm * (0.42 + cooling.coverageRatio * 0.46);
    const vcHeight = cavityHeightMm * (0.34 + cooling.coverageRatio * 0.48);
    parts.push({
      id: 'cooling',
      category: 'cooling',
      label: cooling.name,
      specText: `${cooling.coolingCapacityW}W dissipation · ${cooling.thicknessMm}mm thick`,
      bomCost: cooling.bomCost,
      weightG: cooling.weightG,
      box: {
        x: -cavityWidthMm * 0.03,
        y: cavityHeightMm * 0.05,
        z: coolingZ,
        w: vcWidth,
        h: vcHeight,
        d: Math.max(0.28, cooling.thicknessMm),
      },
      cadColor: '#d97706',
      explodeZOffset: 20,
    });
  }

  // Mainboard PCB
  const pcbThickness = soc.stackedPcb ? 2.5 : 1.6;
  const pcbSecondaryBox =
    pcbSecondaryH > 0
      ? {
          x: 0,
          y: Math.min(camMinY - 2.0, pcbPrimaryY - pcbPrimaryH / 2) - pcbSecondaryH / 2,
          z: coreCenterZ + (coreZMm - pcbThickness) * 0.2,
          w: pcbSecondaryW,
          h: pcbSecondaryH,
          d: pcbThickness,
        }
      : undefined;

  parts.push({
    id: 'pcb',
    category: 'pcb',
    label: `${soc.stackedPcb ? 'Stacked Dual-Layer' : 'Multi-Layer'} Mainboard`,
    specText: `${Math.round(requiredPcbArea)} mm² · ${memory.label} (${memory.spec})`,
    bomCost: memory.bomCost + (config.hasSatelliteSos ? 14 : 0),
    weightG: Math.round(pcbWeight - soc.weightG),
    box: {
      x: pcbPrimaryX,
      y: pcbPrimaryY,
      z: coreCenterZ + (coreZMm - pcbThickness) * 0.2,
      w: pcbPrimaryW,
      h: pcbPrimaryH,
      d: pcbThickness,
    },
    cadColor: '#15803d',
    explodeZOffset: -8,
    shape: 'l-pcb',
    extra: { pcbSecondaryBox },
  });

  // SoC Silicon Package on PCB
  const socSize = Math.min(pcbPrimaryW - 3, pcbPrimaryH - 3, 13.5);
  parts.push({
    id: 'soc',
    category: 'soc',
    label: soc.name,
    specText: `${soc.processNm} · ${soc.tdpW}W TDP · Score ${soc.perfScore}/100`,
    bomCost: soc.bomCost,
    weightG: soc.weightG,
    box: {
      x: isCenteredOrVisor ? -pcbPrimaryW * 0.18 : pcbPrimaryX,
      y: pcbPrimaryY + (isCenteredOrVisor ? 0 : 1.5),
      z: coreCenterZ + (coreZMm - pcbThickness) * 0.2 - pcbThickness / 2 - 0.55,
      w: socSize,
      h: socSize,
      d: 1.1,
    },
    cadColor: '#2563eb',
    explodeZOffset: -11,
  });

  // Battery Cell
  parts.push({
    id: 'battery',
    category: 'battery',
    label: `${config.targetBatteryMah} mAh ${battChem.shortName}`,
    specText: `${batteryEnergyWh} Wh · ${batteryWidthMm} × ${batteryHeightMm} × ${batteryThicknessMm} mm`,
    bomCost: batteryBom,
    weightG: Math.round(batteryWeight),
    box: {
      x: 0,
      y: batteryCenterY,
      z: coreCenterZ,
      w: batteryWidthMm,
      h: batteryHeightMm,
      d: batteryThicknessMm,
    },
    cadColor: '#f59e0b',
    explodeZOffset: -10,
  });

  // Internal FPC Flex Ribbon Cables (connecting Battery & Bottom Sub-Board to Mainboard!)
  const flexSpanH = Math.max(20, topOccupiedBottomY - (cavBotY + 8));
  parts.push({
    id: 'flex-main',
    category: 'flex-cable',
    label: 'Main-to-Sub FPC Flex Ribbon',
    specText: 'High-speed USB/Audio/RF interconnect flex',
    bomCost: 2,
    weightG: 0.8,
    box: {
      x: -batteryWidthMm * 0.28,
      y: (topOccupiedBottomY + cavBotY + 8) / 2,
      z: coreCenterZ - batteryThicknessMm / 2 - 0.18,
      w: 4.8,
      h: flexSpanH,
      d: 0.22,
    },
    cadColor: '#b45309',
    explodeZOffset: -16,
  });

  // Camera Modules
  const camRearSurfaceZ = backZ - (cameraBumpMm > 0.15 ? cameraBumpMm : 0);
  const maxAllowedCamDepth = Math.max(
    3.2,
    frontZ - displayPanel.stackMm - 0.5 - (camRearSurfaceZ + 0.35)
  );
  const makeCamBoxZ = (zHeight: number) => {
    const clampedD = Math.min(zHeight, maxAllowedCamDepth);
    return { d: clampedD, z: camRearSurfaceZ + 0.35 + clampedD / 2 };
  };

  const mainCamZ = makeCamBoxZ(mainCam.zHeightMm);
  parts.push({
    id: 'camera-main',
    category: 'camera-main',
    label: mainCam.name,
    specText: `${mainCam.sensorSize} · ${mainCam.widthMm}×${mainCam.heightMm}×${mainCam.zHeightMm}mm`,
    bomCost: mainCam.bomCost,
    weightG: mainCam.weightG,
    box: {
      x: mainCamX,
      y: mainCamY,
      z: mainCamZ.z,
      w: mainBoxW,
      h: mainBoxH,
      d: mainCamZ.d,
    },
    cadColor: '#0d9488',
    explodeZOffset: -24,
    extra: {
      lensDiameterMm: mainCam.lensDiameterMm,
      outerRingDiameterMm: mainOuterDiam,
    },
  });

  if (hasUw) {
    const uwCamZ = makeCamBoxZ(uwCam.zHeightMm);
    parts.push({
      id: 'camera-uw',
      category: 'camera-uw',
      label: uwCam.name,
      specText: `${uwCam.sensorSize} · ${uwCam.widthMm}×${uwCam.heightMm}×${uwCam.zHeightMm}mm`,
      bomCost: uwCam.bomCost,
      weightG: uwCam.weightG,
      box: {
        x: uwCamX,
        y: uwCamY,
        z: uwCamZ.z,
        w: uwBoxW,
        h: uwBoxH,
        d: uwCamZ.d,
      },
      cadColor: '#14b8a6',
      explodeZOffset: -24,
      extra: {
        lensDiameterMm: uwCam.lensDiameterMm,
        outerRingDiameterMm: uwOuterDiam,
      },
    });
  }

  if (hasTele) {
    const teleCamZ = makeCamBoxZ(teleCam.zHeightMm);
    parts.push({
      id: 'camera-tele',
      category: 'camera-tele',
      label: teleCam.name,
      specText: `${teleCam.zoomLabel} · ${teleCam.widthMm}×${teleCam.heightMm}×${teleCam.zHeightMm}mm`,
      bomCost: teleCam.bomCost,
      weightG: teleCam.weightG,
      box: {
        x: teleCamX,
        y: teleCamY,
        z: teleCamZ.z,
        w: teleBoxW,
        h: teleBoxH,
        d: teleCamZ.d,
      },
      cadColor: '#0f766e',
      explodeZOffset: -24,
      extra: {
        lensDiameterMm: teleCam.lensDiameterMm,
        outerRingDiameterMm: teleOuterDiam,
        isPeriscope: teleCam.isPeriscope,
      },
    });
  }

  if (hasExtra) {
    const extraCamZ = makeCamBoxZ(extraCam.zHeightMm);
    parts.push({
      id: 'camera-extra',
      category: 'camera-extra',
      label: extraCam.name,
      specText: `${extraCam.roleLabel} · ${extraCam.widthMm}×${extraCam.heightMm}×${extraCam.zHeightMm}mm`,
      bomCost: extraCam.bomCost,
      weightG: extraCam.weightG,
      box: {
        x: extraCamX,
        y: extraCamY,
        z: extraCamZ.z,
        w: extraBoxW,
        h: extraBoxH,
        d: extraCamZ.d,
      },
      cadColor: '#0284c7',
      explodeZOffset: -24,
      extra: {
        lensDiameterMm: extraCam.lensDiameterMm,
        outerRingDiameterMm: extraOuterDiam,
        isPeriscope: extraCam.isPeriscope,
      },
    });
  }

  // Bottom I/O: USB-C Port
  parts.push({
    id: 'usb',
    category: 'usb',
    label: usb.name,
    specText: `${usb.speedLabel} · ${usb.widthMm}×${usb.heightMm}mm`,
    bomCost: usb.bomCost,
    weightG: usb.weightG,
    box: {
      x: 0,
      y: cavBotY + usb.heightMm / 2 + 1.0,
      z: coreCenterZ,
      w: usb.widthMm,
      h: usb.heightMm,
      d: Math.min(3.0, coreZMm - 0.3),
    },
    cadColor: '#64748b',
    explodeZOffset: -10,
  });

  // Bottom Speaker Acoustic Box
  const speakerMaxW = Math.min(
    speaker.boxWidthMm,
    Math.max(10, cavRightX - cornerSafeInsetMm - (usb.widthMm / 2 + 2.0))
  );
  const speakerX = usb.widthMm / 2 + 2.0 + speakerMaxW / 2;
  parts.push({
    id: 'speaker',
    category: 'speaker',
    label: speaker.name,
    specText: `${speaker.boxWidthMm}×${speaker.boxHeightMm}mm chamber`,
    bomCost: speaker.bomCost,
    weightG: speaker.weightG,
    box: {
      x: speakerX,
      y: cavBotY + speaker.boxHeightMm / 2 + bottomEdgeInset,
      z: coreCenterZ,
      w: speakerMaxW,
      h: speaker.boxHeightMm,
      d: Math.min(3.1, coreZMm - 0.3),
    },
    cadColor: '#8b5cf6',
    explodeZOffset: -10,
  });

  // Haptic Linear Motor
  const hapticsAvailW = Math.max(
    8,
    Math.abs(cavLeftX + cornerSafeInsetMm) -
      (usb.widthMm / 2 + 2.0) -
      (config.hasHeadphoneJack && !bottomCrowded ? jackWidth + 1.8 : 0)
  );
  const hapticsDrawW = Math.min(haptics.widthMm, bottomCrowded ? haptics.widthMm : hapticsAvailW);
  const hapticsX = bottomCrowded
    ? -(usb.widthMm / 2 + 1.5 + hapticsDrawW / 2)
    : -(usb.widthMm / 2 + 2.0 + hapticsDrawW / 2);
  const hapticsY = bottomCrowded
    ? cavBotY + bottomBaseHeight + haptics.heightMm / 2 - 1.5
    : cavBotY + haptics.heightMm / 2 + bottomEdgeInset;

  parts.push({
    id: 'haptics',
    category: 'haptics',
    label: haptics.name,
    specText: `${haptics.widthMm}×${haptics.heightMm}×${haptics.thicknessMm}mm`,
    bomCost: haptics.bomCost,
    weightG: haptics.weightG,
    box: {
      x: hapticsX,
      y: hapticsY,
      z: coreCenterZ,
      w: hapticsDrawW,
      h: haptics.heightMm,
      d: Math.min(haptics.thicknessMm, coreZMm - 0.3),
    },
    cadColor: '#ec4899',
    explodeZOffset: -10,
  });

  // Optional 3.5mm Headphone Jack
  if (config.hasHeadphoneJack) {
    parts.push({
      id: 'jack',
      category: 'jack',
      label: '3.5mm Audio Jack',
      specText: 'Hi-Fi DAC · 6.4 × 13.8 × 5.0mm barrel',
      bomCost: 4,
      weightG: 2.6,
      box: {
        x: cavLeftX + cornerSafeInsetMm + jackWidth / 2,
        y: cavBotY + jackLength / 2 + 1.2,
        z: coreCenterZ,
        w: jackWidth,
        h: jackLength,
        d: Math.min(4.8, coreZMm - 0.25),
      },
      cadColor: '#e11d48',
      explodeZOffset: -10,
      shape: 'cylinder-y',
    });
  }

  // Optional microSD Card Tray
  if (config.hasMicroSd) {
    parts.push({
      id: 'microsd',
      category: 'microsd',
      label: 'microSDXC + SIM Tray',
      specText: 'Up to 2 TB expandable · 14 × 11 × 1.9mm',
      bomCost: 3,
      weightG: 1.8,
      box: {
        x: cavLeftX + pcbWallInset + 7.2,
        y: pcbPrimaryY - pcbPrimaryH / 2 + 6.5,
        z: coreCenterZ + 0.5,
        w: 14.0,
        h: 11.0,
        d: 1.9,
      },
      cadColor: '#a855f7',
      explodeZOffset: -8,
    });
  }

  // Optional Wireless Charging Coil and/or MagSafe Magnetic Ring
  if (wireless.watts > 0 || config.hasMagSafe) {
    const coilDiam = Math.min(batteryWidthMm - 4, batteryHeightMm - 4, 48);
    const label =
      wireless.watts > 0 && config.hasMagSafe
        ? `${wireless.watts}W Qi2 + MagSafe Ring`
        : wireless.watts > 0
          ? wireless.name
          : 'MagSafe Alignment Magnet Array';
    parts.push({
      id: 'wireless',
      category: 'wireless',
      label,
      specText: `${wireless.watts > 0 ? `${wireless.watts}W Coil` : 'Magnet Only'}${
        config.hasMagSafe ? ' + N52 Magnets' : ''
      } · +${round2(wirelessThicknessMm)}mm Z`,
      bomCost: wireless.bomCost + (config.hasMagSafe ? MAGSAFE_RING_SPEC.bomCost : 0),
      weightG: round1(wireless.weightG + (config.hasMagSafe ? MAGSAFE_RING_SPEC.weightG : 0)),
      box: {
        x: 0,
        y: batteryCenterY,
        z: wirelessZ,
        w: coilDiam,
        h: coilDiam,
        d: Math.max(0.35, wirelessThicknessMm),
      },
      cadColor: '#ea580c',
      explodeZOffset: -33,
      shape: 'coil',
      extra: {
        hasMagnets: config.hasMagSafe,
        isPeriscope: wireless.watts > 0, // reuse flag cleanly? No, let's check wireless.watts in PhoneAssembly via config!
      },
    });
  }

  // Camera Island Geometry & Collision-Free Aux Positions (calculated by precision solver)
  const cameraIsland = {
    style: config.cameraLayout,
    x: islandX,
    y: islandY,
    w: islandW,
    h: islandH,
    cornerRadiusMm: islandCornerR,
    protrusionMm: cameraBumpMm,
    flashPos,
    lidarPos,
    laserAfPos,
    tempSensorPos,
    micPos,
    rearScreenBox,
  };

  // 12. WARNINGS, CAMERA-FIT GEOMETRIC SOLVER & FEASIBILITY
  const warnings: EngineeringWarning[] = [];

  // Check whether all active camera modules & lens rings physically fit in the chosen layout!
  const activeCamGeoms: Array<{
    name: string;
    x: number;
    y: number;
    boxW: number;
    boxH: number;
    ringR: number;
  }> = [
    { name: 'Main', x: mainCamX, y: mainCamY, boxW: mainBoxW, boxH: mainBoxH, ringR: mainRingR },
  ];
  if (hasUw) {
    activeCamGeoms.push({ name: 'UW', x: uwCamX, y: uwCamY, boxW: uwBoxW, boxH: uwBoxH, ringR: uwRingR });
  }
  if (hasTele) {
    activeCamGeoms.push({ name: 'Tele', x: teleCamX, y: teleCamY, boxW: teleBoxW, boxH: teleBoxH, ringR: teleRingR });
  }
  if (hasExtra) {
    activeCamGeoms.push({ name: '4th Cam', x: extraCamX, y: extraCamY, boxW: extraBoxW, boxH: extraBoxH, ringR: extraRingR });
  }

  let cameraFitReason: string | null = null;

  // 1) Check visor horizontal overflow or squeezed rear screen
  if (isVisorLayout && visorOverflowMm > 0.5) {
    cameraFitReason = `Optics exceed visor width by ${visorOverflowMm.toFixed(1)}mm`;
  } else if (isRearScreenLayout && rearScreenTooNarrow) {
    cameraFitReason = `Large quad optics leave too little space for the secondary rear screen`;
  }

  // 2) Check internal cavity bounds for every camera housing & ring
  if (!cameraFitReason) {
    for (const c of activeCamGeoms) {
      if (
        c.x - c.boxW / 2 < cavLeftX - 0.35 ||
        c.x + c.boxW / 2 > cavRightX + 0.35 ||
        c.x - c.ringR < -bodyWidthMm / 2 + frame.wallMm + 0.4 ||
        c.x + c.ringR > bodyWidthMm / 2 - frame.wallMm - 0.4
      ) {
        cameraFitReason = `${c.name} module extends past the side rails`;
        break;
      }
      if (
        c.y + c.boxH / 2 > cavTopY + 0.25 ||
        c.y - c.boxH / 2 < bottomOccupiedTopY + 26
      ) {
        cameraFitReason = `${c.name} module runs out of vertical chassis space`;
        break;
      }
    }
  }

  // 3) Check circular island containment
  if (!cameraFitReason && config.cameraLayout === 'circular-deco') {
    const radLimit = islandW / 2 - 0.5;
    for (const c of activeCamGeoms) {
      if (Math.hypot(c.x - islandX, c.y - islandY) + c.ringR > radLimit + 0.4) {
        cameraFitReason = `${c.name} lens overflows the circular camera ring`;
        break;
      }
    }
  }

  // 4) Check pairwise camera housing / ring collisions
  if (!cameraFitReason) {
    for (let i = 0; i < activeCamGeoms.length && !cameraFitReason; i++) {
      for (let j = i + 1; j < activeCamGeoms.length; j++) {
        const a = activeCamGeoms[i];
        const b = activeCamGeoms[j];
        const boxOverlap =
          Math.abs(a.x - b.x) < (a.boxW + b.boxW) / 2 - 0.5 &&
          Math.abs(a.y - b.y) < (a.boxH + b.boxH) / 2 - 0.5;
        const ringOverlap = Math.hypot(a.x - b.x, a.y - b.y) < a.ringR + b.ringR + 0.25;
        if (boxOverlap || ringOverlap) {
          cameraFitReason = `${a.name} and ${b.name} modules collide inside the bay`;
          break;
        }
      }
    }
  }

  // 5) Check PCB squeeze in non-visor/non-circular layouts
  if (!cameraFitReason && !isCenteredOrVisor) {
    const rawPcbSideW = camMinX - 2.0 - (cavLeftX + pcbWallInset);
    if (rawPcbSideW < 14.2) {
      cameraFitReason = `Camera bay leaves only ${Math.max(0, Math.round(rawPcbSideW))}mm beside it for the mainboard`;
    }
  }

  if (cameraFitReason) {
    // Suggest better-fitting camera layouts tailored to what failed
    const suggestions: string[] = [];
    if (config.cameraLayout !== 'corner-matrix' && activeCamGeoms.length <= 4 && !isVisorLayout) {
      suggestions.push('Corner Matrix');
    }
    if (isVisorLayout || isRearScreenLayout) {
      suggestions.push('Corner Matrix', 'Circular');
    } else if (config.cameraLayout === 'circular-deco') {
      suggestions.push('Corner Matrix', 'Rear Screen');
    } else if (
      config.cameraLayout === 'vertical-pill' ||
      config.cameraLayout === 'frameless-rings'
    ) {
      suggestions.push('Corner Matrix', 'Circular');
    } else {
      suggestions.push('Circular', 'Pill Visor');
    }
    const uniqueSuggestions = Array.from(new Set(suggestions)).slice(0, 3);
    warnings.push({
      id: 'camera-layout-conflict',
      severity: 'error',
      title: 'Camera Modules Do Not Fit',
      detail: `${cameraFitReason}. Try switching to ${uniqueSuggestions.join(', ')} — or use a larger display / smaller optics.`,
    });
  }

  if (config.hasUltrasonicFp && displayPanel.type === 'LCD') {
    warnings.push({
      id: 'fp-lcd-conflict',
      severity: 'error',
      title: 'Ultrasonic FP Incompatible with LCD',
      detail: 'LCD backlight blocks ultrasonic waves. Switch to OLED or disable Ultrasonic FP.',
    });
  }

  if (!config.hasUltrasonicFp && config.frontCameraCutout !== 'dynamic-pill') {
    warnings.push({
      id: 'no-biometric-unlock',
      severity: 'warning',
      title: 'No Biometric Unlock Selected',
      detail:
        'Neither Dynamic Pill (3D Face ID) nor Ultrasonic Fingerprint is enabled — device unlocks via PIN/passcode only.',
    });
  }

  if (rawBatteryH < 30) {
    warnings.push({
      id: 'cavity-crushed',
      severity: 'error',
      title: 'Battery Cavity Critically Squeezed',
      detail: `Only ${Math.round(rawBatteryH)}mm vertical space left. Use a larger display or more compact camera layout.`,
    });
  }

  if (bodyThicknessMm > 11.2) {
    warnings.push({
      id: 'too-thick',
      severity: 'warning',
      title: `Brick Alert (${bodyThicknessMm} mm thick)`,
      detail: 'High battery capacity in a tight cavity forced excessive thickness. Try Silicon-Carbon or a larger screen.',
    });
  }

  if (thermalHeadroomPct < 65) {
    warnings.push({
      id: 'thermal-throttle',
      severity: 'warning',
      title: `Severe Thermal Throttling (${thermalHeadroomPct}%)`,
      detail: `${soc.name} (${soc.tdpW}W TDP) overwhelms ${cooling.shortName}. Add a Vapor Chamber in Core.`,
    });
  } else if (thermalHeadroomPct < 78) {
    warnings.push({
      id: 'thermal-warm',
      severity: 'info',
      title: 'Moderate Thermal Margin',
      detail: 'Sustained gaming or 4K recording may warm the chassis and reduce boost clocks.',
    });
  }

  if (cameraBumpMm >= 4.2 && !isVisorLayout && !isRearScreenLayout) {
    warnings.push({
      id: 'huge-bump',
      severity: 'warning',
      title: `Prominent Camera Bump (+${cameraBumpMm} mm)`,
      detail: 'Large optics paired with a thin body cause table wobble. Try Full-Width Visor layout to stabilize.',
    });
  }

  if (totalWeightG >= 245) {
    warnings.push({
      id: 'heavy-phone',
      severity: 'info',
      title: `Heavy Build (${totalWeightG} g)`,
      detail: 'Above typical flagship comfort (~225g). Consider Aramid Carbon, Eco-Leather, or Silicon-Carbon.',
    });
  }

  if (estimatedSotHours < 5.5) {
    warnings.push({
      id: 'low-battery-life',
      severity: 'warning',
      title: `Short Battery Endurance (${estimatedSotHours}h SoT)`,
      detail: 'Increase battery capacity or switch to a more efficient LTPO OLED panel.',
    });
  }

  const isFeasible = !warnings.some((w) => w.severity === 'error');

  return {
    bodyWidthMm,
    bodyHeightMm,
    bodyThicknessMm,
    cameraBumpMm,
    totalThicknessWithBumpMm,
    cornerRadiusMm,
    screenWidthMm,
    screenHeightMm,
    screenCornerRadiusMm,
    screenOffsetYMm,
    screenToBodyRatio,
    bezelWidthMm,
    cavityWidthMm,
    cavityHeightMm,
    batteryWidthMm,
    batteryHeightMm,
    batteryThicknessMm,
    batteryEnergyWh,
    internalFillPercent,
    cameraIsland,
    totalWeightG,
    bomCostUsd,
    estimatedRetailUsd,
    costBreakdown,
    estimatedSotHours,
    thermalHeadroomPct,
    coolingCapacityW,
    socTdpW: soc.tdpW,
    cameraScore,
    performanceScore,
    thermalThrottlePenalty,
    radarScores,
    parts,
    warnings,
    isFeasible,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
