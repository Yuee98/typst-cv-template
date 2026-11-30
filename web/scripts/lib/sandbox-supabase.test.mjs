import { afterEach, describe, expect, it } from "vitest";
import { createSandboxSupabaseServer, SANDBOX_ADMIN_EMAIL, SANDBOX_DATABASE_INSTANCE_ID } from "./sandbox-supabase.mjs";

let activeServer = null;

afterEach(async () => {
  if (!activeServer) return;
  await new Promise((resolve) => activeServer.close(resolve));
  activeServer = null;
});

async function startServer() {
  const server = createSandboxSupabaseServer({ appOrigin: "http://localhost:3456" });
  activeServer = server;
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  return `http://127.0.0.1:${address.port}`;
}

describe("sandbox-supabase local dev server", () => {
  it("issues an implicit-flow auto-login redirect with a valid bearer token", async () => {
    const base = await startServer();
    const res = await fetch(`${base}/sandbox/login?to=/zh/admin`, { redirect: "manual" });
    expect(res.status).toBe(302);
    const location = res.headers.get("location");
    expect(location).toMatch(/^http:\/\/localhost:3456\/zh\/admin#access_token=/);
    const hash = new URLSearchParams(location.split("#")[1]);
    const token = hash.get("access_token");
    expect(token).toBeTruthy();

    const userRes = await fetch(`${base}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(userRes.status).toBe(200);
    const user = await userRes.json();
    expect(user.email).toBe(SANDBOX_ADMIN_EMAIL);
  });

  it("rejects protocol-relative open redirects in /sandbox/login", async () => {
    const base = await startServer();
    const res = await fetch(`${base}/sandbox/login?to=//evil.example/steal`, { redirect: "manual" });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toMatch(/^http:\/\/localhost:3456\/zh#/);
  });

  it("serves legal, CV cloud CRUD, and Admin read/write RPCs in memory", async () => {
    const base = await startServer();

    const ctx = await (await fetch(`${base}/rest/v1/rpc/app_context`, { method: "POST" })).json();
    expect(ctx.ready).toBe(true);
    expect(ctx.database_instance_id).toBe(SANDBOX_DATABASE_INSTANCE_ID);

    const legal = await (await fetch(`${base}/rest/v1/rpc/legal_current`, { method: "POST" })).json();
    expect(legal.documents.some((doc) => doc.kind === "TERMS")).toBe(true);
    expect(legal.documents.some((doc) => doc.kind === "AI_PROVIDER")).toBe(true);

    const summaries = await (await fetch(`${base}/rest/v1/cv_document_summaries`)).json();
    expect(summaries).toHaveLength(1);
    expect(summaries[0].external_id).toBe("cv_000000000001");

    const adminRead = await (
      await fetch(`${base}/rest/v1/rpc/admin_read`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ p_input: { section: "configurations", kind: "configurations" } }),
      })
    ).json();
    expect(adminRead.context.environment).toBe("LOCAL");
    expect(adminRead.data.records.length).toBeGreaterThanOrEqual(2);

    const disableReceipt = await (
      await fetch(`${base}/rest/v1/rpc/admin_ai_disable`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          p_input: {
            expected_revision: adminRead.context.control.revision,
            reason: "Sandbox disable test",
          },
        }),
      })
    ).json();
    expect(disableReceipt.operation).toBe("ai_disable");
    expect(disableReceipt.revision).toBe("2");

    const afterContext = await (await fetch(`${base}/rest/v1/rpc/admin_context`, { method: "POST" })).json();
    expect(afterContext.control.enabled).toBe(false);
    expect(afterContext.control.revision).toBe("2");
  });
});
