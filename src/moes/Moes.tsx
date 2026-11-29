import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { onMoes, useMoesEnabled, type MoesAction } from './events';
import './moes.css';

const FUR = '#d9a066';
const FUR_DARK = '#c08447';
const EAR = '#b06d34';
const MUZZLE = '#efcd9f';
const INK = '#2e1d12';
const PAD = '#c97a6d';

/* ------------------------------------------------------------------------ */
/* Drawings                                                                  */
/* ------------------------------------------------------------------------ */

function Head({ sleeping }: { sleeping: boolean }) {
  return (
    <g className="moes-head">
      {/* floppy curly ears */}
      <ellipse cx="35" cy="62" rx="11" ry="21" fill={EAR} />
      <circle cx="31" cy="78" r="6" fill={EAR} />
      <circle cx="39" cy="80" r="5.5" fill={EAR} />
      <ellipse cx="85" cy="62" rx="11" ry="21" fill={EAR} />
      <circle cx="89" cy="78" r="6" fill={EAR} />
      <circle cx="81" cy="80" r="5.5" fill={EAR} />
      {/* face */}
      <circle cx="60" cy="54" r="24" fill={FUR} />
      {/* curly top knot */}
      <circle cx="44" cy="38" r="7" fill={FUR} />
      <circle cx="52" cy="31" r="8" fill={FUR} />
      <circle cx="62" cy="29" r="8.5" fill={FUR} />
      <circle cx="72" cy="33" r="7.5" fill={FUR} />
      <circle cx="78" cy="41" r="6" fill={FUR} />
      <circle cx="57" cy="33" r="3" fill={FUR_DARK} opacity="0.5" />
      <circle cx="69" cy="36" r="2.5" fill={FUR_DARK} opacity="0.5" />
      {/* muzzle */}
      <ellipse cx="60" cy="64" rx="13" ry="10" fill={MUZZLE} />
      {sleeping ? (
        <g stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none">
          <path d="M46 52 Q50 55 54 52" />
          <path d="M66 52 Q70 55 74 52" />
        </g>
      ) : (
        <>
          <g className="moes-eyes">
            <circle cx="50" cy="51" r="3.6" fill={INK} />
            <circle cx="70" cy="51" r="3.6" fill={INK} />
            <circle cx="51.3" cy="49.7" r="1.1" fill="#fff" />
            <circle cx="71.3" cy="49.7" r="1.1" fill="#fff" />
          </g>
          {/* content ^ ^ eyes, shown while being rubbed */}
          <g className="moes-happy-eyes" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M46 53 Q50 48 54 53" />
            <path d="M66 53 Q70 48 74 53" />
          </g>
        </>
      )}
      <ellipse cx="60" cy="59.5" rx="4.8" ry="3.5" fill={INK} />
      <path d="M55 65 Q60 69 65 65" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <ellipse className="moes-tongue" cx="60" cy="69.5" rx="3" ry="4" fill="#e07c78" />
    </g>
  );
}

