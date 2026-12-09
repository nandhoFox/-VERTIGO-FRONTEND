import assert from "node:assert/strict";
import { test } from "node:test";

globalThis.location = { protocol: "http:", hostname: "127.0.0.1" };
globalThis.document = { cookie: "" };
const values = new Map();
globalThis.sessionStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
};

const { apiFetch, clearSessionCsrf, rememberCsrfToken } = await import("../js/services/apiClient.js");

test("shared transport preserves the endpoint response without assuming an auth JSON shape", async () => {
    let request;
    globalThis.fetch = async (url, options) => {
        request = { url, options };
        return new Response(JSON.stringify({ status: "ok", database: "connected" }), { status: 200 });
    };

    const response = await apiFetch("/api/health/ready");
    assert.deepEqual(await response.json(), { status: "ok", database: "connected" });
    assert.equal(request.url, "http://127.0.0.1:3000/api/health/ready");
    assert.equal(request.options.credentials, "include");
    assert.equal(request.options.cache, "no-store");
    assert.equal(request.options.redirect, "error");
    assert.equal(request.options.headers.has("X-CSRF-Token"), false);
});

test("authenticated writes send the session CSRF and clear it on unauthorized response", async () => {
    clearSessionCsrf();
    rememberCsrfToken("synthetic-session-csrf");
    let sent;
    globalThis.fetch = async (_url, options) => {
        sent = options.headers.get("X-CSRF-Token");
        return new Response(null, { status: 401 });
    };

    const response = await apiFetch("/api/auth/logout", { method: "POST" });
    assert.equal(response.status, 401);
    assert.equal(response.ok, false);
    assert.equal(sent, "synthetic-session-csrf");
    assert.equal(values.has("vertigo.csrf"), false);
    await assert.rejects(apiFetch("/api/auth/logout", { method: "POST" }), /token CSRF/);
});

test("invalid or cross-origin paths and caller-supplied CSRF headers never reach fetch", async () => {
    let calls = 0;
    globalThis.fetch = async () => { calls += 1; };
    await assert.rejects(apiFetch("https://example.invalid/api/auth/session"), TypeError);
    await assert.rejects(apiFetch("/api/../outside"), TypeError);
    await assert.rejects(apiFetch("/api/\\example.invalid"), TypeError);
    await assert.rejects(apiFetch("/api/auth/session", { headers: { "x-csrf-token": "forbidden" } }), TypeError);
    assert.equal(calls, 0);
});
