/**
 * Save a file from a URL. A URL the page may read (same origin, or cross-origin
 * with CORS) is fetched and saved under `name`; one the browser keeps from the
 * page — a cross-origin picture without CORS — opens in a new tab instead, where
 * the browser's own "save as" finishes the job.
 *
 * Resolves to what happened, so a caller can announce it.
 */
export async function downloadUrl(url: string, name?: string): Promise<'saved' | 'opened'> {
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = name ? withExtension(name, blob.type) : fileNameOf(url, blob.type);
    document.body.append(link);
    link.click();
    link.remove();
    // The download has started by now; the object URL can go
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    return 'saved';
  } catch {
    window.open(url, '_blank', 'noopener');
    return 'opened';
  }
}

const EXTENSIONS: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif' };

const extensionOf = (mime: string) => (EXTENSIONS[mime] ? `.${EXTENSIONS[mime]}` : '');

/** `海报` saved as a PNG becomes `海报.png`; a name that already has an extension is left alone. */
const withExtension = (name: string, mime: string) => (/\.[a-z0-9]{2,5}$/i.test(name) ? name : `${name}${extensionOf(mime)}`);

/** The file name a URL suggests: its last path segment when that reads as one, a plain name by type otherwise. */
function fileNameOf(url: string, mime: string): string {
  // A data URL's "path" is the bytes themselves
  if (url.startsWith('data:')) return `下载${extensionOf(mime)}`;
  let segment = url.split(/[?#]/)[0]?.split('/').pop() ?? '';
  try {
    segment = decodeURIComponent(segment);
  } catch {
    // Not percent-encoded; used as it is
  }
  // A long or punctuation-laden segment is a storage key (a signed URL's object name), not a name to show
  const readable = segment.length > 0 && segment.length <= 120 && !/[;,"]/.test(segment);
  return readable ? withExtension(segment, mime) : `下载${extensionOf(mime)}`;
}