/** Moes, the apricot cockapoo, sitting and facing the viewer. */
function MoesSvg({ sleeping = false, headOnly = false }: { sleeping?: boolean; headOnly?: boolean }) {
  if (headOnly) {
    return (
      <svg viewBox="18 16 84 72" className="moes-svg" aria-hidden>
        <Head sleeping={sleeping} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 124" className="moes-svg" aria-hidden>
      <g className="moes-tail">
        <circle cx="90" cy="92" r="7" fill={FUR_DARK} />
        <circle cx="96" cy="84" r="6.5" fill={FUR_DARK} />
        <circle cx="99" cy="76" r="6" fill={FUR_DARK} />
      </g>
      <g>
        <ellipse cx="60" cy="102" rx="28" ry="22" fill={FUR} />
        <circle cx="40" cy="88" r="8" fill={FUR} />
        <circle cx="80" cy="88" r="8" fill={FUR} />
        <circle cx="52" cy="84" r="8" fill={FUR} />
        <circle cx="68" cy="84" r="8" fill={FUR} />
        <ellipse cx="60" cy="98" rx="12" ry="14" fill={MUZZLE} opacity="0.55" />
      </g>
      <ellipse cx="48" cy="117" rx="9" ry="6.5" fill={FUR} />
      <Head sleeping={sleeping} />
      {/* right paw: drawn last so it can come up in front for a poke */}
      <g className="moes-paw">
        <rect x="64" y="98" width="13" height="20" rx="6.5" fill={FUR} />
        <ellipse cx="70.5" cy="117" rx="9" ry="6.5" fill={FUR} />
        <g className="moes-pads">
          <ellipse cx="70.5" cy="116" rx="4" ry="3" fill={PAD} />
          <circle cx="65.5" cy="111.5" r="1.8" fill={PAD} />
          <circle cx="70.5" cy="110" r="1.8" fill={PAD} />
          <circle cx="75.5" cy="111.5" r="1.8" fill={PAD} />
        </g>
      </g>
    </svg>
  );
}

/** Moes from the side, mid-run, facing right. */
function MoesRunning() {
  const leg = (x: number, cls: string) => <rect className={`moes-leg ${cls}`} x={x} y="50" width="9" height="20" rx="4.5" fill={FUR_DARK} />;
  return (
    <svg viewBox="0 0 130 80" className="moes-svg" aria-hidden>
      {leg(28, 'back-far')}
      {leg(84, 'front-far')}
      <g className="moes-run-tail">
        <circle cx="18" cy="34" r="6.5" fill={FUR_DARK} />
        <circle cx="11" cy="28" r="5.5" fill={FUR_DARK} />
      </g>
      {/* body */}
      <ellipse cx="58" cy="44" rx="36" ry="17" fill={FUR} />
      <circle cx="30" cy="34" r="8" fill={FUR} />
      <circle cx="44" cy="29" r="8" fill={FUR} />
      <circle cx="60" cy="28" r="8" fill={FUR} />
      <circle cx="76" cy="31" r="8" fill={FUR} />
      {leg(38, 'back-near')}
      {leg(74, 'front-near')}
      {/* head */}
      <g className="moes-run-head">
        <circle cx="99" cy="28" r="17" fill={FUR} />
        <circle cx="92" cy="13" r="6.5" fill={FUR} />
        <circle cx="101" cy="11" r="7" fill={FUR} />
        <circle cx="109" cy="16" r="5.5" fill={FUR} />
        <ellipse cx="114" cy="34" rx="9" ry="7.5" fill={MUZZLE} />
        <circle cx="121" cy="31" r="3.4" fill={INK} />
        <path d="M100 25 Q103 21 106 25" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
        <ellipse cx="116" cy="42" rx="3" ry="4.5" fill="#e07c78" />
        {/* flapping ear */}
        <g className="moes-run-ear">
          <ellipse cx="90" cy="34" rx="7" ry="14" fill={EAR} />
          <circle cx="88" cy="47" r="5" fill={EAR} />
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------------ */
/* Behaviour                                                                 */
/* ------------------------------------------------------------------------ */

type Mode = 'idle' | MoesAction | 'rub';

const DURATION: Record<Exclude<Mode, 'idle' | 'rub'>, number> = {
  tilt: 2600,
  poke: 1900,
  trot: 7000,
  happy: 2200,
  peek: 4200,
  perch: 7000,
  zoomies: 4600,
};

/** How much rubbing (in px of finger movement over his head) starts the zoomies. */
const RUB_FOR_ZOOMIES = 900;

interface PeekSpot { side: 'left' | 'right'; top: number }
interface PerchSpot { left: number; top: number }

/** Finds a card in view that Moes can sit on, paws over the edge. */
function findPerch(): PerchSpot | null {
  const tabTop = document.querySelector('.tabbar')?.getBoundingClientRect().top ?? window.innerHeight;
  const candidates = [...document.querySelectorAll<HTMLElement>('.page .card, .page .tile, .page .stats > div, .page .brew-list')]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width >= 110 && r.top > 110 && r.top < tabTop - 140);
  if (candidates.length === 0) return null;
  const r = candidates[Math.floor(Math.random() * candidates.length)];
  const width = 64;
  const left = r.left + 8 + Math.random() * Math.max(0, r.width - width - 16);
  // The drawing is 64 × 66 px; his paws are ~4 px from the bottom, so this lets them hang over the edge.
  return { left, top: r.top - 60 };
}

export function Moes() {
  const [enabled] = useMoesEnabled();
  const [mode, setMode] = useState<Mode>('idle');
  const [peek, setPeek] = useState<PeekSpot>({ side: 'left', top: 300 });
  const [perch, setPerch] = useState<PerchSpot | null>(null);
  const [hearts, setHearts] = useState<number[]>([]);
  const busy = useRef(false);
  const endTimer = useRef<number>();
  const rub = useRef({ down: false, x: 0, y: 0, total: 0, moved: 0, last: 0 });
  const reduced = useRef(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const finish = useCallback(() => {
    window.clearTimeout(endTimer.current);
    busy.current = false;
    setMode('idle');
    setPerch(null);
  }, []);

  const play = useCallback(
    (action: Exclude<Mode, 'idle' | 'rub'>, force = false) => {
      if (busy.current && !force) return;
      if (reduced.current && (action === 'trot' || action === 'zoomies')) action = 'happy';
      if (action === 'perch') {
        const spot = findPerch();
        if (!spot) action = 'tilt';
        else setPerch(spot);
      }
      if (action === 'peek') {
        setPeek({ side: Math.random() < 0.5 ? 'left' : 'right', top: window.innerHeight * (0.22 + Math.random() * 0.38) });
      }
      window.clearTimeout(endTimer.current);
      busy.current = true;
      setMode(action);
      endTimer.current = window.setTimeout(finish, DURATION[action]);
    },
    [finish],
  );

  // Something random every 25–60 seconds while the app is open.
  useEffect(() => {
    if (!enabled || reduced.current) return;
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === 'visible') {
          const r = Math.random();
          play(r < 0.25 ? 'tilt' : r < 0.42 ? 'poke' : r < 0.55 ? 'trot' : r < 0.78 ? 'peek' : 'perch');
        }
        schedule();
      }, 25_000 + Math.random() * 35_000);
    };
    const first = window.setTimeout(() => play('tilt'), 4000);
    schedule();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(first);
    };
  }, [enabled, play]);

  useEffect(() => onMoes((a) => play(a, a === 'happy')), [play]);

  // He hops off his card as soon as the page scrolls.
  useEffect(() => {
    if (mode !== 'perch') return;
    const off = () => finish();
    window.addEventListener('scroll', off, { passive: true, once: true });
    return () => window.removeEventListener('scroll', off);
  }, [mode, finish]);

  /* --- rubbing his head ------------------------------------------------- */

  function onDown(e: PointerEvent<HTMLButtonElement>) {
    rub.current = { down: true, x: e.clientX, y: e.clientY, total: 0, moved: 0, last: Date.now() };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function onMove(e: PointerEvent<HTMLButtonElement>) {
    const r = rub.current;
    if (!r.down) return;
    const d = Math.hypot(e.clientX - r.x, e.clientY - r.y);
    r.x = e.clientX;
    r.y = e.clientY;
    r.moved += d;
    r.total += d;
    if (r.moved < 12) return;
    if (mode !== 'rub' && mode !== 'zoomies') {
      window.clearTimeout(endTimer.current);
      busy.current = true;
      setMode('rub');
    }
    // A little heart every so often while rubbing.
    if (Date.now() - r.last > 350) {
      r.last = Date.now();
      setHearts((h) => [...h.slice(-5), Date.now()]);
    }
    if (r.total > RUB_FOR_ZOOMIES) {
      r.down = false;
      setHearts([]);
      play('zoomies', true);
    }
  }

  function onUp() {
    const r = rub.current;
    const wasRubbing = r.moved >= 12;
    r.down = false;
    if (mode === 'rub') {
      // Content for a moment, then back to normal.
      endTimer.current = window.setTimeout(() => {
        setHearts([]);
        finish();
      }, 1200);
    } else if (!wasRubbing && mode !== 'zoomies') {
      play(Math.random() < 0.6 ? 'tilt' : 'poke');
    }
  }

  if (!enabled) return null;

  const away = mode === 'peek' || mode === 'perch' || mode === 'zoomies';
  const bubble = mode === 'tilt' ? 'hallo?' : mode === 'happy' ? '♥' : null;

  return (
    <>
      {/* His usual spot: peeking over the bottom bar */}
      <div className={`moes moes-${mode}${away ? ' moes-away' : ''}`}>
        <button
          type="button"
          className="moes-hit"
          aria-label="Moes (tap, or rub his head)"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {bubble && <span className="moes-bubble">{bubble}</span>}
          {mode === 'poke' && <span className="moes-ripple" />}
          {hearts.map((h, i) => (
            <span key={h} className="moes-heart" style={{ left: `${30 + ((i * 17) % 40)}%` }}>♥</span>
          ))}
          <MoesSvg />
        </button>
      </div>

      {mode === 'peek' && (
        <div className={`moes-peeking moes-peeking-${peek.side}`} style={{ top: peek.top }}>
          <span className="moes-bubble">hallo?</span>
          <MoesSvg headOnly />
        </div>
      )}

      {mode === 'perch' && perch && (
        <button type="button" className="moes-perched" style={{ left: perch.left, top: perch.top }} onClick={finish} aria-label="Moes">
          <span className="moes-bubble">hallo?</span>
          <MoesSvg />
        </button>
      )}

      {mode === 'zoomies' && <Zoomies />}
    </>
  );
}

