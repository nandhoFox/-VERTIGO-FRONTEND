import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";
import { createCategory, listCategories } from "../services/commerceService.js";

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
            ["Categorías", "categorias.svg", "categories"],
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
            ["Productos", "productos.svg"],
            ["Categorías", "categorias.svg", "categories"],
            ["Proveedores", "proveedores.svg"],
            ["Usuarios", "usuarios-blanco.svg"],
            ["Reportes", "reportes.svg"],
            ["Auditoría", "auditoria.svg"]
        ]
    }
};

function initCategorias(pageContext) {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const context = Object.prototype.hasOwnProperty.call(roleContexts, role) ? role : "";
    const roleConfig = context ? roleContexts[context] : null;
    const navigation = document.querySelector("#categoryNav");
    const dashboardBrand = document.querySelector("#dashboardBrand");
    const sidebarRole = document.querySelector("#sidebarRole");
    const profileRole = document.querySelector("#profileRole");
    const roleHeading = document.querySelector("#categoriesRoleHeading");
    const roleContextNote = document.querySelector("#roleContextNote");
    const managementActions = document.querySelector("#categoryManagementActions");
    const createButton = managementActions?.querySelector(".category-action--create");
    const editor = document.querySelector("#categoryEditor");
    const createForm = document.querySelector("#categoryCreateForm");
    const createSubmit = document.querySelector("#categoryCreateSubmit");
    const createCancel = document.querySelector("#categoryCreateCancel");
    const createFeedback = document.querySelector("#categoryCreateFeedback");
    const categoryName = document.querySelector("#categoryName");
    const categoryDescription = document.querySelector("#categoryDescription");
    const filterForm = document.querySelector("#categoryFilters");
    const searchInput = document.querySelector("#categorySearch");
    const statusFilter = document.querySelector("#categoryStatus");
    const feedback = document.querySelector("#categoryFeedback");
    const tableBody = document.querySelector("#categoryTableBody");
    const listNote = document.querySelector("#categoryListNote");
    const categoryCount = document.querySelector("#categoryCount");
    const pageIndicator = document.querySelector("#pageIndicator");
    const previousPage = document.querySelector("#previousPage");
    const nextPage = document.querySelector("#nextPage");
    const kpiValues = document.querySelectorAll(".category-kpi .kpi__value");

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
        !categoryName ||
        !categoryDescription ||
        !filterForm ||
        !searchInput ||
        !statusFilter ||
        !feedback ||
        !tableBody ||
        !listNote ||
        !categoryCount ||
        !pageIndicator ||
        !previousPage ||
        !nextPage ||
        kpiValues.length < 3
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Categorías.");
        return;
    }

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Sesión de ${roleConfig.label} validada. La creación de categorías requiere autorización del Backend.`
        : "No se recibió un contexto de rol válido. La consulta requiere autorización efectiva del Backend.";

    dashboardBrand.href = roleConfig ? roleConfig.dashboardHref : "./index-categorias.html";
    dashboardBrand.setAttribute(
        "aria-label",
        roleConfig ? `VERTIGO, Dashboard ${roleConfig.label}` : "VERTIGO"
    );

    navigation.replaceChildren();
    const menuItems = roleConfig
        ? roleConfig.menu
        : [["Categorías", "categorias.svg", "categories"]];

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
        } else if (key === "categories") {
            link.href = `./index-categorias.html?role=${encodeURIComponent(context)}`;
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
    const canCreate = canShowManagement && permissions.has("categorias.crear");
    managementActions.hidden = !canShowManagement;
    createButton.disabled = !canCreate;
    createButton.title = canCreate ? "" : "Se requiere el permiso categorias.crear.";
    document.querySelectorAll("[data-manager-only]").forEach(element => {
        element.hidden = !canShowManagement;
    });

    const pageSize = 8;
    let activePage = 1;
    let requestId = 0;
    let selectedCategory = null;
    let savingCategory = false;

    function showCategoryDetail(category) {
        selectedCategory = category;
        const empty = document.querySelector("#categoryDetailEmpty");
        const detail = document.querySelector("#categoryDetail");
        if (!empty || !detail) return;
        empty.hidden = Boolean(category);
        detail.hidden = !category;
        if (!category) return;
        const values = {
            name: category.nombre,
            status: category.estado ? "Activa" : "Inactiva",
            productsCount: String(category.productos_count ?? 0),
            description: category.descripcion || "—"
        };
        detail.querySelectorAll("[data-category-field]").forEach(field => {
            const value = values[field.dataset.categoryField];
            if (value !== undefined) field.textContent = value;
        });
    }

    function renderCategories(categories, total) {
        tableBody.replaceChildren();
        if (!categories.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = canShowManagement ? 6 : 5;
            cell.className = "category-empty-cell";
            cell.textContent = "No se encontraron categorías para estos filtros.";
            row.append(cell);
            tableBody.append(row);
            showCategoryDetail(null);
            return;
        }

        categories.forEach((category, index) => {
            const row = document.createElement("tr");
            row.tabIndex = 0;
            row.setAttribute("aria-selected", String(category === selectedCategory));
            const values = [
                String((activePage - 1) * pageSize + index + 1),
                category.nombre,
                category.descripcion || "—",
                category.estado ? "Activa" : "Inactiva",
                String(category.productos_count ?? 0)
            ];
            values.forEach((value, valueIndex) => {
                const cell = document.createElement("td");
                if (valueIndex === 3) {
                    const status = document.createElement("span");
                    status.className = `category-status category-status--${category.estado ? "active" : "inactive"}`;
                    status.textContent = value;
                    cell.append(status);
                } else {
                    cell.textContent = value;
                }
                row.append(cell);
            });
            if (canShowManagement) {
                const actionCell = document.createElement("td");
                actionCell.textContent = "Pendiente";
                row.append(actionCell);
            }
            row.addEventListener("click", () => showCategoryDetail(category));
            row.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    showCategoryDetail(category);
                }
            });
            tableBody.append(row);
        });
    }

    async function loadCategories() {
        const currentRequest = ++requestId;
        const search = searchInput.value;
        const status = statusFilter.value;
        feedback.textContent = "";
        listNote.textContent = "Consultando categorías autorizadas por el Backend.";
        try {
            const [result, all, active, inactive] = await Promise.all([
                listCategories({ page: activePage, pageSize, search, status }),
                listCategories({ page: 1, pageSize: 1 }),
                listCategories({ page: 1, pageSize: 1, status: "active" }),
                listCategories({ page: 1, pageSize: 1, status: "inactive" })
            ]);
            if (currentRequest !== requestId) return;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== activePage) {
                return loadCategories();
            }
            kpiValues[0].textContent = String(all.total);
            kpiValues[1].textContent = String(active.total);
            kpiValues[2].textContent = String(inactive.total);
            categoryCount.textContent = `Total: ${result.total}`;
            pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
            previousPage.disabled = activePage <= 1 || pageCount === 0;
            nextPage.disabled = activePage >= pageCount || pageCount === 0;
            listNote.textContent = result.total
                ? "Categorías consultadas desde el Backend."
                : "No se encontraron categorías para la consulta.";
            renderCategories(result.data, result.total);
        } catch (error) {
            if (currentRequest !== requestId) return;
            listNote.textContent = "No se pudo cargar el catálogo de categorías.";
            feedback.textContent = error.message;
            tableBody.replaceChildren();
            showCategoryDetail(null);
            categoryCount.textContent = "Total: —";
            pageIndicator.textContent = "—";
            previousPage.disabled = true;
            nextPage.disabled = true;
            kpiValues.forEach(value => { value.textContent = "—"; });
        }
    }

    createButton.addEventListener("click", () => {
        if (!canCreate) return;
        editor.hidden = false;
        createFeedback.textContent = "";
        categoryName.focus();
    });
    createCancel.addEventListener("click", () => {
        if (savingCategory) return;
        createForm.reset();
        createFeedback.textContent = "";
        editor.hidden = true;
    });
    createForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (!canCreate || savingCategory) return;
        const nombre = categoryName.value.trim();
        if (!nombre) {
            createFeedback.textContent = "Ingresa un nombre para la categoría.";
            categoryName.focus();
            return;
        }
        savingCategory = true;
        createSubmit.disabled = true;
        createCancel.disabled = true;
        createFeedback.textContent = "Creando categoría...";
        try {
            await createCategory({ nombre, descripcion: categoryDescription.value.trim() });
            createForm.reset();
            createFeedback.textContent = "Categoría creada correctamente.";
            searchInput.value = "";
            statusFilter.value = "";
            activePage = 1;
            await loadCategories();
        } catch (error) {
            createFeedback.textContent = `${error.message} Consulta el catálogo antes de reintentar si no estás seguro de que se creó.`;
        } finally {
            savingCategory = false;
            createSubmit.disabled = false;
            createCancel.disabled = false;
        }
    });

    filterForm.addEventListener("submit", event => {
        event.preventDefault();
        activePage = 1;
        loadCategories();
    });
    searchInput.addEventListener("input", () => {
        feedback.textContent = "";
    });
    statusFilter.addEventListener("change", () => {
        activePage = 1;
        loadCategories();
    });
    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            loadCategories();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        loadCategories();
    });
    loadCategories();
}

initProtectedPage(initCategorias);
