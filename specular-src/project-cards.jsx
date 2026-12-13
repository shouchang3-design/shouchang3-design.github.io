import React from 'react';
import { createRoot } from 'react-dom/client';
import HoloCard from './HoloCard.jsx';
import { ensureImageReady } from './image-ready.js';

const artworkCache = new Map();

function mountCardTilt(card) {
  const rotor = document.createElement('div');
  rotor.className = 'project-card-rotor';
  rotor.append(...card.childNodes);
  card.append(rotor);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let pendingFrame = 0;
  let pointer;
  const reset = () => {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
    rotor.style.removeProperty('--project-tilt-x');
    rotor.style.removeProperty('--project-tilt-y');
    rotor.style.removeProperty('--project-roll');
    rotor.style.removeProperty('--project-hover-scale');
  };
  const paintTilt = () => {
    pendingFrame = 0;
    const rect = card.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (pointer.x - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (pointer.y - rect.top) / rect.height));
    rotor.style.setProperty('--project-tilt-x', `${(0.5 - y) * 34}deg`);
    rotor.style.setProperty('--project-tilt-y', `${(x - 0.5) * 34}deg`);
    rotor.style.setProperty('--project-roll', `${(x - 0.5) * 34 * .28}deg`);
    rotor.style.setProperty('--project-hover-scale', '1.06');
  };
  const track = event => {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!pendingFrame) pendingFrame = requestAnimationFrame(paintTilt);
  };
  card.addEventListener('pointerenter', track);
  card.addEventListener('pointermove', track);
  card.addEventListener('pointerleave', reset);
  card.addEventListener('pointercancel', reset);
  motion.addEventListener('change', reset);
}

function connectProjectPrompt(cards) {
  const prompt = document.querySelector('.projects-prompt');
  const text = prompt?.querySelector('span');
  if (!text) return;
  const defaultText = text.textContent;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  text.setAttribute('aria-live', 'polite');
  text.setAttribute('aria-atomic', 'true');
  let requestedText = defaultText;
  let revision = 0;
  let animation;
  let activeCard;
  let resetTimer;
  const measure = () => prompt.style.setProperty('--prompt-text-width', `${text.offsetWidth}px`);
  new ResizeObserver(measure).observe(text);
  measure();

  async function changeText(next, active) {
    prompt.toggleAttribute('data-project-active', active);
    if (requestedText === next) return;
    requestedText = next;
    const currentRevision = ++revision;
    const currentStyle = getComputedStyle(text);
    const from = { opacity: currentStyle.opacity, transform: currentStyle.transform, filter: currentStyle.filter };
    animation?.cancel();
    if (reducedMotion) {
      text.textContent = next;
      measure();
      return;
    }
    animation = text.animate([
      from,
      { opacity: 0, transform: 'translate(-50%, -8px) scale(.98)', filter: 'blur(4px)' }
    ], { duration: 100, easing: 'ease-in', fill: 'both' });
    await animation.finished.catch(() => {});
    if (currentRevision !== revision) return;
    text.textContent = next;
    measure();
    animation.cancel();
    animation = text.animate([
      { opacity: 0, transform: 'translate(-50%, 10px) scale(.98)', filter: 'blur(4px)' },
      { opacity: 1, transform: 'translate(-50%, 0) scale(1)', filter: 'blur(0)' }
    ], { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    await animation.finished.catch(() => {});
    if (currentRevision === revision) {
      animation.cancel();
      animation = null;
    }
  }

  cards.forEach(card => {
    const title = card.querySelector('h3').textContent;
    card.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      clearTimeout(resetTimer);
      activeCard = card;
      changeText(title, true);
    });
    card.addEventListener('pointerleave', () => {
      if (activeCard !== card) return;
      resetTimer = setTimeout(() => {
        activeCard = null;
        changeText(defaultText, false);
      }, 70);
    });
    card.addEventListener('pointercancel', () => {
      if (activeCard !== card) return;
      clearTimeout(resetTimer);
      activeCard = null;
      changeText(defaultText, false);
    });
  });
}

