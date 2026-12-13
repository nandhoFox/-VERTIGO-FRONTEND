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

const auth = await import("../js/services/authService.js");
const { getApiOrigin } = await import("../js/config/api.js");

function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), { status });
}

test("login obtains pre-auth CSRF, sends credentials and retains only CSRF for later requests", async () => {
    auth.clearSessionCsrf();
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url, options });
        if (url.endsWith("/csrf")) return jsonResponse({ success: true, csrfToken: "preauth" });
        return jsonResponse({ success: true, csrfToken: "authenticated-csrf" });
    };

    await auth.login("synthetic-user", "synthetic-password");
    assert.deepEqual(calls.map(call => new URL(call.url).pathname), ["/api/auth/csrf", "/api/auth/login"]);
    assert.equal(calls[1].options.headers.get("X-CSRF-Token"), "preauth");
    assert.equal(calls[1].options.credentials, "include");
    assert.deepEqual(JSON.parse(calls[1].options.body), {
        usuario: "synthetic-user", password: "synthetic-password"
    });
    assert.deepEqual([...values.entries()], [["vertigo.csrf", "authenticated-csrf"]]);
    auth.clearSessionCsrf();
});

test("session, permissions, password change and logout use backend contracts", async () => {
    auth.clearSessionCsrf();
    values.set("vertigo.csrf", "saved-csrf");
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url, options });
        if (url.endsWith("/session")) {
            return jsonResponse({ success: true, user: { id_rol: 42, requiere_cambio_password: false } });
        }
        if (url.endsWith("/permissions")) return jsonResponse({ success: true, permissions: [] });
        return jsonResponse({ success: true });
    };

    assert.equal((await auth.getSession()).id_rol, 42);
    assert.deepEqual(await auth.getPermissions(), []);
    await auth.changePassword("old synthetic", "new synthetic password");
    await auth.logout(true);
    assert.equal(calls[2].options.headers.get("X-CSRF-Token"), "saved-csrf");
    assert.deepEqual(JSON.parse(calls[2].options.body), {
        currentPassword: "old synthetic", newPassword: "new synthetic password"
    });
    assert.equal(new URL(calls[3].url).pathname, "/api/auth/logout-all");
    assert.equal(calls[3].options.headers.get("X-CSRF-Token"), "saved-csrf");
    assert.equal(values.has("vertigo.csrf"), false);
});

test("expired sessions clear the CSRF token and do not appear successful", async () => {
    auth.clearSessionCsrf();
    values.set("vertigo.csrf", "saved-csrf");
    globalThis.fetch = async () => jsonResponse({ success: false }, 401);
    await assert.rejects(auth.logout(), error => error.status === 401);
    assert.equal(values.has("vertigo.csrf"), false);
});

test("a forbidden permissions read does not incorrectly report a CSRF failure", async () => {
    globalThis.fetch = async () => jsonResponse({ success: false }, 403);
    await assert.rejects(auth.getPermissions(), error => {
        assert.equal(error.status, 403);
        assert.match(error.message, /rechazada/);
        assert.doesNotMatch(error.message, /CSRF/);
        return true;
    });
});

test("successful logout signals other tabs, but a rejected logout does not", async () => {
    const signals = [];
    globalThis.window = { localStorage: {
        setItem(key, value) { signals.push([key, value]); },
        removeItem(key) { signals.push([key, null]); }
    } };
    try {
        values.set("vertigo.csrf", "synthetic-token");
        globalThis.fetch = async () => jsonResponse({ success: false }, 403);
        await assert.rejects(auth.logout(), error => error.status === 403);
        assert.deepEqual(signals, []);
        globalThis.fetch = async () => jsonResponse({ success: true });
        await auth.logout();
        assert.deepEqual(signals, [["vertigo.logout", "logout"], ["vertigo.logout", null]]);
    } finally {
        delete globalThis.window;
        auth.clearSessionCsrf();
    }
});

test("same-host CSRF cookie takes precedence over a stale token saved by another tab", async () => {
    auth.clearSessionCsrf();
    values.set("vertigo.csrf", "stale-csrf");
    document.cookie = "vertigo_csrf_dev=current-csrf";
    let sentToken;
    globalThis.fetch = async (_url, options) => {
        sentToken = options.headers.get("X-CSRF-Token");
        return jsonResponse({ success: true });
    };
    try {
        await auth.logout();
        assert.equal(sentToken, "current-csrf");
    } finally {
        document.cookie = "";
        auth.clearSessionCsrf();
    }
});

test("production authentication uses the approved HTTPS origin and includes credentials", async () => {
    const previousLocation = globalThis.location;
    const calls = [];
    try {
        globalThis.location = { protocol: "https:", hostname: "nandhofox.github.io" };
        globalThis.fetch = async (url, options) => {
            calls.push({ url, options });
            return jsonResponse({
                success: true,
                csrfToken: url.endsWith("/csrf") ? "preauth" : "authenticated-csrf"
            });
        };
        assert.equal(getApiOrigin(), "https://vertigo-backend.onrender.com");
        await auth.login("synthetic-user", "synthetic-password");
        assert.deepEqual(calls.map(call => call.url), [
            "https://vertigo-backend.onrender.com/api/auth/csrf",
            "https://vertigo-backend.onrender.com/api/auth/login"
        ]);
        assert.ok(calls.every(call => call.options.credentials === "include"));
    } finally {
        auth.clearSessionCsrf();
        globalThis.location = previousLocation;
    }
});
