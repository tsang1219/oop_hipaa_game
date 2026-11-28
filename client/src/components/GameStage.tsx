import type { CSSProperties, ReactNode } from 'react';
import { useIntegerZoom } from '@/hooks/useIntegerZoom';

/**
 * GameStage — the black-bordered game box, fitted to the window.
 *
 * At zoom ≥ 1 the box is simply sized by its children (PhaserGame sizes itself from the same
 * hook). Below 1× (phones) the box keeps its 640×480 design size and the whole stage is
 * CSS-scaled down, overlays included. The element tree is identical in both cases so crossing
 * the 1× line on resize/rotate never remounts PhaserGame (which would destroy the game).
 */
export function GameStage({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const fit = useIntegerZoom();
  const s = fit.stageScale;
  // 4px border on each side; the 8px drop shadow overflows harmlessly.
  const boxW = fit.width + 8;
  const boxH = fit.height + 8;
  return (
    <div style={s === 1 ? undefined : { width: boxW * s, height: boxH * s }}>
      <div
        className="relative border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
        style={{
          // Shrink-wrap the game; as a block it would stretch to the (already scaled) wrapper.
          width: 'max-content',
          ...style,
          ...(s === 1 ? null : { transform: `scale(${s})`, transformOrigin: 'top left' }),
        }}
      >
        {children}
      </div>
    </div>
  );
}
