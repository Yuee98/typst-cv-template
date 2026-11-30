// Pure in-memory local Fake Supabase HTTP server for frontend UI/Admin/Dummy-AI
// sandbox development (`pnpm dev:sandbox`). Never used in production or hosted builds.

import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";

export const SANDBOX_DATABASE_INSTANCE_ID = "10000000-0000-4000-8000-000000000001";
export const SANDBOX_ADMIN_USER_ID = "10000000-0000-4000-8000-000000000002";
export const SANDBOX_ADMIN_EMAIL = "admin@sandbox.local";
export const SANDBOX_PUBLISHABLE_KEY = "sb_publishable_sandbox_local_only";

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function makeExternalId(prefix) {
  const bytes = randomBytes(12);
  let suffix = "";
  for (let i = 0; i < 12; i += 1) {
    suffix += CROCKFORD[bytes[i] % CROCKFORD.length];
  }
  return `${prefix}_${suffix}`;
}

function sha256Hex(value) {
  return createHash("sha256").update(value).digest("hex");
}

function makeSandboxJwt(userId) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      aud: "authenticated",
      role: "authenticated",
      email: SANDBOX_ADMIN_EMAIL,
      iat: nowSec,
      exp: nowSec + 86_400,
    }),
  ).toString("base64url");
  return `${header}.${payload}.sandbox-local-signature`;
}

function makeSandboxUser(email = SANDBOX_ADMIN_EMAIL, id = SANDBOX_ADMIN_USER_ID) {
  const timestamp = "2026-11-08T00:00:00.000Z";
  return {
    id,
    aud: "authenticated",
    role: "authenticated",
    email,
    email_confirmed_at: timestamp,
    app_metadata: { provider: "email", providers: ["email", "github"] },
    user_metadata: { full_name: "Sandbox Admin" },
    identities: [],
    created_at: timestamp,
    updated_at: timestamp,
  };
}

function makeSandboxSession(email = SANDBOX_ADMIN_EMAIL, id = SANDBOX_ADMIN_USER_ID) {
  const expiresAt = Math.floor(Date.now() / 1000) + 86_400;
  return {
    access_token: makeSandboxJwt(id),
    token_type: "bearer",
    expires_in: 86_400,
    expires_at: expiresAt,
    refresh_token: "sandbox-local-refresh-token",
    user: makeSandboxUser(email, id),
  };
}

function sampleCloudCvData() {
  return {
    schemaVersion: 7,
    typstLang: "zh",
    sectionOrder: ["profile", "skills", "experience", "education", "research", "publications", "additional"],
    header: {
      name: "周林（云端沙盒）",
      subtitle: "Senior Full-Stack Engineer | Platform Engineering | AI Products",
      email: "admin@sandbox.local",
      phone: "+86 138-0000-0000",
      selfName: "Lin Zhou",
    },
    sectionTitles: {
      profile: { title: "个人简介", isDisplay: true, pageBreakBefore: false },
      skills: { title: "技术能力", isDisplay: true, pageBreakBefore: false },
      experience: { title: "工作经历", isDisplay: true, pageBreakBefore: false },
      education: { title: "教育背景", isDisplay: true, pageBreakBefore: false },
      research: { title: "研究经历", isDisplay: true, pageBreakBefore: false },
      publications: { title: "发表成果", isDisplay: false, pageBreakBefore: false },
      additional: { title: "其他", isDisplay: false, pageBreakBefore: false },
    },
    profile: [
      { body: "全栈工程师，长期参与 B2B SaaS、AI 工作流与内部平台建设，擅长从需求拆解到稳定交付。" },
      { body: "本地沙盒预置云端简历，可用于体验云端保存、重命名、加密与 AI 润色 Diff 预览。" },
    ],
    skills: [
      { label: "前端工程", body: "TypeScript、React 19、Next.js、Tailwind CSS、Radix UI、无障碍与响应式设计" },
      { label: "后端与数据", body: "Node.js、PostgreSQL、Supabase、Zod 契约校验与可观测性建设" },
    ],
    experience: [
      {
        org: "Northstar Labs 北辰实验室",
        date: "2024 年 - 至今",
        projects: [
          {
            title: "Senior Software Engineer",
            detail: "AI Workflow Platform",
            date: "2024 年 - 至今",
            bullets: [
              { body: "负责 LLM 任务编排、人工审阅 Diff 体验与审计留痕端到端落地，提升团队交付效率 40%。" },
              { body: "建立统一 Design System 与表单状态契约，减少跨端回归问题并缩短 Code Review 周期。" },
            ],
          },
        ],
      },
    ],
    education: [
      {
        org: "Riverstone University",
        date: "2018 年 - 2020 年",
        title: "M.S. in Computer Science",
        detail: "Distributed Systems",
        bullets: [{ body: "Thesis: Scheduling interactive workloads across heterogeneous edge nodes." }],
      },
    ],
    research: [],
    publications: [],
    additional: [],
  };
}

