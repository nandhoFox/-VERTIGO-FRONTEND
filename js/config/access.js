const frontendRoot = new URL("../../", import.meta.url);

export const pages = Object.freeze({
    propietario: { path: "pages/dashboards/index-propietario.html", label: "Dashboard", icon: "inicio.svg", dashboardRole: "propietario" },
    administrador: { path: "pages/dashboards/index-admin.html", label: "Dashboard", icon: "inicio.svg", dashboardRole: "administrador" },
    vendedor: { path: "pages/dashboards/index-vendedor.html", label: "Dashboard", icon: "inicio.svg", dashboardRole: "vendedor" },
    ventas: { path: "pages/sales/index-ventas.html", label: "Ventas", icon: "carrito.svg" },
    inventario: { path: "pages/inventory/index-inventario.html", label: "Inventario", icon: "inventario-dashboard.svg" },
    compras: { path: "pages/purchases/index-compras.html", label: "Compras", icon: "compras.svg" },
    productos: { path: "pages/products/index-productos.html", label: "Productos", icon: "productos.svg" },
    categorias: { path: "pages/categories/index-categorias.html", label: "Categorías", icon: "categorias.svg" },
    proveedores: { path: "pages/suppliers/index-proveedores.html", label: "Proveedores", icon: "proveedores.svg" },
    usuarios: { path: "pages/users/index-usuarios.html", label: "Usuarios", icon: "usuarios-blanco.svg" },
    reportes: { path: "pages/reports/index-reportes.html", label: "Reportes", icon: "reportes.svg" },
    auditoria: { path: "pages/audit/index-auditoria.html", label: "Auditoría", icon: "auditoria.svg" },
    configuracion: { path: "pages/settings/index-configuracion.html", label: "Configuración", icon: "configuracion.svg" }
});

export const roleMenus = Object.freeze({
    propietario: ["propietario", "ventas", "inventario", "compras", "productos", "categorias", "proveedores", "usuarios", "reportes", "auditoria", "configuracion"],
    administrador: ["administrador", "ventas", "inventario", "compras", "productos", "categorias", "proveedores", "usuarios", "reportes"],
    vendedor: ["vendedor", "ventas", "productos", "inventario"]
});

const backendRoles = new Map([
    ["Propietario", "propietario"],
    ["Administrador", "administrador"],
    ["Vendedor", "vendedor"]
]);

const policy = {
    pagePermissions: new Map([
        ["ventas", ["ventas.consultar", "ventas.consultar_propias"]],
        ["inventario", ["inventario.consultar"]],
        ["compras", ["compras.consultar"]],
        ["productos", ["productos.consultar"]],
        ["categorias", ["categorias.consultar"]],
        ["proveedores", ["proveedores.consultar"]],
        ["usuarios", ["usuarios.consultar"]],
        ["auditoria", ["auditoria.consultar"]]
    ])
};

export function sellerSalesViews(permissions) {
    const names = new Set(permissions.map(permission => permission && permission.nombre));
    return [
        ...(names.has("ventas.registrar") ? ["pos"] : []),
        ...(names.has("ventas.consultar_propias") ? ["history"] : [])
    ];
}

export function pageUrl(pageId) {
    return pages[pageId] ? new URL(pages[pageId].path, frontendRoot).href : null;
}

export function pageIdForUrl(url) {
    const target = new URL(url, frontendRoot);
    if (target.origin !== frontendRoot.origin) return null;
    return Object.keys(pages).find(id => new URL(pages[id].path, frontendRoot).pathname === target.pathname) || null;
}

export function roleForSession(user) {
    const role = user && backendRoles.get(user.nombre_rol);
    return role && Object.hasOwn(roleMenus, role) ? role : null;
}

export function canAccessPage(user, permissions, pageId, accessPolicy = policy) {
    const role = roleForSession(user);
    const page = pages[pageId];
    if (!role || user.requiere_cambio_password !== false || !page || !Array.isArray(permissions) ||
        !roleMenus[role].includes(pageId) ||
        (page.dashboardRole && page.dashboardRole !== role)) return false;

    const effectiveNames = new Set(permissions
        .map(permission => permission && permission.nombre)
        .filter(name => typeof name === "string" && name.trim()));
    if (page.dashboardRole) return effectiveNames.size > 0;
    if (role === "vendedor" && pageId === "ventas" && accessPolicy === policy) {
        return sellerSalesViews(permissions).length > 0;
    }

    const required = accessPolicy.pagePermissions.get(pageId);
    if (!Array.isArray(required) || required.length === 0) return false;
    return required.some(name => effectiveNames.has(name));
}

export function dashboardForSession(user, permissions, accessPolicy = policy) {
    const role = roleForSession(user);
    return role && canAccessPage(user, permissions, role, accessPolicy) ? pageUrl(role) : null;
}
