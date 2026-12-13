export function mountRibbonMarquee() {
  const track = document.querySelector('.projects-ribbon-track');
  if (!track) return;
  const ribbon = track.parentElement;
  const content = [...track.children].map(node => node.cloneNode(true));
  if (!content.length) return;
  let width = ribbon.clientWidth;
  const rebuild = () => {
    const group = document.createElement('div');
    group.className = 'projects-ribbon-group';
    const appendContent = () => group.append(...content.map(node => node.cloneNode(true)));
    appendContent();
    track.classList.remove('is-marquee');
    track.replaceChildren(group);
    // Fill wide screens before duplicating the complete, equal-width loop.
    for (let n = 0; n < 20 && group.getBoundingClientRect().width < ribbon.clientWidth; n++) appendContent();
    track.append(group.cloneNode(true));
    track.style.setProperty('--ribbon-duration', `${group.getBoundingClientRect().width / 50}s`);
    track.classList.add('is-marquee');
  };
  new ResizeObserver(() => {
    if (ribbon.clientWidth === width) return;
    width = ribbon.clientWidth;
    rebuild();
  }).observe(ribbon);
  rebuild();
  document.fonts.ready.then(rebuild);
}
