"use client";

import { useEffect, useState } from "react";
import { requestApi } from "./api-client";

export function useApiData<T>(path: string | null) {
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
    requestApi<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ path, attempt, data });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          path,
          attempt,
          error: error instanceof Error ? error.message : "Data gagal dimuat.",
        });
      },
    );

    return () => controller.abort();
  }, [path, attempt]);

  const current = result?.path === path && result.attempt === attempt ? result : undefined;
  return {
    data: current?.data,
    error: current?.error,
    isLoading: path !== null && !current,
    retry: () => setAttempt((previous) => previous + 1),
  };
}
