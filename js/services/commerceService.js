import { apiFetch } from "./apiClient.js";

export class CommerceError extends Error {
    constructor(message, status = 0, code = "") {
        super(message);
        this.status = status;
        this.code = code;
    }
}

function collectionQuery({ page = 1, pageSize = 8, search = "", status = "" } = {}) {
    const query = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize)
    });
    if (search.trim()) query.set("search", search.trim());
    if (status) query.set("status", status);
    return query.toString();
}

function pagedQuery({ page = 1, pageSize = 8 } = {}) {
    return new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize)
    });
}

async function get(path) {
    let response;
    try {
        response = await apiFetch(path);
    } catch (error) {
        throw new CommerceError(error.message || "No fue posible conectar con el backend.");
    }

    let result;
    try {
        result = await response.json();
    } catch {
        throw new CommerceError("El backend devolvió una respuesta inesperada.", response.status);
    }
    if (!response.ok) {
        throw new CommerceError("No fue posible consultar la información.", response.status, result?.code || "");
    }
    if (!result || result.success !== true) {
        throw new CommerceError("El backend devolvió una respuesta inesperada.", response.status);
    }
    return result;
}

async function write(path, method, body) {
    let response;
    try {
        response = await apiFetch(path, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
    } catch (error) {
        throw new CommerceError(error.message || "No fue posible conectar con el backend.");
    }

    let result;
    try {
        result = await response.json();
    } catch {
        throw new CommerceError("El backend devolvió una respuesta inesperada.", response.status);
    }
    if (!response.ok) {
        const message = response.status === 403
            ? "El backend rechazó la operación por permisos o validación de seguridad."
            : response.status === 409
                ? "La información cambió o entra en conflicto. Actualiza el listado e inténtalo de nuevo."
                : "No fue posible guardar la operación.";
        throw new CommerceError(message, response.status, result?.code || "");
    }
    if (!result || result.success !== true || !result.data ||
        typeof result.data !== "object" || Array.isArray(result.data)) {
        throw new CommerceError("El backend devolvió una respuesta inesperada.", response.status);
    }
    return result.data;
}

async function list(path, options) {
    const requestPath = path.includes("?") ? path : `${path}?${collectionQuery(options)}`;
    const result = await get(requestPath);
    if (!Array.isArray(result.data) || !Number.isInteger(result.total) || result.total < 0) {
        throw new CommerceError("El backend devolvió un catálogo inválido.");
    }
    return result;
}

function resourceId(id) {
    if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
        throw new TypeError("El identificador del recurso no es válido.");
    }
    return encodeURIComponent(String(Number(id)));
}

export function listCategories(options) {
    return list("/api/categories", options);
}

export function createCategory(body) {
    return write("/api/categories", "POST", body);
}

export function listProducts(options) {
    return list("/api/products", options);
}

export function createProduct(body) {
    return write("/api/products", "POST", body);
}

export async function getProduct(id) {
    const result = await get(`/api/products/${resourceId(id)}`);
    if (!result.data || typeof result.data !== "object" || Array.isArray(result.data)) {
        throw new CommerceError("El backend devolvió un producto inválido.");
    }
    return result.data;
}

export function listSuppliers(options) {
    return list("/api/suppliers", options);
}

export function listInventory(options) {
    return list("/api/inventory", options);
}

export function listInventoryMovements({ page = 1, pageSize = 25, productId } = {}) {
    const query = pagedQuery({ page, pageSize });
    if (productId !== undefined) query.set("productId", String(productId));
    return list(`/api/inventory/movements?${query}`);
}

export function listSales({ page = 1, pageSize = 8, saleId } = {}) {
    const query = pagedQuery({ page, pageSize });
    if (saleId !== undefined && saleId !== "") query.set("idVenta", String(saleId));
    return list(`/api/sales?${query}`);
}

export async function getSale(id) {
    const result = await get(`/api/sales/${resourceId(id)}`);
    if (!result.data || typeof result.data !== "object") {
        throw new CommerceError("El backend devolvió una venta inválida.");
    }
    return result.data;
}

export function createSale(body) {
    return write("/api/sales", "POST", body);
}

export function listPurchases(options) {
    const query = pagedQuery(options);
    return list(`/api/purchases?${query}`);
}

export function createPurchase(body) {
    return write("/api/purchases", "POST", body);
}

export function receivePurchase(id) {
    return write(`/api/purchases/${resourceId(id)}/receive`, "POST", {});
}

export async function getPurchase(id) {
    const result = await get(`/api/purchases/${resourceId(id)}`);
    if (!result.data || typeof result.data !== "object") {
        throw new CommerceError("El backend devolvió una compra inválida.");
    }
    return result.data;
}

export function listUsers(options = {}) {
    const query = pagedQuery(options);
    if (options.search?.trim()) query.set("search", options.search.trim());
    if (options.role) query.set("role", options.role);
    if (options.status) query.set("status", options.status);
    return list(`/api/users?${query}`);
}

export async function getUser(id) {
    const result = await get(`/api/users/${resourceId(id)}`);
    if (!result.data || typeof result.data !== "object" || Array.isArray(result.data)) {
        throw new CommerceError("El backend devolvió un usuario inválido.");
    }
    return result.data;
}

export function createUser(body) {
    return write("/api/users", "POST", body);
}

export function updateUser(id, body) {
    return write(`/api/users/${resourceId(id)}`, "PATCH", body);
}

export function changeUserStatus(id, body) {
    return write(`/api/users/${resourceId(id)}/status`, "PATCH", body);
}

export function resetUserPassword(id, body) {
    return write(`/api/users/${resourceId(id)}/reset-password`, "POST", body);
}

export function listUserHistory(id, options) {
    const query = pagedQuery(options);
    return list(`/api/users/${resourceId(id)}/history?${query}`);
}

export async function listRoles() {
    const result = await get("/api/roles");
    if (!Array.isArray(result.data)) throw new CommerceError("El backend devolvió roles inválidos.");
    return result.data;
}

export async function listPermissions() {
    const result = await get("/api/permissions");
    if (!Array.isArray(result.data)) throw new CommerceError("El backend devolvió permisos inválidos.");
    return result.data;
}

export function listAudit({ page = 1, pageSize = 25, action, table, userId, from, to } = {}) {
    const query = pagedQuery({ page, pageSize });
    if (action) query.set("action", action);
    if (table) query.set("table", table);
    if (userId !== undefined && userId !== "") query.set("userId", String(userId));
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    return list(`/api/audit?${query}`);
}

export async function getSupplier(id) {
    const result = await get(`/api/suppliers/${resourceId(id)}`);
    if (!result.data || typeof result.data !== "object") {
        throw new CommerceError("El backend devolvió un proveedor inválido.");
    }
    return result.data;
}

export function createSupplier(body) {
    return write("/api/suppliers", "POST", body);
}

export function updateSupplier(id, body) {
    return write(`/api/suppliers/${resourceId(id)}`, "PATCH", body);
}

export function listSupplierProducts(id, options) {
    return list(`/api/suppliers/${resourceId(id)}/products`, options);
}
