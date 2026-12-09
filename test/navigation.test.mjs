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

const user = { id_rol: 17, nombre: "Cuenta", apellido: "Sintética", requiere_cambio_password: false };
const permissions = [{ id_permiso: 91 }, { id_permiso: 92 }];
const syntheticPolicy = {
    roles: new Map([[17, "vendedor"], [18, "propietario"]]),
    pagePermissions: new Map([
        ["vendedor", [91]],
        ["ventas", [92]],
        ["productos", [93]],
        ["propietario", [91]]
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
    assert.equal(roleForSession(user), null);
    assert.equal(dashboardForSession(user, permissions), null);
    assert.equal(canAccessPage(user, permissions, "ventas"), false);
});

test("simulated mappings require both the real role and effective page permissions", () => {
    assert.equal(roleForSession(user, syntheticPolicy), "vendedor");
    assert.equal(dashboardForSession(user, permissions, syntheticPolicy), pageUrl("vendedor"));
    assert.equal(canAccessPage(user, permissions, "ventas", syntheticPolicy), true);
    assert.equal(canAccessPage(user, permissions, "productos", syntheticPolicy), false);
    assert.equal(canAccessPage(user, permissions, "propietario", syntheticPolicy), false);
    assert.equal(canAccessPage(user, [], "ventas", syntheticPolicy), false);
    assert.equal(canAccessPage({ ...user, requiere_cambio_password: true }, permissions, "ventas", syntheticPolicy), false);
    assert.equal(canAccessPage({ id_rol: 999 }, permissions, "ventas", syntheticPolicy), false);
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
        initNavigation({ user, permissions, role: "vendedor", pageId: "ventas" }, syntheticPolicy);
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