function createInitialState() {
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

  // Align legal document IDs & digests with `web/src/lib/polish/fixtures.ts` so
  // clicking AI terms links inside `NEXT_PUBLIC_AI_POLISH_MOCK=true` opens seamlessly.
  const legalDocuments = [
    {
      document_id: "100",
      external_id: "ldoc_000000000100",
      kind: "TERMS",
      document_audit_id: "100",
      content_digest: "9".repeat(64),
      effective_date: "2026-11-08",
      zh_title: "服务条款（本地沙盒）",
      en_title: "Terms of Use (Local Sandbox)",
      zh_body: "## 服务说明\n\n这是本地沙盒环境生成的模拟服务条款，仅用于前端开发与界面调试。\n\n- 不会向任何远端服务发送数据。\n- 重启沙盒后所有内存数据自动重置。",
      en_body: "## Service Overview\n\nThese are synthetic Terms of Use served by the local development sandbox.\n\n- No data is transmitted to hosted services.\n- In-memory state resets when the sandbox stops.",
      enabled: true,
      revision: "1",
      recipient_name: null,
    },
    {
      document_id: "1",
      external_id: "ldoc_000000000001",
      kind: "AI_COMMON",
      document_audit_id: "1",
      content_digest: "1".repeat(64),
      effective_date: "2026-11-08",
      zh_title: "AI 使用说明",
      en_title: "AI processing terms",
      zh_body: "## AI 使用说明\n\n仅发送明确选择的内容。",
      en_body: "## AI processing terms\n\nOnly explicitly selected content is transmitted.",
      enabled: true,
      revision: "1",
      recipient_name: null,
    },
    {
      document_id: "11",
      external_id: "ldoc_000000000011",
      kind: "AI_PROVIDER",
      document_audit_id: "11",
      content_digest: "2".repeat(64),
      effective_date: "2026-11-08",
      zh_title: "DeepSeek 数据处理说明",
      en_title: "DeepSeek processing disclosure",
      zh_body: "## DeepSeek\n\n本次由 DeepSeek 处理所选内容。\n\n本地测试接收方披露。",
      en_body: "## DeepSeek\n\nDeepSeek processes the selected content.\n\nLocal fixture recipient disclosure.",
      enabled: true,
      revision: "1",
      recipient_name: "DeepSeek",
    },
    {
      document_id: "12",
      external_id: "ldoc_000000000012",
      kind: "AI_PROVIDER",
      document_audit_id: "12",
      content_digest: "3".repeat(64),
      effective_date: "2026-11-08",
      zh_title: "MiMo 数据处理说明",
      en_title: "MiMo processing disclosure",
      zh_body: "## MiMo\n\n本次由 MiMo 处理所选内容。\n\n本地测试接收方披露。",
      en_body: "## MiMo\n\nMiMo processes the selected content.\n\nLocal fixture recipient disclosure.",
      enabled: true,
      revision: "1",
      recipient_name: "MiMo",
    },
    {
      document_id: "13",
      external_id: "ldoc_000000000013",
      kind: "AI_PROVIDER",
      document_audit_id: "13",
      content_digest: "4".repeat(64),
      effective_date: "2026-11-08",
      zh_title: "Google AI Studio 数据处理说明",
      en_title: "Google AI Studio processing disclosure",
      zh_body: "## Google AI Studio\n\n本次由 Google AI Studio 处理所选内容。\n\n本地测试接收方披露。",
      en_body: "## Google AI Studio\n\nGoogle AI Studio processes the selected content.\n\nLocal fixture recipient disclosure.",
      enabled: true,
      revision: "1",
      recipient_name: "Google AI Studio",
    },
  ];

  const adapters = [
    { id: 1, name: "DeepSeek Responses" },
    { id: 2, name: "MiMo Responses" },
    { id: 3, name: "Gemini Interactions" },
  ];

  const configurations = [
    {
      id: "1",
      revision: "1",
      name: "deepseek-chat-sandbox",
      display_name: "DeepSeek",
      adapter_id: 1,
      endpoint_url: "https://api.deepseek.com/v1/responses",
      model_id: "deepseek-chat",
      credential_ref: "AI_PROVIDER_KEY_SANDBOX_DEEPSEEK",
      legal_document_id: "11",
      enabled: true,
      price: {
        currency: "CNY",
        input_standard_nanos_per_million: "2000000000",
        input_cache_read_nanos_per_million: "500000000",
        input_cache_write_nanos_per_million: "0",
        output_nanos_per_million: "8000000000",
      },
    },
    {
      id: "2",
      revision: "1",
      name: "mimo-polish-sandbox",
      display_name: "MiMo",
      adapter_id: 2,
      endpoint_url: "https://api.xiaomimimo.com/v1/responses",
      model_id: "mimo-v2-flash",
      credential_ref: "AI_PROVIDER_KEY_SANDBOX_MIMO",
      legal_document_id: "12",
      enabled: true,
      price: {
        currency: "USD",
        input_standard_nanos_per_million: "300000000",
        input_cache_read_nanos_per_million: "75000000",
        input_cache_write_nanos_per_million: "0",
        output_nanos_per_million: "1200000000",
      },
    },
    {
      id: "3",
      revision: "1",
      name: "gemini-flash-sandbox",
      display_name: "Google AI Studio",
      adapter_id: 3,
      endpoint_url: "https://generativelanguage.googleapis.com/v1beta/interactions",
      model_id: "gemini-2.5-flash",
      credential_ref: "AI_PROVIDER_KEY_SANDBOX_GEMINI",
      legal_document_id: "13",
      enabled: false,
      price: {
        currency: "USD",
        input_standard_nanos_per_million: "300000000",
        input_cache_read_nanos_per_million: "75000000",
        input_cache_write_nanos_per_million: "0",
        output_nanos_per_million: "2500000000",
      },
    },
  ];

  const rules = [
    {
      id: "1",
      revision: "1",
      weekday: null,
      start_minute: null,
      end_minute: null,
      enabled: true,
      members: [
        { config_id: "1", is_default: true },
        { config_id: "2", is_default: false },
      ],
    },
    {
      id: "2",
      revision: "1",
      weekday: 1,
      start_minute: 1080,
      end_minute: 1380,
      enabled: true,
      members: [
        { config_id: "2", is_default: true },
        { config_id: "1", is_default: false },
      ],
    },
  ];

  const control = {
    revision: "1",
    enabled: true,
    audience: "ALL",
    user_daily_limit: "20",
    global_daily_limit: "2000",
    user_minute_limit: "5",
  };

  const accounts = [
    {
      auth_user_id: SANDBOX_ADMIN_USER_ID,
      email: SANDBOX_ADMIN_EMAIL,
      deleted_at: null,
      banned_until: null,
      time_created: "2026-11-01T08:00:00.000Z",
    },
    {
      auth_user_id: "10000000-0000-4000-8000-000000000003",
      email: "alice@sandbox.local",
      deleted_at: null,
      banned_until: null,
      time_created: "2026-11-05T10:30:00.000Z",
    },
    {
      auth_user_id: "10000000-0000-4000-8000-000000000004",
      email: "bob@sandbox.local",
      deleted_at: null,
      banned_until: null,
      time_created: "2026-11-08T14:20:00.000Z",
    },
  ];

  const members = [
    {
      id: "1",
      revision: "1",
      auth_user_id: SANDBOX_ADMIN_USER_ID,
      email: SANDBOX_ADMIN_EMAIL,
      time_created: "2026-11-01T08:00:00.000Z",
      time_revoked: null,
    },
  ];

  const allowedUsers = [
    {
      auth_user_id: SANDBOX_ADMIN_USER_ID,
      email: SANDBOX_ADMIN_EMAIL,
      allowed: true,
      revision: "1",
      time_created: "2026-11-01T08:00:00.000Z",
    },
    {
      auth_user_id: "10000000-0000-4000-8000-000000000003",
      email: "alice@sandbox.local",
      allowed: true,
      revision: "1",
      time_created: "2026-11-06T09:00:00.000Z",
    },
  ];

  const usageAnalytics = {
    day_basis: "UTC_RESERVE_DAY",
    quota_day_basis: "UTC_PROVIDER_ADMISSION_DAY",
    global_quota: [
      { day: today, admitted_count: 14 },
      { day: yesterday, admitted_count: 37 },
    ],
    configurations: [
      {
        day: today,
        config_name: "deepseek-chat-sandbox",
        config_display_name: "DeepSeek",
        currency: "CNY",
        settled_count: 10,
        succeeded_count: 10,
        failed_count: 0,
        canceled_count: 0,
        released_count: 0,
        attempt_count: 10,
        input_tokens: 18420,
        output_tokens: 6150,
        incomplete_usage_count: 0,
        incomplete_cost_count: 0,
        known_estimated_cost_nanos: "86040000",
      },
      {
        day: today,
        config_name: "mimo-polish-sandbox",
        config_display_name: "MiMo",
        currency: "USD",
        settled_count: 4,
        succeeded_count: 3,
        failed_count: 1,
        canceled_count: 0,
        released_count: 0,
        attempt_count: 5,
        input_tokens: 7200,
        output_tokens: 2100,
        incomplete_usage_count: 0,
        incomplete_cost_count: 0,
        known_estimated_cost_nanos: "4680000",
      },
      {
        day: yesterday,
        config_name: "deepseek-chat-sandbox",
        config_display_name: "DeepSeek",
        currency: "CNY",
        settled_count: 37,
        succeeded_count: 36,
        failed_count: 1,
        canceled_count: 0,
        released_count: 0,
        attempt_count: 38,
        input_tokens: 68200,
        output_tokens: 21400,
        incomplete_usage_count: 0,
        incomplete_cost_count: 0,
        known_estimated_cost_nanos: "307600000",
      },
    ],
  };

  const usageRequests = [
    {
      id: "101",
      external_id: "req_SANDBOX00101",
      state: "FINALIZED",
      outcome: "SUCCEEDED",
      time_reserved: nowIso,
      time_finalized: nowIso,
      time_canceled: null,
      charged: true,
      reserve_day: today,
      provider_admission_day: today,
      snapshot: {
        config_name: "deepseek-chat-sandbox",
        config_display_name: "DeepSeek",
        endpoint_url: "https://api.deepseek.com/v1/responses",
        model_id: "deepseek-chat",
        currency: "CNY",
        input_standard_nanos_per_million: "2000000000",
        input_cache_read_nanos_per_million: "500000000",
        input_cache_write_nanos_per_million: "0",
        output_nanos_per_million: "8000000000",
      },
      attempts: [
        {
          attempt_no: 1,
          state: "SUCCEEDED",
          time_started: nowIso,
          transmitted: true,
          input_total: 1840,
          output: 615,
          known_estimated_cost_nanos: "8600000",
          cost_incomplete: false,
        },
      ],
    },
    {
      id: "102",
      external_id: "req_SANDBOX00102",
      state: "FINALIZED",
      outcome: "FAILED_UPSTREAM",
      time_reserved: nowIso,
      time_finalized: nowIso,
      time_canceled: null,
      charged: false,
      reserve_day: today,
      provider_admission_day: today,
      snapshot: {
        config_name: "mimo-polish-sandbox",
        config_display_name: "MiMo",
        endpoint_url: "https://api.xiaomimimo.com/v1/responses",
        model_id: "mimo-v2-flash",
        currency: "USD",
        input_standard_nanos_per_million: "300000000",
        input_cache_read_nanos_per_million: "75000000",
        input_cache_write_nanos_per_million: "0",
        output_nanos_per_million: "1200000000",
      },
      attempts: [
        {
          attempt_no: 1,
          state: "FAILED",
          time_started: nowIso,
          transmitted: true,
          input_total: 920,
          output: 0,
          known_estimated_cost_nanos: "276000",
          cost_incomplete: true,
        },
      ],
    },
  ];

  const audits = {
    configurations: [
      {
        audit_id: "501",
        config_id: "1",
        action: "CREATE",
        operation_id: "1",
        time_changed: "2026-11-08T08:00:00.000Z",
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: "Initialize sandbox DeepSeek configuration",
        name: "deepseek-chat-sandbox",
        display_name: "DeepSeek",
        enabled: true,
        adapter_id: 1,
        endpoint_url: "https://api.deepseek.com/v1/responses",
        model_id: "deepseek-chat",
        credential_ref: "AI_PROVIDER_KEY_SANDBOX_DEEPSEEK",
      },
    ],
    prices: [
      {
        audit_id: "502",
        config_id: "1",
        action: "CREATE",
        operation_id: "1",
        time_changed: "2026-11-08T08:00:00.000Z",
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: "Initial sandbox token pricing",
        currency: "CNY",
        input_standard_nanos_per_million: "2000000000",
        input_cache_read_nanos_per_million: "500000000",
        input_cache_write_nanos_per_million: "0",
        output_nanos_per_million: "8000000000",
      },
    ],
    rules: [
      {
        audit_id: "503",
        rule_id: "1",
        action: "CREATE",
        operation_id: "2",
        time_changed: "2026-11-08T08:05:00.000Z",
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: "Seed default fallback rule",
        weekday: null,
        start_minute: null,
        end_minute: null,
        enabled: true,
      },
    ],
    rule_members: [
      {
        audit_id: "504",
        rule_id: "1",
        config_id: "1",
        is_default: true,
        action: "CREATE",
        operation_id: "2",
        time_changed: "2026-11-08T08:05:00.000Z",
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: "Attach DeepSeek as default",
      },
    ],
    runtime_control: [
      {
        audit_id: "505",
        action: "UPDATE",
        operation_id: "3",
        time_changed: "2026-11-08T08:10:00.000Z",
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: "Enable local sandbox AI controls",
        enabled: true,
        audience: "ALL",
        user_daily_limit: "20",
        global_daily_limit: "2000",
        user_minute_limit: "5",
      },
    ],
    allowed_users: [
      {
        audit_id: "506",
        auth_user_id: SANDBOX_ADMIN_USER_ID,
        action: "GRANT",
        operation_id: "4",
        time_changed: "2026-11-08T08:12:00.000Z",
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: "Allow sandbox admin account",
      },
    ],
    documents: [
      {
        audit_id: "507",
        document_id: "11",
        action: "CREATE",
        operation_id: "5",
        time_changed: "2026-11-08T08:00:00.000Z",
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: "Seed DeepSeek disclosure",
        recipient_name: "DeepSeek",
        zh_title: legalDocuments[2].zh_title,
        en_title: legalDocuments[2].en_title,
        zh_body: legalDocuments[2].zh_body,
        en_body: legalDocuments[2].en_body,
        enabled: true,
      },
    ],
    acceptances: [
      {
        audit_id: "508",
        document_id: "100",
        action: "ACCEPT",
        operation_id: "6",
        owner_auth_user_id: SANDBOX_ADMIN_USER_ID,
        time_accepted: "2026-11-08T08:15:00.000Z",
        time_changed: "2026-11-08T08:15:00.000Z",
      },
    ],
    members: [
      {
        audit_id: "509",
        auth_user_id: SANDBOX_ADMIN_USER_ID,
        action: "GRANT",
        operation_id: "7",
        time_changed: "2026-11-01T08:00:00.000Z",
        actor_kind: "SYSTEM",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: "Bootstrap local sandbox administrator",
      },
    ],
  };

  const cvDocuments = new Map([
    [
      "cv_000000000001",
      {
        external_id: "cv_000000000001",
        title: "周林 · 云端示例",
        storage_mode: "PLAIN",
        document_schema_version: 7,
        revision: "1",
        time_created: "2026-11-08T08:00:00.000Z",
        time_updated: nowIso,
        data: sampleCloudCvData(),
        encrypted_payload: null,
      },
    ],
  ]);

  const acceptedTerms = new Set(["100"]);
  let nextOperationId = 100;
  let nextAuditId = 600;
  let nextEntityId = 20;

  return {
    legalDocuments,
    adapters,
    configurations,
    rules,
    control,
    accounts,
    members,
    allowedUsers,
    usageAnalytics,
    usageRequests,
    audits,
    cvDocuments,
    acceptedTerms,
    nextOp: () => String(++nextOperationId),
    nextAudit: () => String(++nextAuditId),
    nextId: () => String(++nextEntityId),
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function corsHeaders(req) {
  const origin = req.headers.origin ?? "*";
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers":
      "authorization,apikey,content-type,x-client-info,prefer,accept-profile,content-profile,x-supabase-api-version",
    "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    vary: "Origin",
  };
}

function sendJson(req, res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    ...corsHeaders(req),
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(body);
}

function sendPostgrestError(req, res, status, message, code = "P0001", details = null) {
  sendJson(req, res, status, { message, code, details, hint: null });
}

function adminContextOf(state) {
  return {
    ready: true,
    contract_code: "cv_app_db_2",
    database_instance_id: SANDBOX_DATABASE_INSTANCE_ID,
    environment: "LOCAL",
    member_id: "1",
    control: { ...state.control },
    capabilities: {
      cv_schema_version: 7,
      encrypted_envelope_version: 1,
    },
  };
}

function summaryOf(row) {
  return {
    external_id: row.external_id,
    title: row.title,
    storage_mode: row.storage_mode,
    document_schema_version: row.document_schema_version,
    revision: row.revision,
    time_created: row.time_created,
    time_updated: row.time_updated,
  };
}

function isSafeRedirectOrigin(target) {
  try {
    const parsed = new URL(target);
    return parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname);
  } catch {
    return false;
  }
}

