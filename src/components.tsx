import { useEffect, useRef, useState } from 'react';
import { useData } from './data';

export function ScopeToggle() {
  const { scope, setScope } = useData();
  return (
    <div className="segmented" role="group" aria-label="Whose brews to show">
      <button type="button" className={scope === 'all' ? 'active' : ''} aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
        Alle maatjes
      </button>
      <button type="button" className={scope === 'mine' ? 'active' : ''} aria-pressed={scope === 'mine'} onClick={() => setScope('mine')}>
        Alleen ik
      </button>
    </div>
  );
}

/** A stored photo; tap to see it full screen. */
export function Photo({ path, className = '', alt = '' }: { path: string | null | undefined; className?: string; alt?: string }) {
  const { photoUrl } = useData();
  const [open, setOpen] = useState(false);
  const url = photoUrl(path);
  if (!path) return null;
  return (
    <>
      <button
        type="button"
        className={`photo ${className}${url ? '' : ' loading'}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (url) setOpen(true);
        }}
        aria-label="Show photo"
      >
        {url && <img src={url} alt={alt} loading="lazy" />}
      </button>
      {open && url && <Lightbox url={url} onClose={() => setOpen(false)} />}
    </>
  );
}

function Lightbox({ url, onClose }: { url: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="lightbox"
      role="dialog"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
    >
      <img src={url} alt="" />
    </div>
  );
}

/**
 * Photo field for forms. `value` is the stored path, `file` a newly picked photo.
 * The form uploads `file` on save.
 */
export function PhotoPicker({
  value,
  file,
  onPick,
  onRemove,
}: {
  value: string | null;
  file: File | null;
  onPick: (f: File) => void;
  onRemove: () => void;
}) {
  const { photoUrl } = useData();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = preview ?? photoUrl(value);
  const has = Boolean(file || value);

  return (
    <div className="field">
      <span>Photo</span>
      {has && shown && <img src={shown} alt="" className="photo-preview" />}
      <div className="photo-actions">
        <button type="button" className="btn small" onClick={() => input.current?.click()}>
          📷 {has ? 'Change photo' : 'Add photo'}
        </button>
        {has && (
          <button type="button" className="btn link small" onClick={onRemove}>
            Remove
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}
