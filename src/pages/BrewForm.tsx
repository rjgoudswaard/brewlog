import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useData } from '../data';
import { duration, num, ratio, recipeLine } from '../format';
import type { Brew, BrewInput, Method } from '../types';
import { NotFound } from './BeanDetail';
import { PhotoPicker } from '../components';
import { deletePhotos, uploadPhoto } from '../photos';
import { moesSays } from '../moes/events';

const NEW_BEAN = '__new__';

/** Accepts "18", "18,5" or "18.5". */
function parseNum(s: string): number | null {
  const v = s.trim().replace(',', '.');
  if (v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Accepts "2:30" (min:sec) or "28" (seconds). */
function parseDuration(s: string): number | null {
  const v = s.trim();
  if (v === '') return null;
  const m = v.match(/^(\d+)[:.,](\d{1,2})$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

interface Recipe {
  dose: string;
  water: string;
  grind: string;
  temp: string;
  time: string;
}

const emptyRecipe: Recipe = { dose: '', water: '', grind: '', temp: '', time: '' };

function recipeFrom(b: Brew): Recipe {
  return {
    dose: num(b.dose_g),
    water: num(b.water_g),
    grind: b.grind ?? '',
    temp: num(b.temp_c),
    time: b.time_s ? duration(b.time_s).replace(/s$/, '') : '',
  };
}

export default function BrewForm() {
  const { brewId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { beans, brews, allBrews, methods, saveBrew, deleteBrew, saveBean, addMethod } = useData();

  const existing = brewId ? allBrews.find((b) => b.id === brewId) : undefined;
  const template = params.get('from') ? allBrews.find((b) => b.id === params.get('from')) : undefined;
  const source = existing ?? template;

  const activeBeans = useMemo(() => beans.filter((b) => !b.archived || b.id === source?.bean_id), [beans, source]);
  const lastBrew = brews[0];

  const initialBean = source?.bean_id ?? params.get('bean') ?? lastBrew?.bean_id ?? activeBeans[0]?.id ?? NEW_BEAN;
  const initialMethod = source?.method_id ?? params.get('method') ?? lastBrew?.method_id ?? methods[0]?.id ?? '';

  const [beanId, setBeanId] = useState(activeBeans.some((b) => b.id === initialBean) ? initialBean : activeBeans[0]?.id ?? NEW_BEAN);
  const [newBeanName, setNewBeanName] = useState('');
  const [methodId, setMethodId] = useState(initialMethod);
  const [recipe, setRecipe] = useState<Recipe>(source ? recipeFrom(source) : emptyRecipe);
  const [recipeTouched, setRecipeTouched] = useState(Boolean(source));
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [when, setWhen] = useState(toLocalInput(existing?.brewed_at ?? new Date().toISOString()));
  const [showWhen, setShowWhen] = useState(false);
  const [addingMethod, setAddingMethod] = useState(false);
  const [newMethodName, setNewMethodName] = useState('');
  const [newMethodEspresso, setNewMethodEspresso] = useState(false);
  const [photoPath, setPhotoPath] = useState<string | null>(existing?.photo_path ?? null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const method: Method | undefined = methods.find((m) => m.id === methodId);
  const previous = brews.find((b) => b.bean_id === beanId && b.method_id === methodId && b.id !== existing?.id);

  // For a new brew, pre-fill the recipe from the last time this bean + method was used,
  // as long as the user hasn't typed anything yet.
  useEffect(() => {
    if (existing || recipeTouched) return;
    setRecipe(previous ? recipeFrom(previous) : emptyRecipe);
  }, [previous, existing, recipeTouched]);

  if (brewId && !existing) return <NotFound what="brew" />;

  const setField = (k: keyof Recipe) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setRecipeTouched(true);
    setRecipe((r) => ({ ...r, [k]: e.target.value }));
  };

  const isEspresso = method?.kind === 'espresso';
  const preview = { dose_g: parseNum(recipe.dose), water_g: parseNum(recipe.water) };

  async function createMethod() {
    const name = newMethodName.trim();
    if (!name) return;
    try {
      const m = await addMethod(name, newMethodEspresso ? 'espresso' : 'filter');
      setMethodId(m.id);
      setAddingMethod(false);
      setNewMethodName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!methodId) {
      setError('Pick a brew method.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      let finalBeanId = beanId;
      if (beanId === NEW_BEAN) {
        if (!newBeanName.trim()) throw new Error('Give the new bean a name.');
        const bean = await saveBean({ name: newBeanName.trim(), roaster: null, origin: null, process: null, roast_level: null, notes: null });
        finalBeanId = bean.id;
      }
      let finalPhoto = photoPath;
      if (photoFile) finalPhoto = await uploadPhoto(photoFile, 'brews');
      const input: BrewInput = {
        bean_id: finalBeanId,
        method_id: methodId,
        brewed_at: new Date(when).toISOString(),
        dose_g: parseNum(recipe.dose),
        water_g: parseNum(recipe.water),
        grind: recipe.grind.trim() || null,
        temp_c: parseNum(recipe.temp),
        time_s: parseDuration(recipe.time),
        rating,
        notes: notes.trim() || null,
        photo_path: finalPhoto,
      };
      await saveBrew(input, existing?.id);
      if (existing?.photo_path && existing.photo_path !== finalPhoto) void deletePhotos([existing.photo_path]);
      if (!existing) moesSays('happy');
      navigate(`/beans/${finalBeanId}/methods/${methodId}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  async function remove() {
    if (!existing || !window.confirm('Delete this brew?')) return;
    setBusy(true);
    try {
      await deleteBrew(existing.id);
      navigate(-1);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <div className="page">
      {existing && <Link to={`/beans/${existing.bean_id}/methods/${existing.method_id}`} className="back">‹ Back</Link>}
      <h1>{existing ? 'Edit brew' : 'Log a brew'}</h1>

      <form onSubmit={submit} className="form">
        <label className="field">
          <span>Bean</span>
          <select value={beanId} onChange={(e) => setBeanId(e.target.value)}>
            {activeBeans.map((b) => (
              <option key={b.id} value={b.id}>{b.name}{b.roaster ? ` – ${b.roaster}` : ''}</option>
            ))}
            <option value={NEW_BEAN}>＋ New bean…</option>
          </select>
        </label>
        {beanId === NEW_BEAN && (
          <label className="field">
            <span>New bean name</span>
            <input value={newBeanName} onChange={(e) => setNewBeanName(e.target.value)} placeholder="e.g. Kenya AA" autoFocus />
            <span className="tiny muted">You can add roaster and origin later.</span>
          </label>
        )}

        <div className="field">
          <span>Method</span>
          <div className="chips">
            {methods.map((m) => (
              <button type="button" key={m.id} className={`chip big${m.id === methodId ? ' active' : ''}`} onClick={() => setMethodId(m.id)}>
                {m.name}
              </button>
            ))}
            <button type="button" className="chip big dashed" onClick={() => setAddingMethod((v) => !v)}>＋ Other</button>
          </div>
          {addingMethod && (
            <div className="inline-add">
              <input value={newMethodName} onChange={(e) => setNewMethodName(e.target.value)} placeholder="Method name, e.g. Chemex" />
              <label className="check small">
                <input type="checkbox" checked={newMethodEspresso} onChange={(e) => setNewMethodEspresso(e.target.checked)} />
                <span>Espresso-style (measure yield, not water)</span>
              </label>
              <button type="button" className="btn small" onClick={() => void createMethod()}>Add method</button>
            </div>
          )}
        </div>

        {!existing && previous && (
          <div className="prefill-note small">
            {recipeTouched ? (
              <button type="button" className="btn link small" onClick={() => { setRecipe(recipeFrom(previous)); setRecipeTouched(true); }}>
                ↺ Use last recipe ({recipeLine(previous, method)})
              </button>
            ) : (
              <span className="muted">Filled in from your last {method?.name.toLowerCase()} with this bean.</span>
            )}
          </div>
        )}

        <div className="field-row">
          <label className="field">
            <span>Coffee (g)</span>
            <input inputMode="decimal" value={recipe.dose} onChange={setField('dose')} placeholder={isEspresso ? '18' : '15'} />
          </label>
          <label className="field">
            <span>{isEspresso ? 'Yield (g)' : 'Water (g)'}</span>
            <input inputMode="decimal" value={recipe.water} onChange={setField('water')} placeholder={isEspresso ? '36' : '250'} />
          </label>
        </div>
        {ratio(preview) && <p className="tiny muted ratio-hint">Ratio {ratio(preview)}</p>}
        <div className="field-row three">
          <label className="field">
            <span>Grind</span>
            <input value={recipe.grind} onChange={setField('grind')} placeholder="e.g. 12" />
          </label>
          <label className="field">
            <span>Temp (°C)</span>
            <input inputMode="decimal" value={recipe.temp} onChange={setField('temp')} placeholder="93" />
          </label>
          <label className="field">
            <span>Time</span>
            <input inputMode="decimal" value={recipe.time} onChange={setField('time')} placeholder={isEspresso ? '28' : '3:00'} />
          </label>
        </div>

        <div className="field">
          <span>Rating</span>
          <div className="rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                className={rating && n <= rating ? 'on' : ''}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onClick={() => setRating(rating === n ? null : n)}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span>Notes</span>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Taste, what to change next time…" />
        </label>

        <PhotoPicker
          value={photoPath}
          file={photoFile}
          onPick={setPhotoFile}
          onRemove={() => {
            setPhotoFile(null);
            setPhotoPath(null);
          }}
        />

        {showWhen || existing ? (
          <label className="field">
            <span>Date & time</span>
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </label>
        ) : (
          <button type="button" className="btn link small" onClick={() => setShowWhen(true)}>Brewed earlier? Change date/time</button>
        )}

        {error && <p className="error-text">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Saving…' : existing ? 'Save changes' : 'Save brew'}</button>
        {existing && <button type="button" className="btn danger block" onClick={remove} disabled={busy}>Delete brew</button>}
      </form>
    </div>
  );
}
