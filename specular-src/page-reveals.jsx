import { createRoot } from 'react-dom/client';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import AnimatedContent from './AnimatedContent.jsx';

const reveal = {
  distance: 100,
  direction: 'vertical',
  duration: 0.8,
  ease: 'power3.out',
  blur: 0,
  stagger: 0.08,
  threshold: 0.1,
  once: true
};

export function mountPageReveals() {
  const groups = [];
  document.querySelectorAll('.brandbar, .intro').forEach(element => {
    groups.push({
      element,
      targetElements: [...element.children],
      trigger: 'mount',
      distance: element.matches('.intro') ? 40 : 20,
      stagger: 0.1,
      delay: element.matches('.intro') ? 0.15 : 0
    });
  });
  const single = selector => {
    document.querySelectorAll(selector).forEach(element => {
      groups.push({ element, targetElements: [element] });
    });
  };
  single('#about-title, .badge-position');
  document.querySelectorAll('.about-profile, .about-block, .projects-heading').forEach(element => {
    groups.push({ element });
  });
  single('.projects-prompt');

  const contact = document.querySelector('#contact');
  if (contact) groups.push({
    element: contact,
    targetElements: [...contact.querySelectorAll('.contact-heading, .contact-subtitle, .contact-wechat, .contact-signature, .contact-meta')],
    distance: 40,
    stagger: 0.08
  });

  const grid = document.querySelector('.projects-grid');
  if (grid) {
    const columns = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length;
    const cards = [...grid.querySelectorAll('.project-card')];
    // All rows share the grid's trigger; scrolling farther is not required.
    for (let index = 0; index < cards.length; index += columns) {
      groups.push({
        element: grid,
        targetElements: cards.slice(index, index + columns),
        stagger: 0,
        delay: (index / columns) * 0.12
      });
    }
  }
  if (!groups.length) return;

  const controller = document.createElement('div');
  controller.style.display = 'contents';
  controller.dataset.pageReveals = '';
  document.body.append(controller);
  createRoot(controller).render(<>{groups.map((group, index) =>
    <AnimatedContent key={index} {...reveal} {...group} />
  )}</>);
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
