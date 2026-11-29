import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useData } from '../data';
import type { BeanInput } from '../types';
import { NotFound } from './BeanDetail';
import { PhotoPicker } from '../components';
import { deletePhotos, uploadPhoto } from '../photos';

const PROCESSES = ['Washed', 'Natural', 'Honey', 'Anaerobic', 'Wet-hulled'];
const ROASTS = ['Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'];

const blank = (s: string) => (s.trim() === '' ? null : s.trim());

export default function BeanForm() {
  const { beanId } = useParams();
  const navigate = useNavigate();
  const { beans, allBrews: brews, saveBean, deleteBean } = useData();
  const existing = beanId ? beans.find((b) => b.id === beanId) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [roaster, setRoaster] = useState(existing?.roaster ?? '');
  const [origin, setOrigin] = useState(existing?.origin ?? '');
  const [process, setProcess] = useState(existing?.process ?? '');
  const [roast, setRoast] = useState(existing?.roast_level ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [archived, setArchived] = useState(existing?.archived ?? false);
  const [photoPath, setPhotoPath] = useState<string | null>(existing?.photo_path ?? null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (beanId && !existing) return <NotFound what="bean" />;

  const roasters = [...new Set(beans.map((b) => b.roaster).filter(Boolean))] as string[];
  const brewCount = existing ? brews.filter((b) => b.bean_id === existing.id).length : 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
    const finalPhoto = photoFile ? await uploadPhoto(photoFile, 'beans') : photoPath;
    const input: BeanInput = {
      name: name.trim(),
      roaster: blank(roaster),
      origin: blank(origin),
      process: blank(process),
      roast_level: blank(roast),
      notes: blank(notes),
      archived,
      photo_path: finalPhoto,
    };
      const bean = await saveBean(input, existing?.id);
      if (existing?.photo_path && existing.photo_path !== finalPhoto) void deletePhotos([existing.photo_path]);
      navigate(`/beans/${bean.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  async function remove() {
    if (!existing) return;
    const msg = brewCount > 0
      ? `Delete “${existing.name}” and its ${brewCount} logged brews? This can't be undone.`
      : `Delete “${existing.name}”?`;
    if (!window.confirm(msg)) return;
    setBusy(true);
    try {
      await deleteBean(existing.id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <Link to={existing ? `/beans/${existing.id}` : '/'} className="back">‹ {existing ? existing.name : 'Beans'}</Link>
      <h1>{existing ? 'Edit bean' : 'New bean'}</h1>

      <form onSubmit={submit} className="form">
        <label className="field">
          <span>Name *</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ethiopia Guji" autoFocus={!existing} />
        </label>
        <label className="field">
          <span>Roaster</span>
          <input value={roaster} onChange={(e) => setRoaster(e.target.value)} list="roasters" />
          <datalist id="roasters">{roasters.map((r) => <option key={r} value={r} />)}</datalist>
        </label>
        <label className="field">
          <span>Origin</span>
          <input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="Country, region or farm" />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Process</span>
            <input value={process} onChange={(e) => setProcess(e.target.value)} list="processes" />
            <datalist id="processes">{PROCESSES.map((p) => <option key={p} value={p} />)}</datalist>
          </label>
          <label className="field">
            <span>Roast</span>
            <select value={roast} onChange={(e) => setRoast(e.target.value)}>
              <option value="">–</option>
              {ROASTS.map((r) => <option key={r} value={r}>{r}</option>)}
              {roast && !ROASTS.includes(roast) && <option value={roast}>{roast}</option>}
            </select>
          </label>
        </div>
        <PhotoPicker
          value={photoPath}
          file={photoFile}
          onPick={setPhotoFile}
          onRemove={() => {
            setPhotoFile(null);
            setPhotoPath(null);
          }}
        />
        <label className="field">
          <span>Notes</span>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tasting notes, where you bought it, price…" />
        </label>
        {existing && (
          <label className="check">
            <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
            <span>Bag is finished (hide from the main list)</span>
          </label>
        )}

        {error && <p className="error-text">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Saving…' : 'Save bean'}</button>
        {existing && (
          <button type="button" className="btn danger block" onClick={remove} disabled={busy}>Delete bean</button>
        )}
      </form>
    </div>
  );
}
