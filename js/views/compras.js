import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";
import {
    createPurchase,
    getPurchase,
    listProducts,
    listPurchases,
    listSuppliers,
    receivePurchase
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
            ["Ventas", "carrito.svg"],
            ["Inventario", "inventario-dashboard.svg"],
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
            ["Inventario", "inventario-dashboard.svg"],
            ["Compras", "compras.svg", "purchases"],
            ["Productos", "productos.svg", "products"],
            ["Categorías", "categorias.svg", "categories"],
            ["Proveedores", "proveedores.svg", "suppliers"],
            ["Usuarios", "usuarios-blanco.svg"],
            ["Reportes", "reportes.svg"],
            ["Auditoría", "auditoria.svg"]
        ]
    }
};

const moduleLinks = {
    products: "../products/index-productos.html",
    categories: "../categories/index-categorias.html",
    suppliers: "../suppliers/index-proveedores.html",
    users: "../users/index-usuarios.html",
    reports: "../reports/index-reportes.html"
};

function initCompras(authContext) {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const context = Object.prototype.hasOwnProperty.call(roleContexts, role) ? role : "";
    const roleConfig = context ? roleContexts[context] : null;
    const navigation = document.querySelector("#purchaseNav");
    const dashboardBrand = document.querySelector("#dashboardBrand");
    const sidebarRole = document.querySelector("#sidebarRole");
    const profileRole = document.querySelector("#profileRole");
    const roleHeading = document.querySelector("#purchasesRoleHeading");
    const roleContextNote = document.querySelector("#roleContextNote");
    const tabButtons = [...document.querySelectorAll("[data-purchase-tab]")];
    const panels = [...document.querySelectorAll("[data-purchase-panel]")];
    const historyBody = document.querySelector("#purchaseHistoryBody");
    const historyState = document.querySelector("#purchaseHistoryState");
    const purchaseCount = document.querySelector("#purchaseCount");
    const previousPage = document.querySelector("#purchasePreviousPage");
    const nextPage = document.querySelector("#purchaseNextPage");
    const pageIndicator = document.querySelector("#purchasePageIndicator");
    const detailEmpty = document.querySelector("#purchaseDetailEmpty");
    const detail = document.querySelector("#purchaseDetail");
    const historyFeedback = document.querySelector("#purchaseHistoryFeedback");
    const totalPurchaseCount = document.querySelector(".purchase-kpi .kpi__value");
    const registrationForm = document.querySelector("#purchaseRegistrationForm");
    const purchaseFormFields = document.querySelector("#purchaseFormFields");
    const purchaseSupplier = document.querySelector("#purchaseSupplier");
    const purchaseSupplierSearch = document.querySelector("#purchaseSupplierSearch");
    const searchPurchaseSuppliers = document.querySelector("#searchPurchaseSuppliers");
    const purchaseProduct = document.querySelector("#purchaseProduct");
    const purchaseProductSearch = document.querySelector("#purchaseProductSearch");
    const searchPurchaseProducts = document.querySelector("#searchPurchaseProducts");
    const purchaseQuantity = document.querySelector("#purchaseQuantity");
    const purchaseUnitPrice = document.querySelector("#purchaseUnitPrice");
    const addPurchaseItem = document.querySelector("#addPurchaseItem");
    const purchaseLinesBody = document.querySelector("#purchaseLinesBody");
    const purchaseTotal = document.querySelector("#purchaseTotal");
    const submitPurchase = document.querySelector("#submitPurchase");
    const purchaseRegistrationFeedback = document.querySelector("#purchaseRegistrationFeedback");
    const registrationNote = document.querySelector("#registrationPendingNote");
    const actionHeader = document.querySelector("[data-manager-only]");

    if (
        !navigation ||
        !dashboardBrand ||
        !sidebarRole ||
        !profileRole ||
        !roleHeading ||
        !roleContextNote ||
        tabButtons.length !== 4 ||
        panels.length !== 4 ||
        !historyBody ||
        !historyState ||
        !purchaseCount ||
        !previousPage ||
        !nextPage ||
        !pageIndicator ||
        !detailEmpty ||
        !detail ||
        !historyFeedback ||
        !totalPurchaseCount ||
        !registrationForm ||
        !purchaseFormFields ||
        !purchaseSupplier ||
        !purchaseSupplierSearch ||
        !searchPurchaseSuppliers ||
        !purchaseProduct ||
        !purchaseProductSearch ||
        !searchPurchaseProducts ||
        !purchaseQuantity ||
        !purchaseUnitPrice ||
        !addPurchaseItem ||
        !purchaseLinesBody ||
        !purchaseTotal ||
        !submitPurchase ||
        !purchaseRegistrationFeedback ||
        !registrationNote ||
        !actionHeader
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Compras.");
        return;
    }

    const canRegister = authContext.permissions.some(permission =>
        permission && permission.nombre === "compras.registrar"
    );
    if (!canRegister) {
        tabButtons.find(button => button.dataset.purchaseTab === "registration")?.remove();
        panels.find(panel => panel.dataset.purchasePanel === "registration")?.remove();
    } else {
        purchaseFormFields.disabled = true;
        actionHeader.hidden = false;
        actionHeader.removeAttribute("hidden");
    }

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Sesión de ${roleConfig.label} validada. El backend controla el registro de compras y la confirmación de recepción.`
        : "No se recibió un contexto de rol válido. La consulta requiere autorización efectiva del Backend.";

    dashboardBrand.href = roleConfig ? roleConfig.dashboardHref : "./index-compras.html";
    dashboardBrand.setAttribute(
        "aria-label",
        roleConfig ? `VERTIGO, Dashboard ${roleConfig.label}` : "VERTIGO"
    );

    navigation.replaceChildren();
    const menuItems = roleConfig
        ? roleConfig.menu
        : [["Compras", "compras.svg", "purchases"]];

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
        } else if (key === "purchases") {
            link.href = `./index-compras.html?role=${encodeURIComponent(context)}`;
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        } else if (key && moduleLinks[key] && (key !== "users" && key !== "reports" || context === "propietario")) {
            const query = key === "products" || key === "categories" || key === "suppliers" || key === "reports"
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

    function selectSection(sectionName) {
        const selectedButton = tabButtons.find(button => button.dataset.purchaseTab === sectionName);

        if (!selectedButton) {
            return;
        }

        tabButtons.forEach(button => {
            const selected = button === selectedButton;
            button.classList.toggle("is-active", selected);
            button.setAttribute("aria-pressed", String(selected));
        });

        panels.forEach(panel => {
            panel.hidden = panel.dataset.purchasePanel !== sectionName;
        });
    }

    const pageSize = 8;
    let activePage = 1;
    let requestId = 0;
    let detailRequestId = 0;
    const cart = new Map();
    let catalogsLoaded = false;
    let purchaseSubmitting = false;
    const purchasePageSize = 100;

    function purchaseCartTotal() {
        return [...cart.values()].reduce(
            (total, item) => total + item.unitPriceCents * BigInt(item.cantidad),
            0n
        );
    }

    function renderPurchaseCart() {
        purchaseLinesBody.replaceChildren();
        if (cart.size === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 5;
            cell.className = "purchase-empty-cell";
            cell.textContent = "Agrega productos con su cantidad y costo real.";
            row.append(cell);
            purchaseLinesBody.append(row);
        } else {
            [...cart.values()].forEach(item => {
                const row = document.createElement("tr");
                [
                    item.id_producto,
                    item.nombre,
                    item.cantidad,
                    centsToAmount(item.unitPriceCents),
                    centsToAmount(item.unitPriceCents * BigInt(item.cantidad))
                ].forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = String(value);
                    row.append(cell);
                });
                purchaseLinesBody.append(row);
            });
        }
        purchaseTotal.textContent = centsToAmount(purchaseCartTotal());
        submitPurchase.disabled = !canRegister || !catalogsLoaded ||
            purchaseSubmitting || cart.size === 0 || !purchaseSupplier.value;
    }

    async function loadPurchaseSuppliers(search = "") {
        const selected = purchaseSupplier.value;
        const currentOption = purchaseSupplier.selectedOptions[0];
        const result = await listSuppliers({
            page: 1,
            pageSize: purchasePageSize,
            status: "active",
            search
        });
        purchaseSupplier.replaceChildren(new Option("Selecciona un proveedor", ""));
        if (selected && currentOption &&
            !result.data.some(supplier => String(supplier.id_proveedor) === selected)) {
            purchaseSupplier.add(new Option(currentOption.textContent, selected));
        }
        result.data.forEach(supplier => {
            purchaseSupplier.add(new Option(supplier.nombre, String(supplier.id_proveedor)));
        });
        if (selected) purchaseSupplier.value = selected;
        return result;
    }

    async function loadPurchaseProducts(search = "") {
        const selected = purchaseProduct.value;
        const currentOption = purchaseProduct.selectedOptions[0];
        const result = await listProducts({
            page: 1,
            pageSize: purchasePageSize,
            status: "active",
            search
        });
        purchaseProduct.replaceChildren(new Option("Selecciona un producto", ""));
        if (selected && currentOption &&
            !result.data.some(product => String(product.id_producto) === selected)) {
            purchaseProduct.add(new Option(currentOption.textContent, selected));
        }
        result.data.forEach(product => {
            purchaseProduct.add(new Option(product.nombre, String(product.id_producto)));
        });
        if (selected) purchaseProduct.value = selected;
        return result;
    }

    async function loadPurchaseCatalogs() {
        if (!canRegister) return;
        purchaseRegistrationFeedback.textContent = "";
        registrationNote.textContent = "Cargando los catálogos autorizados para registrar la compra.";
        try {
            const [suppliers, products] = await Promise.all([
                loadPurchaseSuppliers(purchaseSupplierSearch.value.trim()),
                loadPurchaseProducts(purchaseProductSearch.value.trim())
            ]);
            catalogsLoaded = suppliers.data.length > 0 && products.data.length > 0;
            purchaseFormFields.disabled = !catalogsLoaded;
            registrationNote.textContent = catalogsLoaded
                ? suppliers.total > purchasePageSize || products.total > purchasePageSize
                    ? "El costo unitario se captura como costo real. Usa los campos de búsqueda para encontrar elementos fuera de los primeros 100 resultados; la existencia cambia solo al confirmar la recepción."
                    : "El costo unitario se captura como costo real de esta compra. La existencia no cambia hasta confirmar su recepción."
                : "Se requiere al menos un proveedor y un producto activo para registrar compras.";
        } catch (error) {
            purchaseFormFields.disabled = true;
            purchaseRegistrationFeedback.textContent = error.message;
            registrationNote.textContent = "No se pudieron cargar los catálogos autorizados; el registro permanece bloqueado.";
        }
        renderPurchaseCart();
    }

    async function showPurchase(purchaseId) {
        const currentRequest = ++detailRequestId;
        detailEmpty.hidden = true;
        detail.hidden = false;
        historyFeedback.textContent = "";
        try {
            const purchase = await getPurchase(purchaseId);
            if (currentRequest !== detailRequestId) return;
            const details = Array.isArray(purchase.detalles) ? purchase.detalles : [];
            const fields = {
                number: purchase.id_compra,
                supplier: purchase.proveedor,
                document: "No registrado",
                date: purchase.fecha_compra
                    ? new Date(purchase.fecha_compra).toLocaleString()
                    : null,
                registeredBy: `${purchase.nombre || ""} ${purchase.apellido || ""}`.trim(),
                itemsCount: details.length,
                unitsCount: details.reduce((total, item) => total + Number(item.cantidad || 0), 0),
                total: purchase.total
            };
            detail.querySelectorAll("[data-purchase-field]").forEach(field => {
                const value = fields[field.dataset.purchaseField];
                if (value !== undefined) field.textContent = value ?? "—";
            });
            const state = detail.querySelector(".purchase-detail-status .purchase-status-pending");
            if (state) state.textContent = `Estado: ${purchase.estado || "No disponible"}`;

            const body = detail.querySelector(".purchase-detail-table tbody");
            if (body) {
                body.replaceChildren();
                if (details.length === 0) {
                    const row = document.createElement("tr");
                    const cell = document.createElement("td");
                    cell.colSpan = 5;
                    cell.className = "purchase-empty-cell";
                    cell.textContent = "La compra no tiene detalles disponibles.";
                    row.append(cell);
                    body.append(row);
                } else {
                    details.forEach(item => {
                        const row = document.createElement("tr");
                        [
                            item.id_producto,
                            item.producto,
                            item.cantidad,
                            item.precio_unitario,
                            item.subtotal
                        ].forEach(value => {
                            const cell = document.createElement("td");
                            cell.textContent = value ?? "—";
                            row.append(cell);
                        });
                        body.append(row);
                    });
                }
            }
        } catch (error) {
            if (currentRequest !== detailRequestId) return;
            detailEmpty.hidden = false;
            detail.hidden = true;
            historyFeedback.textContent = error.message;
        }
    }

    async function loadPurchases() {
        const currentRequest = ++requestId;
        historyState.textContent = "Consultando historial de compras autorizado por el Backend.";
        historyFeedback.textContent = "";
        try {
            const result = await listPurchases({ page: activePage, pageSize });
            if (currentRequest !== requestId) return;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== activePage) return loadPurchases();
            purchaseCount.textContent = `Total: ${result.total}`;
            totalPurchaseCount.textContent = String(result.total);
            pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
            previousPage.disabled = activePage <= 1 || pageCount === 0;
            nextPage.disabled = activePage >= pageCount || pageCount === 0;
            historyState.textContent = result.total
                ? "Historial consultado desde el Backend. Las compras pendientes pueden recibirse con autorización."
                : "No se encontraron compras registradas.";
            historyBody.replaceChildren();
            if (!result.data.length) {
                const row = document.createElement("tr");
                const cell = document.createElement("td");
                cell.colSpan = 6;
                cell.className = "purchase-empty-cell";
                cell.textContent = "No hay compras para mostrar.";
                row.append(cell);
                historyBody.append(row);
                detailEmpty.hidden = false;
                detail.hidden = true;
                return;
            }
            result.data.forEach(purchase => {
                const row = document.createElement("tr");
                row.tabIndex = 0;
                [
                    purchase.id_compra,
                    purchase.proveedor,
                    purchase.fecha_compra
                        ? new Date(purchase.fecha_compra).toLocaleString()
                        : "—",
                    purchase.total,
                    purchase.estado
                ].forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value ?? "—";
                    row.append(cell);
                });
                const actionCell = document.createElement("td");
                if (canRegister && purchase.estado === "PENDIENTE") {
                    const receiveButton = document.createElement("button");
                    receiveButton.type = "button";
                    receiveButton.textContent = "Confirmar recepción";
                    receiveButton.setAttribute(
                        "aria-label",
                        `Confirmar recepción de la compra ${purchase.id_compra}`
                    );
                    receiveButton.addEventListener("click", async event => {
                        event.stopPropagation();
                        const confirmed = window.confirm(
                            `¿Confirmas la recepción de la compra ${purchase.id_compra}? Esta acción aumentará las existencias.`
                        );
                        if (!confirmed) return;
                        receiveButton.disabled = true;
                        historyFeedback.textContent = "Confirmando recepción y actualizando existencias…";
                        try {
                            await receivePurchase(purchase.id_compra);
                            historyFeedback.textContent =
                                `Recepción de la compra ${purchase.id_compra} confirmada.`;
                            await loadPurchases();
                            await showPurchase(purchase.id_compra);
                        } catch (error) {
                            historyFeedback.textContent = error.message;
                            receiveButton.disabled = false;
                        }
                    });
                    actionCell.append(receiveButton);
                }
                row.append(actionCell);
                row.addEventListener("click", () => showPurchase(purchase.id_compra));
                row.addEventListener("keydown", event => {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        showPurchase(purchase.id_compra);
                    }
                });
                historyBody.append(row);
            });
        } catch (error) {
            if (currentRequest !== requestId) return;
            historyState.textContent = "No se pudo consultar el historial de compras.";
            historyFeedback.textContent = error.message;
            purchaseCount.textContent = "Total: —";
            totalPurchaseCount.textContent = "—";
            pageIndicator.textContent = "—";
            previousPage.disabled = true;
            nextPage.disabled = true;
            historyBody.replaceChildren();
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 6;
            cell.className = "purchase-empty-cell";
            cell.textContent = "No fue posible consultar las compras.";
            row.append(cell);
            historyBody.append(row);
        }
    }

    tabButtons.forEach(button => {
        button.addEventListener("click", () => selectSection(button.dataset.purchaseTab));
    });

    addPurchaseItem.addEventListener("click", () => {
        const productId = Number(purchaseProduct.value);
        const quantity = Number(purchaseQuantity.value);
        const unitPriceCents = amountToCents(purchaseUnitPrice.value);
        const productName = purchaseProduct.selectedOptions[0]?.textContent;
        if (!Number.isSafeInteger(productId) || productId <= 0 ||
            !Number.isSafeInteger(quantity) || quantity <= 0 ||
            unitPriceCents === null || !productName) {
            purchaseRegistrationFeedback.textContent =
                "Selecciona un producto e indica una cantidad y un costo unitario válido.";
            return;
        }
        if (cart.has(productId)) {
            purchaseRegistrationFeedback.textContent =
                "El producto ya está en la compra; cada producto debe aparecer una sola vez.";
            return;
        }
        cart.set(productId, {
            id_producto: productId,
            nombre: productName,
            cantidad: quantity,
            unitPriceCents
        });
        purchaseRegistrationFeedback.textContent = "";
        renderPurchaseCart();
    });

    searchPurchaseSuppliers.addEventListener("click", async () => {
        purchaseRegistrationFeedback.textContent = "";
        try {
            const result = await loadPurchaseSuppliers(purchaseSupplierSearch.value.trim());
            if (result.total > result.data.length) {
                purchaseRegistrationFeedback.textContent =
                    `Se muestran ${result.data.length} proveedores; refina la búsqueda para localizar el resto.`;
            }
        } catch (error) {
            purchaseRegistrationFeedback.textContent = error.message;
        }
    });
    searchPurchaseProducts.addEventListener("click", async () => {
        purchaseRegistrationFeedback.textContent = "";
        try {
            const result = await loadPurchaseProducts(purchaseProductSearch.value.trim());
            if (result.total > result.data.length) {
                purchaseRegistrationFeedback.textContent =
                    `Se muestran ${result.data.length} productos; refina la búsqueda para localizar el resto.`;
            }
        } catch (error) {
            purchaseRegistrationFeedback.textContent = error.message;
        }
    });

    purchaseSupplier.addEventListener("change", renderPurchaseCart);
    registrationForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (submitPurchase.disabled) return;
        purchaseSubmitting = true;
        purchaseFormFields.disabled = true;
        renderPurchaseCart();
        purchaseRegistrationFeedback.textContent = "Registrando compra pendiente…";
        try {
            const result = await createPurchase({
                id_proveedor: Number(purchaseSupplier.value),
                items: [...cart.values()].map(item => ({
                    id_producto: item.id_producto,
                    cantidad: item.cantidad,
                    precio_unitario: centsToAmount(item.unitPriceCents)
                }))
            });
            cart.clear();
            purchaseQuantity.value = "1";
            purchaseUnitPrice.value = "";
            purchaseRegistrationFeedback.textContent =
                `Compra ${result.id_compra} registrada como ${result.estado}. Las existencias no cambiaron.`;
            renderPurchaseCart();
            await loadPurchases();
            selectSection("history");
        } catch (error) {
            purchaseRegistrationFeedback.textContent = error.message;
        } finally {
            purchaseSubmitting = false;
            purchaseFormFields.disabled = !catalogsLoaded;
            renderPurchaseCart();
        }
    });

    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            loadPurchases();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        loadPurchases();
    });
    renderPurchaseCart();
    loadPurchaseCatalogs();
    loadPurchases();
}

initProtectedPage(initCompras);
