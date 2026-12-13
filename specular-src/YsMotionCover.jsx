import { useEffect, useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { motion } from 'motion/react';
import { ysMotion } from './ys-motion-data.js';
import { prepareYsCurtain } from './ys-linear-burn.js';
import { ensureImageReady } from './image-ready.js';
import './ys-motion-cover.css';

const assets = 'project-documents/ys/cover-assets/';
const motionVariables = {
  '--motion-design-transform': 'initial',
  '--motion-design-transform-inverse': 'initial',
  '--motion-layout-transform': 'translate(0px)'
};
const place = (left, top, width, height) => ({ position: 'absolute', left, top, width, height });

function Markers({ width, height, color = '#fff', size = 8 }) {
  return <>{[[0, 0], [width - size, 0], [0, height - size], [width - size, height - size]].map(([left, top], i) =>
    <i key={i} style={{ ...place(left, top, size, size), background: color }} />
  )}</>;
}

export function YsMotionCover({ viewer, onReady, onError }) {
  const root = useRef(null);
  const [scale, setScale] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [documentVisible, setDocumentVisible] = useState(() => !document.hidden);
  const [material, setMaterial] = useState(null);
  const filterId = `ys-linear-burn-${useId().replace(/[^a-z0-9_-]/gi, '')}`;

  useEffect(() => {
    let alive = true;
    const loading = new AbortController();
    const element = root.current;
    const resize = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1440));
    resize.observe(element);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      root: viewer, threshold: .01
    });
    observer.observe(element);
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setReduced(media.matches);
    const onVisibility = () => setDocumentVisible(!document.hidden);
    media.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    Promise.all([
      ...[...element.querySelectorAll('img')].map(image => ensureImageReady(image, { signal: loading.signal })),
      document.fonts.load('700 68px AlimamaShuHei', '阿里巴巴共享办公创业社区').catch(() => [])
    ]).then(() => {
      if (!alive) return;
      try {
        setMaterial(prepareYsCurtain(element.querySelector('.ys-curtain-turn img')));
      } catch (error) {
        // Keep the original layers visible if this browser cannot prepare the filter.
        console.warn('YS surface filter unavailable', error);
      }
      setLoaded(true);
      onReady?.();
    }).catch(error => {
      if (alive) { console.error('YS cover asset failed', error); onError?.(); }
    });
    return () => {
      alive = false;
      loading.abort();
      resize.disconnect();
      observer.disconnect();
      media.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [viewer, onReady, onError]);

  // One shared lifecycle starts/stops all sixteen tracks in the six-second cohort.
  const running = loaded && visible && !reduced && documentVisible;
  const track = id => {
    const source = ysMotion[id];
    return {
      ...source,
      'data-motion-for': id,
      style: { ...motionVariables, ...source.style, width: '100%', height: '100%' },
      animate: running ? source.animate : source.initial,
      transition: running ? source.transition : { duration: 0 }
    };
  };
  const bitmap = (name, width, height, alt = '') => <img src={`${assets}${name}`} width={width} height={height} alt={alt} draggable="false" />;

  return <div className="ys-motion-cover" ref={root} data-running={running} aria-label="Y/OUR SPACE 项目动态封面">
    {material && <svg width="0" height="0" aria-hidden="true"><defs>
      <filter id={filterId} x="0" y="0" width="1440" height="852" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={material.color} x="0" y="0" width="1440" height="852" result="texture" />
        <feComposite in="SourceGraphic" in2="texture" operator="arithmetic" k1="0" k2="1" k3="1" k4="-1" result="burn" />
        <feImage href={material.mask} x="0" y="0" width="1440" height="852" result="mask" />
        <feColorMatrix in="mask" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .8 0" result="opacity" />
        <feComposite in="burn" in2="opacity" operator="in" result="burned" />
        <feComposite in="SourceGraphic" in2="opacity" operator="out" result="original" />
        <feComposite in="burned" in2="original" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
      </filter>
    </defs></svg>}
    <div className="ys-cover-stage" style={{ transform: `scale(${scale})` }}>
      <div className="ys-burn-base" style={{ filter: material ? `url(#${filterId})` : undefined }}>
      <img className="ys-cover-background" src={`${assets}background-web.webp`} alt="" />
      <div style={place(142, 86, 472, 795)}>
        <div className="ys-person-mirror"><motion.div {...track('277:6269')}>{bitmap('person-web.webp', 472, 795)}</motion.div></div>
      </div>
      <div style={place(1311, 58, 92, 92)}><motion.div {...track('277:6270')}>
        <div className="ys-emoji-frame">{bitmap('sticker-web.webp', 64, 64)}</div><Markers width={92} height={92} />
      </motion.div></div>
      <div style={place(716, 539, 92, 58)}><motion.div {...track('277:6277')}>
        <div className="ys-empty-frame" style={place(8, 8, 76, 42)} /><Markers width={92} height={58} />
      </motion.div></div>
      <div style={place(1171, 264, 185, 452)}><motion.div {...track('277:6283')}>
        <div style={place(0, 10, 175, 442)}><motion.div {...track('277:6284')} className="ys-photo ys-photo-right">
          <div className="ys-photo-crop">{bitmap('woman-right-web.webp', 261, 442)}</div>
        </motion.div></div>
        <i style={{ ...place(175, 0, 10, 10), background: '#fff' }} />
      </motion.div></div>
      <div style={place(97, 177, 185, 302)}><motion.div {...track('277:6286')}>
        <div style={place(8, 8, 169, 286)}><motion.div {...track('277:6287')} className="ys-photo">
          {bitmap('woman-left-web.webp', 169, 286)}
        </motion.div></div><Markers width={185} height={302} />
      </motion.div></div>
      </div>
      <div className="ys-curtain-position" style={{ visibility: material ? 'hidden' : 'visible' }}><div className="ys-curtain-turn">{bitmap('curtain-web.webp', 958, 1650)}</div></div>
      <div style={place(1025, 100, 234, 236)}><motion.div {...track('277:6346')}>
        <div style={place(8, 8, 218, 220)}><motion.div {...track('277:6347')} className="ys-photo">
          {bitmap('woman-top-web.webp', 218, 220)}
        </motion.div></div><Markers width={234} height={236} />
      </motion.div></div>
      <div style={place(449, 120, 186, 83)}><motion.div {...track('277:6352')}>{bitmap('youthful-web.webp', 186, 83, 'Youthful')}</motion.div></div>
      <div style={place(1024, 470, 193, 83)}><motion.div {...track('277:6360')}>{bitmap('linkage-web.webp', 193, 83, 'Linkage')}</motion.div></div>
      <div style={place(194, 441, 210, 72)}><motion.div {...track('277:6368')}>{bitmap('diversity-web.webp', 210, 72, 'Diversity')}</motion.div></div>
      <div style={place(987, 134, 78, 58)}><motion.div {...track('277:6378')}><Markers width={78} height={58} /></motion.div></div>
      <div style={place(60, 381, 112, 38)}><motion.div {...track('277:6383')}>{bitmap('purple-block.svg', 112, 38)}</motion.div></div>
      <div style={place(-43, 246, 112, 56)}>{bitmap('black-block.svg', 112, 56)}</div>
      <div style={place(1311, 322, 112, 27)}><motion.div {...track('277:6385')}>{bitmap('yellow-block.svg', 112, 27)}</motion.div></div>
      <div style={place(1144, 418, 323, 15)}><motion.div {...track('277:6386')}>{bitmap('violet-line.svg', 323, 15)}</motion.div></div>
      <div className="ys-glow-position"><div className="ys-glow-turn">{bitmap('orange-glow.svg', 692.191, 326.061)}</div></div>
      <div className="ys-glass-strip" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <div className="ys-glass-pane" key={i} />)}</div>
      <div style={place(451.970215, 325.914673, 536.055, 46.2806)}>{bitmap('logo.svg', 536.055, 46.2806, 'Y/OUR SPACE')}</div>
      <h3 className="ys-cover-heading" style={place(114, 632, 544, 82)}>阿里巴巴共享办公</h3>
      <p className="ys-cover-heading" style={place(114, 710, 272, 82)}>创业社区</p>
      <div style={place(250, 723.662917, 326.25, 100.5)}>{bitmap('digital-nomad-web.webp', 326.25, 100.5, 'Digital nomad')}</div>
      <div style={place(932, 724, 437, 27)}>{bitmap('slogan-web.webp', 437, 27, 'SPARK SOMETHING BIGGER')}</div>
      <div style={place(1237, 762.644531, 147, 29.5)}>{bitmap('year-web.webp', 147, 29.5, '2026')}</div>
    </div>
  </div>;
}

export function mountYsMotionCover(element, options) {
  const root = createRoot(element);
  root.render(<YsMotionCover {...options} />);
  return () => root.unmount();
}
