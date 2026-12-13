import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
    canAccessPage,
    dashboardForSession,
    pageIdForUrl,
    pageUrl,
    pages,
    roleForSession
} from "../js/config/access.js";
import { initNavigation } from "../js/components/navigation.js";

const user = { id_rol: 17, nombre_rol: "Vendedor", nombre: "Cuenta", apellido: "Sintética", requiere_cambio_password: false };
const permissions = [{ nombre: "synthetic.dashboard" }, { nombre: "synthetic.sales" }];
const syntheticPolicy = {
    pagePermissions: new Map([
        ["ventas", ["synthetic.sales"]],
        ["productos", ["synthetic.products"]]
    ])
};

test("all configured page destinations exist and ignore URL role parameters", async () => {
    for (const id of Object.keys(pages)) {
        await access(fileURLToPath(pageUrl(id)));
        assert.equal(pageIdForUrl(`${pageUrl(id)}?role=propietario`), id);
    }
    assert.equal(pageIdForUrl("https://other.invalid/pages/sales/index-ventas.html"), null);
});

test("pageIdForUrl resolves the Owner dashboard", () => {
    assert.equal(pageIdForUrl(pageUrl("propietario")), "propietario");
});

test("pageIdForUrl resolves the Administrator dashboard", () => {
    assert.equal(pageIdForUrl(pageUrl("administrador")), "administrador");
});

test("pageIdForUrl resolves the Seller dashboard", () => {
    assert.equal(pageIdForUrl(pageUrl("vendedor")), "vendedor");
});

test("pageIdForUrl resolves an existing module", () => {
    assert.equal(pageIdForUrl(pageUrl("ventas")), "ventas");
});

test("pageIdForUrl returns null for an unknown module", () => {
    assert.equal(pageIdForUrl("/pages/nonexistent/index.html"), null);
});

test("pageIdForUrl returns null for an external origin", () => {
    assert.equal(pageIdForUrl("https://other.invalid/pages/dashboards/index-propietario.html"), null);
});

test("pageIdForUrl does not throw a ReferenceError for known routes", () => {
    assert.doesNotThrow(() => pageIdForUrl(pageUrl("propietario")));
});

test("unapproved mappings deny dashboards and modules despite supplied permissions", () => {
    const unknownUser = { ...user, nombre_rol: "Synthetic role" };
    assert.equal(roleForSession(unknownUser), null);
    assert.equal(dashboardForSession(unknownUser, permissions), null);
    assert.equal(canAccessPage(unknownUser, permissions, "ventas"), false);
});

test("simulated mappings require both the real role and effective page permissions", () => {
    assert.equal(roleForSession(user, syntheticPolicy), "vendedor");
    assert.equal(dashboardForSession(user, permissions, syntheticPolicy), pageUrl("vendedor"));
    assert.equal(canAccessPage(user, permissions, "ventas", syntheticPolicy), true);
    assert.equal(canAccessPage(user, permissions, "productos", syntheticPolicy), false);
    assert.equal(canAccessPage(user, permissions, "propietario", syntheticPolicy), false);
    assert.equal(canAccessPage(user, [], "ventas", syntheticPolicy), false);
    assert.equal(canAccessPage({ ...user, requiere_cambio_password: true }, permissions, "ventas", syntheticPolicy), false);
    assert.equal(canAccessPage({ nombre_rol: "Unknown" }, permissions, "ventas", syntheticPolicy), false);
});

test("dashboards follow each role and its approved synthetic permission mapping", () => {
    const policy = { pagePermissions: new Map() };
    for (const [backendRole, role] of [
        ["Propietario", "propietario"], ["Administrador", "administrador"], ["Vendedor", "vendedor"]
    ]) {
        const account = { nombre_rol: backendRole, requiere_cambio_password: false };
        assert.equal(dashboardForSession(account, [{ nombre: "synthetic.permission" }], policy), pageUrl(role));
        assert.equal(dashboardForSession(account, [], policy), null);
    }
});

test("a synthetic owner with 31 permissions must still satisfy the configured dashboard permission", () => {
    const account = { nombre_rol: "Propietario", requiere_cambio_password: false };
    const permissions = Array.from({ length: 31 }, (_, index) => ({ nombre: `synthetic.${index}` }));
    assert.equal(dashboardForSession(account, permissions), pageUrl("propietario"));
    assert.equal(dashboardForSession(account, []), null);
    assert.equal(dashboardForSession(account, [{ id_permiso: 1 }]), null);
});

test("verified permission names control modules without extending role menus", () => {
    const owner = { nombre_rol: "Propietario", requiere_cambio_password: false };
    const seller = { nombre_rol: "Vendedor", requiere_cambio_password: false };
    assert.equal(canAccessPage(owner, [{ nombre: "usuarios.consultar" }], "usuarios"), true);
    assert.equal(canAccessPage(seller, [{ nombre: "usuarios.consultar" }], "usuarios"), false);
    assert.equal(canAccessPage(seller, [{ nombre: "ventas.consultar_propias" }], "ventas"), true);
    assert.equal(canAccessPage(seller, [{ nombre: "ventas.registrar" }], "ventas"), true);
    assert.equal(canAccessPage(seller, [{ nombre: "ventas.consultar" }], "ventas"), false);
    assert.equal(canAccessPage(owner, [{ nombre: "auditoria.consultar" }], "auditoria"), true);
    assert.equal(canAccessPage(owner, [{ nombre: "productos.consultar" }], "reportes"), false);
    assert.equal(canAccessPage(owner, [{ nombre: "productos.consultar" }], "configuracion"), false);
});

