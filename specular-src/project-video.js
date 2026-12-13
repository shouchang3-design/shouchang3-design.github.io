import './project-video.css';

export function mountProjectVideo(mount, source, { viewer, onReady, onError }) {
  const video = document.createElement('video');
  video.className = 'project-document-video';
  video.muted = true;
  video.defaultMuted = true;
  video.setAttribute('muted', '');
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.preload = 'none';
  video.setAttribute('aria-label', source.alt || '项目设计动效');
  video.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let ready = false;
  let disposed = false;
  let requested = false;
  let pending = false;
  let revision = 0;
  let failed = false;
  let bufferTimer;
  let prepared = false;
  const prepare = () => {
    if (prepared || disposed) return;
    prepared = true;
    video.preload = 'auto';
    video.poster = source.poster;
    video.src = source.src;
    video.load();
  };
  mount.classList.add('project-video');
  mount.style.aspectRatio = `${source.width} / ${source.height}`;
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'project-video-play';
  play.textContent = '播放动效';
  play.hidden = true;
  const buffering = window.siteLoading.createIndicator('正在缓冲项目动效');
  buffering.hidden = true;
  const hideBuffering = () => {
    clearTimeout(bufferTimer);
    buffering.hidden = true;
    mount.removeAttribute('aria-busy');
  };
  const showBuffering = () => {
    clearTimeout(bufferTimer);
    if (disposed || failed || !ready || !shouldPlay() || video.readyState >= 3) return;
    bufferTimer = setTimeout(() => {
      if (disposed || failed || !shouldPlay() || video.readyState >= 3) return;
      buffering.hidden = false;
      mount.setAttribute('aria-busy', 'true');
    }, 180);
  };
  const shouldPlay = () => visible && !document.hidden && (!motion.matches || requested);
  const markReady = () => {
    if (disposed || ready) return;
    ready = true;
    onReady();
  };
  const sync = () => {
    if (disposed || failed) return;
    video.autoplay = shouldPlay();
    if (!shouldPlay()) {
      revision++;
      pending = false;
      video.pause();
      hideBuffering();
      play.hidden = !(visible && motion.matches && !requested);
      return;
    }
    if (pending || !video.paused) return;
    prepare();
    const current = ++revision;
    pending = true;
    // Calling play before loadeddata also starts loading on WebKit.
    video.muted = true;
    video.play().then(() => {
      if (disposed || current !== revision) return;
      pending = false;
      hideBuffering();
      play.hidden = true;
    }).catch(error => {
      if (disposed || current !== revision) return;
      pending = false;
      hideBuffering();
      if (error.name !== 'AbortError') play.hidden = false;
    });
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { root: viewer, threshold: .01 });
  const preloadObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    prepare();
    preloadObserver.disconnect();
  }, { root: viewer, rootMargin: '600px 0px', threshold: 0 });
  // Metadata alone does not guarantee that a frame is ready to display.
  video.addEventListener('loadeddata', () => { markReady(); sync(); showBuffering(); });
  video.addEventListener('canplay', () => { hideBuffering(); sync(); });
  video.addEventListener('waiting', showBuffering);
  video.addEventListener('stalled', showBuffering);
  video.addEventListener('pause', hideBuffering);
  video.addEventListener('playing', () => {
    if (disposed) return;
    if (!shouldPlay()) { video.pause(); return; }
    markReady();
    hideBuffering();
    play.hidden = true;
  });
  const requestPlay = () => {
    requested = true;
    sync();
  };
  play.addEventListener('click', requestPlay);
  const retryFromGesture = () => { if (visible && !motion.matches) sync(); };
  viewer.addEventListener('pointerdown', retryFromGesture);
  viewer.addEventListener('keydown', retryFromGesture);
  video.addEventListener('error', () => {
    if (disposed) return;
    failed = true;
    hideBuffering();
    onError();
  }, { once: true });
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  mount.append(video, play, buffering);
  observer.observe(mount);
  preloadObserver.observe(mount);
  return () => {
    disposed = true;
    revision++;
    hideBuffering();
    observer.disconnect();
    preloadObserver.disconnect();
    motion.removeEventListener('change', sync);
    document.removeEventListener('visibilitychange', sync);
    viewer.removeEventListener('pointerdown', retryFromGesture);
    viewer.removeEventListener('keydown', retryFromGesture);
    video.pause();
    video.removeAttribute('src');
    video.load();
  };
}
