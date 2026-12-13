import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";
import { createProduct, getProduct, listCategories, listProducts } from "../services/commerceService.js";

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

function initProductos(pageContext) {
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
    const createButton = managementActions?.querySelector(".product-action--create");
    const editor = document.querySelector("#productEditor");
    const createForm = document.querySelector("#productCreateForm");
    const createSubmit = document.querySelector("#productCreateSubmit");
    const createCancel = document.querySelector("#productCreateCancel");
    const createFeedback = document.querySelector("#productCreateFeedback");
    const categorySelect = document.querySelector("#productCategory");
    const categoryPrevious = document.querySelector("#categoryPrevious");
    const categoryNext = document.querySelector("#categoryNext");
    const categoryPageIndicator = document.querySelector("#categoryPage");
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
        !createButton ||
        !editor ||
        !createForm ||
        !createSubmit ||
        !createCancel ||
        !createFeedback ||
        !categorySelect ||
        !categoryPrevious ||
        !categoryNext ||
        !categoryPageIndicator ||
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
    let categoryRequestId = 0;
    let categoryPage = 1;
    let savingProduct = false;

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Sesión de ${roleConfig.label} validada. La creación de productos requiere permisos del Backend.`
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
    const permissions = new Set((pageContext.permissions || []).map(permission => permission?.nombre));
    const canCreate = canShowManagement && permissions.has("productos.crear");
    managementActions.hidden = !canShowManagement;
    createButton.disabled = !canCreate;
    createButton.title = canCreate ? "" : "Se requiere el permiso productos.crear.";
    managerOnlyElements.forEach(element => {
        element.hidden = !canShowManagement;
    });
    purchasePriceElements.forEach(element => {
        element.hidden = true;
    });

    async function loadCategories() {
        const request = ++categoryRequestId;
        categorySelect.disabled = true;
        createSubmit.disabled = true;
        categoryPrevious.disabled = true;
        categoryNext.disabled = true;
        createFeedback.textContent = "Consultando categorías activas...";
        try {
            const result = await listCategories({ page: categoryPage, pageSize: 100, status: "active" });
            if (request !== categoryRequestId) return;
            if (result.page !== categoryPage || result.data.some(category =>
                !Number.isSafeInteger(category.id_categoria) || category.id_categoria < 1 ||
                typeof category.nombre !== "string" || category.estado !== true
            )) {
                throw new Error("El backend devolvió categorías inválidas.");
            }
            const pages = Math.ceil(result.total / 100);
            if (categoryPage > Math.max(pages, 1)) {
                categoryPage = Math.max(pages, 1);
                return loadCategories();
            }
            categorySelect.replaceChildren(new Option("Selecciona una categoría", ""));
            result.data.forEach(category => {
                categorySelect.add(new Option(category.nombre, String(category.id_categoria)));
            });
            categoryPageIndicator.textContent = pages ? `${categoryPage} / ${pages}` : "—";
            categoryPrevious.disabled = categoryPage <= 1;
            categoryNext.disabled = categoryPage >= pages;
            categorySelect.disabled = result.data.length === 0;
            createSubmit.disabled = result.data.length === 0;
            createFeedback.textContent = result.data.length
                ? "Selecciona una categoría activa."
                : "No hay categorías activas disponibles. Se necesita una categoría para crear el producto.";
        } catch (error) {
            if (request !== categoryRequestId) return;
            categorySelect.replaceChildren(new Option("Categorías no disponibles", ""));
            categoryPageIndicator.textContent = "—";
            createFeedback.textContent = `No se pudieron cargar las categorías: ${error.message}`;
        }
    }

    createButton.addEventListener("click", () => {
        if (!canCreate || savingProduct) return;
        editor.hidden = false;
        createForm.reset();
        categoryPage = 1;
        void loadCategories();
    });
    createCancel.addEventListener("click", () => {
        if (savingProduct) return;
        categoryRequestId += 1;
        editor.hidden = true;
        createForm.reset();
        createFeedback.textContent = "";
    });
    categoryPrevious.addEventListener("click", () => {
        if (!savingProduct && categoryPage > 1) {
            categoryPage -= 1;
            void loadCategories();
        }
    });
    categoryNext.addEventListener("click", () => {
        if (!savingProduct && !categoryNext.disabled) {
            categoryPage += 1;
            void loadCategories();
        }
    });
    createForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (!canCreate || savingProduct || createSubmit.disabled) return;
        const name = document.querySelector("#productName").value.trim();
        const purchasePrice = document.querySelector("#productPurchasePrice").value;
        const salePrice = document.querySelector("#productSalePrice").value;
        const categoryId = Number(categorySelect.value);
        const amountPattern = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;
        if (!name || !Number.isSafeInteger(categoryId) || categoryId < 1 ||
            !amountPattern.test(purchasePrice) || !amountPattern.test(salePrice)) {
            createFeedback.textContent = "Completa el nombre, la categoría y los precios válidos con hasta dos decimales.";
            return;
        }
        const body = {
            nombre: name,
            id_categoria: categoryId,
            precio_compra: purchasePrice,
            precio_venta: salePrice,
            codigo_barras: document.querySelector("#productBarcode").value.trim(),
            descripcion: document.querySelector("#productDescription").value.trim()
        };
        savingProduct = true;
        createSubmit.disabled = true;
        createCancel.disabled = true;
        categorySelect.disabled = true;
        categoryPrevious.disabled = true;
        categoryNext.disabled = true;
        createFeedback.textContent = "Creando producto...";
        try {
            await createProduct(body);
            editor.hidden = true;
            createForm.reset();
            activePage = 1;
            await loadProducts();
            feedback.textContent = "Producto creado. Registra y recibe una compra para agregar existencias.";
        } catch (error) {
            createFeedback.textContent = error.status === 0 || error.status >= 500 ||
                (error.status >= 200 && error.status < 300)
                ? "No se pudo confirmar la creación. Consulta el catálogo antes de volver a intentarlo."
                : `No se pudo crear el producto: ${error.message}`;
            categorySelect.disabled = false;
            createSubmit.disabled = false;
            categoryPrevious.disabled = categoryPage <= 1;
            categoryNext.disabled = categoryPageIndicator.textContent === "—" ||
                categoryPage >= Number(categoryPageIndicator.textContent.split(" / ")[1]);
        } finally {
            savingProduct = false;
            createCancel.disabled = false;
        }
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
