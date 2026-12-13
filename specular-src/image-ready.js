function waitForImage(image, signal) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      image.removeEventListener('load', loaded);
      image.removeEventListener('error', failed);
      signal?.removeEventListener('abort', aborted);
    };
    const loaded = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error(`Image failed: ${image.currentSrc || image.src}`)); };
    const aborted = () => { cleanup(); reject(new DOMException('Image load cancelled', 'AbortError')); };
    image.addEventListener('load', loaded, { once: true });
    image.addEventListener('error', failed, { once: true });
    signal?.addEventListener('abort', aborted, { once: true });
    if (signal?.aborted) aborted();
    else if (image.complete) image.naturalWidth ? loaded() : failed();
  });
}

export async function ensureImageReady(image, { signal, retries = 1 } = {}) {
  const original = image.src;
  for (let attempt = 0; ; attempt++) {
    try {
      await waitForImage(image, signal);
      // Some browsers reject decode() for a valid, already rendered SVG.
      try { await image.decode(); } catch (error) {
        if (!image.complete || !image.naturalWidth) throw error;
      }
      if (signal?.aborted) throw new DOMException('Image load cancelled', 'AbortError');
      return image;
    } catch (error) {
      if (error.name === 'AbortError' || attempt >= retries) throw error;
      const retry = new URL(original, document.baseURI);
      retry.searchParams.set('asset-retry', `${Date.now()}-${attempt + 1}`);
      image.src = retry.href;
    }
  }
}
