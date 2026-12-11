'use strict';
const idle = document.querySelector('video');
const scrub = document.querySelector('#scrub');
const look = document.querySelector('#look');
const canvas = document.querySelector('#timeline');
const context = canvas.getContext('2d');
const play = document.querySelector('#play');
const hint = document.querySelector('#hint');
const fill = document.querySelector('#fill');
const intro = document.querySelector('.intro');
const lookUi = document.querySelector('.look-ui');
const stage = document.querySelector('main');
let contentJumpPending = ['#about', '#projects', '#contact'].includes(location.hash);
const stageVisible = () => {
  const rect = stage.getBoundingClientRect();
  return !contentJumpPending && rect.bottom > 56 && rect.top < innerHeight && !document.hidden;
};
const sceneLoading = window.siteLoading.createIndicator('正在载入画面');
sceneLoading.classList.add('scene-loading');
sceneLoading.hidden = true;
stage.querySelector('section').append(sceneLoading);
let idleBuffering = false;
const refreshOpeningBuffer = () => {
  idleBuffering = !idle.paused && idle.readyState < 3;
  schedule();
};
['waiting', 'stalled', 'playing', 'canplay', 'loadeddata', 'pause', 'error'].forEach(type => {
  idle.addEventListener(type, refreshOpeningBuffer);
});
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let introExitDone = false, introExitTimer = 0, introExiting = false;
function updateIntroExit(exiting) {
  if (exiting === introExiting) return;
  introExiting = exiting;
  clearTimeout(introExitTimer);
  intro.classList.toggle('is-hidden', exiting);
  introExitDone = exiting && reducedMotion.matches;
  if (exiting && !reducedMotion.matches) {
    introExitTimer = setTimeout(() => { introExitDone = true; schedule(); }, 480);
  }
}
document.querySelector('#start-scroll').addEventListener('click', () => window.scrollBy({top: innerHeight * .7, behavior: 'smooth'}));
document.querySelectorAll('[data-scroll]').forEach(button => {
  button.addEventListener('click', () => window.scrollBy({top: innerHeight * .7, behavior: 'smooth'}));
  window.addEventListener('pointermove', event => {
    if (!button.isConnected || !stageVisible()) return;
    const rect = button.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2), y = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(Math.max(Math.abs(x)-rect.width/2,0), Math.max(Math.abs(y)-rect.height/2,0));
    button.style.setProperty('--angle', `${Math.atan2(y,x)*180/Math.PI+90}deg`);
    button.style.setProperty('--shine', String(.35 + .6 * Math.max(0, 1-distance/250)));
  }, {passive:true});
});
const sheet = new Image();
const fps = 60, firstFrame = 0, lastFrame = 360;
let target = -1, requested = -1, displayed = -1, queued = false;
// The web copy contains only the original 2.8–5.033s head-turn range.
const lookRange = { left: 0, center: .8, right: 2.2 };
let lookTarget = lookRange.center, lookActive = false, lookReady = false, lookFailed = false;
let scrubPrepared = false, lookPrepared = false;
function prepareScrub() {
  if (scrubPrepared) return;
  scrubPrepared = true;
  scrub.preload = 'auto';
  scrub.src = 'media/transition-web.mp4?v=51';
  scrub.load();
}
function prepareLook() {
  if (lookPrepared) return;
  lookPrepared = true;
  look.preload = 'auto';
  look.src = 'media/look-web.mp4?v=51';
  look.load();
}
function fullyBuffered(video) {
  return Number.isFinite(video.duration) && video.buffered.length > 0 &&
    video.buffered.start(0) < .05 && video.buffered.end(0) >= video.duration - .08;
}
function prepareFollowingScene() {
  if (!stageVisible()) return;
  if (fullyBuffered(idle)) prepareScrub();
  if (fullyBuffered(scrub)) prepareLook();
}
['progress', 'canplaythrough'].forEach(type => {
  idle.addEventListener(type, prepareFollowingScene);
  scrub.addEventListener(type, prepareFollowingScene);
});
function seekLook() {
  if (!stageVisible()) return;
  if (look.readyState >= 2 && !look.seeking && Math.abs(look.currentTime - lookTarget) > .025) look.currentTime = lookTarget;
}
look.addEventListener('seeked', () => { lookReady = true; seekLook(); schedule(); });
look.addEventListener('loadeddata', () => {
  seekLook();
  if (!look.seeking && Math.abs(look.currentTime - lookTarget) < .04) lookReady = true;
  schedule();
});
look.addEventListener('error', () => { lookFailed = true; schedule(); });
addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || !lookActive || !stageVisible()) return;
  const bounds = stage.getBoundingClientRect();
  if (event.clientY < Math.max(56, bounds.top) || event.clientY >= Math.min(innerHeight, bounds.bottom)) return;
  const x = Math.max(0, Math.min(1, event.clientX / innerWidth));
  lookTarget = x <= 0.5
    ? lookRange.left + (lookRange.center - lookRange.left) * x * 2
    : lookRange.center + (lookRange.right - lookRange.center) * (x - 0.5) * 2;
  if (lookActive) seekLook();
}, {passive:true});

