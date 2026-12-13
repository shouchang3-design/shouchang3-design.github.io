import { gsap } from 'gsap';

export function mountLookReveals() {
  const scene = document.querySelector('.look-ui');
  if (!scene) return;
  const targets = [
    scene.querySelector('.look-contact .look-reveal'),
    scene.querySelector('.look-name .look-reveal'),
    scene.querySelector('.look-script .look-reveal'),
    scene.querySelector('.look-title .look-reveal'),
    scene.querySelector('.look-prompt > div')
  ].filter(Boolean);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let tween;
  const update = () => {
    const next = scene.classList.contains('visible');
    if (next === visible) return;
    visible = next;
    tween?.kill();
    if (!next) {
      scene.style.setProperty('--look-pointer-x', '0');
      return;
    }
    if (reducedMotion.matches) {
      gsap.set(targets, { clearProps: 'transform,opacity' });
      return;
    }
    tween = gsap.fromTo(targets, { y: 36, opacity: 0 }, {
      y: 0, opacity: 1, duration: .8, stagger: .09,
      ease: 'power3.out', clearProps: 'transform,opacity'
    });
  };
  new MutationObserver(update).observe(scene, { attributes: true, attributeFilter: ['class'] });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      tween?.kill();
      gsap.set(targets, { clearProps: 'transform,opacity' });
    }
  });
  update();
}
