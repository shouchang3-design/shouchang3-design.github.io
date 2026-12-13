import projects from '../project-documents.json';
import './project-pdf-modal.css';
import { mountProjectPages } from './project-pages.js';

export function mountProjectPdfModal() {
  const cards = [...document.querySelectorAll('.project-card')];
  if (!cards.length || document.querySelector('#project-pdf-dialog')) return;

  const dialog = document.createElement('dialog');
  dialog.id = 'project-pdf-dialog';
  dialog.className = 'project-pdf-dialog';
  dialog.setAttribute('aria-labelledby', 'project-pdf-title');
  dialog.innerHTML = `
    <header class="project-pdf-header">
      <img src="project-assets/pdf-flame-v2.svg" width="20" height="20" alt="">
      <h2 id="project-pdf-title"></h2>
      <button class="project-pdf-close" type="button" aria-label="关闭项目" title="关闭（Esc）" autofocus>
        <img src="project-assets/pdf-flame-v2.svg" width="20" height="20" alt="">
      </button>
    </header>
    <div class="project-pdf-viewer"></div>`;
  document.body.append(dialog);
  const heading = dialog.querySelector('h2');
  const viewer = dialog.querySelector('.project-pdf-viewer');
  const root = document.documentElement;
  let opener;
  let previousOverflow = '';
  let previousGutter = '';
  let locked = false;
  let disposePages;
  const cleanup = () => {
    if (!locked) return;
    locked = false;
    disposePages?.();
    disposePages = null;
    viewer.replaceChildren();
    viewer.removeAttribute('aria-busy');
    viewer.scrollTop = 0;
    root.style.overflow = previousOverflow;
    root.style.scrollbarGutter = previousGutter;
    opener?.focus({ preventScroll: true });
  };
  const close = () => {
    if (!dialog.open) return;
    dialog.close();
    cleanup();
  };

  const open = (card, project) => {
    if (dialog.open) return;
    cleanup();
    const title = card.querySelector('h3').textContent;
    heading.textContent = title;
    viewer.replaceChildren();
    viewer.scrollTop = 0;
    const source = card.dataset.image || project.image;
    if (project.images?.length && !card.dataset.image) {
      disposePages = mountProjectPages(viewer, project.images, title);
    } else if (source) {
      const image = new Image();
      image.className = 'project-document-image';
      image.alt = `${title}项目详情`;
      image.decoding = 'async';
      const status = window.siteLoading.createIndicator(`正在载入${title}项目详情`);
      viewer.setAttribute('aria-busy', 'true');
      image.addEventListener('load', () => {
        if (image.parentElement === viewer) viewer.removeAttribute('aria-busy');
        status.remove();
      }, { once: true });
      image.addEventListener('error', () => {
        if (image.parentElement === viewer) viewer.removeAttribute('aria-busy');
        image.remove();
        window.siteLoading.failIndicator(status, '图片加载失败，请稍后重试');
      }, { once: true });
      image.src = new URL(source, document.baseURI).href;
      viewer.append(image, status);
    } else {
      const pending = document.createElement('p');
      pending.className = 'project-pdf-pending';
      pending.textContent = '项目内容待添加';
      viewer.append(pending);
    }
    opener = card;
    previousOverflow = root.style.overflow;
    previousGutter = root.style.scrollbarGutter;
    root.style.scrollbarGutter = 'stable';
    root.style.overflow = 'hidden';
    locked = true;
    dialog.showModal();
    viewer.scrollTop = 0;
    requestAnimationFrame(() => { if (dialog.open) viewer.scrollTop = 0; });
  };

  dialog.querySelector('.project-pdf-close').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
  });
  dialog.addEventListener('close', () => {
    // A queued close event from the previous project must not clear a newly opened one.
    if (!dialog.open) cleanup();
  });

  cards.forEach((card, index) => {
    const project = projects[index];
    if (!project) return;
    card.dataset.projectId = project.id;
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-haspopup', 'dialog');
    card.setAttribute('aria-controls', dialog.id);
    card.setAttribute('aria-label', `查看${project.title}`);
    card.addEventListener('click', () => open(card, project));
    card.addEventListener('keydown', event => {
      if (event.target !== card || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) open(card, project);
    });
  });
}
