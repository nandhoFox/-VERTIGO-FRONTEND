import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";

const products = [];
const pageSize = 8;
const roleContexts = {
    propietario: {
        label: "Propietario",
        dashboardHref: "../dashboards/index-propietario.html",
        menu: [
            ["Dashboard", "inicio.svg", "dashboard"],
            ["Ventas", "carrito.svg"],
            ["Inventario", "inventario-dashboard.svg"],
            ["Compras", "compras.svg"],
            ["Productos", "productos.svg", "products"],
            ["Categorías", "categorias.svg"],
            ["Proveedores", "proveedores.svg"],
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
            ["Productos", "productos.svg", "products"],
            ["Categorías", "categorias.svg"],
            ["Proveedores", "proveedores.svg"],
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
            ["Inventario", "inventario-dashboard.svg"],
            ["Mis ventas", "ventas.svg"]
        ]
    }
};

function initProductos() {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const context = Object.prototype.hasOwnProperty.call(roleContexts, role) ? role : "";
    const roleConfig = context ? roleContexts[context] : null;
    const navigation = document.querySelector("#productNav");
    const dashboardBrand = document.querySelector("#dashboardBrand");
    const sidebarRole = document.querySelector("#sidebarRole");
    const profileRole = document.querySelector("#profileRole");
    const roleHeading = document.querySelector("#productsRoleHeading");
    const roleContextNote = document.querySelector("#roleContextNote");
    const managementActions = document.querySelector("#productManagementActions");
    const filterForm = document.querySelector("#productFilters");
    const searchInput = document.querySelector("#productSearch");
    const statusFilter = document.querySelector("#statusFilter");
    const tableBody = document.querySelector("#productTableBody");
    const productCount = document.querySelector("#productCount");
    const pageIndicator = document.querySelector("#pageIndicator");
    const previousPage = document.querySelector("#previousPage");
    const nextPage = document.querySelector("#nextPage");
    const feedback = document.querySelector("#productFeedback");
    const detailEmpty = document.querySelector("#productDetailEmpty");
    const detail = document.querySelector("#productDetail");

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
        !tableBody ||
        !productCount ||
        !pageIndicator ||
        !previousPage ||
        !nextPage ||
        !feedback ||
        !detailEmpty ||
        !detail
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Productos.");
        return;
    }

    const purchasePriceElements = document.querySelectorAll('[data-sensitive="purchase-price"]');
    const managerOnlyElements = document.querySelectorAll("[data-manager-only]");
    let activePage = 1;
    let selectedProduct = null;

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Contexto de sesión validado para ${roleConfig.label}. El Backend verifica la autorización.`
        : "No se recibió un contexto de rol válido. La vista permanece en modo de consulta y las operaciones requieren autorización del Backend.";

    dashboardBrand.href = roleConfig ? roleConfig.dashboardHref : "./index-productos.html";
    dashboardBrand.setAttribute(
        "aria-label",
        roleConfig ? `VERTIGO, Dashboard ${roleConfig.label}` : "VERTIGO"
    );

    navigation.replaceChildren();
    const menuItems = roleConfig
        ? roleConfig.menu
        : [["Productos", "productos.svg", "products"]];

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
        } else if (key === "products") {
            link.href = `./index-productos.html?role=${encodeURIComponent(context)}`;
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
    managerOnlyElements.forEach(element => {
        element.hidden = !canShowManagement;
    });
    purchasePriceElements.forEach(element => {
        element.hidden = true;
    });

    function updateDetails(product) {
        selectedProduct = product;
        detailEmpty.hidden = Boolean(product);
        detail.hidden = !product;

        if (!product) {
            return;
        }

        document.querySelectorAll("[data-product-field]").forEach(field => {
            const key = field.dataset.productField;
            field.textContent = product[key] || "—";
        });
    }

    function renderProducts() {
        const query = searchInput.value.trim().toLocaleLowerCase();
        const status = statusFilter.value;
        const filteredProducts = products.filter(product => {
            const matchesQuery = `${product.name} ${product.sku} ${product.supplier}`
                .toLocaleLowerCase()
                .includes(query);
            const matchesStatus = !status || product.status === status;
            return matchesQuery && matchesStatus;
        });
        const pageCount = Math.ceil(filteredProducts.length / pageSize);
        activePage = Math.min(activePage, Math.max(pageCount, 1));

        productCount.textContent = "— productos";
        pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
        previousPage.disabled = activePage <= 1 || pageCount === 0;
        nextPage.disabled = activePage >= pageCount || pageCount === 0;

        tableBody.replaceChildren();
        const pageProducts = filteredProducts.slice((activePage - 1) * pageSize, activePage * pageSize);

        if (pageProducts.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            const columnCount = canShowManagement ? 8 : 7;

            cell.colSpan = columnCount;
            cell.className = "product-empty-cell";
            cell.textContent = "El catálogo está pendiente de integración; no se han consultado productos.";
            row.append(cell);
            tableBody.append(row);
            updateDetails(null);
            return;
        }

        pageProducts.forEach((product, index) => {
            const row = document.createElement("tr");
            row.className = "product-row";
            row.tabIndex = 0;
            row.setAttribute("aria-selected", String(product === selectedProduct));
            const values = [
                String((activePage - 1) * pageSize + index + 1),
                product.sku,
                product.name,
                product.category,
                product.supplier,
                product.salePrice || "—",
                product.status === "active" ? "Activo" : "Inactivo"
            ];

            if (canShowManagement) {
                values.push("Pendiente");
            }

            values.forEach((value, valueIndex) => {
                const cell = document.createElement("td");

                if (valueIndex === 6) {
                    const status = document.createElement("span");
                    status.className = `product-status product-status--${product.status}`;
                    status.textContent = value || "—";
                    cell.append(status);
                } else {
                    cell.textContent = value || "—";
                }

                row.append(cell);
            });

            row.addEventListener("click", () => updateDetails(product));
            row.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    updateDetails(product);
                }
            });
            tableBody.append(row);
        });
    }

    filterForm.addEventListener("submit", event => {
        event.preventDefault();
        activePage = 1;
        renderProducts();
        feedback.textContent = products.length
            ? ""
            : "No hay un catálogo de productos conectado; no se ha ejecutado una consulta real.";
    });
    searchInput.addEventListener("input", () => {
        activePage = 1;
        renderProducts();
        feedback.textContent = "";
    });
    statusFilter.addEventListener("change", () => {
        activePage = 1;
        renderProducts();
    });
    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            renderProducts();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        renderProducts();
    });

    renderProducts();
}

initProtectedPage(initProductos);
