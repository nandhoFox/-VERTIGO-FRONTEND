import assert from "node:assert/strict";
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

const { initAdminLogout } = await import("../js/views/administrador.js");
const { isValidInitialPassword, userActionPolicy } = await import("../js/views/usuarios.js");
const { salesViewPolicy } = await import("../js/views/ventas.js");
await new Promise(resolve => setImmediate(resolve));

function setupLogout() {
    const button = {
        disabled: false,
        addEventListener(type, handler) { this[type] = handler; }
    };
    const message = { hidden: true, textContent: "" };
    globalThis.document.getElementById = id => id === "adminLogout" ? button : message;
    redirects.length = 0;
    storage.set("vertigo.csrf", "synthetic-token");
    initAdminLogout();
    return { button, message };
}

test("administrator logout sends the protected request and clears session state", async () => {
    const { button, message } = setupLogout();
    globalThis.fetch = async (url, options) => {
        assert.ok(url.endsWith("/api/auth/logout"));
        assert.equal(options.method, "POST");
        assert.equal(options.credentials, "include");
        assert.equal(options.headers.has("X-CSRF-Token"), true);
        return new Response(JSON.stringify({ success: true }), { status: 200 });
    };
    await button.click();
    assert.ok(redirects[0].endsWith("/pages/login.html"));
    assert.equal(storage.has("vertigo.csrf"), false);
    assert.equal(message.hidden, true);
});

test("administrator logout keeps the session on 403 or 500 and redirects on 401", async () => {
    for (const status of [403, 500, 401]) {
        const { button, message } = setupLogout();
        globalThis.fetch = async () => new Response(JSON.stringify({ success: false }), { status });
        await button.click();
        assert.equal(button.disabled, false);
        if (status === 401) {
            assert.ok(redirects[0].endsWith("/pages/login.html?reason=session"));
            assert.equal(storage.has("vertigo.csrf"), false);
        } else {
            assert.deepEqual(redirects, []);
            assert.equal(message.hidden, false);
            assert.ok(message.textContent);
            assert.equal(storage.has("vertigo.csrf"), true);
        }
    }
});

test("user actions require both the allowed role hierarchy and effective permissions", () => {
    const permissions = [
        "usuarios.consultar", "usuarios.actualizar", "usuarios.cambiar_estado",
        "usuarios.restablecer_password", "auditoria.consultar"
    ].map(nombre => ({ nombre }));
    assert.deepEqual(userActionPolicy("administrador", permissions, "Vendedor"), {
        edit: true, status: true, reset: false, history: true
    });
    for (const target of ["Propietario", "Administrador"]) {
        assert.deepEqual(userActionPolicy("administrador", permissions, target), {
            edit: false, status: false, reset: false, history: false
        });
    }
    assert.deepEqual(userActionPolicy("propietario", permissions, "Administrador"), {
        edit: true, status: true, reset: true, history: true
    });
    assert.deepEqual(userActionPolicy("vendedor", permissions, "Vendedor"), {
        edit: false, status: false, reset: false, history: false
    });
    assert.deepEqual(userActionPolicy("propietario", [], "Vendedor"), {
        edit: false, status: false, reset: false, history: false
    });
});

test("initial password validation counts Unicode characters and enforces both bounds", () => {
    assert.equal(isValidInitialPassword("a".repeat(11)), false);
    assert.equal(isValidInitialPassword("🔐".repeat(12)), true);
    assert.equal(isValidInitialPassword("a".repeat(128)), true);
    assert.equal(isValidInitialPassword("a".repeat(129)), false);
});

test("administrator sales only present history and distinguish global from own permissions", () => {
    const global = salesViewPolicy("administrador", [{ nombre: "ventas.consultar" }]);
    const own = salesViewPolicy("administrador", [null, { nombre: "ventas.consultar_propias" }]);
    const extra = salesViewPolicy("administrador", [
        { nombre: "ventas.consultar" }, { nombre: "ventas.registrar" }, { nombre: "ventas.consultar_detalle" }
    ]);
    assert.equal(global.canViewGlobal, true);
    assert.equal(global.ownHistory, false);
    assert.equal(own.canViewGlobal, false);
    assert.equal(own.ownHistory, true);
    for (const policy of [global, own, extra]) {
        assert.deepEqual(policy.allowedViews, ["history"]);
        assert.equal(policy.defaultView, "history");
    }
    assert.deepEqual(salesViewPolicy("propietario", []).allowedViews, []);
    assert.deepEqual(salesViewPolicy("vendedor", []).allowedViews, []);
});

test("owner sales views respect partial permissions and do not expose pending reports", () => {
    const own = salesViewPolicy("propietario", [{ nombre: "ventas.consultar_propias" }]);
    assert.equal(own.canViewGlobal, false);
    assert.equal(own.ownHistory, true);
    assert.deepEqual(own.allowedViews, ["history"]);
    const global = salesViewPolicy("propietario", [
        { nombre: "ventas.consultar" }, { nombre: "ventas.registrar" }
    ]);
    assert.equal(global.canViewGlobal, true);
    assert.deepEqual(global.allowedViews, ["pos", "history"]);
});
