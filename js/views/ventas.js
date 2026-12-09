import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";

const roleContexts = {
    propietario: {
        label: "Propietario",
        dashboardHref: "../dashboards/index-propietario.html",
        menu: [
            ["Dashboard", "inicio.svg", "dashboard"],
            ["Ventas", "carrito.svg", "sales"],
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
            ["Ventas", "carrito.svg", "sales"],
            ["Inventario", "inventario-dashboard.svg", "inventory"],
            ["Compras", "compras.svg", "purchases"],
            ["Productos", "productos.svg", "products"],
            ["Categorías", "categorias.svg", "categories"],
            ["Proveedores", "proveedores.svg", "suppliers"],
            ["Usuarios", "usuarios-blanco.svg"],
            ["Reportes", "reportes.svg", "reports"],
            ["Auditoría", "auditoria.svg"]
        ]
    },
    vendedor: {
        label: "Vendedor",
        dashboardHref: "../dashboards/index-vendedor.html",
        menu: [
            ["Dashboard", "inicio.svg", "dashboard"],
            ["Nueva venta", "carrito.svg", "pos"],
            ["Productos", "productos.svg", "products"],
            ["Inventario", "inventario-dashboard.svg", "inventory"],
            ["Mis ventas", "ventas.svg", "history"]
        ]
    }
};

const moduleLinks = {
    inventory: "../inventory/index-inventario.html",
    purchases: "../purchases/index-compras.html",
    products: "../products/index-productos.html",
    categories: "../categories/index-categorias.html",
    suppliers: "../suppliers/index-proveedores.html",
    users: "../users/index-usuarios.html",
    reports: "../reports/index-reportes.html"
};

