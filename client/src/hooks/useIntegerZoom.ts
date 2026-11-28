/**
 * useIntegerZoom — fits the 640×480 game to the window.
 *
 * History: Run 11 locked the game box to INTEGER multiples of 640×480 so the pixel art never
 * scaled unevenly. In practice that left most laptops (1366×768, 1440×900) stuck at 1× — a
 * small box in a sea of margin. Andrew's call (2026-11-28): scale smoothly to fill the screen
 * and keep it pixelated; a little nearest-neighbour unevenness is part of the 8-bit charm.
 *
 * So now:
 *   - fit ≥ 1  → the box grows to exactly that fractional size (capped at MAX_ZOOM). React
 *                overlays get the extra room; the canvas is nearest-neighbour upscaled.
 *   - fit < 1  → (phones, tiny windows) the box stays at its 640×480 design size and the whole
 *                stage — canvas AND overlays — is CSS-scaled down by `stageScale`, so menus and
 *                dialogue keep the layout they were designed at instead of overflowing.
 * `crisp` stays true: the canvas is always rendered `image-rendering: pixelated`.
 *
 * (Name kept so existing imports don't churn.)
 */
import { useEffect, useState } from 'react';

export const BASE_W = 640;
export const BASE_H = 480;
const MAX_ZOOM = 3;
/** page border (4px×2) + drop shadow (8px) + breathing room */
const MARGIN_X = 32;
/** same, plus the controls footer under the game box (~24px + 16px gap) */
const MARGIN_Y = 80;
/** Below this the footer is hidden (phones), so the box can use nearly the whole height. */
const SMALL_SCREEN_H = 560;

export interface GameFit {
  /** Logical size of the game box in CSS px (before stageScale). */
  width: number;
  height: number;
  /** Effective on-screen zoom of the 640×480 game. */
  zoom: number;
  /** CSS transform scale applied to the whole stage; 1 unless the window is smaller than 1×. */
  stageScale: number;
  /** Canvas is always pixelated now; kept for callers that read it. */
  crisp: boolean;
}

export function computeGameFit(viewportW: number, viewportH: number): GameFit {
  const marginY = viewportH < SMALL_SCREEN_H ? 16 : MARGIN_Y;
  const fit = Math.min((viewportW - MARGIN_X) / BASE_W, (viewportH - marginY) / BASE_H);
  if (fit >= 1) {
    const zoom = Math.min(MAX_ZOOM, fit);
    return {
      width: Math.floor(BASE_W * zoom),
      height: Math.floor(BASE_H * zoom),
      zoom,
      stageScale: 1,
      crisp: true,
    };
  }
  const stageScale = Math.max(0.3, fit);
  return { width: BASE_W, height: BASE_H, zoom: stageScale, stageScale, crisp: true };
}

function current(): GameFit {
  if (typeof window === 'undefined') return computeGameFit(BASE_W * 2 + MARGIN_X, BASE_H * 2 + MARGIN_Y);
  return computeGameFit(window.innerWidth, window.innerHeight);
}

export function useIntegerZoom(): GameFit {
  const [fit, setFit] = useState<GameFit>(current);
  useEffect(() => {
    let timer: number | undefined;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setFit(prev => {
        const next = current();
        return prev.width === next.width && prev.height === next.height && prev.stageScale === next.stageScale
          ? prev
          : next;
      }), 80);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.clearTimeout(timer);
    };
  }, []);
  return fit;
}
