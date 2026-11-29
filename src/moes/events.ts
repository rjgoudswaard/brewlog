import { useEffect, useState } from 'react';

export type MoesAction = 'tilt' | 'poke' | 'trot' | 'happy' | 'peek' | 'perch' | 'zoomies';

const EVENT = 'moes:action';
const ENABLED_KEY = 'brewlog.moes';
const ENABLED_EVENT = 'moes:enabled';

/** Ask Moes to do something, e.g. moesSays('happy') after saving a brew. */
export function moesSays(action: MoesAction): void {
  window.dispatchEvent(new CustomEvent<MoesAction>(EVENT, { detail: action }));
}

export function onMoes(handler: (a: MoesAction) => void): () => void {
  const listener = (e: Event) => handler((e as CustomEvent<MoesAction>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

function readEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function useMoesEnabled(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(readEnabled);
  useEffect(() => {
    const sync = () => setOn(readEnabled());
    window.addEventListener(ENABLED_EVENT, sync);
    return () => window.removeEventListener(ENABLED_EVENT, sync);
  }, []);
  const set = (value: boolean) => {
    try {
      localStorage.setItem(ENABLED_KEY, value ? 'on' : 'off');
    } catch {
      /* ignore */
    }
    setOn(value);
    window.dispatchEvent(new Event(ENABLED_EVENT));
  };
  return [on, set];
}
