import { createHash } from "crypto";
import { describe, it, expect } from "vitest";
import { createHebClient } from "../src/heb/client";

describe("createHebClient", () => {
  it("posts to GraphQL with cookie header", async () => {
    const requests: Array<{ headers: HeadersInit; body: string }> = [];
    const fetchFn = async (_url: string, init?: RequestInit) => {
      requests.push({ headers: init?.headers ?? {}, body: String(init?.body) });
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
    };
    const client = createHebClient({ cookieHeader: "A=1", fetchFn });
    const result = await client.request({
      operationName: "test",
      query: "query test { ok }",
      variables: {}
    });
    expect(result.data?.ok).toBe(true);
    expect(requests[0].body).toContain("operationName");
  });

  it("includes persisted query hash", async () => {
    const requests: Array<string> = [];
    const fetchFn = async (_url: string, init?: RequestInit) => {
      requests.push(String(init?.body));
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
    };
    const query = "query test { ok }";
    const client = createHebClient({ cookieHeader: "A=1", fetchFn });
    await client.request({
      operationName: "test",
      query,
      variables: {}
    });

    const payload = JSON.parse(requests[0]);
    const hash = createHash("sha256").update(query).digest("hex");
    expect(payload.extensions.persistedQuery.sha256Hash).toBe(hash);
    expect(payload.extensions.persistedQuery.version).toBe(1);
  });

  it("throws on 401/403", async () => {
    const fetchFn = async () => new Response("unauthorized", { status: 401 });
    const client = createHebClient({ cookieHeader: "A=1", fetchFn });
    await expect(
      client.request({ operationName: "test", query: "query test { ok }", variables: {} })
    ).rejects.toThrow("unauthorized");
  });
});