/** A few wild laps around the screen. */
function Zoomies() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const w = 86;
    const bottom = H - 64 - 70;
    // Laps around the screen; he starts and ends at his spot above the bottom bar.
    const points: [number, number][] = [
      [W - w - 10, bottom],
      [6, H * 0.58],
      [W - w - 6, H * 0.34],
      [10, H * 0.14],
      [W * 0.45, H * 0.46],
      [6, H * 0.72],
      [W - w - 10, bottom],
    ];
    // The drawing faces right; flip it whenever he runs to the left.
    const facing = (i: number) => (points[i + 1][0] >= points[i][0] ? 1 : -1);
    const frames: Keyframe[] = [];
    points.forEach(([x, y], i) => {
      const offset = i / (points.length - 1);
      const before = facing(Math.max(0, i - 1));
      const after = facing(Math.min(points.length - 2, i));
      frames.push({ offset, transform: `translate(${x}px, ${y}px) scaleX(${before})` });
      if (after !== before) frames.push({ offset, transform: `translate(${x}px, ${y}px) scaleX(${after})` });
    });
    const anim = el.animate(frames, { duration: DURATION.zoomies - 200, easing: 'ease-in-out', fill: 'forwards' });
    return () => anim.cancel();
  }, []);
  const style: CSSProperties = { width: 86 };
  return (
    <div ref={ref} className="moes-zoomies" style={style} aria-hidden>
      <MoesRunning />
    </div>
  );
}

/** Moes asleep, for empty screens. */
export function MoesSleeping() {
  return (
    <div className="moes-sleeping" aria-hidden>
      <span className="zz">z</span>
      <span className="zz z2">z</span>
      <MoesSvg sleeping />
    </div>
  );
}
