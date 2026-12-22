export async function requestApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: "no-store", ...init });
  const result = await response.json().catch(() => {
    init?.signal?.throwIfAborted();
    return null;
  });

  if (!response.ok || result?.data === undefined) {
    throw new Error(result?.error?.message ?? "Permintaan gagal. Coba lagi.");
  }

  return result.data;
}

export function postApi<T>(path: string, body: unknown = {}) {
  return requestApi<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
