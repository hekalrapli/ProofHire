"use client";

import { useEffect, useState } from "react";
import { getErrorMessage, requestApi } from "./api-client";

export function useApiData<T>(
  path: string | null,
  loadData: (path: string, init: RequestInit) => Promise<T> = requestApi<T>,
) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    path: string;
    attempt: number;
    data?: T;
    error?: string;
  }>();

  useEffect(() => {
    if (!path) return;

    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await loadData(path, { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ path, attempt, data });
      } catch (error) {
        if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) return;
        setResult({
          path,
          attempt,
          error: getErrorMessage(error, "Terjadi kesalahan saat mengambil data."),
        });
      }
    };

    void load();

    return () => controller.abort();
  }, [path, attempt, loadData]);

  const current = result?.path === path && result.attempt === attempt ? result : undefined;
  return {
    data: current?.data,
    error: current?.error,
    isLoading: path !== null && !current,
    retry: () => setAttempt((previous) => previous + 1),
  };
}
