import assert from "node:assert/strict";
import { test } from "node:test";
import { rememberCsrfToken } from "../js/services/apiClient.js";

globalThis.location = { protocol: "http:", hostname: "127.0.0.1" };
globalThis.document = { cookie: "" };
globalThis.sessionStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {}
};

const {
    CommerceError,
    changeUserStatus,
    createCategory,
    createProduct,
    createPurchase,
    createSale,
    createSupplier,
    createUser,
    getProduct,
    getSupplier,
    getUser,
    listAudit,
    listCategories,
    listInventory,
    listInventoryMovements,
    listPermissions,
    listProducts,
    listPurchases,
    listRoles,
    listSales,
    listSupplierProducts,
    listSuppliers,
    listUserHistory,
    listUsers,
    receivePurchase,
    resetUserPassword,
    updateSupplier,
    updateUser
} = await import("../js/services/commerceService.js");

test("category creation sends authenticated data and surfaces authorization errors", async () => {
    rememberCsrfToken("synthetic-csrf-token");
    const body = { nombre: "Categoría de prueba", descripcion: "" };
    let request;
    globalThis.fetch = async (url, options) => {
        request = { url: new URL(url), options };
        return new Response(JSON.stringify({ success: true, data: { id_categoria: 1 } }), { status: 201 });
    };
    assert.equal((await createCategory(body)).id_categoria, 1);
    assert.equal(request.url.pathname, "/api/categories");
    assert.equal(request.options.method, "POST");
    assert.equal(request.options.credentials, "include");
    assert.equal(request.options.headers.get("X-CSRF-Token"), "synthetic-csrf-token");
    assert.deepEqual(JSON.parse(request.options.body), body);
    globalThis.fetch = async () => new Response(JSON.stringify({
        success: false, code: "INSUFFICIENT_PERMISSIONS"
    }), { status: 403 });
    await assert.rejects(createCategory(body), error =>
        error instanceof CommerceError && error.status === 403
    );
});

test("product creation sends an authenticated request without setting stock", async () => {
    rememberCsrfToken("synthetic-csrf-token");
    const body = {
        nombre: "Producto de prueba",
        id_categoria: 7,
        precio_compra: "10.25",
        precio_venta: "15.00",
        codigo_barras: "",
        descripcion: ""
    };
    let request;
    globalThis.fetch = async (url, options) => {
        request = { url: new URL(url), options };
        return new Response(JSON.stringify({
            success: true,
            data: { id_producto: 9, nombre: body.nombre }
        }), { status: 201 });
    };
    assert.equal((await createProduct(body)).id_producto, 9);
    assert.equal(request.url.pathname, "/api/products");
    assert.equal(request.options.method, "POST");
    assert.equal(request.options.headers.get("X-CSRF-Token"), "synthetic-csrf-token");
    assert.deepEqual(JSON.parse(request.options.body), body);
    assert.equal(Object.hasOwn(JSON.parse(request.options.body), "stock_actual"), false);
});

test("product creation surfaces backend authorization failures", async () => {
    rememberCsrfToken("synthetic-csrf-token");
    globalThis.fetch = async () => new Response(JSON.stringify({
        success: false,
        code: "INSUFFICIENT_PERMISSIONS"
    }), { status: 403 });
    await assert.rejects(createProduct({ nombre: "Prueba" }), error =>
        error instanceof CommerceError && error.status === 403
    );
});

test("user management uses authenticated routes and preserves concurrency versions", async () => {
    rememberCsrfToken("synthetic-csrf-token");
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url: new URL(url), options });
        const history = calls.at(-1).url.pathname.endsWith("/history");
        return new Response(JSON.stringify(history
            ? { success: true, data: [], page: 1, total: 0 }
            : { success: true, data: { id_usuario: 7, version: "v2" } }
        ), { status: 200 });
    };
    await getUser(7);
    await createUser({ nombre: "Prueba", id_rol: 3, password: "synthetic-password" });
    await updateUser(7, { nombre: "Actualizado", version: "v1" });
    await changeUserStatus(7, { estado: false, version: "v1" });
    await resetUserPassword(7, { password: "synthetic-password", version: "v1" });
    await listUserHistory(7, { page: 2, pageSize: 8 });

    assert.deepEqual(calls.map(({ url, options }) => [url.pathname, options.method]), [
        ["/api/users/7", "GET"],
        ["/api/users", "POST"],
        ["/api/users/7", "PATCH"],
        ["/api/users/7/status", "PATCH"],
        ["/api/users/7/reset-password", "POST"],
        ["/api/users/7/history", "GET"]
    ]);
    assert.ok(calls.slice(1, 5).every(({ options }) =>
        options.headers.get("X-CSRF-Token") === "synthetic-csrf-token"
    ));
    assert.equal(JSON.parse(calls[2].options.body).version, "v1");
    assert.equal(calls[5].url.searchParams.get("page"), "2");
    assert.throws(() => resetUserPassword("7.5", {}), TypeError);
});

