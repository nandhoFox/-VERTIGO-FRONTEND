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
            ["Inventario", "inventario-dashboard.svg"],
            ["Compras", "compras.svg"],
            ["Productos", "productos.svg"],
            ["Categorías", "categorias.svg"],
            ["Proveedores", "proveedores.svg", "suppliers"],
            ["Usuarios", "usuarios-blanco.svg"],
            ["Reportes", "reportes.svg"],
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
            ["Inventario", "inventario-dashboard.svg"],
            ["Compras", "compras.svg"],
            ["Productos", "productos.svg"],
            ["Categorías", "categorias.svg"],
            ["Proveedores", "proveedores.svg", "suppliers"],
            ["Usuarios", "usuarios-blanco.svg"],
            ["Reportes", "reportes.svg"],
            ["Auditoría", "auditoria.svg"]
        ]
    }
};

function initProveedores() {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const context = Object.prototype.hasOwnProperty.call(roleContexts, role) ? role : "";
    const roleConfig = context ? roleContexts[context] : null;
    const navigation = document.querySelector("#supplierNav");
    const dashboardBrand = document.querySelector("#dashboardBrand");
    const sidebarRole = document.querySelector("#sidebarRole");
    const profileRole = document.querySelector("#profileRole");
    const roleHeading = document.querySelector("#suppliersRoleHeading");
    const roleContextNote = document.querySelector("#roleContextNote");
    const managementActions = document.querySelector("#supplierManagementActions");
    const filterForm = document.querySelector("#supplierFilters");
    const searchInput = document.querySelector("#supplierSearch");
    const statusFilter = document.querySelector("#supplierStatus");
    const feedback = document.querySelector("#supplierFeedback");

    if (
        !navigation ||
        !dashboardBrand ||
        !sidebarRole ||
        !profileRole ||
        !roleHeading ||
        !roleContextNote ||
        !managementActions ||
        !filterForm ||
        !searchInput ||
        !statusFilter ||
        !feedback
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Proveedores.");
        return;
    }

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Contexto de sesión validado para ${roleConfig.label}. El Backend verifica la autorización.`
        : "No se recibió un contexto de rol válido. La vista permanece en modo de consulta y las operaciones requieren autorización del Backend.";

    dashboardBrand.href = roleConfig ? roleConfig.dashboardHref : "./index-proveedores.html";
    dashboardBrand.setAttribute(
        "aria-label",
        roleConfig ? `VERTIGO, Dashboard ${roleConfig.label}` : "VERTIGO"
    );

    navigation.replaceChildren();
    const menuItems = roleConfig
        ? roleConfig.menu
        : [["Proveedores", "proveedores.svg", "suppliers"]];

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
        } else if (key === "suppliers") {
            link.href = `./index-proveedores.html?role=${encodeURIComponent(context)}`;
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        } else {
            link.setAttribute("aria-disabled", "true");
            link.tabIndex = -1;
            link.title = "Módulo pendiente de integración";
        }

        navigation.append(link);
    });

    const canShowManagement = context === "propietario" || context === "administrador";
    managementActions.hidden = !canShowManagement;
    document.querySelectorAll("[data-manager-only]").forEach(element => {
        element.hidden = !canShowManagement;
    });

    filterForm.addEventListener("submit", event => {
        event.preventDefault();
        feedback.textContent = "El catálogo no está conectado; no se ejecutó una consulta ni se aplicaron filtros.";
    });
    searchInput.addEventListener("input", () => {
        feedback.textContent = "";
    });
    statusFilter.addEventListener("change", () => {
        feedback.textContent = "";
    });
}

initProtectedPage(initProveedores);
