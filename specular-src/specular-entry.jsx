import React from 'react';
import { createRoot } from 'react-dom/client';
import SpecularButton from './SpecularButton.jsx';
import HoloCard from './HoloCard.jsx';
import './specular-overrides.css';
import { mountProjectCards } from './project-cards.jsx';
import { mountPageReveals } from './page-reveals.jsx';
import { mountHomeParallax } from './home-parallax.js';
import { mountLookReveals } from './look-reveals.js';
import { mountContactSticker } from './contact-sticker.jsx';
import { mountContactPage } from './contact-page.jsx';
import { mountRibbonMarquee } from './ribbon-marquee.js';
import { mountProjectPdfModal } from './project-pdf-modal.js';
import { mountHeaderNav } from './header-nav.js';
import { ensureImageReady } from './image-ready.js';

function MouseIcon() {
  return <svg className="mouse-icon" viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M23.625 9.625H21.875C21.875 5.275 18.35 1.75 14 1.75S6.125 5.275 6.125 9.625H4.375C4.375 4.309 8.684 0 14 0s9.625 4.309 9.625 9.625ZM14 28c-5.316 0-9.625-4.309-9.625-9.625v-7H6.125v7a7.875 7.875 0 0 0 15.75 0v-7h1.75v7C23.625 23.691 19.316 28 14 28Z" fill="white"/><path className="mouse-wheel" d="M13.125 5.25h1.75v7h-1.75z" fill="white"/></svg>;
}
document.querySelectorAll('.scroll-control, #start-scroll').forEach(old => {
  const root = document.createElement('div');
  const isLook = !!old.closest('.look-prompt');
  if (old.closest('.intro')) root.className = 'intro-action';
  old.replaceWith(root);
  createRoot(root).render(
    <SpecularButton size="md" radius={isLook ? 60 : 40} tint="#000000" tintOpacity={isLook ? 0.8 : 0.81} textColor={isLook ? '#ffffff' : '#f5f5f5'} lineColor="#ffffff" baseColor="#000000" intensity={1} idleIntensity={0.35} shineSize={10} shineFade={34} thickness={1.2} glow={1} followMouse proximity={250}
      onClick={() => isLook ? document.querySelector('#about')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) : window.scrollBy({ top: innerHeight * .7, behavior: 'smooth' })}>
      {isLook ? <><img className="look-continue-icon" src="media/look-continue.svg" width="16" height="16" alt="" />继续浏览</> : <><MouseIcon />向下滚动</>}
    </SpecularButton>
  );
});

async function mountBadge() {
  const mount = document.querySelector('#holo-badge');
  if (!mount) return;
  const portrait = new Image();
  const strap = new Image();
  portrait.src = 'about-assets/badge-portrait.webp';
  strap.src = 'about-assets/badge-strap.webp';
  try {
    await Promise.all([
      ensureImageReady(portrait),
      ensureImageReady(strap),
      Promise.allSettled([
        document.fonts.load('700 40px AlimamaShuHei', '怀炽'),
        document.fonts.load('16px BBHBartle', 'HUAICHI 1999 INFJ')
      ])
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 880;
    const ctx = canvas.getContext('2d');
    ctx.scale(2,2);
    ctx.fillStyle = '#e4e6ea'; ctx.fillRect(0,0,320,440);
    const gradient = ctx.createRadialGradient(275,440,0,275,440,240);
    gradient.addColorStop(0,'rgba(255,152,112,.65)'); gradient.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle = gradient; ctx.fillRect(0,0,320,440);
    ctx.drawImage(portrait, 4, 4, 312, 282);
    ctx.fillStyle='#000'; ctx.beginPath(); ctx.roundRect(130,14,60,12,8); ctx.fill();
    ctx.fillStyle='#111f2c'; ctx.font='700 40px AlimamaShuHei, sans-serif'; ctx.fillText('怀炽',20,338);
    ctx.font='16px BBHBartle, sans-serif'; ctx.fillStyle='rgba(17,31,44,.16)'; ctx.fillText('HUAICHI',20,364);
    ctx.fillStyle='rgba(17,31,44,.8)'; ctx.fillText('1999',20,412); ctx.textAlign='right'; ctx.fillText('INFJ',300,412);
    const image = canvas.toDataURL('image/png');
    const art = new Image();
    art.src = image;
    await art.decode();
    createRoot(mount).render(
      <HoloCard
        image={image}
        alt="怀炽的个人工牌"
        preset="swirl"
        foilColor="#ffffff"
        intensity={0.25}
        glare={0.25}
        edgeSparkle={0.4}
        scale={0.85}
        frame={2}
        radius={38.4}
        width={384}
        tiltMax={17}
        hoverScale={1.02}
        idle
        idleMotionScale={0.3}
        shadow={false}
        groupShadow
        style={{ '--hc-radius': '10cqw' }}
        behind={<div className="badge-back" aria-hidden="true" />}
        inFront={<div className="badge-strap" aria-hidden="true"><img src={strap.src} alt="" draggable="false" /></div>}
      />
    );
  } catch (error) { console.error('工牌组件加载失败，保留原工牌', error); }
}
// Large offscreen artwork should not compete with the opening video.
const nearSections = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-near');
    if (entry.target.id === 'about') mountBadge();
    nearSections.unobserve(entry.target);
  });
}, { rootMargin: '800px 0px' });
document.querySelectorAll('#about, #projects').forEach(section => nearSections.observe(section));
mountProjectCards();
(window.siteLoading?.ready || Promise.resolve()).then(mountPageReveals);
mountHomeParallax();
mountContactSticker();
mountContactPage();
mountLookReveals();
mountRibbonMarquee();
mountProjectPdfModal();
mountHeaderNav();
window.siteUiReady = true;
window.dispatchEvent(new Event('site:ui-ready'));
