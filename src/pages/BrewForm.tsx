import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useData } from '../data';
import { recipeLine, sameRecipe } from '../format';
import type { BrewInput, Method } from '../types';
import { emptyRecipeText, fromText, RecipeFields, toText, useMakeRecipe, type RecipeText } from '../recipes';
import { NotFound } from './BeanDetail';
import { PhotoPicker } from '../components';
import { deletePhotos, uploadPhoto } from '../photos';
import { moesSays } from '../moes/events';

const NEW_BEAN = '__new__';

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

export default function BrewForm() {
  const { brewId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { beans, brews, allBrews, methods, saveBrew, deleteBrew, saveBean, addMethod, recipeFor } = useData();
  const { makeRecipe, dialog } = useMakeRecipe();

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
  const [recipe, setRecipe] = useState<RecipeText>(source ? toText(source) : emptyRecipeText);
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
  const [asRecipe, setAsRecipe] = useState(false);
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const method: Method | undefined = methods.find((m) => m.id === methodId);
  const previous = brews.find((b) => b.bean_id === beanId && b.method_id === methodId && b.id !== existing?.id);
  const saved = beanId !== NEW_BEAN ? recipeFor(beanId, methodId) : undefined;
  const isTheRecipe = Boolean(existing && saved?.brew_id === existing.id);

  // For a new brew, pre-fill from the saved recipe, or else from the last time this bean + method
  // was used, as long as the user hasn't typed anything yet.
  useEffect(() => {
    if (existing || recipeTouched) return;
    setRecipe(saved ? toText(saved) : previous ? toText(previous) : emptyRecipeText);
  }, [saved, previous, existing, recipeTouched]);

  if (brewId && !existing) return <NotFound what="brew" />;

  const setField = (k: keyof RecipeText, v: string) => {
    setRecipeTouched(true);
    setRecipe((r) => ({ ...r, [k]: v }));
  };
  const applyValues = (t: RecipeText) => {
    setRecipe(t);
    setRecipeTouched(true);
  };
  const values = fromText(recipe);
  const matchesSaved = Boolean(saved && sameRecipe(saved, values));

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
        ...values,
        rating,
        notes: notes.trim() || null,
        photo_path: finalPhoto,
      };
      const brew = await saveBrew(input, existing?.id);
      // Made several identical cups: log the extra ones as their own brews (photo only on the first).
      for (let i = 1; i < (existing ? 1 : count); i++) await saveBrew({ ...input, photo_path: null });
      if (existing?.photo_path && existing.photo_path !== finalPhoto) void deletePhotos([existing.photo_path]);
      if (asRecipe) {
        // The brew is saved either way; this only asks about replacing an existing recipe.
        await makeRecipe({ bean_id: finalBeanId, method_id: methodId, brew_id: brew.id, ...values });
      }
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

        {!existing && (saved || previous) && (
          <div className="prefill-note small">
            {!recipeTouched && (
              <p className="muted">
                {saved ? '⭐ Filled in from the recipe.' : `Filled in from your last ${method?.name.toLowerCase()} with this bean.`}
              </p>
            )}
            {saved && recipeTouched && !matchesSaved && (
              <button type="button" className="btn link small" onClick={() => applyValues(toText(saved))}>
                ⭐ Use the recipe ({recipeLine(saved, method)})
              </button>
            )}
            {previous && (recipeTouched || saved) && !sameRecipe(previous, values) && (
              <button type="button" className="btn link small" onClick={() => applyValues(toText(previous))}>
                ↺ Use last brew ({recipeLine(previous, method)})
              </button>
            )}
          </div>
        )}

        <RecipeFields value={recipe} onChange={setField} method={method} />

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

        {isTheRecipe && matchesSaved ? (
          <p className="recipe-flag small">⭐ This brew is the recipe for {method?.name.toLowerCase()}.</p>
        ) : (
          <label className="check recipe-toggle">
            <input type="checkbox" checked={asRecipe} onChange={(e) => setAsRecipe(e.target.checked)} />
            <span>
              <b>⭐ {isTheRecipe ? 'Update the recipe with these settings' : 'Make this the recipe'}</b>
              <span className="tiny muted">
                {saved && !isTheRecipe
                  ? ' There is already one; you can choose to replace it.'
                  : ` For ${beanId === NEW_BEAN ? 'this bean' : beans.find((b) => b.id === beanId)?.name ?? 'this bean'} + ${method?.name.toLowerCase() ?? 'this method'}.`}
              </span>
            </span>
          </label>
        )}

        {showWhen || existing ? (
          <label className="field">
            <span>Date & time</span>
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </label>
        ) : (
          <button type="button" className="btn link small" onClick={() => setShowWhen(true)}>Brewed earlier? Change date/time</button>
        )}

        {!existing && (
          <div className="field count-field">
            <span>How many did you make?</span>
            <div className="stepper">
              <button type="button" aria-label="One less" onClick={() => setCount((c) => Math.max(1, c - 1))} disabled={count <= 1}>−</button>
              <output aria-live="polite">{count}</output>
              <button type="button" aria-label="One more" onClick={() => setCount((c) => Math.min(10, c + 1))} disabled={count >= 10}>+</button>
            </div>
            {count > 1 && <span className="tiny muted">Saves {count} identical brews. You can still edit each one later.</span>}
          </div>
        )}

        {error && <p className="error-text">{error}</p>}
        <button className="btn primary block" disabled={busy}>
          {busy ? 'Saving…' : existing ? 'Save changes' : count > 1 ? `Save ${count} brews` : 'Save brew'}
        </button>
        {existing && <button type="button" className="btn danger block" onClick={remove} disabled={busy}>Delete brew</button>}
      </form>
      {dialog}
    </div>
  );
}
