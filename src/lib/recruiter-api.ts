import { requestApi } from "./api-client";

async function requestMock<T>(path: string, init?: RequestInit): Promise<T> {
  // Import di dalam kondisi ini tidak ikut ke build produksi.
  if (process.env.NODE_ENV === "development") {
    const { handleMockRequest } = await import("./mock/recruiter-api");
    const data = await handleMockRequest(path, init);
    init?.signal?.throwIfAborted();
    return data as T;
  }

  return requestApi<T>(path, init);
}

export function getRecruiterApi(demo: boolean): typeof requestApi {
  return demo ? requestMock : requestApi;
}
