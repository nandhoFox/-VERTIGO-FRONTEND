import { canAccessPage, pageIdForUrl, pageUrl, sellerSalesViews } from "../config/access.js";

const labelTargets = {
    Dashboard: "dashboard",
    Ventas: "ventas",
    "Nueva venta": "ventas",
    "Mis ventas": "ventas",
    Inventario: "inventario",
    Compras: "compras",
    Productos: "productos",
    Categorías: "categorias",
    Proveedores: "proveedores",
    Usuarios: "usuarios",
    Reportes: "reportes",
    Auditoría: "auditoria",
    Configuración: "configuracion"
};

function disableLink(link) {
    link.removeAttribute("href");
    link.setAttribute("aria-disabled", "true");
    link.setAttribute("tabindex", "-1");
    link.title = "Acceso pendiente de autorización.";
}

function enableLink(link, href) {
    link.href = href;
    link.removeAttribute("aria-disabled");
    link.removeAttribute("tabindex");
    link.removeAttribute("title");
}

export function initNavigation({ user, permissions, role, pageId }, accessPolicy) {
    const sidebar = document.querySelector(".sidebar");
    const nav = sidebar && sidebar.querySelector(".nav");
    if (!sidebar || !nav) throw new Error("No se encontró la navegación principal.");

    nav.querySelectorAll("a").forEach(link => {
        const label = link.querySelector("span")?.textContent.trim().split(" — ")[0];
        const target = labelTargets[label];
        const destination = target === "dashboard" ? role : target;
        if (role === "administrador" && destination === "auditoria") {
            link.hidden = true;
            disableLink(link);
            return;
        }
        if (!destination || !canAccessPage(user, permissions, destination, accessPolicy)) {
            disableLink(link);
            return;
        }
        if (role === "vendedor" && destination === "ventas") {
            const view = label === "Mis ventas" ? "history" : label === "Nueva venta" ? "pos" : null;
            if (view && !sellerSalesViews(permissions).includes(view)) {
                disableLink(link);
                return;
            }
        }

        const href = new URL(pageUrl(destination));
        if (label === "Mis ventas") href.searchParams.set("view", "history");
        if (label === "Nueva venta") href.searchParams.set("view", "pos");
        enableLink(link, href.href);
        const selectedSalesView = role === "vendedor" && destination === "ventas" && pageId === "ventas"
            ? document.querySelector('[data-sales-tab][aria-pressed="true"]')?.dataset.salesTab
            : null;
        const active = destination === pageId && (selectedSalesView
            ? (selectedSalesView === "history" ? label === "Mis ventas" : label === "Nueva venta")
            : label !== "Mis ventas");
        link.classList.toggle("active", active);
        if (active) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    const brand = sidebar.querySelector(".brand");
    if (brand) {
        if (canAccessPage(user, permissions, role, accessPolicy)) enableLink(brand, pageUrl(role));
        else disableLink(brand);
        if (role === "administrador") brand.setAttribute("aria-label", "VERTIGO, Dashboard Administrador");
    }

    document.querySelectorAll("a[href]").forEach(link => {
        if (sidebar.contains(link)) return;
        const href = new URL(link.href, location.href);
        const destination = pageIdForUrl(href.href);
        if (!destination) return;
        if (!canAccessPage(user, permissions, destination, accessPolicy)) {
            disableLink(link);
            return;
        }
        if (role === "vendedor" && destination === "ventas" &&
            ["pos", "history"].includes(href.searchParams.get("view")) &&
            !sellerSalesViews(permissions).includes(href.searchParams.get("view"))) {
            disableLink(link);
            return;
        }
        href.searchParams.delete("role");
        enableLink(link, href.href);
    });

    const roleLabel = role === "propietario" ? "Propietario" : role === "administrador" ? "Administrador" : "Vendedor";
    const name = [user.nombre, user.apellido].filter(value => typeof value === "string" && value.trim()).join(" ");
    const sidebarRole = sidebar.querySelector(".account__text strong");
    const sidebarName = sidebar.querySelector(".account__text span");
    const profileName = document.querySelector(".profile__text strong");
    const profileRole = document.querySelector(".profile__text span");
    if (sidebarRole) sidebarRole.textContent = roleLabel;
    if (sidebarName) sidebarName.textContent = name || "Usuario";
    if (profileName) profileName.textContent = name || "Usuario";
    if (profileRole) profileRole.textContent = roleLabel;
}
