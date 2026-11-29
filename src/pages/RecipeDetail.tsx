import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useData } from '../data';
import { maatjeName, relativeDate, sameRecipe, stars } from '../format';
import { fromText, RecipeFields, toText, type RecipeText } from '../recipes';
import { NotFound } from './BeanDetail';

export default function RecipeDetail() {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const { recipes, beans, methods, allBrews, maatjes, updateRecipe, deleteRecipe } = useData();
  const recipe = recipes.find((r) => r.id === recipeId);
  const [text, setText] = useState<RecipeText | null>(recipe ? toText(recipe) : null);
  const [notes, setNotes] = useState(recipe?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  if (!recipe || !text) return <NotFound what="recipe" />;
  const bean = beans.find((b) => b.id === recipe.bean_id);
  const method = methods.find((m) => m.id === recipe.method_id);
  const source = recipe.brew_id ? allBrews.find((b) => b.id === recipe.brew_id) : undefined;
  const values = fromText(text);
  const changed = !sameRecipe(recipe, values) || (notes.trim() || null) !== (recipe.notes ?? null);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!recipe) return;
    setBusy(true);
    setError(null);
    try {
      await updateRecipe(recipe.id, { ...values, notes: notes.trim() || null });
      setSavedMsg(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!recipe || !window.confirm('Delete this recipe? Your brews stay in the log.')) return;
    setBusy(true);
    try {
      await deleteRecipe(recipe.id);
      navigate('/recipes', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <Link to="/recipes" className="back">‹ Recipes</Link>
      <header className="page-header">
        <div>
          <span className="tiny muted">⭐ Recipe</span>
          <h1>{bean?.name ?? 'Bean'}</h1>
          <p className="muted small">{method?.name}</p>
        </div>
      </header>

      <Link to={`/log?bean=${recipe.bean_id}&method=${recipe.method_id}`} className="btn primary block">☕ Brew this</Link>

      <form onSubmit={save} className="form">
        <RecipeFields
          value={text}
          method={method}
          onChange={(k, v) => {
            setSavedMsg(false);
            setText((t) => (t ? { ...t, [k]: v } : t));
          }}
        />
        <label className="field">
          <span>Tip</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => {
              setSavedMsg(false);
              setNotes(e.target.value);
            }}
            placeholder="e.g. stir after the bloom, pour in 3 rounds"
          />
        </label>
        {error && <p className="error-text">{error}</p>}
        {changed ? (
          <button className="btn primary block" disabled={busy}>{busy ? 'Saving…' : 'Save recipe'}</button>
        ) : savedMsg ? (
          <p className="muted small center-text">Saved ✓</p>
        ) : null}
      </form>

      <p className="muted tiny">
        {source ? (
          <>
            From <Link to={`/brews/${source.id}`} className="inline-link">{maatjeName(maatjes, source.brewed_by)}'s brew</Link>{' '}
            {relativeDate(source.brewed_at)}{source.rating ? ` · ${stars(source.rating)}` : ''}.{' '}
          </>
        ) : null}
        Last changed {relativeDate(recipe.updated_at)}
        {recipe.updated_by ? ` by ${maatjeName(maatjes, recipe.updated_by)}` : ''}.
      </p>

      <button type="button" className="btn danger block" onClick={remove} disabled={busy}>Delete recipe</button>
    </div>
  );
}
