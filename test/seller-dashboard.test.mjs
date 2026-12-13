import assert from "node:assert/strict";
import { test } from "node:test";
import { canAccessPage, dashboardForSession, pageUrl, sellerSalesViews } from "../js/config/access.js";

const seller = { nombre_rol: "Vendedor", requiere_cambio_password: false };
const permission = name => ({ nombre: name });

test("seller access uses approved sales capabilities and denies administrative pages", () => {
    assert.equal(dashboardForSession(seller, []), null);
    assert.equal(dashboardForSession(seller, [permission("productos.consultar")]), pageUrl("vendedor"));
    for (const role of ["Propietario", "Administrador"]) {
        assert.equal(canAccessPage({ ...seller, nombre_rol: role }, [permission("productos.consultar")], "vendedor"), false);
    }
    assert.deepEqual(sellerSalesViews([permission("ventas.registrar")]), ["pos"]);
    assert.deepEqual(sellerSalesViews([permission("ventas.consultar_propias")]), ["history"]);
    assert.deepEqual(sellerSalesViews([permission("ventas.consultar"), permission("ventas.consultar_detalle")]), []);
    for (const page of ["usuarios", "compras", "categorias", "proveedores", "reportes", "auditoria", "configuracion"]) {
        assert.equal(canAccessPage(seller, [permission(`${page}.consultar`)], page), false);
    }
});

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
const { initSellerLogout } = await import("../js/views/vendedor.js");
const { salesViewPolicy } = await import("../js/views/ventas.js");
await new Promise(resolve => setImmediate(resolve));

test("seller sales view falls back to the permitted view, never global history", () => {
    const registration = salesViewPolicy("vendedor", [permission("ventas.registrar")]);
    const own = salesViewPolicy("vendedor", [permission("ventas.consultar_propias")]);
    assert.deepEqual(registration.allowedViews, ["pos"]);
    assert.equal(registration.defaultView, "pos");
    assert.deepEqual(own.allowedViews, ["history"]);
    assert.equal(own.defaultView, "history");
    assert.equal(own.canViewGlobal, false);
    assert.equal(own.ownHistory, true);
    assert.equal(own.canViewDetails, false);

    const ownDetails = salesViewPolicy("vendedor", [
        permission("ventas.consultar_propias"),
        permission("ventas.consultar_detalle")
    ]);
    assert.equal(ownDetails.canViewDetails, true);

    const administrator = salesViewPolicy("administrador", [
        permission("ventas.consultar")
    ]);
    assert.equal(administrator.canViewGlobal, true);
    assert.equal(administrator.canViewDetails, false);
});

test("seller logout handles success, expired sessions and backend rejection", async () => {
    for (const status of [200, 401, 403, 500]) {
        const button = { disabled: false, addEventListener(type, handler) { this[type] = handler; } };
        const message = { hidden: true, textContent: "" };
        globalThis.document.getElementById = id => id === "sellerLogout" ? button : message;
        redirects.length = 0;
        storage.set("vertigo.csrf", "synthetic-token");
        initSellerLogout();
        globalThis.fetch = async (url, options) => {
            assert.ok(url.endsWith("/api/auth/logout"));
            assert.equal(options.method, "POST");
            assert.equal(options.headers.has("X-CSRF-Token"), true);
            return new Response(JSON.stringify({ success: status === 200 }), { status });
        };
        await button.click();
        assert.equal(button.disabled, false);
        if (status === 200 || status === 401) {
            assert.ok(redirects[0].includes("/pages/login.html"));
            assert.equal(storage.has("vertigo.csrf"), false);
        } else {
            assert.deepEqual(redirects, []);
            assert.equal(message.hidden, false);
            assert.ok(message.textContent);
            assert.equal(storage.has("vertigo.csrf"), true);
        }
    }
});
