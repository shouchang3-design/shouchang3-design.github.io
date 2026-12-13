import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import StickerPeel from './StickerPeel.jsx';

function ContactSticker({ imageSrc }) {
  const wrapper = useRef(null);
  const [width, setWidth] = useState(96);
  const [ready, setReady] = useState(false);
  const [contextVersion, setContextVersion] = useState(0);

  useEffect(() => {
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    resize.observe(wrapper.current);
    const element = wrapper.current;
    const lost = event => { event.preventDefault(); setReady(false); };
    const restored = () => setContextVersion(version => version + 1);
    element.addEventListener('webglcontextlost', lost, true);
    element.addEventListener('webglcontextrestored', restored, true);
    return () => {
      resize.disconnect();
      element.removeEventListener('webglcontextlost', lost, true);
      element.removeEventListener('webglcontextrestored', restored, true);
    };
  }, []);

  const fold = (event, pressed = false) => {
    const element = wrapper.current;
    const rect = element.getBoundingClientRect();
    const bottom = event.clientY >= rect.top + rect.height / 2;
    element.toggleAttribute('data-peeling', bottom);
    element.style.setProperty('--paper-peel', bottom ? (pressed ? '40%' : '25%') : '0%');
  };
  const unfold = () => wrapper.current.removeAttribute('data-peeling');

  return (
    <div ref={wrapper} className={`look-contact-peel${ready ? ' is-ready' : ''}`}
      onPointerMove={event => fold(event, !!event.buttons)}
      onPointerDown={event => fold(event, true)} onPointerUp={event => fold(event)}
      onPointerLeave={unfold} onPointerCancel={unfold}>
      <img className="look-contact-shadow" src="media/look-contact-shadow.png?v=1" width="96" height="98" alt="" />
      <div className="look-contact-paper">
        <img className="look-contact-fallback" src={imageSrc} width="96" height="98" alt="" />
        <span className="look-contact-fold" aria-hidden="true" />
        <StickerPeel key={contextVersion}
        imageSrc={imageSrc}
        width={width}
        finish="gloss"
        peelBackHoverPct={25}
        peelBackActivePct={40}
        // Scale the sample's curl with the Figma sticker's responsive width.
        curlRadius={12 * width / 200}
        backColor="#e7e7e7"
        shadowIntensity={0}
        interactionRegion="bottom"
        followPointer={false}
        peelDirection={180}
        draggable={false}
        intro={false}
        onReady={() => setReady(true)}
        onError={() => setReady(false)}
        />
      </div>
      <img className="look-contact-tape" src="media/look-contact-tape.png?v=1" width="96" height="98" alt="" />
    </div>
  );
}

export function mountContactSticker() {
  const link = document.querySelector('.look-contact');
  const mount = link?.querySelector('.look-contact-mount');
  if (!mount) return;
  createRoot(mount).render(<ContactSticker imageSrc="media/look-contact-paper.png?v=1" />);
}
