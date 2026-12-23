import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/safe-fetch", () => ({
  fetchPage: async () => ({ url: "https://acme.example/", html: "<title>Acme | Ships things</title><meta name=description content='Acme ships things.'><p>From $9 a month</p>" }),
}));

const categories = [{ slug: "ai", name: "AI tools" }, { slug: "finance", name: "Finance" }];
const listing = {
  name: "Acme", tagline: "Ships things", description: "Acme ships things for people who need things shipped.",
  pricingModel: "SUBSCRIPTION", startingPrice: 9, platforms: ["Web"], categories: ["finance"], useCases: ["Shipping"], audiences: [], alternatives: [],
};
let reply: { status: number; stop: string; text: string };
let sent: Record<string, unknown> = {};

const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (d) => (body += d));
  req.on("end", () => {
    sent = JSON.parse(body);
    res.writeHead(reply.status, { "content-type": "application/json" });
    res.end(JSON.stringify(reply.status === 200
      ? { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: reply.stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "text", text: reply.text }] }
      : { type: "error", error: { type: "api_error", message: "nope" } }));
  });
});

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.stubEnv("ANTHROPIC_MODEL", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
beforeEach(() => vi.stubEnv("ANTHROPIC_API_KEY", "test-key"));
afterAll(() => void server.close());

const run = async () => (await import("@/lib/autofill")).draftFromUrl("https://acme.example/", categories);

it("maps the model's structured answer onto the form", async () => {
  reply = { status: 200, stop: "end_turn", text: JSON.stringify(listing) };
  const { draft, usedAi } = await run();
  expect(usedAi).toBe(true);
  expect(draft).toMatchObject({ pricingModel: "SUBSCRIPTION", startingPrice: 9, categories: ["finance"], useCases: ["Shipping"] });
  expect(sent.model).toBe("claude-opus-5-6");
  expect(sent.output_config).toMatchObject({ effort: "low", format: { type: "json_schema" } });
});

it.each([
  ["an API error", { status: 500, stop: "", text: "" }],
  ["a refusal", { status: 200, stop: "refusal", text: "" }],
  ["cut-off JSON", { status: 200, stop: "max_tokens", text: '{"name":"Ac' }],
])("falls back to page metadata after %s", async (_, next) => {
  reply = next;
  const { draft, usedAi } = await run();
  expect(usedAi).toBe(false);
  expect(draft).toMatchObject({ name: "Acme", tagline: "Ships things", description: "Acme ships things." });
});

it("never calls the API without a key", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  sent = {};
  expect((await run()).usedAi).toBe(false);
  expect(sent).toEqual({});
});
