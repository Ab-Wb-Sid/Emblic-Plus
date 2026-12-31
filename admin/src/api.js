export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(status, message, errors) { super(message); this.status = status; this.errors = errors || {}; }
}

/** Set by AuthProvider: called when the server says the login is no longer valid. */
let onExpired = () => {};
export const whenExpired = (fn) => { onExpired = fn; };

async function request(path, { method = "GET", body, form } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}/api/admin${path}`, {
      method, credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: form || (body ? JSON.stringify(body) : undefined)
    });
  } catch { throw new ApiError(0, "Can't reach the server."); }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && path !== "/auth/login") onExpired();
  if (!res.ok) throw new ApiError(res.status, data?.message || "Something went wrong", data?.errors);
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: "POST", body }),
  put: (p, body) => request(p, { method: "PUT", body }),
  patch: (p, body) => request(p, { method: "PATCH", body }),
  del: (p) => request(p, { method: "DELETE" }),
  upload: (file) => { const f = new FormData(); f.append("image", file); return request("/upload", { method: "POST", form: f }); },
  addScreenshot: (orderId, file, confirm) => {
    const f = new FormData();
    f.append("image", file);
    f.append("confirm", String(confirm));
    return request(`/orders/${orderId}/screenshots`, { method: "POST", form: f });
  },
  /** Works only for a logged-in admin: the server sends them on to a private link that soon expires. */
  screenshotUrl: (id) => `${API_BASE}/api/admin/screenshots/${id}/image`
};

export const money = (n) => `PKR ${Math.round(n || 0).toLocaleString("en-PK")}`;
export const imgSrc = (s) => (s && s.startsWith("/uploads") ? API_BASE + s : s);
export const fmt = (d) => new Date(d).toLocaleString("en-PK", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const fmtDay = (d) => new Date(d).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
