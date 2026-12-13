// Render Figma's linear-burn material through SVG arithmetic rather than
// substituting a different CSS blend mode. These textures are prepared once.
export function prepareYsCurtain(image) {
  const opaque = document.createElement('canvas');
  opaque.width = image.naturalWidth;
  opaque.height = image.naturalHeight;
  const context = opaque.getContext('2d');
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, opaque.width, opaque.height);
  for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = 255;
  context.putImageData(pixels, 0, 0);
  const render = source => {
    const canvas = document.createElement('canvas');
    canvas.width = 1440;
    canvas.height = 852;
    const ctx = canvas.getContext('2d');
    ctx.translate(718, 479);
    ctx.rotate(Math.PI / 2);
    ctx.scale(1, -1);
    ctx.drawImage(source, -479, -825, 958, 1650);
    return canvas.toDataURL('image/png');
  };
  return { color: render(opaque), mask: render(image) };
}
