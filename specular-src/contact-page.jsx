import { createRoot } from 'react-dom/client';
import CircularText from './CircularText.jsx';

export function mountContactPage() {
  const page = document.querySelector('#contact');
  const ring = page?.querySelector('.contact-ring-mount');
  if (!page || !ring) return;

  let observer;
  const scale = () => {
    page.style.setProperty('--contact-scale', page.clientWidth / 1440);
    observer?.disconnect();
    observer = new IntersectionObserver(([entry]) => {
      document.body.classList.toggle('at-contact', entry.isIntersecting);
    }, { rootMargin: `0px 0px -${Math.max(0, innerHeight - 1)}px 0px` });
    observer.observe(page);
  };
  scale();
  const resize = new ResizeObserver(scale);
  resize.observe(page);

  // Only the lettering and symbols spin; the center shares the hover tilt.
  const artwork = <>
    <img className="contact-ring-lettering" src="contact-assets/ring-text.png" width="775" height="775" alt="" draggable="false" />
    <img className="contact-ring-flame contact-ring-flame--top" src="contact-assets/wechat-flame-final.svg" width="12.8133" height="12.8133" alt="" draggable="false" />
    <img className="contact-ring-flame contact-ring-flame--bottom" src="contact-assets/wechat-flame-final.svg" width="12.8133" height="12.8133" alt="" draggable="false" />
  </>;
  createRoot(ring).render(<CircularText
    text="CONTACT US ON WECHAT CONTACT US ON WECHAT"
    onHover={false}
    spinDuration={20}
    size={193.70236206054688}
    height={193.7071075439453}
    fontSize={12}
    fontWeight={400}
    draggable={false}
    hoverTilt={20}
    className="contact-circular-text"
    ringContent={artwork}
  >
    <img className="contact-circle" src="contact-assets/wechat-circle-final.svg" width="154" height="154" alt="" draggable="false" />
    <div className="contact-qr-avatar">
      <img src="contact-assets/wechat-avatar-cropped.webp" width="205" height="205" alt="微信头像" draggable="false"
        ref={image => { if (image) window.siteLoading.trackImage(image, image.parentElement, '正在载入微信头像'); }} />
    </div>
    <div className="contact-qr-frame">
      <img className="contact-qr" src="contact-assets/wechat-sunflower-final.png" width="600" height="600" alt="扫码添加怀炽的微信" draggable="false"
        ref={image => { if (image) window.siteLoading.trackImage(image, image.closest('.contact-qr-frame'), '正在载入微信二维码'); }} />
    </div>
  </CircularText>);
}