export function createSandboxSupabaseServer({ appOrigin = "http://localhost:3000" } = {}) {
  const state = createInitialState();

  function buildAuthRedirect(targetUrl) {
    const session = makeSandboxSession();
    const hash = new URLSearchParams({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_in: String(session.expires_in),
      token_type: "bearer",
      type: "magiclink",
    }).toString();
    return `${targetUrl}#${hash}`;
  }

  function handleAdminRead(input) {
    const context = adminContextOf(state);
    const { section, kind, id, entity_id: entityId } = input;

    if (section === "controls") {
      return { context, data: null };
    }

    if (section === "configurations") {
      if (kind === "adapters") {
        return { context, data: { records: state.adapters, next_cursor: null } };
      }
      if (kind === "legal_documents") {
        const docs = state.legalDocuments.filter((doc) => doc.kind === "AI_PROVIDER");
        return { context, data: { records: docs, next_cursor: null } };
      }
      if (id) {
        const found = state.configurations.find((item) => item.id === id);
        return found ? { context, data: found } : null;
      }
      return { context, data: { records: state.configurations, next_cursor: null } };
    }

    if (section === "disclosures") {
      const docs = state.legalDocuments.filter((doc) => doc.kind === "AI_PROVIDER");
      if (id) {
        const found = docs.find((doc) => doc.document_id === id);
        return found ? { context, data: found } : null;
      }
      return { context, data: { records: docs, next_cursor: null } };
    }

    if (section === "rules") {
      if (id) {
        const found = state.rules.find((rule) => rule.id === id);
        return found ? { context, data: found } : null;
      }
      return { context, data: { records: state.rules, next_cursor: null } };
    }

    if (section === "usage") {
      if (kind === "analytics") {
        return { context, data: state.usageAnalytics };
      }
      if (id) {
        const found = state.usageRequests.find((entry) => entry.id === id);
        if (!found) return null;
        const { snapshot, attempts, ...request } = found;
        return { context, data: { request, snapshot, attempts } };
      }
      return {
        context,
        data: {
          records: state.usageRequests.map((entry) => {
            const copy = { ...entry };
            delete copy.snapshot;
            delete copy.attempts;
            return copy;
          }),
          next_cursor: null,
        },
      };
    }

    if (section === "users") {
      if (kind === "members") {
        if (id) {
          const found = state.members.find((member) => member.id === id);
          return found ? { context, data: found } : null;
        }
        return { context, data: { records: state.members, next_cursor: null } };
      }
      if (kind === "allowed_users") {
        return { context, data: { records: state.allowedUsers, next_cursor: null } };
      }
      return { context, data: { records: state.accounts, next_cursor: null } };
    }

    if (section === "audit") {
      const list = state.audits[kind] ?? [];
      if (id) {
        const found = list.find((item) => item.audit_id === id);
        return found ? { context, data: found } : null;
      }
      const filtered = entityId
        ? list.filter((item) =>
            String(item.config_id ?? item.rule_id ?? item.document_id ?? item.id ?? "") === String(entityId),
          )
        : list;
      return { context, data: { records: filtered, next_cursor: null } };
    }

    return null;
  }

  function handleAdminMutation(rpcName, input) {
    const nowIso = new Date().toISOString();
    const operation = rpcName.slice("admin_".length);
    const makeReceipt = (entityKind, entityId, revision) => ({
      operation_id: state.nextOp(),
      operation,
      entity_kind: entityKind,
      entity_id: String(entityId),
      revision: String(revision),
      time_committed: nowIso,
    });

    if (rpcName === "admin_ai_update") {
      if (input.expected_revision !== state.control.revision) return { error: "CONFLICT" };
      const nextRev = String(BigInt(state.control.revision) + 1n);
      Object.assign(state.control, {
        revision: nextRev,
        enabled: Boolean(input.enabled),
        audience: input.audience,
        user_daily_limit: String(input.user_daily_limit),
        global_daily_limit: String(input.global_daily_limit),
        user_minute_limit: String(input.user_minute_limit),
      });
      state.audits.runtime_control.unshift({
        audit_id: state.nextAudit(),
        action: "UPDATE",
        operation_id: state.nextOp(),
        time_changed: nowIso,
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: input.reason ?? "Update runtime controls",
        ...state.control,
      });
      return { data: makeReceipt("runtime_control", "1", nextRev) };
    }

    if (rpcName === "admin_ai_disable") {
      if (input.expected_revision !== state.control.revision) return { error: "CONFLICT" };
      const nextRev = String(BigInt(state.control.revision) + 1n);
      state.control.enabled = false;
      state.control.revision = nextRev;
      state.audits.runtime_control.unshift({
        audit_id: state.nextAudit(),
        action: "DISABLE",
        operation_id: state.nextOp(),
        time_changed: nowIso,
        actor_kind: "ADMIN",
        actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
        reason: input.reason ?? "Emergency disable AI",
        ...state.control,
      });
      return { data: makeReceipt("runtime_control", "1", nextRev) };
    }

    if (rpcName === "admin_configuration_save") {
      if (input.id) {
        const existing = state.configurations.find((item) => item.id === input.id);
        if (!existing) return { error: "NOT_FOUND" };
        if (existing.revision !== input.expected_revision) return { error: "CONFLICT" };
        const nextRev = String(BigInt(existing.revision) + 1n);
        Object.assign(existing, {
          revision: nextRev,
          name: input.name,
          display_name: input.display_name,
          adapter_id: input.adapter_id,
          endpoint_url: input.endpoint_url,
          model_id: input.model_id,
          credential_ref: input.credential_ref,
          legal_document_id: input.legal_document_id,
          enabled: input.enabled,
          price: input.price,
        });
        state.audits.configurations.unshift({
          audit_id: state.nextAudit(),
          config_id: existing.id,
          action: "UPDATE",
          operation_id: state.nextOp(),
          time_changed: nowIso,
          actor_kind: "ADMIN",
          actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
          reason: input.reason,
          name: existing.name,
          display_name: existing.display_name,
          enabled: existing.enabled,
          adapter_id: existing.adapter_id,
          endpoint_url: existing.endpoint_url,
          model_id: existing.model_id,
          credential_ref: existing.credential_ref,
        });
        return { data: makeReceipt("configuration", existing.id, nextRev) };
      }
      const id = state.nextId();
      const created = {
        id,
        revision: "1",
        name: input.name,
        display_name: input.display_name,
        adapter_id: input.adapter_id,
        endpoint_url: input.endpoint_url,
        model_id: input.model_id,
        credential_ref: input.credential_ref,
        legal_document_id: input.legal_document_id,
        enabled: input.enabled,
        price: input.price,
      };
      state.configurations.push(created);
      return { data: makeReceipt("configuration", id, "1") };
    }

    if (rpcName === "admin_legal_document_save") {
      const digest = sha256Hex(`${input.zh_title}\n${input.en_title}\n${input.zh_body}\n${input.en_body}`);
      if (input.id) {
        const existing = state.legalDocuments.find((doc) => doc.document_id === input.id);
        if (!existing) return { error: "NOT_FOUND" };
        if (existing.revision !== input.expected_revision) return { error: "CONFLICT" };
        const nextRev = String(BigInt(existing.revision) + 1n);
        const nextAudit = state.nextAudit();
        Object.assign(existing, {
          revision: nextRev,
          document_audit_id: nextAudit,
          content_digest: digest,
          recipient_name: input.recipient_name,
          zh_title: input.zh_title,
          en_title: input.en_title,
          zh_body: input.zh_body,
          en_body: input.en_body,
          effective_date: input.effective_date,
          enabled: input.enabled,
        });
        state.audits.documents.unshift({
          audit_id: nextAudit,
          document_id: existing.document_id,
          action: "UPDATE",
          operation_id: state.nextOp(),
          time_changed: nowIso,
          actor_kind: "ADMIN",
          actor_auth_user_id: SANDBOX_ADMIN_USER_ID,
          reason: input.reason,
          recipient_name: existing.recipient_name,
          zh_title: existing.zh_title,
          en_title: existing.en_title,
          zh_body: existing.zh_body,
          en_body: existing.en_body,
          enabled: existing.enabled,
        });
        return { data: makeReceipt("legal_document", existing.document_id, nextRev) };
      }
      const id = state.nextId();
      const auditId = state.nextAudit();
      const created = {
        document_id: id,
        external_id: makeExternalId("ldoc"),
        kind: "AI_PROVIDER",
        document_audit_id: auditId,
        content_digest: digest,
        effective_date: input.effective_date,
        zh_title: input.zh_title,
        en_title: input.en_title,
        zh_body: input.zh_body,
        en_body: input.en_body,
        enabled: input.enabled,
        revision: "1",
        recipient_name: input.recipient_name,
      };
      state.legalDocuments.push(created);
      return { data: makeReceipt("legal_document", id, "1") };
    }

    if (rpcName === "admin_rule_save") {
      if (input.id) {
        const existing = state.rules.find((rule) => rule.id === input.id);
        if (!existing) return { error: "NOT_FOUND" };
        if (existing.revision !== input.expected_revision) return { error: "CONFLICT" };
        const nextRev = String(BigInt(existing.revision) + 1n);
        Object.assign(existing, {
          revision: nextRev,
          weekday: input.weekday,
          start_minute: input.start_minute,
          end_minute: input.end_minute,
          enabled: input.enabled,
          members: input.members,
        });
        return { data: makeReceipt("rule", existing.id, nextRev) };
      }
      const id = state.nextId();
      state.rules.push({
        id,
        revision: "1",
        weekday: input.weekday,
        start_minute: input.start_minute,
        end_minute: input.end_minute,
        enabled: input.enabled,
        members: input.members,
      });
      return { data: makeReceipt("rule", id, "1") };
    }

    if (rpcName === "admin_allowed_user_set") {
      const idx = state.allowedUsers.findIndex((u) => u.auth_user_id === input.auth_user_id);
      const account = state.accounts.find((u) => u.auth_user_id === input.auth_user_id);
      if (input.allowed) {
        const entry = {
          auth_user_id: input.auth_user_id,
          email: account?.email ?? `${input.auth_user_id.slice(0, 8)}@sandbox.local`,
          allowed: true,
          revision: "2",
          time_created: nowIso,
        };
        if (idx >= 0) state.allowedUsers[idx] = entry;
        else state.allowedUsers.push(entry);
      } else if (idx >= 0) {
        state.allowedUsers.splice(idx, 1);
      }
      return { data: makeReceipt("allowed_user", "1", "2") };
    }

    if (rpcName === "admin_member_grant") {
      const id = state.nextId();
      const account = state.accounts.find((u) => u.auth_user_id === input.auth_user_id);
      state.members.push({
        id,
        revision: "1",
        auth_user_id: input.auth_user_id,
        email: account?.email ?? `${input.auth_user_id.slice(0, 8)}@sandbox.local`,
        time_created: nowIso,
        time_revoked: null,
      });
      return { data: makeReceipt("admin_member", id, "1") };
    }

    if (rpcName === "admin_member_revoke") {
      const existing = state.members.find((m) => m.id === input.id);
      if (!existing) return { error: "NOT_FOUND" };
      const nextRev = String(BigInt(existing.revision ?? "1") + 1n);
      existing.revision = nextRev;
      existing.time_revoked = nowIso;
      return { data: makeReceipt("admin_member", existing.id, nextRev) };
    }

    return { error: "INVALID_REQUEST" };
  }

  return createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        res.writeHead(204, corsHeaders(req));
        res.end();
        return;
      }

      const url = new URL(req.url ?? "/", "http://127.0.0.1:54321");
      const { pathname } = url;

      // 1-click auto-login helper: redirects straight to Next.js with implicit session hash.
      if (req.method === "GET" && pathname === "/sandbox/login") {
        const rawTo = url.searchParams.get("to") || "/zh";
        const safePath = rawTo.startsWith("/") && !rawTo.startsWith("//") ? rawTo : "/zh";
        res.writeHead(302, {
          location: buildAuthRedirect(`${appOrigin}${safePath}`),
          "cache-control": "no-store",
        });
        res.end();
        return;
      }

      // Simulated OAuth redirect ("Continue with GitHub" in AuthModal / AdminAuthPanel).
      if (req.method === "GET" && pathname === "/auth/v1/authorize") {
        const redirectTo = url.searchParams.get("redirect_to") ?? `${appOrigin}/zh`;
        const destination = isSafeRedirectOrigin(redirectTo) ? redirectTo : `${appOrigin}/zh`;
        res.writeHead(302, {
          location: buildAuthRedirect(destination),
          "cache-control": "no-store",
        });
        res.end();
        return;
      }

      if (req.method === "POST" && (pathname === "/auth/v1/token" || pathname === "/auth/v1/signup")) {
        const body = await readJsonBody(req);
        const email = typeof body.email === "string" && body.email.trim() ? body.email.trim() : SANDBOX_ADMIN_EMAIL;
        sendJson(req, res, 200, makeSandboxSession(email));
        return;
      }

      if (req.method === "POST" && pathname === "/auth/v1/logout") {
        res.writeHead(204, corsHeaders(req));
        res.end();
        return;
      }

      if (req.method === "GET" && pathname === "/auth/v1/user") {
        const authHeader = req.headers.authorization ?? "";
        if (!/^Bearer\s+\S+/i.test(authHeader)) {
          sendJson(req, res, 401, { error: "unauthorized", error_description: "Missing bearer token" });
          return;
        }
        sendJson(req, res, 200, makeSandboxUser());
        return;
      }

      if (req.method === "POST" && pathname === "/rest/v1/rpc/app_context") {
        sendJson(req, res, 200, {
          ready: true,
          contract_code: "cv_app_db_2",
          database_instance_id: SANDBOX_DATABASE_INSTANCE_ID,
          environment: "LOCAL",
          capabilities: { cv_schema_version: 7, encrypted_envelope_version: 1 },
        });
        return;
      }

      if (req.method === "POST" && pathname === "/rest/v1/rpc/legal_current") {
        sendJson(req, res, 200, { documents: state.legalDocuments });
        return;
      }

      if (req.method === "POST" && pathname === "/rest/v1/rpc/legal_document_read") {
        const body = await readJsonBody(req);
        const target = body.p_input ?? {};
        const doc = state.legalDocuments.find(
          (item) =>
            item.external_id === target.external_id &&
            item.document_audit_id === target.document_audit_id &&
            item.content_digest === target.content_digest,
        );
        if (!doc) {
          sendPostgrestError(req, res, 404, "NOT_FOUND");
          return;
        }
        sendJson(req, res, 200, doc);
        return;
      }

      if (req.method === "GET" && pathname === "/rest/v1/legal_my_acceptances") {
        const terms = state.legalDocuments.find((doc) => doc.kind === "TERMS");
        const accepted = terms && state.acceptedTerms.has(terms.document_id);
        const row = accepted
          ? {
              document_id: terms.document_id,
              document_audit_id: terms.document_audit_id,
              content_digest: terms.content_digest,
            }
          : null;
        const wantsObject = String(req.headers.accept ?? "").includes("vnd.pgrst.object+json");
        sendJson(req, res, 200, wantsObject ? row : row ? [row] : []);
        return;
      }

      if (req.method === "POST" && pathname === "/rest/v1/rpc/legal_accept_document") {
        const body = await readJsonBody(req);
        const docId = String(body.p_input?.document_id ?? "100");
        state.acceptedTerms.add(docId);
        sendJson(req, res, 200, { accepted: true, acceptance_audit_id: state.nextAudit() });
        return;
      }

      if (req.method === "POST" && pathname === "/rest/v1/rpc/legal_accept_ai") {
        sendJson(req, res, 200, {
          accepted: true,
          common_acceptance_audit_id: state.nextAudit(),
          provider_acceptance_audit_id: state.nextAudit(),
        });
        return;
      }

      if (req.method === "GET" && pathname === "/rest/v1/cv_document_summaries") {
        const list = [...state.cvDocuments.values()]
          .sort((a, b) => b.time_updated.localeCompare(a.time_updated))
          .map(summaryOf);
        sendJson(req, res, 200, list);
        return;
      }

      if (req.method === "GET" && pathname === "/rest/v1/cv_document_contents") {
        const filter = url.searchParams.get("external_id") ?? "";
        const id = filter.startsWith("eq.") ? filter.slice(3) : filter;
        const row = state.cvDocuments.get(id) ?? null;
        const wantsObject = String(req.headers.accept ?? "").includes("vnd.pgrst.object+json");
        sendJson(req, res, 200, wantsObject ? row : row ? [row] : []);
        return;
      }

      if (req.method === "POST" && pathname.startsWith("/rest/v1/rpc/cv_document_")) {
        const rpcName = pathname.slice("/rest/v1/rpc/".length);
        const body = await readJsonBody(req);
        const input = body.p_input ?? {};
        const nowIso = new Date().toISOString();

        if (rpcName === "cv_document_create") {
          const externalId = makeExternalId("cv");
          const row = {
            external_id: externalId,
            title: String(input.title ?? "Untitled CV"),
            storage_mode: input.storage_mode === "ENCRYPTED" ? "ENCRYPTED" : "PLAIN",
            document_schema_version: 7,
            revision: "1",
            time_created: nowIso,
            time_updated: nowIso,
            data: input.data ?? null,
            encrypted_payload: input.encrypted_payload ?? null,
          };
          state.cvDocuments.set(externalId, row);
          sendJson(req, res, 200, row);
          return;
        }

        const existing = state.cvDocuments.get(String(input.external_id ?? ""));
        if (!existing) {
          sendPostgrestError(req, res, 404, "NOT_FOUND");
          return;
        }
        if (input.expected_revision && existing.revision !== String(input.expected_revision)) {
          sendPostgrestError(req, res, 409, "CONFLICT", "40001");
          return;
        }

        if (rpcName === "cv_document_delete") {
          state.cvDocuments.delete(existing.external_id);
          sendJson(req, res, 200, null);
          return;
        }

        existing.revision = String(BigInt(existing.revision) + 1n);
        existing.time_updated = nowIso;

        if (rpcName === "cv_document_rename") {
          existing.title = String(input.title ?? existing.title);
        } else if (rpcName === "cv_document_update") {
          existing.storage_mode = input.storage_mode === "ENCRYPTED" ? "ENCRYPTED" : "PLAIN";
          if (existing.storage_mode === "ENCRYPTED") {
            existing.encrypted_payload = input.encrypted_payload ?? existing.encrypted_payload;
            existing.data = null;
          } else {
            existing.data = input.data ?? existing.data;
            existing.encrypted_payload = null;
          }
        } else if (rpcName === "cv_document_convert") {
          existing.storage_mode = "ENCRYPTED";
          existing.encrypted_payload = input.encrypted_payload ?? null;
          existing.data = null;
        }
        sendJson(req, res, 200, existing);
        return;
      }

      if (req.method === "POST" && pathname === "/rest/v1/rpc/admin_context") {
        sendJson(req, res, 200, adminContextOf(state));
        return;
      }

      if (req.method === "POST" && pathname === "/rest/v1/rpc/admin_read") {
        const body = await readJsonBody(req);
        const result = handleAdminRead(body.p_input ?? {});
        if (!result) {
          sendPostgrestError(req, res, 404, "NOT_FOUND");
          return;
        }
        sendJson(req, res, 200, result);
        return;
      }

      if (req.method === "POST" && pathname.startsWith("/rest/v1/rpc/admin_")) {
        const rpcName = pathname.slice("/rest/v1/rpc/".length);
        const body = await readJsonBody(req);
        const result = handleAdminMutation(rpcName, body.p_input ?? {});
        if (result.error) {
          const status = result.error === "CONFLICT" ? 409 : result.error === "NOT_FOUND" ? 404 : 400;
          sendPostgrestError(req, res, status, result.error);
          return;
        }
        sendJson(req, res, 200, result.data);
        return;
      }

      sendPostgrestError(req, res, 404, `Sandbox endpoint not implemented: ${req.method} ${pathname}`);
    } catch (error) {
      sendPostgrestError(req, res, 500, error instanceof Error ? error.message : "Sandbox internal error");
    }
  });
}
