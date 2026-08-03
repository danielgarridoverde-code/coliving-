/**
 * Robust client-side image → base64 JPEG data URL, safe for iPhone HEIC/HEIF
 * and large photos. Used by public pages (onboarding) that can't hit the
 * authenticated upload endpoint. Mirrors the logic proven in PhotoUploader.
 *
 * Throws Error('FORMAT') for undecodable files, Error('CANVAS') when the image
 * exceeds the browser canvas limit.
 */

function drawToJpeg(src: CanvasImageSource, srcW: number, srcH: number, maxPx: number, quality: number): string {
  const scale = Math.min(1, maxPx / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS');
  ctx.drawImage(src, 0, 0, w, h);
  const url = canvas.toDataURL('image/jpeg', quality);
  if (!url || url.length < 100) throw new Error('CANVAS');
  return url;
}

async function toDecodableBlob(file: File): Promise<Blob> {
  const isHeic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (!isHeic) return file;
  const heic2any = (await import('heic2any')).default;
  const out = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
  return Array.isArray(out) ? out[0] : out;
}

export async function resizeToDataUrl(input: File, maxPx = 1000, quality = 0.8): Promise<string> {
  const file = await toDecodableBlob(input);
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      try { return drawToJpeg(bmp, bmp.width, bmp.height, maxPx, quality); }
      finally { bmp.close?.(); }
    } catch { /* fall through */ }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      try { resolve(drawToJpeg(img, img.naturalWidth, img.naturalHeight, maxPx, quality)); }
      catch (e) { reject(e instanceof Error ? e : new Error('CANVAS')); }
    };
    img.onerror = () => { URL.revokeObjectURL(objUrl); reject(new Error('FORMAT')); };
    img.src = objUrl;
  });
}
