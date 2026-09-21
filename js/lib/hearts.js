import { el } from './dom.js';

const GLYPHS = ['♥', '✿', '♥', '✿', '♥'];
const COUNT = 12;

/** Scatter drifting glyphs across the fixed background layer. */
export function startHearts(host = document.getElementById('hearts')) {
  if (!host) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const rand = (min, max) => min + Math.random() * (max - min);

  for (let i = 0; i < COUNT; i++) {
    host.append(el('span', {
      text: GLYPHS[i % GLYPHS.length],
      style: {
        left: rand(2, 94).toFixed(2) + '%',
        fontSize: rand(14, 34).toFixed(1) + 'px',
        animationDuration: rand(16, 34).toFixed(1) + 's',
        animationDelay: (-rand(0, 30)).toFixed(1) + 's',
      },
    }));
  }
}
