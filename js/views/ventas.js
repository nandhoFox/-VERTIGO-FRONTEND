import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";
import { sellerSalesViews } from "../config/access.js";
import {
    createSale,
    getSale,
    listProducts,
    listSales
} from "../services/commerceService.js";

function amountToCents(value) {
    const match = /^(0|[1-9]\d*)(?:\.(\d{1,2}))?$/.exec(String(value));
    if (!match) return null;
    return BigInt(match[1]) * 100n + BigInt((match[2] || "").padEnd(2, "0"));
}

function centsToAmount(cents) {
    return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}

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

export function salesViewPolicy(role, permissions) {
    const names = new Set(permissions.map(permission => permission && permission.nombre));
    const canViewGlobal = (role === "propietario" || role === "administrador") && names.has("ventas.consultar");
    const canViewDetails = names.has("ventas.consultar_detalle");
    const ownHistory = role === "vendedor" || (!canViewGlobal && names.has("ventas.consultar_propias"));
    const allowedViews = role === "vendedor" ? sellerSalesViews(permissions) :
        role === "administrador" ? ["history"] : [
            ...(names.has("ventas.registrar") ? ["pos"] : []),
            ...(canViewGlobal || ownHistory ? ["history"] : [])
        ];
    return { canViewGlobal, canViewDetails, ownHistory, allowedViews, defaultView: allowedViews[0] };
}

