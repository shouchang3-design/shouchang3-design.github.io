(() => {
  // All local loading states share the same Figma flame and motion language.
  const createIndicator = (label = '内容加载中') => {
    const indicator = document.createElement('div');
    indicator.className = 'flame-loading';
    indicator.setAttribute('role', 'status');
    indicator.setAttribute('aria-label', label);
    indicator.innerHTML = `<div class="loader-content" aria-hidden="true">
      <div class="loader-flame-stage"><div class="loader-flame-size"><div class="loader-flame">
        <img class="loader-flame-base" src="media/loading-flame.svg" width="14" height="14" alt="">
        <div class="loader-flame-lit"><img src="media/loading-flame.svg" width="14" height="14" alt=""></div>
      </div></div></div>
      <div class="loader-progress"><span></span></div>
      <p class="loader-label">LOADING<span class="loader-dots">...</span></p>
    </div>`;
    return indicator;
  };
  const failIndicator = (indicator, message) => {
    indicator.classList.add('is-error');
    indicator.removeAttribute('aria-label');
    indicator.textContent = message;
  };
  const trackedImages = new WeakSet();
  const trackImage = (image, host, label) => {
    if (image.complete && image.naturalWidth) return;
    if (trackedImages.has(image)) return;
    trackedImages.add(image);
    const original = image.src;
    let retried = false;
    const indicator = createIndicator(label);
    host.append(indicator);
    host.setAttribute('aria-busy', 'true');
    const settle = () => {
      image.removeEventListener('load', loaded);
      image.removeEventListener('error', failed);
      host.removeAttribute('aria-busy');
      trackedImages.delete(image);
    };
    const loaded = () => { settle(); indicator.remove(); };
    const failed = () => {
      if (!retried) {
        retried = true;
        const retry = new URL(original, document.baseURI);
        retry.searchParams.set('asset-retry', Date.now());
        image.addEventListener('error', failed, { once: true });
        image.src = retry.href;
        return;
      }
      settle();
      failIndicator(indicator, '图片加载失败，请刷新重试');
    };
    image.addEventListener('load', loaded, { once: true });
    image.addEventListener('error', failed, { once: true });
    if (image.complete) image.naturalWidth ? loaded() : failed();
  };
  let release;
  window.siteLoading = {
    ready: new Promise(resolve => { release = resolve; }),
    createIndicator, failIndicator, trackImage
  };
  const loader = document.querySelector('#site-loader');
  if (!loader) { release(); return; }
  const started = performance.now();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const skip = loader.querySelector('.loader-skip');
  let finished = false;
  const background = [];
  const cleanup = [];
  loader.hidden = false;
  document.documentElement.classList.add('is-loading');
  const finish = () => {
    if (finished) return;
    finished = true;
    cleanup.forEach(dispose => dispose());
    loader.style.setProperty('--loader-progress', 1);
    // Let the real readiness line finish before revealing the opening scene.
    setTimeout(() => {
      loader.classList.add('is-leaving');
      setTimeout(() => {
        loader.remove();
        document.documentElement.classList.remove('is-loading');
        background.forEach(({ element, wasInert }) => { element.inert = wasInert; });
        release();
      }, reduced ? 0 : 500);
    }, reduced ? 0 : 200);
  };
  const exit = () => setTimeout(finish, Math.max(0, (reduced ? 0 : 1100) - (performance.now() - started)));
  const maximum = setTimeout(exit, 12000);
  const slow = setTimeout(() => { skip.hidden = false; }, 5000);
  cleanup.push(() => { clearTimeout(maximum); clearTimeout(slow); });
  skip.addEventListener('click', exit);

  const imageReady = src => new Promise(resolve => {
    const image = new Image();
    const done = () => { image.onload = image.onerror = null; resolve(); };
    image.onload = image.onerror = done;
    image.src = src;
    if (image.complete) done();
  });
  const onDomReady = () => {
    document.querySelectorAll('.project-cover > img, .badge-photo > img, .badge-strap > img, .contact-background, .contact-qr, .contact-qr-avatar > img').forEach(image => {
      trackImage(image, image.closest('.contact-qr-frame') || image.parentElement, image.alt ? `正在载入${image.alt}` : '图片加载中');
    });
    if (finished) return;
    document.querySelectorAll('.brandbar, main, article').forEach(element => {
      background.push({ element, wasInert: element.inert });
      element.inert = true;
    });
    const opening = document.querySelector('main video');
    const firstFrame = new Promise(resolve => {
      if (!opening || opening.readyState >= 2 || opening.error || location.hash) { resolve(); return; }
      const done = () => {
        opening.removeEventListener('loadeddata', done);
        opening.removeEventListener('error', done);
        resolve();
      };
      opening.addEventListener('loadeddata', done, { once: true });
      opening.addEventListener('error', done, { once: true });
      cleanup.push(done);
    });
    const ui = new Promise(resolve => {
      if (window.siteUiReady) { resolve(); return; }
      const done = () => { window.removeEventListener('site:ui-ready', done); resolve(); };
      window.addEventListener('site:ui-ready', done, { once: true });
      cleanup.push(done);
    });
    const tasks = [
      { weight: .45, ready: firstFrame },
      { weight: .2, ready: imageReady(opening?.poster || 'media/opening-poster.jpg') },
      { weight: .15, ready: Promise.allSettled([document.fonts.load('12px BBHBartle', 'HUAICHI'), document.fonts.load('700 48px AlimamaShuHei', '你好很高兴遇到你')]) },
      { weight: .1, ready: imageReady('media/loading-flame.svg') },
      { weight: .1, ready: ui }
    ];
    let progress = 0;
    Promise.all(tasks.map(task => task.ready.then(() => {
      if (finished) return;
      progress += task.weight;
      loader.style.setProperty('--loader-progress', progress);
    }))).then(exit);
  };
  if (document.readyState === 'loading') {
    const parsed = () => {
      if (document.readyState === 'loading') return;
      document.removeEventListener('readystatechange', parsed);
      onDomReady();
    };
    document.addEventListener('readystatechange', parsed);
    cleanup.push(() => document.removeEventListener('readystatechange', parsed));
  } else onDomReady();
})();
