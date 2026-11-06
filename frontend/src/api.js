// Small fetch wrapper: sends the session cookie and the CSRF header, and
// turns API errors into thrown Error objects with a readable message.
export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: {
      "X-Requested-With": "ojt-tracker",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON response */
  }
  if (!res.ok) {
    const err = new Error(data?.error || (res.status >= 500 ? "Can't reach the server. Is the backend running?" : "Request failed."));
    err.status = res.status;
    throw err;
  }
  return data;
}
