import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";

const roleContexts = {
    propietario: {
        label: "Propietario",
        dashboardHref: "../dashboards/index-propietario.html",
        menu: [
            ["Dashboard", "inicio.svg", "dashboard"],
            ["Ventas", "carrito.svg"],
            ["Inventario", "inventario-dashboard.svg", "inventory"],
            ["Compras", "compras.svg", "purchases"],
            ["Productos", "productos.svg", "products"],
            ["Categorías", "categorias.svg", "categories"],
            ["Proveedores", "proveedores.svg", "suppliers"],
            ["Usuarios", "usuarios-blanco.svg", "users"],
            ["Reportes", "reportes.svg", "reports"],
            ["Auditoría", "auditoria.svg"],
            ["Configuración", "configuracion.svg"]
        ]
    },
    administrador: {
        label: "Administrador",
        dashboardHref: "../dashboards/index-admin.html",
        menu: [
            ["Dashboard", "inicio.svg", "dashboard"],
            ["Ventas", "carrito.svg"],
            ["Inventario", "inventario-dashboard.svg", "inventory"],
            ["Compras", "compras.svg", "purchases"],
            ["Productos", "productos.svg", "products"],
            ["Categorías", "categorias.svg", "categories"],
            ["Proveedores", "proveedores.svg", "suppliers"],
            ["Usuarios", "usuarios-blanco.svg"],
            ["Reportes", "reportes.svg"],
            ["Auditoría", "auditoria.svg"]
        ]
    },
    vendedor: {
        label: "Vendedor",
        dashboardHref: "../dashboards/index-vendedor.html",
        menu: [
            ["Dashboard", "inicio.svg", "dashboard"],
            ["Ventas", "carrito.svg"],
            ["Productos", "productos.svg", "products"],
            ["Inventario", "inventario-dashboard.svg", "inventory"],
            ["Mis ventas", "ventas.svg"]
        ]
    }
};

const moduleLinks = {
    inventory: "./index-inventario.html",
    purchases: "../purchases/index-compras.html",
    products: "../products/index-productos.html",
    categories: "../categories/index-categorias.html",
    suppliers: "../suppliers/index-proveedores.html",
    users: "../users/index-usuarios.html",
    reports: "../reports/index-reportes.html"
};

function initInventario() {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const context = Object.prototype.hasOwnProperty.call(roleContexts, role) ? role : "";
    const roleConfig = context ? roleContexts[context] : null;
    const navigation = document.querySelector("#inventoryNav");
    const dashboardBrand = document.querySelector("#dashboardBrand");
    const sidebarRole = document.querySelector("#sidebarRole");
    const profileRole = document.querySelector("#profileRole");
    const roleHeading = document.querySelector("#inventoryRoleHeading");
    const roleContextNote = document.querySelector("#roleContextNote");
    const inventoryDescription = document.querySelector("#inventoryDescription");
    const availableProductsLabel = document.querySelector("#availableProductsLabel");
    const filters = document.querySelector("#inventoryFilters");
    const searchInput = document.querySelector("#inventorySearch");
    const feedback = document.querySelector("#inventoryFilterFeedback");
    const tableBody = document.querySelector("#inventoryTableBody");
    const emptyCell = tableBody?.querySelector(".inventory-empty-cell");
    const productCount = document.querySelector("#inventoryProductCount");
    const viewMovements = document.querySelector("#viewInventoryMovements");
    const movementSection = document.querySelector("#inventoryMovements");

    if (
        !navigation ||
        !dashboardBrand ||
        !sidebarRole ||
        !profileRole ||
        !roleHeading ||
        !roleContextNote ||
        !inventoryDescription ||
        !availableProductsLabel ||
        !filters ||
        !searchInput ||
        !feedback ||
        !tableBody ||
        !emptyCell ||
        !productCount ||
        !viewMovements ||
        !movementSection
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Inventario.");
        return;
    }

    const canManage = context === "propietario" || context === "administrador";
    const isSeller = context === "vendedor";

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Contexto de sesión validado para ${roleConfig.label}. El Backend verifica la autorización.`
        : "No se recibió un contexto de rol válido. La vista permanece en modo de consulta y las operaciones requieren autorización del Backend.";

    if (isSeller) {
        inventoryDescription.textContent = "Consulta de existencias de productos";
        availableProductsLabel.textContent = "En existencia";
    }

    dashboardBrand.href = roleConfig ? roleConfig.dashboardHref : "./index-inventario.html";
    dashboardBrand.setAttribute(
        "aria-label",
        roleConfig ? `VERTIGO, Dashboard ${roleConfig.label}` : "VERTIGO"
    );

    navigation.replaceChildren();
    const menuItems = roleConfig
        ? roleConfig.menu
        : [["Inventario", "inventario-dashboard.svg", "inventory"]];

    menuItems.forEach(([label, icon, key]) => {
        const link = document.createElement("a");
        const image = document.createElement("img");
        const text = document.createElement("span");

        image.src = `../../assets/img/icons/${icon}`;
        image.alt = "";
        text.textContent = label;
        link.append(image, text);

        if (key === "dashboard") {
            link.href = roleConfig.dashboardHref;
        } else if (key === "inventory") {
            link.href = `./index-inventario.html?role=${encodeURIComponent(context)}`;
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        } else if (
            key &&
            moduleLinks[key] &&
            (key !== "users" && key !== "reports" || context === "propietario")
        ) {
            const query = ["purchases", "products", "categories", "suppliers", "reports"].includes(key)
                ? `?role=${encodeURIComponent(context)}`
                : "";
            link.href = `${moduleLinks[key]}${query}`;
        } else {
            link.setAttribute("aria-disabled", "true");
            link.tabIndex = -1;
            link.title = "Módulo pendiente de integración";
        }

        navigation.append(link);
    });

    document.querySelectorAll("[data-inventory-manager]").forEach(element => {
        if (canManage) {
            element.hidden = false;
        } else {
            element.remove();
        }
    });

    document.querySelectorAll("[data-inventory-seller]").forEach(element => {
        if (isSeller) {
            element.hidden = false;
        } else {
            element.remove();
        }
    });

    if (!canManage) {
        const actionsColumn = document.querySelector("[data-inventory-manager]");
        if (actionsColumn) {
            actionsColumn.remove();
        }
    }

    emptyCell.colSpan = canManage ? 8 : 7;

    filters.addEventListener("submit", event => {
        event.preventDefault();
        const query = searchInput.value.trim();
        feedback.textContent = query
            ? "El catálogo no está conectado; no se ejecutó una búsqueda ni se aplicó ningún filtro."
            : "No hay un catálogo conectado; no se consultó ni filtró información.";
    });

    searchInput.addEventListener("input", () => {
        feedback.textContent = "";
    });

    viewMovements.addEventListener("click", () => {
        movementSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    productCount.textContent = "— productos";
}

initProtectedPage(initInventario);
