import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Images as ImagesIcon, Pencil, Trash2, Upload } from 'lucide-react';
import { EmptyState, ErrorNote, Field, Loading, Modal, PageHeader, Spinner, Tag, useConfirm, useToast } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { usePermissions } from '../lib/auth';
import type { GalleryImage } from '../lib/types';
import { useApi } from '../lib/useApi';

const CATEGORIES: { value: GalleryImage['category']; label: string }[] = [
  { value: 'exterior', label: 'Exterior render' },
  { value: 'interior', label: 'Interior concept' },
  { value: 'progress', label: 'Construction progress' },
  { value: 'community', label: 'Community & events' },
];
const categoryLabel = (c: string) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

const MAX_EDGE = 2000;
const MAX_BYTES = 3.8 * 1024 * 1024;

/**
 * Shrinks a photo to at most 2000px on its long edge and re-encodes it as WebP,
 * so a 12 MB phone photo uploads as a few hundred KB (and fits the server's 4 MB limit).
 */
async function prepareImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  for (const quality of [0.85, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', quality));
    // Safari can't encode WebP and silently returns PNG; fall back to JPEG there.
    const usable = blob && blob.type === 'image/webp' ? blob : await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (usable && usable.size <= MAX_BYTES) return usable;
  }
  throw new Error(`${file.name} is still too large after resizing.`);
}

const titleFromFile = (name: string) =>
  name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || 'Untitled photo';

