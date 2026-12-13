import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";
import { getProduct, listProducts } from "../services/commerceService.js";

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
    const detailEmptyMessage = detailEmpty?.querySelector("p");
    const detail = document.querySelector("#productDetail");
    const listNote = document.querySelector("#productListNote");
    const kpiValues = document.querySelectorAll(".product-kpi .kpi__value");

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
        !detailEmptyMessage ||
        !detail ||
        !listNote ||
        kpiValues.length < 3
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Productos.");
        return;
    }

    const purchasePriceElements = document.querySelectorAll('[data-sensitive="purchase-price"]');
    const managerOnlyElements = document.querySelectorAll("[data-manager-only]");
    let activePage = 1;
    let selectedProduct = null;
    let totalRecords = 0;
    let requestId = 0;
    let detailRequestId = 0;

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Sesión de ${roleConfig.label} validada. El catálogo se consulta con permisos del Backend; las operaciones siguen deshabilitadas.`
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

    function renderProductDetails(product) {
        const values = {
            name: product.nombre,
            sku: product.codigo_barras,
            category: product.categoria,
            supplier: product.proveedores,
            salePrice: product.precio_venta,
            status: product.estado ? "Activo" : "Inactivo",
            description: product.descripcion
        };
        document.querySelectorAll("[data-product-field]").forEach(field => {
            field.textContent = values[field.dataset.productField] ?? "—";
        });
    }

    function clearProductDetails() {
        selectedProduct = null;
        detailRequestId += 1;
        detailEmpty.hidden = false;
        detail.hidden = true;
        detailEmptyMessage.textContent = "Selecciona un producto cuando el catálogo esté disponible.";
    }

    async function loadProductDetails(product) {
        selectedProduct = product;
        const currentRequest = ++detailRequestId;
        detailEmpty.hidden = false;
        detail.hidden = true;
        detailEmptyMessage.textContent = "Consultando detalle del producto.";

        try {
            const result = await getProduct(product.id);
            if (currentRequest !== detailRequestId || selectedProduct?.id !== product.id) return;
            detailEmpty.hidden = true;
            detail.hidden = false;
            renderProductDetails(result);
        } catch (error) {
            if (currentRequest !== detailRequestId || selectedProduct?.id !== product.id) return;
            detailEmptyMessage.textContent = "No se pudo consultar el detalle del producto.";
            feedback.textContent = error.message;
        }
    }

    function renderProducts(emptyMessage = "No se encontraron productos para estos filtros.") {
        const pageCount = Math.ceil(totalRecords / pageSize);
        activePage = Math.min(activePage, Math.max(pageCount, 1));

        productCount.textContent = `${totalRecords} productos`;
        pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
        previousPage.disabled = activePage <= 1 || pageCount === 0;
        nextPage.disabled = activePage >= pageCount || pageCount === 0;

        tableBody.replaceChildren();
        const pageProducts = products;

        if (pageProducts.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            const columnCount = canShowManagement ? 8 : 7;

            cell.colSpan = columnCount;
            cell.className = "product-empty-cell";
            cell.textContent = emptyMessage;
            row.append(cell);
            tableBody.append(row);
            clearProductDetails();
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

            row.addEventListener("click", () => loadProductDetails(product));
            row.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    loadProductDetails(product);
                }
            });
            tableBody.append(row);
        });
    }

    async function loadProducts() {
        const currentRequest = ++requestId;
        const search = searchInput.value.trim();
        const status = statusFilter.value;
        feedback.textContent = "";
        listNote.textContent = "Consultando productos autorizados por el Backend.";
        try {
            const [result, all, active, inactive] = await Promise.all([
                listProducts({ page: activePage, pageSize, search, status }),
                listProducts({ page: 1, pageSize: 1 }),
                listProducts({ page: 1, pageSize: 1, status: "active" }),
                listProducts({ page: 1, pageSize: 1, status: "inactive" })
            ]);
            if (currentRequest !== requestId) return;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== activePage) return loadProducts();
            products.splice(0, products.length, ...result.data.map(product => ({
                id: product.id_producto,
                name: product.nombre,
                sku: product.codigo_barras,
                category: product.categoria,
                supplier: product.proveedores,
                salePrice: product.precio_venta,
                status: product.estado ? "active" : "inactive",
                description: product.descripcion
            })));
            totalRecords = result.total;
            selectedProduct = products.find(product => product.id === selectedProduct?.id) || null;
            kpiValues[0].textContent = String(all.total);
            kpiValues[1].textContent = String(active.total);
            kpiValues[2].textContent = String(inactive.total);
            listNote.textContent = result.total
                ? "Productos consultados desde el Backend."
                : "No se encontraron productos para esta consulta.";
            renderProducts();
            if (selectedProduct) loadProductDetails(selectedProduct);
        } catch (error) {
            if (currentRequest !== requestId) return;
            products.splice(0);
            totalRecords = 0;
            listNote.textContent = "No se pudo cargar el catálogo de productos.";
            feedback.textContent = error.message;
            renderProducts("No fue posible consultar los productos.");
            clearProductDetails();
            kpiValues.forEach(value => { value.textContent = "—"; });
        }
    }

    filterForm.addEventListener("submit", event => {
        event.preventDefault();
        activePage = 1;
        loadProducts();
    });
    searchInput.addEventListener("input", () => {
        feedback.textContent = "";
    });
    statusFilter.addEventListener("change", () => {
        activePage = 1;
        loadProducts();
    });
    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            loadProducts();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        loadProducts();
    });

    loadProducts();
}

initProtectedPage(initProductos);
