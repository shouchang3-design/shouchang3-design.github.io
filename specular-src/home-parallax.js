export function mountHomeParallax() {
  const intro = document.querySelector('.intro');
  const look = document.querySelector('.look-ui');
  if (!intro && !look) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRect.height > 1;
  }, { rootMargin: '-56px 0px 0px' });
  visibility.observe(document.querySelector('main'));
  let pending = 0;
  let pointerX = 0;
  const reset = () => {
    cancelAnimationFrame(pending);
    pending = 0;
    intro?.style.setProperty('--home-pointer-x', '0');
    look?.style.setProperty('--look-pointer-x', '0');
  };
  const paint = () => {
    pending = 0;
    if (!visible) return;
    const x = pointerX;
    if (intro && !intro.classList.contains('is-hidden')) intro.style.setProperty('--home-pointer-x', x.toFixed(4));
    if (look?.classList.contains('visible')) look.style.setProperty('--look-pointer-x', (-x).toFixed(4));
  };
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reducedMotion.matches || !visible) return;
    if (intro?.classList.contains('is-hidden') && !look?.classList.contains('visible')) return;
    pointerX = Math.max(-1, Math.min(1, event.clientX / innerWidth * 2 - 1));
    if (!pending) pending = requestAnimationFrame(paint);
  }, { passive: true });
  window.addEventListener('pointerout', event => {
    if (!event.relatedTarget) reset();
  }, { passive: true });
  window.addEventListener('blur', reset);
  reducedMotion.addEventListener('change', reset);
}
