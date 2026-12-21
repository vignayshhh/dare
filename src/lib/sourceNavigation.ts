/** Called after the destination has rendered, including previously unloaded content. */
export function revealCardSource(element: HTMLElement): () => void {
  element.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
  element.classList.remove('source-target-highlight');
  // Restart when the same source is opened twice, without a forced layout read.
  let timer: ReturnType<typeof setTimeout>;
  const frame = requestAnimationFrame(() => {
    element.classList.add('source-target-highlight');
    timer = setTimeout(() => element.classList.remove('source-target-highlight'), 2600);
  });
  return () => { cancelAnimationFrame(frame); clearTimeout(timer); element.classList.remove('source-target-highlight'); };
}
