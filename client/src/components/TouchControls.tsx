import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * TouchControls — an on-screen D-pad + A/B for phones and tablets.
 *
 * The game is built for a keyboard, so rather than teach every scene and overlay about touch,
 * each button synthesizes the same KeyboardEvents a keyboard would send on `window`. Phaser's
 * KeyboardManager (reads keyCode) and the React overlays (read key) both pick them up.
 *
 *   D-pad → Arrow keys (held while the finger is down)
 *   A     → Space  (talk / interact / advance dialogue)
 *   B     → Escape (back / pause)
 *
 * Shown only on devices whose primary pointer is coarse (touch). Desktop never sees it.
 */

type KeySpec = { key: string; code: string; keyCode: number };

const KEYS: Record<'up' | 'down' | 'left' | 'right' | 'a' | 'b', KeySpec> = {
  up: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  down: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  left: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  right: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  a: { key: ' ', code: 'Space', keyCode: 32 },
  b: { key: 'Escape', code: 'Escape', keyCode: 27 },
};

function sendKey(type: 'keydown' | 'keyup', spec: KeySpec) {
  const ev = new KeyboardEvent(type, { key: spec.key, code: spec.code, bubbles: true, cancelable: true });
  // keyCode/which are read-only on constructed events; Phaser still keys off them.
  Object.defineProperty(ev, 'keyCode', { get: () => spec.keyCode });
  Object.defineProperty(ev, 'which', { get: () => spec.keyCode });
  window.dispatchEvent(ev);
}

export function useIsTouchDevice(): boolean {
  const [touch, setTouch] = useState(() =>
    typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    if (!mq) return;
    const on = () => setTouch(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return touch;
}

function PadButton({ spec, label, className, children }: { spec: KeySpec; label: string; className: string; children: ReactNode }) {
  const held = useRef(false);
  const press = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    if (held.current) return;
    held.current = true;
    navigator.vibrate?.(8);
    sendKey('keydown', spec);
  };
  const release = (e: React.PointerEvent) => {
    e.preventDefault();
    if (!held.current) return;
    held.current = false;
    sendKey('keyup', spec);
  };
  // Never leave a key stuck down if the component unmounts mid-press.
  useEffect(() => () => { if (held.current) sendKey('keyup', spec); }, [spec]);
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={e => e.preventDefault()}
      className={`flex items-center justify-center select-none border-2 border-black bg-white/15 text-white active:bg-white/40 active:translate-y-[1px] shadow-[3px_3px_0_0_rgba(0,0,0,0.9)] ${className}`}
      style={{ touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none', fontFamily: '"Press Start 2P", monospace' }}
    >
      {children}
    </button>
  );
}

export function TouchControls() {
  const isTouch = useIsTouchDevice();
  if (!isTouch) return null;
  const dir = 'w-14 h-14 text-sm';
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[60] flex items-end justify-between px-4 pointer-events-none"
      style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
      data-testid="touch-controls"
    >
      {/* D-pad */}
      <div className="pointer-events-auto grid grid-cols-3 grid-rows-3 gap-1 opacity-80">
        <span />
        <PadButton spec={KEYS.up} label="Move up" className={`${dir} rounded-t-md`}>▲</PadButton>
        <span />
        <PadButton spec={KEYS.left} label="Move left" className={`${dir} rounded-l-md`}>◀</PadButton>
        <span className="w-14 h-14" />
        <PadButton spec={KEYS.right} label="Move right" className={`${dir} rounded-r-md`}>▶</PadButton>
        <span />
        <PadButton spec={KEYS.down} label="Move down" className={`${dir} rounded-b-md`}>▼</PadButton>
        <span />
      </div>
      {/* A / B */}
      <div className="pointer-events-auto flex items-end gap-3 opacity-80 mb-2">
        <PadButton spec={KEYS.b} label="Back" className="w-14 h-14 rounded-full text-[10px] bg-[#4FB3D9]/30">B</PadButton>
        <PadButton spec={KEYS.a} label="Talk or interact" className="w-[72px] h-[72px] rounded-full text-xs bg-[#FF6B9D]/40 -translate-y-6">A</PadButton>
      </div>
    </div>
  );
}
