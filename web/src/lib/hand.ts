/** A computer without a touch screen. Its share menu cannot put a file into a folder, so files are saved there instead. */
export const onDesk = () => navigator.maxTouchPoints === 0;
export const canShare = (files: File[]) => !onDesk() && !!navigator.canShare?.({ files });

/** Puts a file into the downloads of the browser. */
export function save(file: File) {
  const a = document.createElement('a'), url = URL.createObjectURL(file);
  a.href = url; a.download = file.name;
  document.body.append(a); a.click(); a.remove();
  // The browser may still be reading.
  setTimeout(() => URL.revokeObjectURL(url), 600e3);
}
