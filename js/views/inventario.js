import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";
import { listInventory, listInventoryMovements } from "../services/commerceService.js";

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
    const movementBody = movementSection?.querySelector("tbody");
    const totalProductCount = document.querySelector("#totalProductCount");
    const productTableNote = document.querySelector("#inventoryListNote");
    const detail = document.querySelector("#inventoryProductDetail");
    const detailEmpty = document.querySelector("#inventoryDetailEmpty");
    const previousPage = document.querySelector("#inventoryPreviousPage");
    const nextPage = document.querySelector("#inventoryNextPage");
    const pageIndicator = document.querySelector("#inventoryPageIndicator");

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
        !movementSection ||
        !movementBody ||
        !totalProductCount ||
        !productTableNote ||
        !detail ||
        !detailEmpty ||
        !previousPage ||
        !nextPage ||
        !pageIndicator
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
        ? `Sesión de ${roleConfig.label} validada. La consulta de existencias y movimientos requiere permisos del Backend; los ajustes siguen deshabilitados.`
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
    const pageSize = 8;
    let activePage = 1;
    let requestId = 0;
    let movementsLoaded = false;
    let totalProducts;

    function showInventoryDetail(product) {
        detailEmpty.hidden = Boolean(product);
        detail.hidden = !product;
        if (!product) return;
        const values = {
            detailProductName: product.nombre,
            detailProductSku: product.codigo_barras,
            detailProductCategory: product.categoria,
            detailSalePrice: product.precio_venta,
            detailCurrentStock: product.stock_actual,
            detailMinimumStock: product.stock_minimo
        };
        Object.entries(values).forEach(([id, value]) => {
            const element = document.querySelector(`#${id}`);
            if (element) element.textContent = value ?? "—";
        });
    }

    async function loadInventory() {
        const currentRequest = ++requestId;
        feedback.textContent = "";
        productTableNote.textContent = "Consultando existencias autorizadas por el Backend.";
        try {
            const [result, total] = await Promise.all([
                listInventory({
                    page: activePage,
                    pageSize,
                    search: searchInput.value
                }),
                totalProducts === undefined
                    ? listInventory({ page: 1, pageSize: 1 })
                    : Promise.resolve({ total: totalProducts })
            ]);
            if (currentRequest !== requestId) return;
            totalProducts = total.total;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== activePage) return loadInventory();
            totalProductCount.textContent = String(totalProducts);
            productCount.textContent = `${result.total} productos`;
            pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
            previousPage.disabled = activePage <= 1 || pageCount === 0;
            nextPage.disabled = activePage >= pageCount || pageCount === 0;
            tableBody.replaceChildren();
            if (!result.data.length) {
                const row = document.createElement("tr");
                const cell = document.createElement("td");
                cell.colSpan = canManage ? 8 : 7;
                cell.className = "inventory-empty-cell";
                cell.textContent = "No se encontraron productos para esta consulta.";
                row.append(cell);
                tableBody.append(row);
                showInventoryDetail(null);
                productTableNote.textContent = "No se encontraron productos para esta consulta.";
                return;
            }
            result.data.forEach((product, index) => {
                const row = document.createElement("tr");
                row.tabIndex = 0;
                const values = [
                    String((activePage - 1) * pageSize + index + 1),
                    product.codigo_barras,
                    product.nombre,
                    product.categoria,
                    product.precio_venta,
                    product.stock_actual,
                    product.estado ? "Activo" : "Inactivo"
                ];
                values.forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value ?? "—";
                    row.append(cell);
                });
                if (canManage) {
                    const actionCell = document.createElement("td");
                    actionCell.textContent = "Pendiente";
                    row.append(actionCell);
                }
                row.addEventListener("click", () => showInventoryDetail(product));
                row.addEventListener("keydown", event => {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        showInventoryDetail(product);
                    }
                });
                tableBody.append(row);
            });
            productTableNote.textContent = "Existencias consultadas desde el Backend.";
        } catch (error) {
            if (currentRequest !== requestId) return;
            tableBody.replaceChildren();
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = canManage ? 8 : 7;
            cell.className = "inventory-empty-cell";
            cell.textContent = "No fue posible consultar las existencias.";
            row.append(cell);
            tableBody.append(row);
            feedback.textContent = error.message;
            productTableNote.textContent = "No se pudo cargar el inventario.";
            totalProductCount.textContent = "—";
            productCount.textContent = "— productos";
            pageIndicator.textContent = "—";
            previousPage.disabled = true;
            nextPage.disabled = true;
            showInventoryDetail(null);
        }
    }

    async function loadMovements() {
        if (!canManage || movementsLoaded) return;
        movementBody.setAttribute("aria-busy", "true");
        try {
            const result = await listInventoryMovements({ page: 1, pageSize: 25 });
            movementBody.replaceChildren();
            if (!result.data.length) {
                const row = document.createElement("tr");
                const cell = document.createElement("td");
                cell.colSpan = 6;
                cell.className = "inventory-empty-cell";
                cell.textContent = "No hay movimientos registrados.";
                row.append(cell);
                movementBody.append(row);
                movementsLoaded = true;
                return;
            }
            result.data.forEach(movement => {
                const row = document.createElement("tr");
                const reference = movement.id_compra
                    ? `Compra ${movement.id_compra}`
                    : movement.id_venta
                        ? `Venta ${movement.id_venta}`
                        : movement.motivo;
                [
                    movement.fecha_movimiento
                        ? new Date(movement.fecha_movimiento).toLocaleString()
                        : "—",
                    movement.tipo_movimiento,
                    reference,
                    movement.cantidad,
                    movement.stock_posterior,
                    `${movement.usuario || ""} ${movement.apellido_usuario || ""}`.trim()
                ].forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value ?? "—";
                    row.append(cell);
                });
                movementBody.append(row);
            });
            movementsLoaded = true;
        } catch (error) {
            feedback.textContent = error.message;
        } finally {
            movementBody.setAttribute("aria-busy", "false");
        }
    }

    filters.addEventListener("submit", event => {
        event.preventDefault();
        activePage = 1;
        loadInventory();
    });

    searchInput.addEventListener("input", () => {
        feedback.textContent = "";
    });

    viewMovements.addEventListener("click", () => {
        loadMovements();
        movementSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            loadInventory();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        loadInventory();
    });
    loadInventory();
}

initProtectedPage(initInventario);