function startIdle() {
  if (!stageVisible()) return;
  if (!idle.getAttribute('src')) {
    idle.src = idle.dataset.src;
    idle.preload = 'auto';
    idle.load();
  }
  idle.play().then(() => play.hidden = true).catch(() => play.hidden = target !== -1);
}
function drawPreview() {
  if (!sheet.naturalWidth || target < 0) return;
  const cell = Math.round((target - firstFrame) / (lastFrame - firstFrame) * 34);
  context.drawImage(sheet, (cell % 7)*256, Math.floor(cell/7)*144, 256,144,0,0,256,144);
  canvas.style.opacity = '1';
}
function render() {
  queued = false;
  if (!stageVisible()) {
    idle.pause();
    lookActive = false;
    lookUi.classList.remove('visible');
    document.body.classList.remove('at-look');
    sceneLoading.hidden = true;
    return;
  }
  // The final scene stays pinned while the additional scroll distance is consumed.
  const holdViewports = parseFloat(getComputedStyle(stage).getPropertyValue('--look-hold-viewports'));
  const holdDistance = holdViewports * innerHeight;
  const exitDistance = parseFloat(getComputedStyle(stage).getPropertyValue('--intro-exit-viewports')) * innerHeight;
  const transitionDistance = Math.max(1, stage.offsetHeight - innerHeight - holdDistance - exitDistance);
  updateIntroExit(scrollY > 1);
  // A fast wheel gesture must still finish the text exit before revealing frames.
  const progress = introExitDone ? Math.max(0, Math.min(1, (scrollY - exitDistance) / transitionDistance)) : 0;
  document.body.classList.toggle('at-start', progress <= .01);
  const previous = target;
  target = progress > 0 ? Math.round(firstFrame + progress * (lastFrame - firstFrame)) : -1;
  lookActive = progress >= .999;
  if (target >= 0) prepareScrub();
  if (progress > .65) prepareLook();
  lookUi.classList.toggle('visible', lookActive && lookReady);
  document.body.classList.toggle('at-look', lookActive && lookReady);
  look.style.opacity = lookActive && lookReady ? '1' : '0';
  if (lookActive) seekLook();
  hint.textContent = lookActive ? (lookFailed ? '视频加载失败' : lookReady ? '移动鼠标 · 向上回看' : '正在加载互动视频…') : '向下滚动';
  // Keep the last good frame while seeking; only show loading for missing media.
  const waitingForScene = target < 0
    ? !idle.error && (idle.readyState < 2 || idleBuffering)
    : lookActive ? !lookReady && !lookFailed : scrub.readyState < 2 && !scrub.error;
  sceneLoading.hidden = !waitingForScene;
  sceneLoading.setAttribute('aria-label', lookActive ? '正在载入左右转头互动' : target < 0 ? '正在载入开场视频' : '正在载入过渡动效');
  fill.style.transform = 'scaleX(' + progress + ')';
  if (target < 0) {
    canvas.style.opacity = scrub.style.opacity = '0';
    if (previous >= 0 || idle.paused) startIdle();
    prepareFollowingScene();
    return;
  }
  if (previous < 0) { idle.pause(); play.hidden = true; }
  if (displayed < 0 || scrub.error || Math.abs(target-displayed)>18) {
    drawPreview();
  } else {
    canvas.style.opacity = '0';
    scrub.style.opacity = '1';
  }
  if (scrub.readyState < 2 || scrub.seeking || requested === target) return;
  requested = target;
  scrub.currentTime = (target + 0.25)/fps;
}
function schedule() {
  if (!queued) { queued = true; requestAnimationFrame(render); }
}
scrub.addEventListener('seeked', () => { displayed = requested; schedule(); });
scrub.addEventListener('loadeddata',schedule);
scrub.addEventListener('error',schedule);
sheet.onload = schedule;
sheet.src = 'media/transition-graded-preview.jpg?v=3';
// Fast-start MP4s stream directly; never wait for a full-file blob before decoding.
(window.siteLoading?.ready || Promise.resolve()).then(() => {
  contentJumpPending = false;
  schedule();
});
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
document.addEventListener('visibilitychange', schedule);
play.onclick = startIdle;
render();
if (target < 0) startIdle();
