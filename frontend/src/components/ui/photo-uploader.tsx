'use client';

import { useRef, useState } from 'react';
import { Camera, Loader2, CheckCircle } from 'lucide-react';

interface PhotoUploaderProps {
  entityType: string;
  entityId: string;
  currentUrl?: string | null;
  size?: number;
  onUpdate: (url: string) => Promise<unknown> | void;
}

/** Draw a decoded bitmap/image onto a downscaled canvas and return a JPEG data URL. */
function drawToJpeg(src: CanvasImageSource, srcW: number, srcH: number, maxPx: number, quality: number): string {
  const scale = Math.min(1, maxPx / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS');
  ctx.drawImage(src, 0, 0, w, h);
  const url = canvas.toDataURL('image/jpeg', quality);
  if (!url || url.length < 100) throw new Error('CANVAS'); // Safari returns blank past its pixel limit
  return url;
}

/**
 * Resize an image file to maxPx × maxPx and return a base64 JPEG data URL,
 * stored directly in PostgreSQL. Tries createImageBitmap first (robust with
 * large/high-res files and EXIF orientation), falling back to <img>.
 * Throws Error('FORMAT') for undecodable files (e.g. HEIC) and Error('CANVAS')
 * for images too large for the browser canvas.
 */
/**
 * iPhone photos are often HEIC/HEIF, which Chrome/Firefox cannot decode.
 * Convert them to a JPEG blob (via heic2any/libheif WASM) before resizing.
 * Non-HEIC files pass through untouched.
 */
async function toDecodableBlob(file: File): Promise<Blob> {
  const isHeic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (!isHeic) return file;
  const heic2any = (await import('heic2any')).default;
  const out = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
  return Array.isArray(out) ? out[0] : out;
}

async function resizeToDataUrl(input: File, maxPx = 1000, quality = 0.8): Promise<string> {
  const file = await toDecodableBlob(input);
  // Path 1: createImageBitmap — fastest, handles big images + orientation.
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      try {
        return drawToJpeg(bmp, bmp.width, bmp.height, maxPx, quality);
      } finally {
        bmp.close?.();
      }
    } catch {
      // fall through to <img> path
    }
  }
  // Path 2: <img> element fallback.
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      try {
        resolve(drawToJpeg(img, img.naturalWidth, img.naturalHeight, maxPx, quality));
      } catch (e) {
        reject(e instanceof Error ? e : new Error('CANVAS'));
      }
    };
    img.onerror = () => { URL.revokeObjectURL(objUrl); reject(new Error('FORMAT')); };
    img.src = objUrl;
  });
}

export function PhotoUploader({ currentUrl, size = 80, onUpdate }: PhotoUploaderProps) {
  const inputRef  = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [preview,   setPreview]   = useState<string | null>(null);
  const [error,     setError]     = useState<string | null>(null);
  const [saved,     setSaved]     = useState(false);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) { setError('Solo imágenes'); return; }
    setError(null);
    setSaved(false);
    setUploading(true);

    try {
      const dataUrl = await resizeToDataUrl(file);
      setPreview(dataUrl);
      await onUpdate(dataUrl);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      setError(
        code === 'FORMAT' ? 'Formato no soportado (¿HEIC?). Usa JPG o PNG'
        : code === 'CANVAS' ? 'Imagen demasiado grande. Reduce la resolución'
        : 'No se pudo guardar. Reintenta',
      );
      setPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const displayUrl = preview ?? currentUrl ?? null;
  const radius = Math.round(size * 0.22);

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={e => e.key === 'Enter' && !uploading && inputRef.current?.click()}
        style={{
          width: size, height: size, borderRadius: radius,
          overflow: 'hidden',
          background: displayUrl ? 'transparent' : 'rgba(0,0,0,.06)',
          border: saved ? '2px solid #34C759' : '1.5px solid rgba(0,0,0,.08)',
          cursor: uploading ? 'default' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          position: 'relative',
          transition: 'border-color .2s',
        }}
      >
        {displayUrl
          ? <img src={displayUrl} alt="foto" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <Camera size={size * 0.3} strokeWidth={1.75} color="rgba(0,0,0,.3)" />
        }

        {/* Hover overlay */}
        {!uploading && !saved && (
          <div
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity .15s' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = '1'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = '0'}
          >
            <Camera size={size * 0.28} strokeWidth={2} color="#fff" />
          </div>
        )}

        {/* Spinner */}
        {uploading && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Loader2 size={size * 0.35} strokeWidth={2} color="#0071E3" className="animate-spin" />
          </div>
        )}
      </div>

      {/* Saved badge */}
      {saved && (
        <div style={{
          position: 'absolute', bottom: -6, right: -6,
          width: 22, height: 22, borderRadius: 11,
          background: '#34C759', border: '2px solid #fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <CheckCircle size={13} strokeWidth={2.5} color="#fff" />
        </div>
      )}

      {error && (
        <p style={{ position: 'absolute', top: size + 4, left: 0, fontSize: 9.5, color: '#C05040', whiteSpace: 'nowrap', fontWeight: 600 }}>
          {error}
        </p>
      )}

      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }}
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
      />
    </div>
  );
}
