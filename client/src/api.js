export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

async function request(path, { method = "GET", body, form } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: form || (body ? JSON.stringify(body) : undefined)
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Please check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message || "Something went wrong", data?.errors);
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: "POST", body }),
  /** Order number and phone prove the order is theirs, so this works for guests too. */
  sendProof: (order, image) => {
    const form = new FormData();
    form.append("orderNumber", order.orderNumber);
    form.append("phone", order.customer.phone);
    form.append("image", image);
    return request("/orders/payment-proof", { method: "POST", form });
  },
  patch: (p, body) => request(p, { method: "PATCH", body })
};
