const cache = new Map();
export function loadImage(src) {
  if (cache.has(src)) return cache.get(src);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const cx = c.getContext('2d');
        cx.drawImage(img, 0, 0);
        const data = cx.getImageData(0, 0, c.width, c.height);
        const d = data.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) {
            d[i + 3] = 0;
          }
        }
        cx.putImageData(data, 0, 0);
        const out = new Image();
        out.onload = () => resolve(out);
        out.onerror = () => resolve(img);
        out.src = c.toDataURL();
      } catch (e) {
        resolve(img);
      }
    };
    img.onerror = () => reject(new Error('load failed: ' + src));
    img.src = encodeURI(src);
  });
  cache.set(src, p);
  return p;
}
export async function loadAll(paths, onProgress) {
  let done = 0;
  const total = paths.length;
  const results = await Promise.all(paths.map(async (p) => {
    try { const img = await loadImage(p); done++; onProgress && onProgress(done, total); return { path: p, img }; }
    catch (e) { done++; onProgress && onProgress(done, total); return { path: p, img: null, error: e }; }
  }));
  return results;
}
export function img(map, path) { return map.get(path) || null; }
