import assert from "node:assert/strict";
import { test } from "node:test";
import { pageUrl } from "../js/config/access.js";

test("a protected page hides before back-forward cache restoration and revalidates", async () => {
    const listeners = new Map();
    globalThis.window = {
        addEventListener(type, handler) { listeners.set(type, handler); }
    };
    const sidebar = {
        querySelector(selector) { return selector === ".nav" ? { querySelectorAll: () => [] } : null; },
        contains: () => false
    };
    globalThis.document = {
        cookie: "",
        readyState: "complete",
        body: { hidden: true },
        querySelector(selector) { return selector === ".sidebar" ? sidebar : null; },
        querySelectorAll() { return []; }
    };
    globalThis.sessionStorage = { getItem() { return null; }, removeItem() {} };
    let reloads = 0;
    const redirects = [];
    globalThis.location = {
        href: pageUrl("vendedor"),
        protocol: "http:",
        hostname: "127.0.0.1",
        reload() { reloads += 1; },
        replace(url) { redirects.push(url); }
    };
    globalThis.fetch = async url => new Response(JSON.stringify(url.endsWith("/session")
        ? { success: true, user: { nombre_rol: "Vendedor", requiere_cambio_password: false } }
        : { success: true, permissions: [{ nombre: "productos.consultar" }] }), { status: 200 });

    const { initProtectedPage } = await import("../js/components/sessionGuard.js?restore-test");
    initProtectedPage(() => {});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(document.body.hidden, false);
    assert.equal(typeof listeners.get("pagehide"), "function");
    assert.equal(typeof listeners.get("pageshow"), "function");
    listeners.get("pagehide")({ persisted: false });
    assert.equal(document.body.hidden, false);
    listeners.get("pagehide")({ persisted: true });
    assert.equal(document.body.hidden, true);
    listeners.get("pageshow")({ persisted: true });
    assert.equal(reloads, 1);
    listeners.get("storage")({ key: "unrelated", newValue: "logout" });
    assert.deepEqual(redirects, []);
    document.body.hidden = false;
    listeners.get("storage")({ key: "vertigo.logout", newValue: "logout" });
    assert.equal(document.body.hidden, true);
    assert.match(redirects[0], /login\.html\?reason=session$/);
});
