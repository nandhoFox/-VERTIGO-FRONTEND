import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";
import {
    createSupplier,
    getSupplier,
    listSupplierProducts,
    listSuppliers,
    updateSupplier
} from "../services/commerceService.js";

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

function initProveedores(pageContext) {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const context = Object.prototype.hasOwnProperty.call(roleContexts, role) ? role : "";
    const roleConfig = context ? roleContexts[context] : null;
    const permissions = new Set(
        Array.isArray(pageContext?.permissions)
            ? pageContext.permissions.map(permission => permission?.nombre).filter(name => typeof name === "string")
            : []
    );
    const canCreateSupplier = permissions.has("proveedores.crear");
    const canUpdateSupplier = permissions.has("proveedores.actualizar");
    const canManageSuppliers =
        (context === "propietario" || context === "administrador") &&
        (canCreateSupplier || canUpdateSupplier);
    const navigation = document.querySelector("#supplierNav");
    const dashboardBrand = document.querySelector("#dashboardBrand");
    const sidebarRole = document.querySelector("#sidebarRole");
    const profileRole = document.querySelector("#profileRole");
    const roleHeading = document.querySelector("#suppliersRoleHeading");
    const roleContextNote = document.querySelector("#roleContextNote");
    const managementActions = document.querySelector("#supplierManagementActions");
    const createButton = managementActions?.querySelector(".supplier-action--create");
    const editButton = managementActions?.querySelector(".supplier-action--edit");
    const supplierEditor = document.querySelector("#supplierEditor");
    const supplierForm = document.querySelector("#supplierForm");
    const supplierEditorTitle = document.querySelector("#supplierEditorTitle");
    const supplierEditorFeedback = document.querySelector("#supplierEditorFeedback");
    const supplierSaveButton = document.querySelector("#supplierSaveButton");
    const supplierCancelButton = document.querySelector("#supplierCancelButton");
    const supplierName = document.querySelector("#supplierName");
    const supplierDocument = document.querySelector("#supplierDocument");
    const supplierPhone = document.querySelector("#supplierPhone");
    const supplierEmail = document.querySelector("#supplierEmail");
    const supplierAddress = document.querySelector("#supplierAddress");
    const filterForm = document.querySelector("#supplierFilters");
    const searchInput = document.querySelector("#supplierSearch");
    const statusFilter = document.querySelector("#supplierStatus");
    const feedback = document.querySelector("#supplierFeedback");
    const tableBody = document.querySelector("#supplierTableBody");
    const listNote = document.querySelector("#supplierListNote");
    const supplierCount = document.querySelector("#supplierCount");
    const pageIndicator = document.querySelector("#pageIndicator");
    const previousPage = document.querySelector("#previousPage");
    const nextPage = document.querySelector("#nextPage");
    const detailEmpty = document.querySelector("#supplierDetailEmpty");
    const detail = document.querySelector("#supplierDetail");
    const kpiValues = document.querySelectorAll(".supplier-kpi .kpi__value");

    if (
        !navigation ||
        !dashboardBrand ||
        !sidebarRole ||
        !profileRole ||
        !roleHeading ||
        !roleContextNote ||
        !managementActions ||
        !createButton ||
        !editButton ||
        !supplierEditor ||
        !supplierForm ||
        !supplierEditorTitle ||
        !supplierEditorFeedback ||
        !supplierSaveButton ||
        !supplierCancelButton ||
        !supplierName ||
        !supplierDocument ||
        !supplierPhone ||
        !supplierEmail ||
        !supplierAddress ||
        !filterForm ||
        !searchInput ||
        !statusFilter ||
        !feedback ||
        !tableBody ||
        !listNote ||
        !supplierCount ||
        !pageIndicator ||
        !previousPage ||
        !nextPage ||
        !detailEmpty ||
        !detail ||
        kpiValues.length < 3
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Proveedores.");
        return;
    }

    sidebarRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    profileRole.textContent = roleConfig ? roleConfig.label : "Rol no disponible";
    roleHeading.textContent = roleConfig ? roleConfig.label : "Contexto de rol pendiente";
    roleContextNote.textContent = roleConfig
        ? `Sesión de ${roleConfig.label} validada. La creación y edición dependen de permisos efectivos del Backend; cambio de estado y CSV siguen pendientes.`
        : "No se recibió un contexto de rol válido. La consulta requiere autorización efectiva del Backend.";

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

    managementActions.hidden = !canManageSuppliers;
    createButton.disabled = !canCreateSupplier;
    editButton.disabled = !canUpdateSupplier;
    document.querySelectorAll("[data-manager-only]").forEach(element => {
        element.hidden = !canManageSuppliers;
    });

    const pageSize = 8;
    let activePage = 1;
    let requestId = 0;
    let detailRequestId = 0;
    let selectedSupplierId = null;
    let editingSupplierId = null;
    let isSavingSupplier = false;

    function updateSupplierActionState() {
        createButton.disabled = !canCreateSupplier || isSavingSupplier;
        editButton.disabled = !canUpdateSupplier || selectedSupplierId === null || isSavingSupplier;
    }

    function openCreateSupplierForm() {
        if (!canCreateSupplier || isSavingSupplier) return;
        editingSupplierId = null;
        supplierForm.reset();
        supplierEditorTitle.textContent = "Nuevo proveedor";
        supplierSaveButton.textContent = "Crear proveedor";
        supplierEditorFeedback.textContent = "";
        supplierEditor.hidden = false;
        supplierName.focus();
    }

    async function openEditSupplierForm() {
        if (!canUpdateSupplier || selectedSupplierId === null || isSavingSupplier) return;
        const supplierId = selectedSupplierId;
        editButton.disabled = true;
        feedback.textContent = "";
        supplierEditorFeedback.textContent = "";
        try {
            const supplier = await getSupplier(supplierId);
            if (selectedSupplierId !== supplierId) return;
            editingSupplierId = supplierId;
            supplierName.value = supplier.nombre || "";
            supplierDocument.value = supplier.documento || "";
            supplierPhone.value = supplier.telefono || "";
            supplierEmail.value = supplier.correo || "";
            supplierAddress.value = supplier.direccion || "";
            supplierEditorTitle.textContent = "Editar proveedor";
            supplierSaveButton.textContent = "Guardar cambios";
            supplierEditor.hidden = false;
            supplierName.focus();
        } catch (error) {
            feedback.textContent = error.message;
        } finally {
            updateSupplierActionState();
        }
    }

    async function showSupplierDetail(supplier) {
        selectedSupplierId = supplier?.id_proveedor ?? null;
        updateSupplierActionState();
        tableBody.querySelectorAll("[data-supplier-row]").forEach(row => {
            const selected = row.dataset.supplierRow === String(selectedSupplierId);
            row.setAttribute("aria-selected", String(selected));
            const action = row.querySelector("[data-supplier-action]");
            if (action) action.textContent = selected ? "Seleccionado" : "Seleccionar fila";
        });
        detailEmpty.hidden = Boolean(supplier);
        detail.hidden = !supplier;
        if (!supplier) return;

        const currentRequest = ++detailRequestId;
        const fields = {
            name: supplier.nombre,
            status: supplier.estado ? "Activo" : "Inactivo",
            document: supplier.documento,
            phone: supplier.telefono,
            email: supplier.correo,
            address: supplier.direccion,
            createdAt: supplier.fecha_creacion
                ? new Date(supplier.fecha_creacion).toLocaleDateString()
                : null
        };
        detail.querySelectorAll("[data-supplier-field]").forEach(field => {
            const value = fields[field.dataset.supplierField];
            if (value !== undefined) field.textContent = value || "—";
        });
        const productCountField = detail.querySelector('[data-supplier-field="productsCount"]');
        if (productCountField) productCountField.textContent = "Consultando…";
        try {
            const [fullSupplier, products] = await Promise.all([
                getSupplier(supplier.id_proveedor),
                listSupplierProducts(supplier.id_proveedor, { page: 1, pageSize: 1 })
            ]);
            if (currentRequest !== detailRequestId || selectedSupplierId !== supplier.id_proveedor) return;
            const fullFields = {
                name: fullSupplier.nombre,
                status: fullSupplier.estado ? "Activo" : "Inactivo",
                document: fullSupplier.documento,
                phone: fullSupplier.telefono,
                email: fullSupplier.correo,
                address: fullSupplier.direccion,
                createdAt: fullSupplier.fecha_creacion
                    ? new Date(fullSupplier.fecha_creacion).toLocaleDateString()
                    : null,
                productsCount: String(products.total)
            };
            detail.querySelectorAll("[data-supplier-field]").forEach(field => {
                const value = fullFields[field.dataset.supplierField];
                if (value !== undefined) field.textContent = value || "—";
            });
        } catch (error) {
            if (currentRequest !== detailRequestId) return;
            if (productCountField) productCountField.textContent = "No disponible";
            feedback.textContent = error.message;
        }
    }

    function renderSuppliers(suppliers, total) {
        tableBody.replaceChildren();
        if (!suppliers.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = canManageSuppliers ? 7 : 6;
            cell.className = "supplier-empty-cell";
            cell.textContent = "No se encontraron proveedores para estos filtros.";
            row.append(cell);
            tableBody.append(row);
            showSupplierDetail(null);
            return;
        }
        suppliers.forEach((supplier, index) => {
            const row = document.createElement("tr");
            row.tabIndex = 0;
            row.dataset.supplierRow = String(supplier.id_proveedor);
            row.setAttribute("aria-selected", String(supplier.id_proveedor === selectedSupplierId));
            const values = [
                String((activePage - 1) * pageSize + index + 1),
                supplier.nombre,
                supplier.documento,
                supplier.telefono,
                supplier.correo,
                supplier.estado ? "Activo" : "Inactivo"
            ];
            values.forEach((value, valueIndex) => {
                const cell = document.createElement("td");
                if (valueIndex === 5) {
                    cell.className = `supplier-status--${supplier.estado ? "active" : "inactive"}`;
                }
                cell.textContent = value || "—";
                row.append(cell);
            });
            if (canManageSuppliers) {
                const actionCell = document.createElement("td");
                actionCell.dataset.supplierAction = "";
                actionCell.textContent = supplier.id_proveedor === selectedSupplierId
                    ? "Seleccionado"
                    : "Seleccionar fila";
                row.append(actionCell);
            }
            row.addEventListener("click", () => showSupplierDetail(supplier));
            row.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    showSupplierDetail(supplier);
                }
            });
            tableBody.append(row);
        });
    }

    async function loadSuppliers() {
        const currentRequest = ++requestId;
        feedback.textContent = "";
        listNote.textContent = "Consultando proveedores autorizados por el Backend.";
        try {
            const [result, all, active, inactive] = await Promise.all([
                listSuppliers({
                    page: activePage,
                    pageSize,
                    search: searchInput.value,
                    status: statusFilter.value
                }),
                listSuppliers({ page: 1, pageSize: 1 }),
                listSuppliers({ page: 1, pageSize: 1, status: "active" }),
                listSuppliers({ page: 1, pageSize: 1, status: "inactive" })
            ]);
            if (currentRequest !== requestId) return false;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== activePage) return loadSuppliers();
            kpiValues[0].textContent = String(all.total);
            kpiValues[1].textContent = String(active.total);
            kpiValues[2].textContent = String(inactive.total);
            supplierCount.textContent = `Total: ${result.total}`;
            pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
            previousPage.disabled = activePage <= 1 || pageCount === 0;
            nextPage.disabled = activePage >= pageCount || pageCount === 0;
            listNote.textContent = result.total
                ? "Proveedores consultados desde el Backend."
                : "No se encontraron proveedores para esta consulta.";
            renderSuppliers(result.data, result.total);
            if (selectedSupplierId !== null) {
                const selected = result.data.find(supplier => supplier.id_proveedor === selectedSupplierId);
                if (selected) {
                    showSupplierDetail(selected);
                } else {
                    showSupplierDetail(null);
                }
            }
            return true;
        } catch (error) {
            if (currentRequest !== requestId) return false;
            listNote.textContent = "No se pudo cargar el catálogo de proveedores.";
            feedback.textContent = error.message;
            tableBody.replaceChildren();
            supplierCount.textContent = "Total: —";
            pageIndicator.textContent = "—";
            previousPage.disabled = true;
            nextPage.disabled = true;
            kpiValues.forEach(value => { value.textContent = "—"; });
            showSupplierDetail(null);
            return false;
        }
    }

    createButton.addEventListener("click", openCreateSupplierForm);
    editButton.addEventListener("click", openEditSupplierForm);
    supplierCancelButton.addEventListener("click", () => {
        if (isSavingSupplier) return;
        supplierEditor.hidden = true;
        supplierForm.reset();
        supplierEditorFeedback.textContent = "";
        editingSupplierId = null;
    });
    supplierForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (isSavingSupplier) return;
        if (
            (editingSupplierId === null && !canCreateSupplier) ||
            (editingSupplierId !== null && !canUpdateSupplier)
        ) {
            supplierEditorFeedback.textContent = "La sesión no tiene permiso para esta operación.";
            return;
        }

        const body = {
            nombre: supplierName.value.trim(),
            documento: supplierDocument.value.trim(),
            telefono: supplierPhone.value.trim(),
            correo: supplierEmail.value.trim(),
            direccion: supplierAddress.value.trim()
        };
        isSavingSupplier = true;
        supplierSaveButton.disabled = true;
        supplierCancelButton.disabled = true;
        supplierEditorFeedback.textContent = "Guardando proveedor…";
        updateSupplierActionState();
        try {
            const saved = editingSupplierId === null
                ? await createSupplier(body)
                : await updateSupplier(editingSupplierId, body);
            const wasCreated = editingSupplierId === null;
            editingSupplierId = null;
            supplierEditor.hidden = true;
            supplierForm.reset();
            selectedSupplierId = saved.id_proveedor;
            const refreshed = await loadSuppliers();
            feedback.textContent = refreshed
                ? wasCreated ? "Proveedor creado correctamente." : "Proveedor actualizado correctamente."
                : "El proveedor se guardó, pero no se pudo actualizar el listado.";
        } catch (error) {
            supplierEditorFeedback.textContent = error.message;
        } finally {
            isSavingSupplier = false;
            supplierSaveButton.disabled = false;
            supplierCancelButton.disabled = false;
            updateSupplierActionState();
        }
    });

    filterForm.addEventListener("submit", event => {
        event.preventDefault();
        activePage = 1;
        loadSuppliers();
    });
    searchInput.addEventListener("input", () => {
        feedback.textContent = "";
    });
    statusFilter.addEventListener("change", () => {
        activePage = 1;
        loadSuppliers();
    });
    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            loadSuppliers();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        loadSuppliers();
    });
    loadSuppliers();
}

initProtectedPage(initProveedores);