test("administrator navigation rejects audit and other roles even with extra permissions", () => {
    const admin = { nombre_rol: "Administrador", requiere_cambio_password: false };
    const audit = [{ nombre: "auditoria.consultar" }];
    assert.equal(dashboardForSession(admin, []), null);
    assert.equal(dashboardForSession(admin, audit), pageUrl("administrador"));
    assert.equal(canAccessPage(admin, audit, "auditoria"), false);
    assert.equal(canAccessPage(admin, audit, "propietario"), false);
    assert.equal(canAccessPage(admin, [{ nombre: "ventas.consultar" }], "ventas"), true);
    assert.equal(canAccessPage(admin, [{ nombre: "ventas.consultar_propias" }], "ventas"), true);
    assert.equal(canAccessPage(admin, [{ nombre: "usuarios.consultar" }], "usuarios"), true);
    assert.equal(canAccessPage(admin, audit, "reportes"), false);
    assert.equal(canAccessPage(admin, audit, "configuracion"), false);
});

function fakeLink(label, href = "") {
    const attrs = new Map(href ? [["href", href]] : []);
    const active = new Set();
    return {
        title: "",
        get href() { return attrs.get("href") || ""; },
        set href(value) { attrs.set("href", value); },
        querySelector(selector) { return selector === "span" ? { textContent: label } : null; },
        setAttribute(name, value) { attrs.set(name, String(value)); },
        removeAttribute(name) { attrs.delete(name); },
        getAttribute(name) { return attrs.get(name) ?? null; },
        classList: {
            toggle(name, enabled) { if (enabled) active.add(name); else active.delete(name); }
        }
    };
}

test("simulated navigation connects permitted destinations and disables others", () => {
    const dashboard = fakeLink("Dashboard");
    const sales = fakeLink("Ventas", `${pageUrl("ventas")}?role=propietario`);
    const products = fakeLink("Productos");
    const brand = fakeLink("Marca");
    const quickLink = fakeLink("", `${pageUrl("ventas")}?role=propietario&view=pos`);
    const deniedLink = fakeLink("", pageUrl("propietario"));
    const nav = { querySelectorAll: () => [dashboard, sales, products] };
    const accountRole = { textContent: "" };
    const accountName = { textContent: "" };
    const profileName = { textContent: "" };
    const profileRole = { textContent: "" };
    const sidebar = {
        querySelector(selector) {
            return {
                ".nav": nav, ".brand": brand,
                ".account__text strong": accountRole, ".account__text span": accountName
            }[selector] || null;
        },
        contains: () => false
    };
    const originalDocument = globalThis.document;
    const originalLocation = globalThis.location;
    globalThis.document = {
        querySelector(selector) {
            return { ".sidebar": sidebar, ".profile__text strong": profileName, ".profile__text span": profileRole }[selector] || null;
        },
        querySelectorAll: () => [quickLink, deniedLink]
    };
    globalThis.location = { href: pageUrl("ventas") };
    try {
        initNavigation({ user, permissions: [...permissions, { nombre: "ventas.registrar" }], role: "vendedor", pageId: "ventas" }, syntheticPolicy);
        assert.equal(dashboard.href, pageUrl("vendedor"));
        assert.equal(sales.href, pageUrl("ventas"));
        assert.equal(products.getAttribute("aria-disabled"), "true");
        assert.equal(products.href, "");
        assert.equal(new URL(quickLink.href).search, "?view=pos");
        assert.equal(deniedLink.href, "");
        assert.equal(deniedLink.getAttribute("aria-disabled"), "true");
        assert.equal(brand.href, pageUrl("vendedor"));
        assert.equal(profileName.textContent, "Cuenta Sintética");
        assert.equal(accountRole.textContent, "Vendedor");
    } finally {
        globalThis.document = originalDocument;
        globalThis.location = originalLocation;
    }
});

test("administrator navigation hides audit even if it is included in effective permissions", () => {
    const audit = fakeLink("Auditoría", pageUrl("auditoria"));
    const nav = { querySelectorAll: () => [audit] };
    const sidebar = {
        querySelector(selector) { return selector === ".nav" ? nav : null; },
        contains: () => false
    };
    const originalDocument = globalThis.document;
    globalThis.document = {
        querySelector(selector) { return selector === ".sidebar" ? sidebar : null; },
        querySelectorAll: () => []
    };
    try {
        initNavigation({
            user: { nombre_rol: "Administrador", requiere_cambio_password: false },
            permissions: [{ nombre: "auditoria.consultar" }],
            role: "administrador",
            pageId: "administrador"
        });
        assert.equal(audit.hidden, true);
        assert.equal(audit.href, "");
    } finally {
        globalThis.document = originalDocument;
    }
});
