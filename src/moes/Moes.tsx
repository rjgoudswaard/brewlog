import { useCallback, useEffect, useRef, useState } from 'react';
import { onMoes, useMoesEnabled, type MoesAction } from './events';
import './moes.css';

const FUR = '#d9a066';
const FUR_DARK = '#c08447';
const EAR = '#b06d34';
const MUZZLE = '#efcd9f';
const INK = '#2e1d12';

/** Moes, the apricot cockapoo, drawn facing the viewer. */
function MoesSvg({ sleeping = false }: { sleeping?: boolean }) {
  return (
    <svg viewBox="0 0 120 124" className="moes-svg" aria-hidden>
      {/* tail */}
      <g className="moes-tail">
        <circle cx="90" cy="92" r="7" fill={FUR_DARK} />
        <circle cx="96" cy="84" r="6.5" fill={FUR_DARK} />
        <circle cx="99" cy="76" r="6" fill={FUR_DARK} />
      </g>
      {/* body */}
      <g>
        <ellipse cx="60" cy="102" rx="28" ry="22" fill={FUR} />
        <circle cx="40" cy="88" r="8" fill={FUR} />
        <circle cx="80" cy="88" r="8" fill={FUR} />
        <circle cx="52" cy="84" r="8" fill={FUR} />
        <circle cx="68" cy="84" r="8" fill={FUR} />
        <ellipse cx="60" cy="98" rx="12" ry="14" fill={MUZZLE} opacity="0.55" />
      </g>
      {/* paws */}
      <ellipse cx="48" cy="117" rx="9" ry="6.5" fill={FUR} />
      {/* head */}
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
          <g className="moes-eyes">
            <circle cx="50" cy="51" r="3.6" fill={INK} />
            <circle cx="70" cy="51" r="3.6" fill={INK} />
            <circle cx="51.3" cy="49.7" r="1.1" fill="#fff" />
            <circle cx="71.3" cy="49.7" r="1.1" fill="#fff" />
          </g>
        )}
        <ellipse cx="60" cy="59.5" rx="4.8" ry="3.5" fill={INK} />
        <path d="M55 65 Q60 69 65 65" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <ellipse className="moes-tongue" cx="60" cy="69.5" rx="3" ry="4" fill="#e07c78" />
      </g>
      {/* right paw: drawn last so it can come up in front for a poke */}
      <g className="moes-paw">
        <rect x="64" y="98" width="13" height="20" rx="6.5" fill={FUR} />
        <ellipse cx="70.5" cy="117" rx="9" ry="6.5" fill={FUR} />
        <g className="moes-pads">
          <ellipse cx="70.5" cy="116" rx="4" ry="3" fill="#c97a6d" />
          <circle cx="65.5" cy="111.5" r="1.8" fill="#c97a6d" />
          <circle cx="70.5" cy="110" r="1.8" fill="#c97a6d" />
          <circle cx="75.5" cy="111.5" r="1.8" fill="#c97a6d" />
        </g>
      </g>
    </svg>
  );
}

type Mode = 'idle' | MoesAction;

const BUBBLES: Partial<Record<Mode, string>> = { tilt: 'hallo?', happy: '♥' };
const DURATION: Record<MoesAction, number> = { tilt: 2600, poke: 1900, trot: 7000, happy: 2200 };

/** Moes peeking over the bottom bar, doing something now and then. */
export function Moes() {
  const [enabled] = useMoesEnabled();
  const [mode, setMode] = useState<Mode>('idle');
  const busy = useRef(false);
  const reduced = useRef(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const play = useCallback((action: MoesAction, force = false) => {
    if (busy.current && !force) return;
    if (reduced.current && action === 'trot') action = 'tilt';
    busy.current = true;
    setMode(action);
    window.setTimeout(() => {
      busy.current = false;
      setMode('idle');
    }, DURATION[action]);
  }, []);

  // Something random every 25–60 seconds while the app is open.
  useEffect(() => {
    if (!enabled || reduced.current) return;
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === 'visible') {
          const r = Math.random();
          play(r < 0.4 ? 'tilt' : r < 0.7 ? 'poke' : 'trot');
        }
        schedule();
      }, 25_000 + Math.random() * 35_000);
    };
    // A first little "hallo?" shortly after opening.
    const first = window.setTimeout(() => play('tilt'), 4000);
    schedule();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(first);
    };
  }, [enabled, play]);

  useEffect(() => onMoes((a) => play(a, a === 'happy')), [play]);

  if (!enabled) return null;
  const bubble = BUBBLES[mode];

  return (
    <div className={`moes moes-${mode}`}>
      <button type="button" className="moes-hit" aria-label="Moes" onClick={() => play(Math.random() < 0.6 ? 'tilt' : 'poke')}>
        {bubble && <span className="moes-bubble">{bubble}</span>}
        {mode === 'poke' && <span className="moes-ripple" />}
        <MoesSvg />
      </button>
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
