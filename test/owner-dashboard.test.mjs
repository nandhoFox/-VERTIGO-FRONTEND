import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const storage = new Map();
globalThis.sessionStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
};
const redirects = [];
globalThis.location = {
    protocol: "http:",
    hostname: "127.0.0.1",
    replace: url => redirects.push(url)
};
globalThis.document = { cookie: "" };
globalThis.fetch = async () => new Response(JSON.stringify({ success: false }), { status: 401 });

const { initOwnerControls } = await import("../js/views/propietario.js");
await new Promise(resolve => setImmediate(resolve));

function setup() {
    const elements = Object.fromEntries([
        "dashboardTime", "dashboardDate", "dashboardLogout", "dashboardSessionError"
    ].map(id => [id, {
        textContent: "",
        hidden: false,
        disabled: false,
        addEventListener(type, handler) { this[type] = handler; }
    }]));
    globalThis.document.getElementById = id => elements[id];
    redirects.length = 0;
    storage.set("vertigo.csrf", "synthetic-token");
    const originalInterval = globalThis.setInterval;
    let updateClock;
    globalThis.setInterval = (callback, delay) => {
        assert.equal(delay, 60000);
        updateClock = callback;
    };
    try {
        initOwnerControls();
    } finally {
        globalThis.setInterval = originalInterval;
    }
    return { elements, updateClock };
}

test("owner dashboard updates its clock and closes the authenticated session", async () => {
    const { elements, updateClock } = setup();
    assert.ok(elements.dashboardTime.textContent);
    assert.ok(elements.dashboardDate.textContent);
    elements.dashboardTime.textContent = "";
    updateClock();
    assert.ok(elements.dashboardTime.textContent);

    globalThis.fetch = async (url, options) => {
        assert.ok(url.endsWith("/api/auth/logout"));
        assert.equal(options.method, "POST");
        assert.equal(options.credentials, "include");
        assert.equal(options.headers.has("X-CSRF-Token"), true);
        return new Response(JSON.stringify({ success: true }), { status: 200 });
    };
    await elements.dashboardLogout.click();
    assert.equal(storage.has("vertigo.csrf"), false);
    assert.ok(redirects[0].endsWith("/pages/login.html"));
    assert.equal(elements.dashboardSessionError.hidden, true);
});

test("owner dashboard reports logout failures and handles expired sessions", async () => {
    for (const status of [403, 500, 401]) {
        const { elements } = setup();
        globalThis.fetch = async () => new Response(JSON.stringify({ success: false }), { status });
        await elements.dashboardLogout.click();
        assert.equal(elements.dashboardLogout.disabled, false);
        if (status !== 401) {
            assert.deepEqual(redirects, []);
            assert.equal(elements.dashboardSessionError.hidden, false);
            assert.ok(elements.dashboardSessionError.textContent);
            assert.equal(storage.has("vertigo.csrf"), true);
        } else {
            assert.ok(redirects[0].endsWith("/pages/login.html?reason=session"));
            assert.equal(storage.has("vertigo.csrf"), false);
        }
    }
});

test("unintegrated sale registration and periods are not actionable", async () => {
    const html = await readFile(new URL("../pages/dashboards/index-propietario.html", import.meta.url), "utf8");
    const sale = html.match(/<a\b([^>]*)>(?:(?!<\/a>)[\s\S])*?<strong>Nueva venta<\/strong>/);
    const period = html.match(/<select\b([^>]*\bid="salesPeriod"[^>]*)>/);
    assert.ok(sale);
    assert.match(sale[1], /\baria-disabled="true"/);
    assert.doesNotMatch(sale[1], /\bhref=/);
    assert.ok(period);
    assert.match(period[1], /\bdisabled\b/);
});
