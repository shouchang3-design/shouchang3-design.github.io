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
const lookRange = { left: 2.8, center: 3.6, right: 5.0 };
let lookTarget = lookRange.center, lookActive = false, lookReady = false, lookFailed = false;
const lookSource = 'media/look-graded.mp4?v=4';
fetch(lookSource).then(response => {
  if (!response.ok) throw new Error('media');
  return response.blob();
}).then(blob => { look.src = URL.createObjectURL(blob); })
  .catch(() => { look.src = lookSource; });
function seekLook() {
  if (look.readyState >= 2 && !look.seeking && Math.abs(look.currentTime - lookTarget) > .025) look.currentTime = lookTarget;
}
look.addEventListener('seeked', () => { lookReady = true; seekLook(); schedule(); });
look.addEventListener('loadeddata', () => { seekLook(); schedule(); });
look.addEventListener('error', () => { lookFailed = true; schedule(); });
addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  const x = Math.max(0, Math.min(1, event.clientX / innerWidth));
  lookTarget = x <= 0.5
    ? lookRange.left + (lookRange.center - lookRange.left) * x * 2
    : lookRange.center + (lookRange.right - lookRange.center) * (x - 0.5) * 2;
  if (lookActive) seekLook();
}, {passive:true});

function startIdle() {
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
    if (previous >= 0) startIdle();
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
const source = 'media/transition-graded.mp4?v=3';
// Cache the compressed timeline during the idle shot so reverse seeks also stay local.
fetch(source).then(response => {
  if (!response.ok) throw new Error('media');
  return response.blob();
}).then(blob => { scrub.src = URL.createObjectURL(blob); })
  .catch(() => { scrub.src = source; });
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
play.onclick = startIdle;
render();
if (target < 0) startIdle();
