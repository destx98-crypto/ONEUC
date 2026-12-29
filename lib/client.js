const ERR_UZ = {
  unauthorized: "Mini App'ni yopib, Telegram botdan qayta oching",
  db: 'Server xatosi, qayta urinib ko‘ring',
  bad_request: "So'rov noto'g'ri",
};

export async function api(path, method = 'GET', body) {
  const initData = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initData || '' : '';
  const res = await fetch(path, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-init-data': initData,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(ERR_UZ[json.error] || json.error || 'Xatolik yuz berdi');
  return json;
}
