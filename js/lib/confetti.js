// Thin wrapper over the canvas-confetti CDN global. Keeps the palette in one
// place and degrades silently if the CDN never loaded.

const COLORS = ['#d4416f', '#b8325c', '#f7dfe6', '#fdf6f0', '#fdfbf7'];

export function burst(options = {}) {
  if (typeof window.confetti !== 'function') return;
  window.confetti({
    colors: COLORS,
    disableForReducedMotion: true,
    ...options,
  });
}

/** Stop any animation in flight and drop the canvas the library appended. */
export function clearConfetti() {
  if (typeof window.confetti === 'function') window.confetti.reset?.();
}