test("user management surfaces stale-write conflicts without exposing response content", async () => {
    rememberCsrfToken("synthetic-csrf-token");
    globalThis.fetch = async () => new Response(JSON.stringify({
        success: false,
        message: "synthetic confidential response",
        code: "CONFLICT"
    }), { status: 409 });
    await assert.rejects(updateUser(7, { version: "old" }), error =>
        error instanceof CommerceError && error.status === 409 &&
        /conflicto/.test(error.message) && !error.message.includes("confidential")
    );
});

test("catalog queries use read-only API requests and validate collection responses", async () => {
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url: new URL(url), options });
        return new Response(JSON.stringify({
            success: true,
            data: [],
            page: 1,
            pageSize: 8,
            total: 0
        }), { status: 200 });
    };

    await listCategories({ page: 2, search: "  frutas " });
    await listProducts({ status: "active" });
    await listSuppliers({ search: "correo@example.test" });
    await listSupplierProducts(12, { page: 3 });

    assert.deepEqual(calls.map(({ url }) => url.pathname), [
        "/api/categories",
        "/api/products",
        "/api/suppliers",
        "/api/suppliers/12/products"
    ]);
    assert.equal(calls[0].url.searchParams.get("search"), "frutas");
    assert.equal(calls[0].url.searchParams.get("page"), "2");
    assert.equal(calls[1].url.searchParams.get("status"), "active");
    assert.equal(calls[2].url.searchParams.get("search"), "correo@example.test");
    assert.ok(calls.every(({ options }) => options.method === "GET"));
});

test("supplier details reject invalid IDs and malformed backend data", async () => {
    await assert.rejects(getSupplier("1.5"), TypeError);
    globalThis.fetch = async () => new Response(JSON.stringify({
        success: true,
        data: null
    }), { status: 200 });
    await assert.rejects(getSupplier(4), CommerceError);
});

test("supplier create and update use authenticated CSRF-protected write routes", async () => {
    rememberCsrfToken("synthetic-csrf-token");
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url: new URL(url), options });
        return new Response(JSON.stringify({
            success: true,
            data: { id_proveedor: calls.length, nombre: "Proveedor de prueba" }
        }), { status: calls.length === 1 ? 201 : 200 });
    };
    const supplier = {
        nombre: "Proveedor de prueba",
        documento: "NIT-001",
        telefono: "",
        correo: "proveedor@example.test",
        direccion: ""
    };

    assert.deepEqual(await createSupplier(supplier), {
        id_proveedor: 1,
        nombre: "Proveedor de prueba"
    });
    assert.deepEqual(await updateSupplier(7, supplier), {
        id_proveedor: 2,
        nombre: "Proveedor de prueba"
    });
    assert.equal(calls[0].url.pathname, "/api/suppliers");
    assert.equal(calls[0].options.method, "POST");
    assert.equal(calls[1].url.pathname, "/api/suppliers/7");
    assert.equal(calls[1].options.method, "PATCH");
    assert.ok(calls.every(({ options }) =>
        options.headers.get("X-CSRF-Token") === "synthetic-csrf-token" &&
        JSON.parse(options.body).nombre === supplier.nombre
    ));
    assert.throws(() => updateSupplier("7.5", supplier), TypeError);
});

test("supplier writes surface backend permission and response failures", async () => {
    rememberCsrfToken("synthetic-csrf-token");
    globalThis.fetch = async () => new Response(JSON.stringify({
        success: false,
        code: "INSUFFICIENT_PERMISSIONS"
    }), { status: 403 });
    await assert.rejects(createSupplier({ nombre: "Test", documento: "NIT" }), error =>
        error instanceof CommerceError &&
        error.status === 403 &&
        error.code === "INSUFFICIENT_PERMISSIONS"
    );

    globalThis.fetch = async () => new Response(JSON.stringify({
        success: true,
        data: []
    }), { status: 201 });
    await assert.rejects(createSupplier({ nombre: "Test", documento: "NIT" }), CommerceError);
});

