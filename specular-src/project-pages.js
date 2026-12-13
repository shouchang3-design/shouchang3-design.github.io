import { gsap } from 'gsap';
import { mountYsMotionCover } from './YsMotionCover.jsx';
import { mountProjectVideo } from './project-video.js';

export function mountProjectPages(viewer, pages, title) {
  const container = document.createElement('div');
  container.className = 'project-document-pages';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const states = [];
  let disposed = false;
  const reveal = state => {
    if (disposed || state.shown || !state.loaded || (!state.inView && !reducedMotion.matches)) return;
    state.shown = true;
    state.page.classList.add('is-revealed');
    observer.unobserve(state.page);
    if (!reducedMotion.matches) gsap.fromTo(state.image, { y: 40, opacity: 0 }, {
      y: 0, opacity: 1, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity'
    });
  };
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const state = states[Number(entry.target.dataset.pageIndex)];
      state.inView = entry.isIntersecting;
      reveal(state);
    });
  }, { root: viewer, rootMargin: '0px 0px -10% 0px', threshold: .01 });

  pages.forEach((source, index) => {
    const page = document.createElement('div');
    page.className = 'project-document-page';
    page.dataset.pageIndex = index;
    page.style.aspectRatio = `${source.width} / ${source.height}`;
    const animated = source.type === 'ys-motion' || source.type === 'video';
    const state = { page, image: null, loaded: false, shown: false, inView: false, revision: 0 };
    states.push(state);
    const loadPage = () => {
      if (disposed) return;
      const revision = ++state.revision;
      state.dispose?.();
      state.dispose = null;
      if (state.image) gsap.killTweensOf(state.image);
      state.loaded = state.shown = false;
      page.classList.remove('is-revealed');
      page.setAttribute('aria-busy', 'true');
      const image = animated ? document.createElement('div') : new Image(source.width, source.height);
      state.image = image;
      image.className = 'project-document-image';
      if (!animated) {
        image.alt = `${title}，第 ${index + 1} 页`;
        image.loading = index < 2 ? 'eager' : 'lazy';
        image.decoding = 'async';
      }
      const status = window.siteLoading.createIndicator(`正在载入${title}，第 ${index + 1} 页`);
      page.replaceChildren(image, status);
      const onLoad = () => {
        if (disposed || revision !== state.revision) return;
        state.loaded = true;
        page.removeAttribute('aria-busy');
        status.remove();
        reveal(state);
      };
      const onError = () => {
        if (disposed || revision !== state.revision) return;
        state.dispose?.();
        state.dispose = null;
        image.remove();
        page.removeAttribute('aria-busy');
        window.siteLoading.failIndicator(status, `第 ${index + 1} 页暂时未能载入`);
        status.classList.add('project-load-error');
        const retry = document.createElement('button');
        retry.className = 'project-load-retry';
        retry.type = 'button';
        retry.textContent = '重新加载';
        retry.addEventListener('click', loadPage, { once: true });
        status.append(retry);
        page.append(status);
        observer.unobserve(page);
      };
      if (source.type === 'video') {
        state.dispose = mountProjectVideo(image, source, { viewer, onReady: onLoad, onError });
      } else if (animated) {
        state.dispose = mountYsMotionCover(image, { viewer, onReady: onLoad, onError });
      } else {
        image.addEventListener('load', onLoad, { once: true });
        image.addEventListener('error', onError, { once: true });
        image.src = new URL(source.src, document.baseURI).href;
      }
      observer.observe(page);
    };
    container.append(page);
    loadPage();
  });
  viewer.append(container);
  const onMotionChange = () => {
    if (!reducedMotion.matches) return;
    states.forEach(state => {
      reveal(state);
      gsap.killTweensOf(state.image);
      gsap.set(state.image, { clearProps: 'transform,opacity' });
    });
  };
  reducedMotion.addEventListener('change', onMotionChange);
  return () => {
    disposed = true;
    observer.disconnect();
    reducedMotion.removeEventListener('change', onMotionChange);
    states.forEach(state => {
      gsap.killTweensOf(state.image);
      state.dispose?.();
    });
  };
}
