'use strict';
const badge = document.querySelector('.badge');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
function moveBadge(event) {
  if (reduceMotion.matches) return;
  const box = badge.getBoundingClientRect();
  const x = Math.max(0,Math.min(1,(event.clientX-box.left)/box.width));
  const y = Math.max(0,Math.min(1,(event.clientY-box.top)/box.height));
  badge.style.setProperty('--rx',`${(0.5-y)*14}deg`);
  badge.style.setProperty('--ry',`${(x-0.5)*14}deg`);
  badge.style.setProperty('--mx',`${x*100}%`);
  badge.style.setProperty('--my',`${y*100}%`);
  badge.classList.add('active');
}
function resetBadge(){badge.style.setProperty('--rx','0deg');badge.style.setProperty('--ry','0deg');badge.classList.remove('active');}
badge.addEventListener('pointermove',moveBadge);
badge.addEventListener('pointerleave',resetBadge);
badge.addEventListener('pointerup',resetBadge);
badge.addEventListener('pointercancel',resetBadge);