test("sales and purchase writes use the authorized CSRF-protected routes", async () => {
    rememberCsrfToken("synthetic-csrf-token");
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url: new URL(url), options });
        return new Response(JSON.stringify({
            success: true,
            data: { id_venta: 31, id_compra: 41, estado: "PENDIENTE" }
        }), { status: 201 });
    };

    await createSale({
        items: [{ id_producto: 9, cantidad: 1 }],
        efectivo_recibido: "12.00"
    });
    await createPurchase({
        id_proveedor: 21,
        items: [{ id_producto: 9, cantidad: 2, precio_unitario: "3.25" }]
    });
    await receivePurchase(41);

    assert.deepEqual(calls.map(({ url, options }) => [url.pathname, options.method]), [
        ["/api/sales", "POST"],
        ["/api/purchases", "POST"],
        ["/api/purchases/41/receive", "POST"]
    ]);
    assert.ok(calls.every(({ options }) =>
        options.headers.get("X-CSRF-Token") === "synthetic-csrf-token"
    ));
    assert.deepEqual(JSON.parse(calls[0].options.body), {
        items: [{ id_producto: 9, cantidad: 1 }],
        efectivo_recibido: "12.00"
    });
    assert.deepEqual(JSON.parse(calls[1].options.body), {
        id_proveedor: 21,
        items: [{ id_producto: 9, cantidad: 2, precio_unitario: "3.25" }]
    });
    assert.throws(() => receivePurchase("41.2"), TypeError);
});

test("product details use the read-only API route and validate the response", async () => {
    await assert.rejects(getProduct("1.5"), TypeError);
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url: new URL(url), options });
        return new Response(JSON.stringify({
            success: true,
            data: { id_producto: 7, nombre: "Producto de prueba" }
        }), { status: 200 });
    };

    assert.deepEqual(await getProduct(7), {
        id_producto: 7,
        nombre: "Producto de prueba"
    });
    assert.equal(calls[0].url.pathname, "/api/products/7");
    assert.equal(calls[0].options.method, "GET");

    globalThis.fetch = async () => new Response(JSON.stringify({
        success: true,
        data: []
    }), { status: 200 });
    await assert.rejects(getProduct(8), CommerceError);
});

test("remaining commerce reads preserve query filters and use GET only", async () => {
    const calls = [];
    globalThis.fetch = async (url, options) => {
        calls.push({ url: new URL(url), options });
        const collection = calls.at(-1).url.pathname === "/api/roles" ||
            calls.at(-1).url.pathname === "/api/permissions";
        return new Response(JSON.stringify(collection
            ? { success: true, data: [] }
            : { success: true, data: [], page: 1, pageSize: 8, total: 0 }), { status: 200 });
    };

    await listInventory({ search: "agua" });
    await listInventoryMovements({ page: 2, pageSize: 10, productId: 7 });
    await listSales({ page: 3 });
    await listSales({ saleId: "19" });
    await listPurchases({ page: 4 });
    await listUsers({ search: "ana", role: "Vendedor", status: "active" });
    await listRoles();
    await listPermissions();
    await listAudit({ userId: 9, table: "auditoria", page: 2 });

    assert.deepEqual(calls.map(({ url }) => url.pathname), [
        "/api/inventory",
        "/api/inventory/movements",
        "/api/sales",
        "/api/sales",
        "/api/purchases",
        "/api/users",
        "/api/roles",
        "/api/permissions",
        "/api/audit"
    ]);
    assert.equal(calls[1].url.searchParams.get("productId"), "7");
    assert.equal(calls[3].url.searchParams.get("idVenta"), "19");
    assert.equal(calls[5].url.searchParams.get("role"), "Vendedor");
    assert.equal(calls[8].url.searchParams.get("userId"), "9");
    assert.ok(calls.every(({ options }) => options.method === "GET"));
});

test("catalog service reports permission and transport response failures", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        success: false,
        message: "Insufficient permissions."
    }), { status: 403 });
    await assert.rejects(listCategories(), error =>
        error instanceof CommerceError && error.status === 403
    );

    globalThis.fetch = async () => new Response("not-json", { status: 200 });
    await assert.rejects(listProducts(), /respuesta inesperada/);
});
