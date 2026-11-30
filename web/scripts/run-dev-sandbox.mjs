// Local UI & Admin sandbox launcher (`pnpm dev:sandbox`).
//
// Starts an in-memory local Fake Supabase HTTP server on 127.0.0.1:54321 and
// runs `next dev` with frontend Dummy AI (`NEXT_PUBLIC_AI_POLISH_MOCK=true`)
// and local Admin enabled (`ADMIN_ENVIRONMENT=local`). Zero changes to `src/`
// production code and zero outbound LLM calls.

import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isolateProviderEnvironment } from "./lib/isolated-env.mjs";
import {
  SANDBOX_ADMIN_EMAIL,
  SANDBOX_PUBLISHABLE_KEY,
  createSandboxSupabaseServer,
} from "./lib/sandbox-supabase.mjs";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const supabaseHost = "127.0.0.1";
const supabasePort = 54321;

function parseNextPort(args) {
  for (let i = 0; i < args.length; i += 1) {
    if ((args[i] === "-p" || args[i] === "--port") && args[i + 1]) {
      return args[i + 1];
    }
    if (args[i].startsWith("--port=")) {
      return args[i].slice("--port=".length);
    }
  }
  return process.env.PORT || "3000";
}

const rawArgs = process.argv.slice(2);
const extraNextArgs = rawArgs[0] === "--" ? rawArgs.slice(1) : rawArgs;
const appPort = parseNextPort(extraNextArgs);
const appOrigin = `http://localhost:${appPort}`;

const sandboxServer = createSandboxSupabaseServer({ appOrigin });

try {
  await new Promise((resolve, reject) => {
    sandboxServer.once("error", reject);
    sandboxServer.listen(supabasePort, supabaseHost, () => {
      sandboxServer.off("error", reject);
      resolve();
    });
  });
} catch (error) {
  if (error && error.code === "EADDRINUSE") {
    console.error(
      `Cannot start local sandbox: port ${supabasePort} on ${supabaseHost} is already in use.\n` +
        `If real local Supabase is running, stop it with "pnpm supabase:stop" first (Admin local mode requires port 54321).`,
    );
  } else {
    console.error("Failed to start sandbox Supabase server:", error);
  }
  process.exit(1);
}

const env = {
  ...isolateProviderEnvironment(process.env, join(webRoot, ".env.local")),
  STATIC_EXPORT: "false",
  VERCEL: "",
  VERCEL_ENV: "",
  ADMIN_ENVIRONMENT: "local",
  AI_POLISH_ENABLED: "false",
  NEXT_PUBLIC_AI_POLISH_ENABLED: "true",
  NEXT_PUBLIC_AI_POLISH_MOCK: "true",
  NEXT_PUBLIC_SUPABASE_URL: `http://${supabaseHost}:${supabasePort}`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: SANDBOX_PUBLISHABLE_KEY,
  SUPABASE_SERVICE_ROLE_KEY: "",
  AI_USER_ID_HMAC_SECRET: "",
  // Synthetic placeholder refs so Admin configuration edits pass validation locally;
  // server-side AI is disabled so these are never transmitted anywhere.
  AI_PROVIDER_KEY_SANDBOX_DEEPSEEK: "sandbox-dummy-never-transmitted",
  AI_PROVIDER_KEY_SANDBOX_MIMO: "sandbox-dummy-never-transmitted",
  AI_PROVIDER_KEY_SANDBOX_GEMINI: "sandbox-dummy-never-transmitted",
};

console.log("");
console.log("=================================================================");
console.log("  Typst CV Maker · Local Dev Sandbox (Auto-Login + Admin + Dummy AI)");
console.log("=================================================================");
console.log(`  Editor (一键模拟登录):  http://${supabaseHost}:${supabasePort}/sandbox/login?to=/zh`);
console.log(`  Admin  (一键进入后台):  http://${supabaseHost}:${supabasePort}/sandbox/login?to=/zh/admin`);
console.log(`  Terms  (条款页预览):    ${appOrigin}/zh/terms`);
console.log(`  Sandbox Account:       ${SANDBOX_ADMIN_EMAIL} (任意密码或点 GitHub 也可直登)`);
console.log("  Dummy AI Tips:         自定义指令含 SLOW 看骨架屏，含 FAIL_UPSTREAM 看错误态");
console.log("=================================================================");
console.log("");

const nextLauncher = join(webRoot, "scripts", "run-next-mode.mjs");
const nextChild = spawn(process.execPath, [nextLauncher, "dev", "server", ...extraNextArgs], {
  cwd: webRoot,
  env,
  stdio: "inherit",
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  sandboxServer.close();
  nextChild.kill(signal);
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

nextChild.once("error", (error) => {
  console.error(error);
  sandboxServer.close();
  process.exit(1);
});

nextChild.once("exit", (code, signal) => {
  sandboxServer.close();
  if (signal && !shuttingDown) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(shuttingDown ? 0 : (code ?? 1));
});
