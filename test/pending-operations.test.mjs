import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

function readPage(path) {
    return readFileSync(new URL(path, import.meta.url), "utf8");
}

function assertButtonDisabled(html, className) {
    const buttons = [...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)]
        .map(match => match[0]);
    const button = buttons.find(candidate => candidate.includes(className));
    assert.ok(button, `Expected a button with class ${className}.`);
    assert.match(button, /\sdisabled(?:\s|>)/, `${className} must remain disabled.`);
}

test("pending category, supplier-status, and inventory-adjustment controls stay disabled", () => {
    const categories = readPage("../pages/categories/index-categorias.html");
    const suppliers = readPage("../pages/suppliers/index-proveedores.html");
    const inventory = readPage("../pages/inventory/index-inventario.html");

    for (const action of [
        "category-action--create",
        "category-action--edit",
        "category-action--status"
    ]) {
        assertButtonDisabled(categories, action);
    }
    assertButtonDisabled(suppliers, "supplier-action--status");
    assertButtonDisabled(inventory, "inventory-action--adjust");
});

test("report seller, category, and product catalogs remain disabled", () => {
    const reports = readPage("../pages/reports/index-reportes.html");
    for (const id of ["sellerFilter", "categoryFilter", "productFilter"]) {
        const select = reports.match(new RegExp(`<select\\b(?=[^>]*\\bid="${id}")[^>]*>`));
        assert.ok(select, `Expected report filter ${id}.`);
        assert.match(select[0], /\sdisabled(?:\s|>)/, `${id} must remain disabled.`);
    }
});
