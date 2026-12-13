const { afterEach, test } = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/study");
const pocketbaseStore = require("../api/pocketbase-store");

const originalEnvironment = {
  POCKETBASE_URL: process.env.POCKETBASE_URL,
  VITE_POCKETBASE_URL: process.env.VITE_POCKETBASE_URL,
  POCKETBASE_ADMIN_EMAIL: process.env.POCKETBASE_ADMIN_EMAIL,
  POCKETBASE_ADMIN_PASSWORD: process.env.POCKETBASE_ADMIN_PASSWORD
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
  assert.deepEqual(response.body, { enabled: false, healthy: false });
});

test("PocketBase status endpoint only exposes enabled state when configured", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  global.fetch = async (url, options) => {
    assert.equal(url, "https://pocketbase.example.invalid/api/health");
    assert.equal(options.method, "GET");
    return { ok: true, status: 200 };
  };

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, { enabled: true, healthy: true });
  assert.equal(JSON.stringify(response.body).includes(process.env.POCKETBASE_ADMIN_PASSWORD), false);
});

test("PocketBase status safely disables the bridge when health check fails", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  global.fetch = async () => { throw new Error("network unavailable"); };

  const response = await postAction("pocketbase-status");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, { enabled: false, healthy: false });
});

test("PocketBase server client accepts VITE_POCKETBASE_URL when POCKETBASE_URL is unset", async () => {
  delete process.env.POCKETBASE_URL;
  process.env.VITE_POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";

  assert.equal(pocketbaseStore.getPocketBaseUrl(), "https://pocketbase.example.invalid");
});
