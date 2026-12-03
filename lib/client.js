const E = {
  unauthorized: "Mini App'ni yopib, qayta oching",
  blocked: 'Hisobingiz bloklangan',
  forbidden: "Ruxsat yo'q",
  db: 'Server xatosi, qayta urinib koʻring',
};

export const api = async (path, method = 'GET', body) => {
  const r = await fetch(path, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-init-data': window.Telegram?.WebApp?.initData || '',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(E[j.error] || j.error || 'Xato');
  return j;
};

const toJpeg = async (file) => {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * sc);
  c.height = Math.round(bmp.height * sc);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error("Rasm o'qilmadi"))), 'image/jpeg', 0.8)
  );
};

export const uploadImage = async (file) => {
  const blob = await toJpeg(file);
  const fd = new FormData();
  fd.append('file', blob, 'a.jpg');
  const r = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'x-init-data': window.Telegram?.WebApp?.initData || '' },
    body: fd,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Yuklanmadi');
  return j.url;
};

export const fmt = (n) => Number(n).toLocaleString('ru-RU') + " so'm";

export const openLink = (url) => {
  const tg = window.Telegram?.WebApp;
  try {
    if (/^https:\/\/t\.me\//i.test(url) && tg?.openTelegramLink) return tg.openTelegramLink(url);
    if (tg?.openLink) return tg.openLink(url);
  } catch {}
  window.open(url, '_blank');
};