function initVentas(authContext) {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const requestedView = new URLSearchParams(window.location.search).get("view");
    const context = Object.prototype.hasOwnProperty.call(roleContexts, role) ? role : "";
    const roleConfig = context ? roleContexts[context] : null;
    const {
        canViewGlobal,
        canViewDetails,
        ownHistory,
        allowedViews,
        defaultView
    } = salesViewPolicy(context, authContext.permissions);
    const canRegister = authContext.permissions.some(permission =>
        permission && permission.nombre === "ventas.registrar"
    );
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
    const catalogNote = document.querySelector("#catalogNote");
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
    const catalogGrid = document.querySelector("#posProductGrid");
    const catalogEmpty = document.querySelector("#catalogEmptyState");
    const catalogPreviousPage = document.querySelector("#posPreviousPage");
    const catalogNextPage = document.querySelector("#posNextPage");
    const catalogPageIndicator = document.querySelector("#posPageIndicator");
    const saleNumberSearch = document.querySelector("#saleNumberSearch");
    const historyPreviousPage = document.querySelector("#salesPreviousPage");
    const historyNextPage = document.querySelector("#salesNextPage");
    const historyPageIndicator = document.querySelector("#salesPageIndicator");
    const saleDetailEmpty = document.querySelector("#saleDetailEmpty");
    const saleDetailContent = document.querySelector("#saleDetailContent");
    const salesKpiCount = document.querySelector(".sales-history-kpi .kpi__value");
    const cartItems = document.querySelector("#cartItems");
    const saleSubtotal = document.querySelector("#saleSubtotal");
    const saleDiscountTotal = document.querySelector("#saleDiscountTotal");
    const saleTotal = document.querySelector("#saleTotal");
    const cashReceived = document.querySelector("#cashReceived");
    const cashChange = document.querySelector("#cashChange");
    const salePaymentFields = document.querySelector("#salePaymentFields");
    const cancelSale = document.querySelector("#cancelSale");
    const finishSale = document.querySelector("#finishSale");
    const saleStatus = document.querySelector("#saleStatus");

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
        !catalogNote ||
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
        !historyCount ||
        !catalogGrid ||
        !catalogEmpty ||
        !catalogPreviousPage ||
        !catalogNextPage ||
        !catalogPageIndicator ||
        !saleNumberSearch ||
        !historyPreviousPage ||
        !historyNextPage ||
        !historyPageIndicator ||
        !saleDetailEmpty ||
        !saleDetailContent ||
        !salesKpiCount ||
        !cartItems ||
        !saleSubtotal ||
        !saleDiscountTotal ||
        !saleTotal ||
        !cashReceived ||
        !cashChange ||
        !salePaymentFields ||
        !cancelSale ||
        !finishSale ||
        !saleStatus
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Ventas.");
        return;
    }

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Sesión de ${roleConfig.label} validada. El Backend controla el catálogo, las existencias y cada registro de venta.`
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
    if (!canViewGlobal) {
        document.querySelector('label[for="saleSellerFilter"]')?.remove();
    }

    if (ownHistory) {
        title.textContent = "Nueva Venta (POS)";
        description.textContent = "Registrar venta de productos";
        historyTabLabel.textContent = "Mis ventas";
        historyTitle.textContent = "Mis ventas";
        historyNote.textContent = "El historial consulta únicamente las ventas del usuario autenticado.";
        historyFilterNote.textContent = "La búsqueda por número consulta el historial autorizado; otros filtros siguen pendientes.";
        historyCountLabel.textContent = "Ventas propias";
        historyAmountLabel.textContent = "Importe propio";
    } else {
        historyTabLabel.textContent = "Historial de ventas";
        historyTitle.textContent = "Historial de ventas";
        historyNote.textContent = "El historial global se consulta únicamente cuando el Backend concede el permiso correspondiente.";
        historyFilterNote.textContent = "La búsqueda por número consulta el historial autorizado; otros filtros siguen pendientes.";
    }

    salePaymentFields.disabled = !canRegister;
    cancelSale.disabled = !canRegister;
    finishSale.disabled = !canRegister;
    saleStatus.textContent = canRegister
        ? "La venta se registra en una transacción del Backend; los descuentos e impuestos son cero."
        : "El registro requiere el permiso efectivo ventas.registrar.";

    tabButtons.filter(button => !allowedViews.includes(button.dataset.salesTab)).forEach(button => button.remove());
    if (!canViewDetails) {
        const detail = document.querySelector(".sales-detail-card");
        const historyGrid = document.querySelector(".sales-history-grid");
        if (!detail || !historyGrid) throw new Error("No se encontró la estructura del historial de ventas.");
        detail.remove();
        historyGrid.classList.add("sales-history-grid--single");
        saleNumberSearch.disabled = true;
        saleNumberSearch.value = "";
        historyFilterNote.textContent = "La búsqueda individual y el detalle requieren el permiso de detalle de ventas.";
    }

    const visibleTabs = [...document.querySelectorAll("[data-sales-tab]")];
    const visiblePanels = [...document.querySelectorAll("[data-sales-panel]")];

    function selectSection(sectionName) {
        if (!allowedViews.includes(sectionName)) return;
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
            const active = !isSeller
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
            title.textContent = ownHistory ? "Mis ventas" : "Historial de ventas";
            description.textContent = ownHistory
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

    const pageSize = 8;
    let activePage = 1;
    let catalogPage = 1;
    let salesRequestId = 0;
    let catalogRequestId = 0;
    let detailRequestId = 0;
    const cart = new Map();
    let saleSubmitting = false;

    function cartTotalCents() {
        return [...cart.values()].reduce((total, item) => {
            const price = amountToCents(item.precio_venta);
            return price === null ? total : total + price * BigInt(item.cantidad);
        }, 0n);
    }

    function updateSaleControls() {
        const total = cartTotalCents();
        const received = amountToCents(cashReceived.value);
        cashReceived.disabled = !canRegister || saleSubmitting;
        cartItems.querySelectorAll("input, button").forEach(control => {
            control.disabled = saleSubmitting;
        });
        catalogGrid.querySelectorAll("button").forEach(button => {
            button.disabled = saleSubmitting;
        });
        saleSubtotal.textContent = centsToAmount(total);
        saleDiscountTotal.textContent = "0.00";
        saleTotal.textContent = centsToAmount(total);
        cashChange.textContent = received !== null && received >= total
            ? centsToAmount(received - total)
            : "—";
        cancelSale.disabled = !canRegister || saleSubmitting || cart.size === 0;
        finishSale.disabled = !canRegister || saleSubmitting || cart.size === 0 ||
            received === null || received < total;
    }

    function renderCart() {
        cartItems.replaceChildren();
        if (cart.size === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 6;
            cell.className = "sales-empty-cell";
            cell.textContent = "La venta está vacía.";
            row.append(cell);
            cartItems.append(row);
            updateSaleControls();
            return;
        }

        [...cart.values()].forEach(item => {
            const row = document.createElement("tr");
            const index = document.createElement("td");
            const name = document.createElement("td");
            const quantityCell = document.createElement("td");
            const quantity = document.createElement("input");
            const price = document.createElement("td");
            const subtotal = document.createElement("td");
            const actions = document.createElement("td");
            const remove = document.createElement("button");
            const unitPriceCents = amountToCents(item.precio_venta) || 0n;

            index.textContent = String(item.id_producto);
            name.textContent = item.nombre;
            quantity.type = "number";
            quantity.min = "1";
            quantity.step = "1";
            quantity.value = String(item.cantidad);
            quantity.setAttribute("aria-label", `Cantidad de ${item.nombre}`);
            quantity.addEventListener("change", () => {
                const next = Number(quantity.value);
                if (!Number.isSafeInteger(next) || next < 1 || next > 2147483647) {
                    quantity.value = String(item.cantidad);
                    return;
                }
                item.cantidad = next;
                renderCart();
            });
            quantityCell.append(quantity);
            price.textContent = item.precio_venta;
            subtotal.textContent = centsToAmount(unitPriceCents * BigInt(item.cantidad));
            remove.type = "button";
            remove.textContent = "Quitar";
            remove.setAttribute("aria-label", `Quitar ${item.nombre} de la venta`);
            remove.addEventListener("click", () => {
                cart.delete(item.id_producto);
                renderCart();
            });
            actions.append(remove);
            row.append(index, name, quantityCell, price, subtotal, actions);
            cartItems.append(row);
        });
        updateSaleControls();
    }

    async function loadPosProducts() {
        const currentRequest = ++catalogRequestId;
        catalogFeedback.textContent = "";
        catalogNote.textContent = "Consultando el catálogo con permisos de sesión.";
        try {
            const result = await listProducts({
                page: catalogPage,
                pageSize,
                search: productSearch.value
            });
            if (currentRequest !== catalogRequestId) return;
            const pageCount = Math.ceil(result.total / pageSize);
            catalogPage = Math.min(catalogPage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== catalogPage) return loadPosProducts();
            catalogPageIndicator.textContent = pageCount ? `${catalogPage} / ${pageCount}` : "—";
            catalogPreviousPage.disabled = catalogPage <= 1 || pageCount === 0;
            catalogNextPage.disabled = catalogPage >= pageCount || pageCount === 0;
            catalogGrid.replaceChildren();
            if (!result.data.length) {
                catalogGrid.append(catalogEmpty);
                catalogNote.textContent = "No hay productos disponibles para esta consulta.";
                catalogFeedback.textContent = "No se encontraron productos para esta búsqueda.";
                return;
            }
            result.data.forEach(product => {
                const card = document.createElement("article");
                const heading = document.createElement("h3");
                const category = document.createElement("p");
                const price = document.createElement("p");
                const stock = document.createElement("p");
                const add = document.createElement("button");
                card.className = "card pos-product-readonly";
                heading.textContent = product.nombre;
                category.textContent = product.categoria || "Categoría no disponible";
                price.textContent = `Precio de venta: ${product.precio_venta ?? "—"}`;
                stock.textContent = `Existencias: ${product.stock_actual ?? "—"}`;
                card.append(heading, category, price, stock);
                if (canRegister) {
                    add.type = "button";
                    add.className = "sales-action";
                    add.textContent = "Agregar a la venta";
                    add.disabled = saleSubmitting;
                    add.addEventListener("click", () => {
                        const existing = cart.get(product.id_producto);
                        if (existing) existing.cantidad += 1;
                        else cart.set(product.id_producto, {
                            id_producto: product.id_producto,
                            nombre: product.nombre,
                            precio_venta: String(product.precio_venta),
                            cantidad: 1
                        });
                        saleStatus.textContent = "";
                        renderCart();
                    });
                    card.append(add);
                }
                catalogGrid.append(card);
            });
            catalogNote.textContent = canRegister
                ? "Precios y existencias se vuelven a validar transaccionalmente al registrar la venta."
                : "Catálogo de solo lectura; no tienes permiso para registrar ventas.";
        } catch (error) {
            if (currentRequest !== catalogRequestId) return;
            catalogGrid.replaceChildren(catalogEmpty);
            catalogNote.textContent = "No se pudo consultar el catálogo autorizado.";
            catalogFeedback.textContent = error.message;
            catalogPreviousPage.disabled = true;
            catalogNextPage.disabled = true;
            catalogPageIndicator.textContent = "—";
        }
    }

    async function showSaleDetail(saleId) {
        const currentRequest = ++detailRequestId;
        saleDetailEmpty.hidden = true;
        saleDetailContent.hidden = false;
        saleDetailContent.replaceChildren();
        const loading = document.createElement("p");
        loading.textContent = "Consultando detalle autorizado…";
        saleDetailContent.append(loading);
        try {
            const sale = await getSale(saleId);
            if (currentRequest !== detailRequestId) return;
            saleDetailContent.replaceChildren();
            const summary = document.createElement("p");
            summary.textContent = `Venta ${sale.id_venta} · ${sale.fecha_venta
                ? new Date(sale.fecha_venta).toLocaleString()
                : "Fecha no disponible"} · Total: ${sale.total ?? "—"}`;
            saleDetailContent.append(summary);
            if (Array.isArray(sale.detalles)) {
                sale.detalles.forEach(item => {
                    const row = document.createElement("p");
                    row.textContent = `${item.producto} · Cantidad: ${item.cantidad} · Precio unitario: ${item.precio_unitario} · Subtotal: ${item.subtotal}`;
                    saleDetailContent.append(row);
                });
            }
        } catch (error) {
            if (currentRequest !== detailRequestId) return;
            saleDetailContent.replaceChildren();
            const message = document.createElement("p");
            message.textContent = error.message;
            saleDetailContent.append(message);
        }
    }

    async function loadSales() {
        const currentRequest = ++salesRequestId;
        const saleId = saleNumberSearch.value.trim();
        historyFeedback.textContent = "";
        historyNote.textContent = "Consultando el historial autorizado por el Backend.";
        try {
            const result = await listSales({
                page: activePage,
                pageSize,
                saleId
            });
            if (currentRequest !== salesRequestId) return;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (!saleId && pageCount > 0 && result.page !== activePage) return loadSales();
            historyCount.textContent = `${result.total} ventas`;
            salesKpiCount.textContent = String(result.total);
            historyPageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
            historyPreviousPage.disabled = Boolean(saleId) || activePage <= 1 || pageCount === 0;
            historyNextPage.disabled = Boolean(saleId) || activePage >= pageCount || pageCount === 0;
            historyNote.textContent = result.total
                ? ownHistory
                    ? "Resultados limitados por el Backend a las ventas del usuario autenticado."
                    : "Historial consultado desde el Backend."
                : "No se encontraron ventas para esta consulta.";
            historyBody.replaceChildren();
            if (!result.data.length) {
                const row = document.createElement("tr");
                const cell = document.createElement("td");
                cell.colSpan = canViewGlobal ? 5 : 4;
                cell.className = "sales-empty-cell";
                cell.textContent = "No hay ventas para mostrar.";
                row.append(cell);
                historyBody.append(row);
                saleDetailEmpty.hidden = false;
                saleDetailContent.hidden = true;
                return;
            }
            result.data.forEach(sale => {
                const row = document.createElement("tr");
                row.tabIndex = 0;
                const values = [
                    sale.id_venta,
                    ...(canViewGlobal
                        ? [`${sale.nombre || ""} ${sale.apellido || ""}`.trim()]
                        : []),
                    sale.fecha_venta ? new Date(sale.fecha_venta).toLocaleString() : "—",
                    "—",
                    sale.total
                ];
                values.forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value ?? "—";
                    row.append(cell);
                });
                row.addEventListener("click", () => showSaleDetail(sale.id_venta));
                row.addEventListener("keydown", event => {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        showSaleDetail(sale.id_venta);
                    }
                });
                historyBody.append(row);
            });
        } catch (error) {
            if (currentRequest !== salesRequestId) return;
            historyNote.textContent = "No se pudo consultar el historial de ventas.";
            historyFeedback.textContent = error.message;
            historyCount.textContent = "— ventas";
            salesKpiCount.textContent = "—";
            historyPageIndicator.textContent = "—";
            historyPreviousPage.disabled = true;
            historyNextPage.disabled = true;
            historyBody.replaceChildren();
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = canViewGlobal ? 5 : 4;
            cell.className = "sales-empty-cell";
            cell.textContent = "No fue posible consultar las ventas.";
            row.append(cell);
            historyBody.append(row);
        }
    }

    catalogFilters.addEventListener("submit", event => {
        event.preventDefault();
        catalogPage = 1;
        loadPosProducts();
    });

    productSearch.addEventListener("input", () => {
        catalogPage = 1;
        catalogFeedback.textContent = "";
    });

    historyFilters.addEventListener("submit", event => {
        event.preventDefault();
        activePage = 1;
        loadSales();
    });

    historyFilters.querySelectorAll("input").forEach(input => {
        input.addEventListener("input", () => {
            historyFeedback.textContent = "";
        });
    });

    cashReceived.addEventListener("input", updateSaleControls);
    cancelSale.addEventListener("click", () => {
        if (!canRegister || saleSubmitting) return;
        cart.clear();
        cashReceived.value = "";
        saleStatus.textContent = "Se vació el carrito; no se registró ninguna venta.";
        renderCart();
    });
    finishSale.addEventListener("click", async () => {
        if (!canRegister || saleSubmitting || finishSale.disabled) return;
        saleSubmitting = true;
        updateSaleControls();
        saleStatus.textContent = "Registrando la venta de forma segura…";
        try {
            const result = await createSale({
                items: [...cart.values()].map(item => ({
                    id_producto: item.id_producto,
                    cantidad: item.cantidad
                })),
                efectivo_recibido: centsToAmount(amountToCents(cashReceived.value))
            });
            cart.clear();
            cashReceived.value = "";
            saleStatus.textContent = `Venta ${result.id_venta} registrada. Cambio: ${result.cambio}.`;
            renderCart();
            await loadPosProducts();
            if (allowedViews.includes("history")) await loadSales();
        } catch (error) {
            saleStatus.textContent = error.message;
        } finally {
            saleSubmitting = false;
            updateSaleControls();
        }
    });

    emptyCell.colSpan = canViewGlobal ? 5 : 4;
    renderCart();
    loadPosProducts();
    if (allowedViews.includes("history")) loadSales();
    historyPreviousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            loadSales();
        }
    });
    historyNextPage.addEventListener("click", () => {
        activePage += 1;
        loadSales();
    });
    catalogPreviousPage.addEventListener("click", () => {
        if (catalogPage > 1) {
            catalogPage -= 1;
            loadPosProducts();
        }
    });
    catalogNextPage.addEventListener("click", () => {
        catalogPage += 1;
        loadPosProducts();
    });

    const initialView = allowedViews.includes(requestedView) ? requestedView : defaultView;
    selectSection(initialView);
}

initProtectedPage(initVentas);
