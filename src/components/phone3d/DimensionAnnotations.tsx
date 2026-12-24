import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { ComputedPhone } from '../../types';
import { MM_SCALE } from './PhoneGeometry';

interface DimensionAnnotationsProps {
  computed: ComputedPhone;
  isDark: boolean;
  explode: number;
  visible: boolean;
}

/**
 * Crisp high-DPI WebGL sprite label for CAD dimension callouts.
 * Avoids DOM portal z-index issues and React 19 <Html> root race conditions.
 */
const CadLabelSprite: React.FC<{
  text: string;
  accentText?: string;
  position: [number, number, number];
  isDark: boolean;
  visible?: boolean;
}> = ({ text, accentText, position, isDark, visible = true }) => {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const font = '600 32px "IBM Plex Mono", ui-monospace, monospace';
    ctx.font = font;

    const mainW = ctx.measureText(text).width;
    const accentW = accentText ? ctx.measureText(` ${accentText}`).width : 0;
    const padX = 22;
    const width = Math.ceil(mainW + accentW + padX * 2);
    const height = 56;

    canvas.width = width;
    canvas.height = height;

    // Pill background
    ctx.fillStyle = isDark ? 'rgba(14, 19, 24, 0.94)' : 'rgba(246, 245, 240, 0.96)';
    ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.55)' : 'rgba(15, 23, 42, 0.32)';
    ctx.lineWidth = 3;
    const r = 10;
    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(width - r, 2);
    ctx.quadraticCurveTo(width - 2, 2, width - 2, r);
    ctx.lineTo(width - 2, height - r);
    ctx.quadraticCurveTo(width - 2, height - 2, width - r, height - 2);
    ctx.lineTo(r, height - 2);
    ctx.quadraticCurveTo(2, height - 2, 2, height - r);
    ctx.lineTo(2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Text
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = isDark ? '#7dd3fc' : '#0f172a';
    ctx.fillText(text, padX, height / 2 + 1);

    if (accentText) {
      ctx.fillStyle = isDark ? '#fbbf24' : '#d97706';
      ctx.fillText(` ${accentText}`, padX + mainW, height / 2 + 1);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    return { texture: tex, aspect: width / height };
  }, [text, accentText, isDark]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  if (!visible) return null;

  const spriteHeight = 0.72;
  return (
    <sprite
      position={position}
      scale={[spriteHeight * aspect, spriteHeight, 1]}
      renderOrder={20}
    >
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
};

export const DimensionAnnotations: React.FC<DimensionAnnotationsProps> = ({
  computed,
  isDark,
  explode,
  visible,
}) => {
  const w = computed.bodyWidthMm * MM_SCALE;
  const h = computed.bodyHeightMm * MM_SCALE;
  const d = computed.bodyThicknessMm * MM_SCALE;
  const bump = computed.cameraBumpMm * MM_SCALE;

  const lineColor = isDark ? '#7dd3fc' : '#0f172a';
  const accentColor = isDark ? '#38bdf8' : '#0f62fe';
  const offset = 1.1;
  const tick = 0.22;
  const showSideThickness = visible && explode < 0.25;

  if (!visible) return null;

  return (
    <group>
      {/* HEIGHT DIMENSION (+X side, appears on left in Rear view) */}
      <Line
        points={[
          [w / 2 + offset, -h / 2, 0],
          [w / 2 + offset, h / 2, 0],
        ]}
        color={lineColor}
        lineWidth={1.2}
      />
      {/* Crisp architectural 45-deg tick marks at Height endpoints */}
      <Line
        points={[
          [w / 2 + offset - 0.11, h / 2 - 0.11, 0],
          [w / 2 + offset + 0.11, h / 2 + 0.11, 0],
        ]}
        color={accentColor}
        lineWidth={1.5}
      />
      <Line
        points={[
          [w / 2 + offset - 0.11, -h / 2 - 0.11, 0],
          [w / 2 + offset + 0.11, -h / 2 + 0.11, 0],
        ]}
        color={accentColor}
        lineWidth={1.5}
      />
      <Line
        points={[
          [w / 2 + 0.18, h / 2, 0],
          [w / 2 + offset + tick, h / 2, 0],
        ]}
        color={lineColor}
        lineWidth={0.9}
        dashed
        dashSize={0.14}
        gapSize={0.1}
      />
      <Line
        points={[
          [w / 2 + 0.18, -h / 2, 0],
          [w / 2 + offset + tick, -h / 2, 0],
        ]}
        color={lineColor}
        lineWidth={0.9}
        dashed
        dashSize={0.14}
        gapSize={0.1}
      />
      <CadLabelSprite
        text={`H ${computed.bodyHeightMm.toFixed(1)} mm`}
        position={[w / 2 + offset + 0.2, 0, 0]}
        isDark={isDark}
      />

      {/* WIDTH DIMENSION (Bottom -Y) */}
      <Line
        points={[
          [-w / 2, -h / 2 - offset, 0],
          [w / 2, -h / 2 - offset, 0],
        ]}
        color={lineColor}
        lineWidth={1.2}
      />
      {/* Crisp architectural 45-deg tick marks at Width endpoints */}
      <Line
        points={[
          [-w / 2 - 0.11, -h / 2 - offset - 0.11, 0],
          [-w / 2 + 0.11, -h / 2 - offset + 0.11, 0],
        ]}
        color={accentColor}
        lineWidth={1.5}
      />
      <Line
        points={[
          [w / 2 - 0.11, -h / 2 - offset - 0.11, 0],
          [w / 2 + 0.11, -h / 2 - offset + 0.11, 0],
        ]}
        color={accentColor}
        lineWidth={1.5}
      />
      <Line
        points={[
          [-w / 2, -h / 2 - 0.18, 0],
          [-w / 2, -h / 2 - offset - tick, 0],
        ]}
        color={lineColor}
        lineWidth={0.9}
        dashed
        dashSize={0.14}
        gapSize={0.1}
      />
      <Line
        points={[
          [w / 2, -h / 2 - 0.18, 0],
          [w / 2, -h / 2 - offset - tick, 0],
        ]}
        color={lineColor}
        lineWidth={0.9}
        dashed
        dashSize={0.14}
        gapSize={0.1}
      />
      <CadLabelSprite
        text={`W ${computed.bodyWidthMm.toFixed(1)} mm`}
        position={[0, -h / 2 - offset - 0.18, 0]}
        isDark={isDark}
      />

      {/* THICKNESS & BUMP DIMENSION (Top -X edge) */}
      {showSideThickness && (
        <group>
          <Line
            points={[
              [-w / 2 - offset * 0.72, h / 2 - 1.2, -d / 2],
              [-w / 2 - offset * 0.72, h / 2 - 1.2, d / 2],
            ]}
            color={accentColor}
            lineWidth={1.6}
          />
          <Line
            points={[
              [-w / 2 - 0.12, h / 2 - 1.2, d / 2],
              [-w / 2 - offset * 0.72 - tick, h / 2 - 1.2, d / 2],
            ]}
            color={accentColor}
            lineWidth={1}
          />
          <Line
            points={[
              [-w / 2 - 0.12, h / 2 - 1.2, -d / 2],
              [-w / 2 - offset * 0.72 - tick, h / 2 - 1.2, -d / 2],
            ]}
            color={accentColor}
            lineWidth={1}
          />
          {bump > 0.02 && (
            <Line
              points={[
                [-w / 2 - offset * 0.72, h / 2 - 1.2, -d / 2],
                [-w / 2 - offset * 0.72, h / 2 - 1.2, -d / 2 - bump],
              ]}
              color="#f59e0b"
              lineWidth={2.0}
            />
          )}
          <CadLabelSprite
            text={`T ${computed.bodyThicknessMm.toFixed(1)}mm`}
            accentText={computed.cameraBumpMm > 0.1 ? `+${computed.cameraBumpMm.toFixed(1)}` : undefined}
            position={[-w / 2 - offset - 0.55, h / 2 - 1.2, -bump / 2]}
            isDark={isDark}
          />
        </group>
      )}
    </group>
  );
};
