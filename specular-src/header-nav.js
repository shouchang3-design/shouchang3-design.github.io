export function mountHeaderNav() {
  const nav = document.querySelector('.site-nav');
  if (!nav) return;
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let frame = 0;

  const update = () => {
    frame = 0;
    const headerBottom = document.querySelector('.brandbar').getBoundingClientRect().bottom;
    const current = sections.findIndex(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= headerBottom + 1 && rect.bottom > headerBottom + 1;
    });
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  links.forEach((link, index) => {
    link.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      sections[index].scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start'
      });
      history.replaceState(null, '', link.hash);
    });
  });
  document.fonts.ready.then(schedule);
  update();
}
