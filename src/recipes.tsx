import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useData } from './data';
import { duration, num, parseDuration, parseNum, ratio, recipeLine, sameRecipe } from './format';
import type { Method, Recipe, RecipeInput, RecipeValues } from './types';

/** Recipe settings as typed in a form. */
export interface RecipeText {
  dose: string;
  water: string;
  grind: string;
  temp: string;
  time: string;
}

export const emptyRecipeText: RecipeText = { dose: '', water: '', grind: '', temp: '', time: '' };

export function toText(v: RecipeValues): RecipeText {
  return {
    dose: num(v.dose_g),
    water: num(v.water_g),
    grind: v.grind ?? '',
    temp: num(v.temp_c),
    time: v.time_s ? duration(v.time_s).replace(/s$/, '') : '',
  };
}

export function fromText(t: RecipeText): RecipeValues {
  return {
    dose_g: parseNum(t.dose),
    water_g: parseNum(t.water),
    grind: t.grind.trim() || null,
    temp_c: parseNum(t.temp),
    time_s: parseDuration(t.time),
  };
}

/** Dose / water / grind / temperature / time inputs, used by the brew form and the recipe page. */
export function RecipeFields({ value, onChange, method }: { value: RecipeText; onChange: (k: keyof RecipeText, v: string) => void; method: Method | undefined }) {
  const isEspresso = method?.kind === 'espresso';
  const set = (k: keyof RecipeText) => (e: React.ChangeEvent<HTMLInputElement>) => onChange(k, e.target.value);
  const r = ratio({ dose_g: parseNum(value.dose), water_g: parseNum(value.water) });
  return (
    <>
      <div className="field-row">
        <label className="field">
          <span>Coffee (g)</span>
          <input inputMode="decimal" value={value.dose} onChange={set('dose')} placeholder={isEspresso ? '18' : '15'} />
        </label>
        <label className="field">
          <span>{isEspresso ? 'Yield (g)' : 'Water (g)'}</span>
          <input inputMode="decimal" value={value.water} onChange={set('water')} placeholder={isEspresso ? '36' : '250'} />
        </label>
      </div>
      {r && <p className="tiny muted ratio-hint">Ratio {r}</p>}
      <div className="field-row three">
        <label className="field">
          <span>Grind</span>
          <input value={value.grind} onChange={set('grind')} placeholder="e.g. 12" />
        </label>
        <label className="field">
          <span>Temp (°C)</span>
          <input inputMode="decimal" value={value.temp} onChange={set('temp')} placeholder="93" />
        </label>
        <label className="field">
          <span>Time</span>
          <input inputMode="decimal" value={value.time} onChange={set('time')} placeholder={isEspresso ? '28' : '3:00'} />
        </label>
      </div>
    </>
  );
}

interface Ask {
  current: Recipe;
  next: RecipeInput;
  resolve: (replace: boolean) => void;
}

/**
 * Saving a brew as "the recipe" for its bean + method. When that combination already
 * has a recipe with other settings, it first asks whether to replace it.
 * Render `dialog` somewhere in the page.
 */
export function useMakeRecipe() {
  const { recipeFor, saveRecipe } = useData();
  const [ask, setAsk] = useState<Ask | null>(null);

  /** Resolves to 'saved', 'same' (already the recipe) or 'kept' (user kept the old one). */
  async function makeRecipe(next: RecipeInput): Promise<'saved' | 'same' | 'kept'> {
    const current = recipeFor(next.bean_id, next.method_id);
    if (current && sameRecipe(current, next)) {
      // Same settings: just remember which brew it came from.
      if (next.brew_id && current.brew_id !== next.brew_id) await saveRecipe(next);
      return 'same';
    }
    if (current) {
      const replace = await new Promise<boolean>((resolve) => setAsk({ current, next, resolve }));
      setAsk(null);
      if (!replace) return 'kept';
    }
    await saveRecipe(next);
    return 'saved';
  }

  // Rendered straight into <body> so it sits above the page and the tab bar.
  const dialog = ask ? createPortal(<ReplaceDialog {...ask} />, document.body) : null;
  return { makeRecipe, dialog };
}

function ReplaceDialog({ current, next, resolve }: Ask) {
  const { beans, methods } = useData();
  const bean = beans.find((b) => b.id === current.bean_id);
  const method = methods.find((m) => m.id === current.method_id);
  const replaceBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    replaceBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && resolve(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resolve]);

  return (
    <div className="dialog-backdrop" onClick={() => resolve(false)}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="replace-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="replace-title">You already have a recipe</h2>
        <p className="muted small">
          There's already {withArticle(method?.name.toLowerCase() ?? 'brew')} recipe for <b>{bean?.name ?? 'this bean'}</b>. There can be only one.
        </p>
        <div className="compare">
          <div>
            <span className="tiny muted">Current recipe</span>
            <strong className="small">{recipeLine(current, method)}</strong>
          </div>
          <div className="compare-new">
            <span className="tiny muted">New</span>
            <strong className="small">{recipeLine(next, method)}</strong>
          </div>
        </div>
        {current.notes && <p className="tiny muted">Your tip (“{current.notes}”) stays.</p>}
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={() => resolve(false)}>Keep the old one</button>
          <button type="button" className="btn primary" ref={replaceBtn} onClick={() => resolve(true)}>Replace it</button>
        </div>
      </div>
    </div>
  );
}

function withArticle(word: string): string {
  return `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
}
