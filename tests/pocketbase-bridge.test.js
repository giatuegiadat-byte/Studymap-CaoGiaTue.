const { afterEach, test } = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/study");
const pocketbaseStore = require("../api/pocketbase-store");

const originalEnvironment = {
  POCKETBASE_URL: process.env.POCKETBASE_URL,
  VITE_POCKETBASE_URL: process.env.VITE_POCKETBASE_URL,
  POCKETBASE_ADMIN_EMAIL: process.env.POCKETBASE_ADMIN_EMAIL,
  POCKETBASE_ADMIN_PASSWORD: process.env.POCKETBASE_ADMIN_PASSWORD,
  POCKETBASE_PRIMARY_READY: process.env.POCKETBASE_PRIMARY_READY
};
const originalFetch = global.fetch;

afterEach(() => {
  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  global.fetch = originalFetch;
});

async function postAction(action) {
  const response = {
    statusCode: 0,
    body: null,
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
  await handler({
    method: "POST",
    headers: {
      origin: "http://localhost",
      host: "localhost",
      "content-type": "application/json"
    },
    body: { action }
  }, response);
  return response;
}

test("PocketBase status endpoint reports disabled without server credentials", async () => {
  delete process.env.POCKETBASE_URL;
  delete process.env.POCKETBASE_ADMIN_EMAIL;
  delete process.env.POCKETBASE_ADMIN_PASSWORD;

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    enabled: false,
    healthy: false,
    primaryReady: false,
    storeReady: false,
    storeStage: null,
    storeStatus: 0
  });
});