function projectArtwork(src, coverScale = 1, coverOffsetY = 0) {
  const key = `${src}|${coverScale}|${coverOffsetY}`;
  if (!artworkCache.has(key)) {
    artworkCache.set(key, (async () => {
      const cover = new Image();
      cover.src = src;
      await ensureImageReady(cover);
      // Native Figma card: 410 2/3 × 274, with the cover at y=49.
      const canvas = document.createElement('canvas');
      canvas.width = 1232;
      canvas.height = 822;
      const ctx = canvas.getContext('2d');
      ctx.scale(3, 3);
      ctx.fillStyle = 'rgba(0, 0, 0, .56)';
      ctx.fillRect(0, 0, 1232 / 3, 274);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 48, 1232 / 3, 226);
      ctx.clip();
      ctx.drawImage(cover, -12.019512, 49 + coverOffsetY, 434.705688 * coverScale, 225 * coverScale);
      ctx.restore();
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('项目封面生成失败');
      return URL.createObjectURL(blob);
    })().catch(error => { artworkCache.delete(key); throw error; }));
  }
  return artworkCache.get(key);
}

export function mountProjectCards() {
  const cards = [...document.querySelectorAll('.project-card')];
  connectProjectPrompt(cards);
  let activeSurface = null;
  cards.forEach(card => {
    const mount = card.querySelector('.project-card-effect');
    if (!mount || !card.dataset.cover) return;
    // Pointer tilt must work immediately, independently of image/WebGL readiness.
    mountCardTilt(card);
    const recommendation = card.querySelector('.project-recommendation');
    if (recommendation) {
      // Keep the native Figma badge (including its SVG) proportional to the card.
      const resize = new ResizeObserver(([entry]) => {
        card.style.setProperty('--project-badge-scale', entry.contentRect.width / 410);
      });
      resize.observe(card);
    }
    let mounted = false;
    let preparing = false;
    let surfaceRoot;
    let releaseTimer;
    const releaseSurface = () => {
      clearTimeout(releaseTimer);
      if (!mounted) return;
      surfaceRoot.render(null);
      mounted = false;
      if (activeSurface === releaseSurface) activeSurface = null;
    };
    const mountSurface = async () => {
      clearTimeout(releaseTimer);
      if (mounted || preparing) return;
      preparing = true;
      try {
        const title = card.querySelector('h3').textContent;
        const titleIcon = card.querySelector('h3 img')?.getAttribute('src');
        const tag = card.querySelector('.project-tag');
        const tagClass = tag.className;
        const tagImage = tag.querySelector('img').getAttribute('src');
        const category = tag.querySelector('span').textContent;
        const crop = getComputedStyle(card);
        const image = await projectArtwork(card.dataset.cover,
          parseFloat(crop.getPropertyValue('--cover-scale')) || 1,
          parseFloat(crop.getPropertyValue('--cover-offset-y')) || 0);
        if (!card.matches(':hover, :focus-visible')) return;
        if (activeSurface && activeSurface !== releaseSurface) activeSurface();
        activeSurface = releaseSurface;
        mounted = true;
        surfaceRoot ||= createRoot(mount);
        surfaceRoot.render(
          <HoloCard
            image={image}
            alt={`${title}项目封面，${category}`}
            preset="swirl"
            foilColor="#ffffff"
            intensity={0.25}
            glare={0.25}
            edgeSparkle={0.4}
            scale={0.85}
            frame={0}
            radius={24}
            width={1232 / 3}
            tiltMax={17}
            hoverScale={1.06}
            idle={false}
            shadow={false}
            surfaceOnly
            style={{ '--hc-radius': '5.84415584cqw' }}
            inFront={<>
              <h3>{titleIcon && <img src={titleIcon} width="14" height="14" alt="" />}{title}</h3>
              <div className={tagClass}><img src={tagImage} alt="" /><span>{category}</span></div>
              {recommendation && <div className="project-recommendation">
                <img src={recommendation.querySelector('img').getAttribute('src')} width="9.39202" height="10.9997" alt="" />
                <span>{recommendation.textContent}</span>
              </div>}
            </>}
          />
        );
      } catch (error) {
        console.error('项目闪卡加载失败，保留原封面', card.dataset.cover, error);
      } finally {
        preparing = false;
      }
    };
    // Do not compile nine WebGL surfaces while the visitor is loading the page.
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') mountSurface();
    });
    card.addEventListener('focusin', mountSurface);
    const releaseWhenInactive = () => {
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(() => {
        if (!card.matches(':hover, :focus-visible')) releaseSurface();
      }, 300);
    };
    card.addEventListener('pointerleave', releaseWhenInactive);
    card.addEventListener('pointercancel', releaseWhenInactive);
    card.addEventListener('focusout', releaseWhenInactive);
  });
}
