/** Pliki tworzone w przeglądarce: PNG z canvasa i zapis na dysk. */

/** Canvas → plik PNG do pobrania i do navigator.share (null, gdy przeglądarka nie umie). */
export const canvasFile = (canvas: HTMLCanvasElement, name: string) =>
  new Promise<File | null>((ok) => canvas.toBlob((b) => ok(b ? new File([b], name, { type: 'image/png' }) : null), 'image/png'));

export function downloadUrl(href: string, name: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  downloadUrl(url, name);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
