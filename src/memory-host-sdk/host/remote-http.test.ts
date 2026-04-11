import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const fetchWithSsrFGuardMock = vi.hoisted(() => vi.fn());

vi.mock("../../infra/net/fetch-guard.js", () => ({
  fetchWithSsrFGuard: fetchWithSsrFGuardMock,
  withTrustedEnvProxyGuardedFetchMode: (params: Record<string, unknown>) => ({
    ...params,
    mode: "trusted_env_proxy",
  }),
}));

let withRemoteHttpResponse: typeof import("./remote-http.js").withRemoteHttpResponse;

describe("withRemoteHttpResponse", () => {
  beforeAll(async () => {
    ({ withRemoteHttpResponse } = await import("./remote-http.js"));
  });

  beforeEach(() => {
    fetchWithSsrFGuardMock.mockReset();
  });

  it("uses trusted env proxy mode for memory remote requests", async () => {
    const release = vi.fn(async () => {});
    fetchWithSsrFGuardMock.mockResolvedValueOnce({
      response: new Response(JSON.stringify({ ok: true }), { status: 200 }),
      release,
    });

    const result = await withRemoteHttpResponse({
      url: "https://memory.example/v1/embeddings",
      ssrfPolicy: { allowedHostnames: ["memory.example"] },
      onResponse: async (response) => await response.json(),
    });

    expect(result).toEqual({ ok: true });
    expect(fetchWithSsrFGuardMock).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "https://memory.example/v1/embeddings",
        policy: { allowedHostnames: ["memory.example"] },
        auditContext: "memory-remote",
        mode: "trusted_env_proxy",
      }),
    );
    expect(release).toHaveBeenCalledTimes(1);
  });
});