export default function Images() {
  const { data, error, loading, reload, setData } = useApi<{ images: GalleryImage[] }>('/admin/images');
  const { canWrite } = usePermissions();
  const toast = useToast();
  const confirm = useConfirm();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [editing, setEditing] = useState<GalleryImage | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const images = data?.images ?? [];

  const upload = async (files: File[]) => {
    const list = files.filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    setUploading({ done: 0, total: list.length });
    let ok = 0;
    for (const [i, file] of list.entries()) {
      try {
        const blob = await prepareImage(file);
        const qs = new URLSearchParams({ title: titleFromFile(file.name), category: 'progress', published: 'false' });
        await api(`/admin/images?${qs}`, { method: 'POST', raw: blob });
        ok++;
      } catch (err) {
        toast(`${file.name}: ${errorMessage(err)}`, 'error');
      }
      setUploading({ done: i + 1, total: list.length });
    }
    setUploading(null);
    if (ok) toast(`${ok} image${ok === 1 ? '' : 's'} uploaded as hidden — add a title, then show ${ok === 1 ? 'it' : 'them'} on the website`);
    reload();
  };

  const patch = async (img: GalleryImage, body: Partial<GalleryImage>, message: string) => {
    try {
      const r = await api<{ image: GalleryImage }>(`/admin/images/${img.id}`, { method: 'PATCH', body });
      setData((d) => (d ? { images: d.images.map((x) => (x.id === img.id ? r.image : x)) } : d));
      toast(message);
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const next = [...images];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setData({ images: next });
    try {
      const r = await api<{ images: GalleryImage[] }>('/admin/images/order', { method: 'PUT', body: { ids: next.map((x) => x.id) } });
      setData(r);
    } catch (err) {
      toast(errorMessage(err), 'error');
      reload();
    }
  };

  const remove = async (img: GalleryImage) => {
    const ok = await confirm({
      title: `Delete “${img.title}”?`,
      body: img.builtIn
        ? 'This is one of the original renders. Deleting removes it from the website gallery (the file stays in the site build). Hiding it may be all you need.'
        : 'The photo is removed from the website and from storage. This cannot be undone.',
      confirmLabel: 'Delete image',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/admin/images/${img.id}`, { method: 'DELETE' });
      setData((d) => (d ? { images: d.images.filter((x) => x.id !== img.id) } : d));
      toast('Image deleted');
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <div
      className="space-y-6"
      onDragOver={(e) => {
        if (!canWrite) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={(e) => {
        if (!canWrite) return;
        e.preventDefault();
        setDragOver(false);
        upload(Array.from(e.dataTransfer.files));
      }}
    >
      <PageHeader eyebrow="Website gallery" title="Mosque images">
        {canWrite && (
          <>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                upload(Array.from(e.target.files ?? []));
                e.target.value = '';
              }}
            />
            <button type="button" className="btn btn-primary" onClick={() => fileInput.current?.click()} disabled={Boolean(uploading)}>
              {uploading ? (
                <>
                  <Spinner className="h-4 w-4" /> Uploading {uploading.done + 1 > uploading.total ? uploading.total : uploading.done + 1} of {uploading.total}
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" /> Upload photos
                </>
              )}
            </button>
          </>
        )}
      </PageHeader>

      <p className="max-w-2xl text-[14.5px] text-navy/60">
        These appear, in this order, in the Renders tab of the website's virtual tour. New uploads start hidden so you can title them first.
        {canWrite && ' Drag photos onto this page to upload.'}
      </p>

      {dragOver && (
        <div className="pointer-events-none fixed inset-4 z-50 grid place-items-center rounded-[28px] border-2 border-dashed border-blue bg-blue-tint/90 text-blue">
          <div className="flex items-center gap-3 text-[18px] font-medium">
            <ImagePlus className="h-6 w-6" /> Drop to upload
          </div>
        </div>
      )}

      {error && <ErrorNote message={error} onRetry={reload} />}
      {!data && loading && <Loading />}

      {data && images.length === 0 && (
        <div className="card">
          <EmptyState icon={<ImagesIcon className="h-6 w-6" />} title="No images yet">
            Upload renders or construction photos to show them on the website.
          </EmptyState>
        </div>
      )}

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {images.map((img, i) => (
          <li key={img.id} className={`card overflow-hidden ${img.published ? '' : 'opacity-90'}`}>
            <div className="relative aspect-[4/3] bg-cream">
              <img src={img.src} alt={img.title} loading="lazy" className={`h-full w-full object-cover ${img.published ? '' : 'grayscale-[60%]'}`} />
              <div className="absolute left-3 top-3 flex gap-1.5">
                <span className="eyebrow num rounded-full bg-ink/75 px-2.5 py-1 text-paper backdrop-blur">{String(i + 1).padStart(2, '0')}</span>
                {!img.published && (
                  <span className="eyebrow flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-ink">
                    <EyeOff className="h-3 w-3" /> Hidden
                  </span>
                )}
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[15.5px] font-medium">{img.title}</div>
                  <div className="mt-0.5 line-clamp-2 min-h-[2.5em] text-[13px] text-navy/55">{img.caption || 'No caption'}</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Tag tone={img.category === 'progress' ? 'sand' : 'neutral'}>{categoryLabel(img.category)}</Tag>
                {img.builtIn && <Tag tone="blue">Original render</Tag>}
              </div>
              {canWrite && (
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                  <div className="flex gap-1">
                    <button type="button" className="grid h-9 w-9 place-items-center rounded-full hover:bg-navy/5 disabled:opacity-30" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" className="grid h-9 w-9 place-items-center rounded-full hover:bg-navy/5 disabled:opacity-30" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Move later">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => patch(img, { published: !img.published }, img.published ? 'Hidden from the website' : 'Now showing on the website')}
                    >
                      {img.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      {img.published ? 'Hide' : 'Show'}
                    </button>
                    <button type="button" className="grid h-9 w-9 place-items-center rounded-full hover:bg-navy/5" onClick={() => setEditing(img)} aria-label={`Edit ${img.title}`}>
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button type="button" className="grid h-9 w-9 place-items-center rounded-full text-danger hover:bg-danger-tint" onClick={() => remove(img)} aria-label={`Delete ${img.title}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      <ImageEditor
        image={editing}
        onClose={() => setEditing(null)}
        onSaved={(img) => {
          setData((d) => (d ? { images: d.images.map((x) => (x.id === img.id ? img : x)) } : d));
          setEditing(null);
          toast('Image details saved');
        }}
      />
    </div>
  );
}

function ImageEditor({ image, onClose, onSaved }: { image: GalleryImage | null; onClose: () => void; onSaved: (img: GalleryImage) => void }) {
  const [form, setForm] = useState({ title: '', caption: '', category: 'exterior', published: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!image) return;
    setForm({ title: image.title, caption: image.caption ?? '', category: image.category, published: image.published });
    setError(null);
  }, [image]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!image) return;
    setBusy(true);
    try {
      const r = await api<{ image: GalleryImage }>(`/admin/images/${image.id}`, { method: 'PATCH', body: form });
      onSaved(r.image);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(image)}
      onClose={onClose}
      eyebrow="Gallery image"
      title="Edit image details"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="image-form" className="btn btn-primary" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : 'Save'}
          </button>
        </>
      }
    >
      {image && (
        <form id="image-form" onSubmit={submit} className="space-y-4">
          <img src={image.src} alt="" className="aspect-[16/9] w-full rounded-2xl object-cover" />
          <Field label="Title" htmlFor="i-title" hint="Shown large on the photo, e.g. “Foundation poured”.">
            <input id="i-title" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={120} />
          </Field>
          <Field label="Caption" htmlFor="i-caption" hint="One short sentence.">
            <textarea id="i-caption" className="input min-h-[72px]" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} maxLength={300} />
          </Field>
          <Field label="Category" htmlFor="i-category">
            <select id="i-category" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <label className="flex items-center gap-3 rounded-2xl bg-cream/70 p-4 text-[14.5px]">
            <input type="checkbox" className="h-5 w-5 accent-[#3a7bb9]" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            Show on the website
          </label>
          {error && <ErrorNote message={error} />}
        </form>
      )}
    </Modal>
  );
}