function initVentas() {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const requestedView = new URLSearchParams(window.location.search).get("view");
    const context = Object.prototype.hasOwnProperty.call(roleContexts, role) ? role : "";
    const roleConfig = context ? roleContexts[context] : null;
    const canViewGlobal = context === "propietario" || context === "administrador";
    const isSeller = context === "vendedor";
    const navigation = document.querySelector("#salesNav");
    const dashboardBrand = document.querySelector("#dashboardBrand");
    const sidebarRole = document.querySelector("#sidebarRole");
    const profileRole = document.querySelector("#profileRole");
    const roleHeading = document.querySelector("#salesRoleHeading");
    const roleContextNote = document.querySelector("#roleContextNote");
    const title = document.querySelector("#salesTitle");
    const description = document.querySelector("#salesDescription");
    const tabButtons = [...document.querySelectorAll("[data-sales-tab]")];
    const panels = [...document.querySelectorAll("[data-sales-panel]")];
    const catalogFilters = document.querySelector("#posFilters");
    const productSearch = document.querySelector("#productSearch");
    const catalogFeedback = document.querySelector("#catalogFeedback");
    const historyFilters = document.querySelector("#salesHistoryFilters");
    const historyFeedback = document.querySelector("#historyFeedback");
    const historyTitle = document.querySelector("#salesHistoryTitle");
    const historyTabLabel = document.querySelector("#salesHistoryTabLabel");
    const historyNote = document.querySelector("#salesHistoryNote");
    const historyFilterNote = document.querySelector("#historyFilterNote");
    const historyCountLabel = document.querySelector("#salesCountLabel");
    const historyAmountLabel = document.querySelector("#salesAmountLabel");
    const historyBody = document.querySelector("#salesHistoryBody");
    const emptyCell = historyBody?.querySelector(".sales-empty-cell");
    const historyCount = document.querySelector("#salesHistoryCount");

    if (
        !navigation ||
        !dashboardBrand ||
        !sidebarRole ||
        !profileRole ||
        !roleHeading ||
        !roleContextNote ||
        !title ||
        !description ||
        tabButtons.length !== 3 ||
        panels.length !== 3 ||
        !catalogFilters ||
        !productSearch ||
        !catalogFeedback ||
        !historyFilters ||
        !historyFeedback ||
        !historyTitle ||
        !historyTabLabel ||
        !historyNote ||
        !historyFilterNote ||
        !historyCountLabel ||
        !historyAmountLabel ||
        !historyBody ||
        !emptyCell ||
        !historyCount
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Ventas.");
        return;
    }

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Contexto de sesión validado para ${roleConfig.label}. El Backend verifica la autorización.`
        : "No se recibió un contexto de rol válido. La vista no muestra operaciones habilitadas y requiere autorización del Backend.";

    dashboardBrand.href = roleConfig ? roleConfig.dashboardHref : "./index-ventas.html";
    dashboardBrand.setAttribute(
        "aria-label",
        roleConfig ? `VERTIGO, Dashboard ${roleConfig.label}` : "VERTIGO"
    );

    navigation.replaceChildren();
    const menuItems = roleConfig
        ? roleConfig.menu
        : [["Ventas", "carrito.svg", "sales"]];

    menuItems.forEach(([label, icon, key]) => {
        const link = document.createElement("a");
        const image = document.createElement("img");
        const text = document.createElement("span");

        image.src = `../../assets/img/icons/${icon}`;
        image.alt = "";
        text.textContent = label;
        link.append(image, text);
        link.dataset.salesNavTarget = key || "";

        if (key === "dashboard") {
            link.href = roleConfig.dashboardHref;
        } else if (key === "sales" || key === "pos" || key === "history") {
            const view = key === "history" ? "history" : "pos";
            link.href = `./index-ventas.html?role=${encodeURIComponent(context)}&view=${view}`;
        } else if (
            key &&
            moduleLinks[key] &&
            (key !== "users" || context === "propietario") &&
            (key !== "reports" || context === "propietario" || context === "administrador")
        ) {
            const query = ["inventory", "purchases", "products", "categories", "suppliers", "reports"].includes(key)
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

    document.querySelectorAll("[data-global-only]").forEach(element => {
        if (!canViewGlobal) {
            element.remove();
        }
    });

    if (isSeller) {
        title.textContent = "Nueva Venta (POS)";
        description.textContent = "Registrar venta de productos";
        historyTabLabel.textContent = "Mis ventas";
        historyTitle.textContent = "Mis ventas";
        historyNote.textContent = "No hay ventas personales conectadas; no se muestran registros ficticios ni datos de otros vendedores.";
        historyFilterNote.textContent = "La búsqueda y los filtros personales requieren una fuente de ventas aprobada.";
        historyCountLabel.textContent = "Ventas propias";
        historyAmountLabel.textContent = "Importe propio";
    } else {
        historyTabLabel.textContent = "Historial de ventas";
        historyTitle.textContent = "Historial de ventas";
        historyNote.textContent = "El historial global no está conectado; no se muestran registros de ejemplo ni se ha consultado una fuente.";
        historyFilterNote.textContent = "Los filtros esperan una fuente de ventas, catálogo de vendedores, estados y criterios aprobados.";
    }

    const visibleTabs = [...document.querySelectorAll("[data-sales-tab]")];
    const visiblePanels = [...document.querySelectorAll("[data-sales-panel]")];

    function selectSection(sectionName) {
        const selectedButton = visibleTabs.find(button => button.dataset.salesTab === sectionName);
        if (!selectedButton) {
            return;
        }

        visibleTabs.forEach(button => {
            const selected = button === selectedButton;
            button.classList.toggle("is-active", selected);
            button.setAttribute("aria-pressed", String(selected));
        });

        visiblePanels.forEach(panel => {
            panel.hidden = panel.dataset.salesPanel !== sectionName;
        });

        navigation.querySelectorAll("[data-sales-nav-target]").forEach(link => {
            const target = link.dataset.salesNavTarget;
            const active = canViewGlobal
                ? target === "sales"
                : target === sectionName || (target === "pos" && sectionName === "pos");
            link.classList.toggle("active", active);
            if (active) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        if (sectionName === "history") {
            title.textContent = isSeller ? "Mis ventas" : "Historial de ventas";
            description.textContent = isSeller
                ? "Consulta de tus propias operaciones"
                : "Consulta global de operaciones";
        } else if (sectionName === "reports") {
            title.textContent = "Reportes de ventas";
            description.textContent = "Información administrativa pendiente de integración";
        } else {
            title.textContent = "Nueva Venta (POS)";
            description.textContent = "Registrar venta de productos";
        }
    }

    visibleTabs.forEach(button => {
        button.addEventListener("click", () => selectSection(button.dataset.salesTab));
    });

    catalogFilters.addEventListener("submit", event => {
        event.preventDefault();
        catalogFeedback.textContent = productSearch.value.trim()
            ? "El catálogo no está conectado; no se ejecutó una búsqueda ni se aplicó ningún filtro."
            : "No hay un catálogo conectado; no se consultó ningún producto.";
    });

    productSearch.addEventListener("input", () => {
        catalogFeedback.textContent = "";
    });

    historyFilters.addEventListener("submit", event => {
        event.preventDefault();
        historyFeedback.textContent = isSeller
            ? "No hay una fuente de ventas personales conectada; no se consultó información global."
            : "No hay una fuente de ventas conectada; no se ejecutó una consulta global.";
    });

    historyFilters.querySelectorAll("input").forEach(input => {
        input.addEventListener("input", () => {
            historyFeedback.textContent = "";
        });
    });

    historyCount.textContent = "— ventas";
    emptyCell.colSpan = canViewGlobal ? 5 : 4;

    const allowedViews = canViewGlobal ? ["pos", "history", "reports"] : ["pos", "history"];
    const initialView = allowedViews.includes(requestedView) ? requestedView : "pos";
    selectSection(initialView);
}

initProtectedPage(initVentas);
