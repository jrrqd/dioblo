// Each 960-square painting contains two vertical half-width portraits.
const heroClasses = ['satria', 'pemburu', 'dukun', 'pesilat'];
const sheets = new Map();

export function portraitSource(cls, gender = 'male') {
  const id = heroClasses.includes(cls) ? cls : 'satria';
  return { file: 'epic-' + id, col: gender === 'female' ? 1 : 0, cols: 2 };
}

function loadSheet(file) {
  if (!sheets.has(file)) {
    const image = new Image();
    image.decoding = 'async';
    image.src = new URL('../assets/painted/' + file + '.webp', import.meta.url).href;
    sheets.set(file, image);
  }
  return sheets.get(file);
}

export function preloadHeroPortraits() {
  if (typeof Image === 'undefined') return Promise.resolve([]);
  return Promise.all(heroClasses.map(id => {
    const image = loadSheet(portraitSource(id).file);
    return image.decode?.().catch(() => false);
  }));
}

export function drawHeroPortrait(ctx, cls, gender, x, y, w, h) {
  if (typeof Image === 'undefined' || w <= 0 || h <= 0) return false;
  const { file, col, cols } = portraitSource(cls, gender);
  const image = loadSheet(file);
  if (!image.naturalWidth || !image.naturalHeight) return false;

  // Inset two source pixels at the dividing line to prevent color bleed.
  // Anchor near eye level when wider viewports crop the top and bottom.
  const panelWidth = image.naturalWidth / cols;
  const scale = Math.max(w / (panelWidth - 4), h / image.naturalHeight);
  const width = w / scale;
  const height = h / scale;
  const left = panelWidth * (col + .5) - width / 2;
  const top = (image.naturalHeight - height) * .24;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image, left, top, width, height, x, y, w, h);
  ctx.restore();
  return true;
}