test("PocketBase status reports primary-ready when healthy and configured", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  delete process.env.POCKETBASE_PRIMARY_READY;
  global.fetch = async (url, options) => {
    const requestUrl = String(url);
    if (requestUrl.endsWith("/api/health")) {
      assert.equal(options.method, "GET");
      return new Response(JSON.stringify({ code: 200 }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    if (requestUrl.endsWith("/api/collections/_superusers/auth-with-password")) {
      return new Response(JSON.stringify({
        token: "test-token",
        record: { id: "superuser", collectionName: "_superusers", collectionId: "_superusers" }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (requestUrl.endsWith("/api/collections/study_documents")) {
      return new Response(JSON.stringify({
        id: "study-documents",
        name: "study_documents",
        fields: ["path", "data", "version", "updated_at"].map((name) => ({ name }))
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    assert.equal(requestUrl, "https://pocketbase.example.invalid/api/studymap/store");
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "application/json");
    const body = JSON.parse(options.body);
    if (body.operation === "read") {
      return new Response(JSON.stringify(body.path === "studyMapHealthChecks/probe"
        ? { exists: false, version: 0, data: null }
        : { exists: true, version: 1, data: { probe: "pocketbase-write" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    assert.equal(body.operation, "commit");
    assert.equal(body.reads.length, 0);
    assert.equal(body.writes.length, 1);
    assert.equal(body.writes[0].type, "set");
    assert.equal(body.writes[0].path, "studyMapHealthChecks/writeProbe");
    assert.equal(body.writes[0].merge, false);
    return new Response(JSON.stringify({ committed: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  };

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    enabled: true,
    healthy: true,
    primaryReady: true,
    storeReady: true,
    storeStage: null,
    storeStatus: 0
  });
  assert.equal(JSON.stringify(response.body).includes(process.env.POCKETBASE_ADMIN_PASSWORD), false);
});

test("PocketBase status disables writes when the store read works but its commit fails", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  global.fetch = async (url, options) => {
    const requestUrl = String(url);
    if (requestUrl.endsWith("/api/health")) return { ok: true, status: 200 };
    if (requestUrl.endsWith("/api/collections/_superusers/auth-with-password")) {
      return new Response(JSON.stringify({
        token: "test-token",
        record: { id: "superuser", collectionName: "_superusers", collectionId: "_superusers" }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (requestUrl.endsWith("/api/collections/study_documents")) {
      return new Response(JSON.stringify({
        id: "study-documents",
        name: "study_documents",
        fields: ["path", "data", "version", "updated_at"].map((name) => ({ name }))
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    const body = JSON.parse(options.body);
    if (body.operation === "read") {
      return new Response(JSON.stringify({ exists: false, version: 0, data: null }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({ error: "write denied", details: "permission denied" }), {
      status: 403,
      headers: { "Content-Type": "application/json" }
    });
  };

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    enabled: false,
    healthy: true,
    primaryReady: false,
    storeReady: false,
    storeStage: "write",
    storeStatus: 403,
    storeDiagnostic: "permission denied"
  });
});

test("PocketBase remains primary-ready when the legacy readiness flag is set", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  process.env.POCKETBASE_PRIMARY_READY = "true";
  global.fetch = async (url, options) => {
    const requestUrl = String(url);
    if (requestUrl.endsWith("/api/health")) return { ok: true, status: 200 };
    if (requestUrl.endsWith("/api/collections/_superusers/auth-with-password")) {
      return new Response(JSON.stringify({
        token: "test-token",
        record: { id: "superuser", collectionName: "_superusers", collectionId: "_superusers" }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (requestUrl.endsWith("/api/collections/study_documents")) {
      return new Response(JSON.stringify({
        id: "study-documents",
        name: "study_documents",
        fields: ["path", "data", "version", "updated_at"].map((name) => ({ name }))
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    const body = JSON.parse(options.body);
    return new Response(JSON.stringify(body.operation === "read"
      ? body.path === "studyMapHealthChecks/probe"
        ? { exists: false, version: 0, data: null }
        : { exists: true, version: 1, data: { probe: "pocketbase-write" } }
      : { committed: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
  };

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    enabled: true,
    healthy: true,
    primaryReady: true,
    storeReady: true,
    storeStage: null,
    storeStatus: 0
  });
});

test("PocketBase status is not ready when the document store hook is missing", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  global.fetch = async (url) => {
    const requestUrl = String(url);
    if (requestUrl.endsWith("/api/health")) return { ok: true, status: 200 };
    if (requestUrl.endsWith("/api/collections/_superusers/auth-with-password")) {
      return new Response(JSON.stringify({
        token: "test-token",
        record: { id: "superuser", collectionName: "_superusers", collectionId: "_superusers" }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (requestUrl.endsWith("/api/collections/study_documents")) {
      return new Response(JSON.stringify({
        id: "study-documents",
        name: "study_documents",
        fields: ["path", "data", "version", "updated_at"].map((name) => ({ name }))
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ message: "The requested resource wasn't found." }), {
      status: 404,
      headers: { "Content-Type": "application/json" }
    });
  };

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    enabled: false,
    healthy: true,
    primaryReady: false,
    storeReady: false,
    storeStage: "route",
    storeStatus: 404
  });
});

test("PocketBase status safely disables the bridge when health check fails", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  global.fetch = async () => { throw new Error("network unavailable"); };

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    enabled: false,
    healthy: false,
    primaryReady: false,
    storeReady: false,
    storeStage: "health",
    storeStatus: 0
  });
});

test("PocketBase status identifies a route failure stage", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  global.fetch = async (url) => {
    const requestUrl = String(url);
    if (requestUrl.endsWith("/api/health")) return { ok: true, status: 200 };
    if (requestUrl.endsWith("/api/collections/_superusers/auth-with-password")) {
      return new Response(JSON.stringify({
        token: "test-token",
        record: { id: "superuser", collectionName: "_superusers", collectionId: "_superusers" }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (requestUrl.endsWith("/api/collections/study_documents")) {
      return new Response(JSON.stringify({
        id: "study-documents",
        name: "study_documents",
        fields: ["path", "data", "version", "updated_at"].map((name) => ({ name }))
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({
      message: "StudyMap PocketBase store request failed.",
      details: "collection missing field"
    }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  };

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    enabled: false,
    healthy: true,
    primaryReady: false,
    storeReady: false,
    storeStage: "route",
    storeStatus: 400
  });
});

test("PocketBase server client uses its default URL when POCKETBASE_URL is unset", async () => {
  delete process.env.POCKETBASE_URL;
  delete process.env.VITE_POCKETBASE_URL;

  assert.equal(pocketbaseStore.getPocketBaseUrl(), "https://222.255.180.168.sslip.io");
});
