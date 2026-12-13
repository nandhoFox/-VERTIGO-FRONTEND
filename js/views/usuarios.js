import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";
import {
    changeUserStatus,
    createUser,
    getUser,
    listPermissions,
    listRoles,
    listUserHistory,
    listUsers,
    resetUserPassword,
    updateUser
} from "../services/commerceService.js";

const pageSize = 8;
const backendRoleNames = {
    propietario: "Propietario",
    administrador: "Administrador",
    vendedor: "Vendedor"
};
const roleSlugs = {
    Propietario: "propietario",
    Administrador: "administrador",
    Vendedor: "vendedor"
};

export function userActionPolicy(role, permissions, targetRole) {
    const names = new Set(permissions.map(permission => permission?.nombre));
    const manageable = role === "propietario"
        ? targetRole === "Administrador" || targetRole === "Vendedor"
        : role === "administrador" && targetRole === "Vendedor";
    return {
        edit: manageable && names.has("usuarios.actualizar"),
        status: manageable && names.has("usuarios.cambiar_estado"),
        reset: manageable && role === "propietario" && names.has("usuarios.restablecer_password"),
        history: manageable && names.has("usuarios.consultar") && names.has("auditoria.consultar")
    };
}

export function isValidInitialPassword(password) {
    const length = Array.from(password).length;
    return length >= 12 && length <= 128;
}

function initUsuarios(context) {
    initSidebar();
    initNotifications();

    const element = selector => {
        const found = document.querySelector(selector);
        if (!found) throw new Error(`No se encontró el elemento requerido: ${selector}`);
        return found;
    };
    const tabs = [...document.querySelectorAll("[data-user-tab]")];
    const panels = [...document.querySelectorAll("[data-user-panel]")];
    const permissions = Array.isArray(context.permissions) ? context.permissions : [];
    const permissionNames = new Set(permissions.map(permission => permission?.nombre));
    const role = context.role;
    const searchForm = element("#usersSearch");
    const queryInput = element("#userQuery");
    const roleFilter = element("#roleFilter");
    const statusFilter = element("#statusFilter");
    const usersCount = element("#usersCount");
    const pageIndicator = element("#pageIndicator");
    const previousPage = element("#previousPage");
    const nextPage = element("#nextPage");
    const usersListNote = element("#usersListNote");
    const tableBody = element("#usersTableBody");
    const registrationForm = element("#userRegistrationForm");
    const registrationFeedback = element("#registrationFeedback");
    const registrationRole = element("#newUserRole");
    const passwordInput = element("#newPassword");
    const passwordToggle = element("#togglePassword");
    const roleNote = element("#roleAssignmentNote");
    const kpiValues = document.querySelectorAll(".users-kpi .kpi__value");
    const editor = element("#userEditor");
    const editForm = element("#userEditForm");
    const editFeedback = element("#userEditFeedback");
    const resetForm = element("#passwordResetForm");
    const resetAccount = element("#recoveryAccount");
    const resetPassword = element("#resetPassword");
    const resetFeedback = element("#passwordResetFeedback");
    const historyFeedback = element("#usersHistoryFeedback");
    const historyBody = element("#usersHistoryBody");
    const historyPrevious = element("#usersHistoryPrevious");
    const historyNext = element("#usersHistoryNext");
    const historyPageIndicator = element("#usersHistoryPage");
    const rolesFeedback = element("#rolesFeedback");
    const rolesCatalog = element("#rolesCatalog");
    const permissionsCatalog = element("#permissionsCatalog");
    if (!tabs.length || !panels.length || kpiValues.length < 4) {
        throw new Error("No se encontró la estructura del módulo Usuarios.");
    }

    if (role === "administrador") {
        const recoveryTab = tabs.find(tab => tab.dataset.userTab === "recovery");
        if (recoveryTab) {
            recoveryTab.remove();
            tabs.splice(tabs.indexOf(recoveryTab), 1);
        }
        roleFilter.querySelector('option[value="propietario"]')?.remove();
        roleFilter.querySelector('option[value="administrador"]')?.remove();
    }

    const canCreateRole = name =>
        (role === "propietario" && name === "Administrador" &&
            permissionNames.has("usuarios.crear_administrador")) ||
        ((role === "propietario" || role === "administrador") && name === "Vendedor" &&
            permissionNames.has("usuarios.crear_vendedor"));
    let activePage = 1;
    let requestId = 0;
    let searchTimeout;
    let editRequestId = 0;
    let pageUsers = [];
    let editingUser = null;
    let historyUser = null;
    let historyPage = 1;
    let historyRequestId = 0;
    let saving = false;

    function selectTab(tab) {
        tabs.forEach(item => {
            const selected = item === tab;
            item.setAttribute("aria-selected", String(selected));
            item.tabIndex = selected ? 0 : -1;
            item.classList.toggle("is-active", selected);
        });
        panels.forEach(panel => {
            panel.hidden = panel.dataset.userPanel !== tab.dataset.userTab;
        });
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => selectTab(tab));
        tab.addEventListener("keydown", event => {
            let target = index;
            if (event.key === "ArrowRight") target = (index + 1) % tabs.length;
            else if (event.key === "ArrowLeft") target = (index - 1 + tabs.length) % tabs.length;
            else if (event.key === "Home") target = 0;
            else if (event.key === "End") target = tabs.length - 1;
            else return;
            event.preventDefault();
            tabs[target].focus();
            selectTab(tabs[target]);
        });
    });

    function appendTextCell(row, value, className = "") {
        const cell = document.createElement("td");
        cell.textContent = value === null || value === undefined || value === "" ? "—" : String(value);
        if (className) cell.className = className;
        row.append(cell);
    }

    function actionButton(label, handler) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "users-button users-button--secondary";
        button.textContent = label;
        button.addEventListener("click", handler);
        return button;
    }

    function selectedUser(userId) {
        return pageUsers.find(user => String(user.id_usuario) === String(userId));
    }

    function renderUsers(users, total) {
        pageUsers = users;
        const pageCount = Math.ceil(total / pageSize);
        usersCount.textContent = `${total} usuarios`;
        pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
        previousPage.disabled = activePage <= 1 || pageCount === 0;
        nextPage.disabled = activePage >= pageCount || pageCount === 0;
        tableBody.replaceChildren();
        resetAccount.replaceChildren(new Option("Selecciona un usuario en el listado", ""));

        if (!users.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 7;
            cell.className = "users-empty-cell";
            cell.textContent = "No se encontraron usuarios para esta consulta.";
            row.append(cell);
            tableBody.append(row);
            return;
        }

        users.forEach((user, index) => {
            const policy = userActionPolicy(role, permissions, user.nombre_rol);
            const row = document.createElement("tr");
            appendTextCell(row, (activePage - 1) * pageSize + index + 1);
            appendTextCell(row, `${user.nombre || ""} ${user.apellido || ""}`.trim());
            appendTextCell(row, user.usuario);
            appendTextCell(row, user.correo);
            appendTextCell(row, user.nombre_rol, `user-role-badge user-role-badge--${roleSlugs[user.nombre_rol] || "other"}`);
            appendTextCell(row, user.estado ? "Activo" : "Inactivo", `user-status user-status--${user.estado ? "active" : "inactive"}`);
            const actions = document.createElement("td");
            const container = document.createElement("div");
            container.className = "users-actions";
            if (policy.edit) container.append(actionButton("Editar", () => openEditor(user.id_usuario)));
            if (policy.status) container.append(actionButton(user.estado ? "Desactivar" : "Activar", () => setStatus(user)));
            if (policy.history) container.append(actionButton("Historial", () => openHistory(user)));
            if (policy.reset) {
                resetAccount.add(new Option(`${user.nombre} ${user.apellido} (${user.usuario})`, String(user.id_usuario)));
                container.append(actionButton("Restablecer", () => {
                    resetAccount.value = String(user.id_usuario);
                    resetFeedback.textContent = "";
                    selectTab(tabs.find(tab => tab.dataset.userTab === "recovery"));
                    resetPassword.focus();
                }));
            }
            if (!container.childNodes.length) container.textContent = "—";
            actions.append(container);
            row.append(actions);
            tableBody.append(row);
        });
    }

    async function loadUsers() {
        const currentRequest = ++requestId;
        usersListNote.textContent = "Consultando usuarios autorizados por el Backend.";
        try {
            const [result, all, active, inactive] = await Promise.all([
                listUsers({
                    page: activePage,
                    pageSize,
                    search: queryInput.value,
                    role: backendRoleNames[roleFilter.value] || "",
                    status: statusFilter.value
                }),
                listUsers({ page: 1, pageSize: 1 }),
                listUsers({ page: 1, pageSize: 1, status: "active" }),
                listUsers({ page: 1, pageSize: 1, status: "inactive" })
            ]);
            if (currentRequest !== requestId) return;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== activePage) return loadUsers();
            kpiValues[0].textContent = String(all.total);
            kpiValues[1].textContent = String(active.total);
            kpiValues[2].textContent = String(inactive.total);
            usersListNote.textContent = result.total
                ? "Usuarios consultados desde el Backend. Las acciones dependen de permisos efectivos."
                : "No se encontraron usuarios para esta consulta.";
            renderUsers(result.data, result.total);
        } catch (error) {
            if (currentRequest !== requestId) return;
            usersListNote.textContent = `No se pudo cargar el listado de usuarios. ${error.message}`;
            usersCount.textContent = "— usuarios";
            pageIndicator.textContent = "—";
            previousPage.disabled = true;
            nextPage.disabled = true;
            pageUsers = [];
            tableBody.replaceChildren();
            resetAccount.replaceChildren(new Option("Listado no disponible", ""));
            kpiValues[0].textContent = "—";
            kpiValues[1].textContent = "—";
            kpiValues[2].textContent = "—";
        }
    }

    async function loadCatalogs() {
        registrationForm.querySelectorAll("input, select, button").forEach(control => { control.disabled = true; });
        kpiValues[3].textContent = "—";
        const mayReadRoles = permissionNames.has("roles.consultar");
        const mayReadPermissions = permissionNames.has("permisos.consultar");
        const errors = [];
        if (mayReadRoles) {
            try {
                const roles = await listRoles();
                rolesCatalog.replaceChildren();
                registrationRole.replaceChildren(new Option("Selecciona un rol", ""));
                roles.forEach(item => {
                    const line = document.createElement("li");
                    line.textContent = `${item.nombre}: ${item.permisos_count} permisos asociados`;
                    rolesCatalog.append(line);
                    if (canCreateRole(item.nombre) && Number.isSafeInteger(item.id_rol) && item.id_rol > 0) {
                        registrationRole.add(new Option(item.nombre, String(item.id_rol)));
                    }
                });
                kpiValues[3].textContent = String(roles.length);
                const canRegister = registrationRole.options.length > 1;
                registrationForm.querySelectorAll("input, select, button").forEach(control => { control.disabled = !canRegister; });
                roleNote.textContent = canRegister
                    ? "Solo se ofrecen roles permitidos por el Backend. No se puede crear otro Propietario."
                    : "No hay roles disponibles para crear con tus permisos efectivos.";
            } catch (error) {
                errors.push(`No se pudieron consultar los roles: ${error.message}`);
                roleNote.textContent = "El registro requiere consultar el catálogo de roles.";
            }
        } else {
            roleNote.textContent = "El registro requiere el permiso para consultar roles.";
            errors.push("No tienes permiso para consultar roles.");
        }
        if (mayReadPermissions) {
            try {
                const catalog = await listPermissions();
                permissionsCatalog.replaceChildren();
                catalog.forEach(item => {
                    const line = document.createElement("li");
                    line.textContent = item.descripcion ? `${item.nombre}: ${item.descripcion}` : item.nombre;
                    permissionsCatalog.append(line);
                });
            } catch (error) {
                errors.push(`No se pudo consultar el catálogo de permisos: ${error.message}`);
            }
        } else {
            errors.push("No tienes permiso para consultar el catálogo de permisos.");
        }
        rolesFeedback.textContent = errors.length ? errors.join(" ") : "Catálogos cargados.";
        rolesFeedback.dataset.state = errors.length ? "error" : "info";
    }

    async function openEditor(id) {
        const request = ++editRequestId;
        editFeedback.textContent = "";
        try {
            const user = await getUser(id);
            if (request !== editRequestId) return;
            if (!userActionPolicy(role, permissions, user.nombre_rol).edit) {
                throw new Error("No tienes permiso para editar esta cuenta.");
            }
            editingUser = user;
            element("#editFirstName").value = user.nombre;
            element("#editLastName").value = user.apellido;
            element("#editEmail").value = user.correo;
            element("#editDocument").value = user.documento || user.usuario;
            editor.hidden = false;
            element("#editFirstName").focus();
        } catch (error) {
            if (request !== editRequestId) return;
            usersListNote.textContent = `No se pudo abrir la cuenta: ${error.message}`;
        }
    }

    async function setStatus(user) {
        if (saving || !userActionPolicy(role, permissions, user.nombre_rol).status) return;
        const action = user.estado ? "desactivar" : "activar";
        if (!window.confirm(`¿Deseas ${action} la cuenta de ${user.nombre} ${user.apellido}?`)) return;
        saving = true;
        try {
            await changeUserStatus(user.id_usuario, { version: user.version, estado: !user.estado });
            usersListNote.textContent = "Estado actualizado.";
            await loadUsers();
        } catch (error) {
            usersListNote.textContent = `No se pudo cambiar el estado: ${error.message}`;
        } finally {
            saving = false;
        }
    }

    async function loadHistory() {
        if (!historyUser) return;
        const user = historyUser;
        const currentRequest = ++historyRequestId;
        historyFeedback.textContent = "Consultando historial…";
        try {
            const result = await listUserHistory(user.id_usuario, { page: historyPage, pageSize });
            if (currentRequest !== historyRequestId) return;
            const count = Math.ceil(result.total / pageSize);
            historyPage = Math.min(historyPage, Math.max(count, 1));
            if (count > 0 && result.page !== historyPage) return loadHistory();
            historyBody.replaceChildren();
            result.data.forEach(record => {
                const row = document.createElement("tr");
                appendTextCell(row, record.fecha_hora ? new Date(record.fecha_hora).toLocaleString() : "—");
                appendTextCell(row, record.id_usuario);
                appendTextCell(row, record.accion);
                appendTextCell(row, record.descripcion);
                historyBody.append(row);
            });
            historyPageIndicator.textContent = count ? `${historyPage} / ${count}` : "—";
            historyPrevious.disabled = historyPage <= 1 || !count;
            historyNext.disabled = historyPage >= count || !count;
            historyFeedback.textContent = result.total ? `${result.total} eventos` : "No hay eventos disponibles.";
            historyFeedback.dataset.state = "info";
        } catch (error) {
            if (currentRequest !== historyRequestId) return;
            historyBody.replaceChildren();
            historyPrevious.disabled = true;
            historyNext.disabled = true;
            historyPageIndicator.textContent = "—";
            historyFeedback.dataset.state = "error";
            historyFeedback.textContent = `No se pudo consultar el historial: ${error.message}`;
        }
    }

    function openHistory(user) {
        if (!userActionPolicy(role, permissions, user.nombre_rol).history) return;
        historyUser = user;
        historyPage = 1;
        element("#usersHistorySelection").textContent = `Historial de ${user.nombre} ${user.apellido}`;
        selectTab(tabs.find(tab => tab.dataset.userTab === "history"));
        void loadHistory();
    }

    registrationForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (saving || registrationRole.disabled || !registrationRole.value) return;
        const password = passwordInput.value;
        if (!isValidInitialPassword(password)) {
            registrationFeedback.dataset.state = "error";
            registrationFeedback.textContent = "La contraseña debe tener entre 12 y 128 caracteres.";
            return;
        }
        passwordInput.value = "";
        saving = true;
        try {
            await createUser({
                nombre: element("#fullName").value.trim(),
                apellido: element("#lastName").value.trim(),
                documento: element("#username").value.trim(),
                correo: element("#email").value.trim(),
                id_rol: Number(registrationRole.value),
                password
            });
            registrationForm.reset();
            registrationFeedback.dataset.state = "info";
            registrationFeedback.textContent = "Usuario registrado. Entrega la contraseña personalmente.";
            await loadUsers();
        } catch (error) {
            registrationFeedback.dataset.state = "error";
            registrationFeedback.textContent = `No se pudo registrar el usuario: ${error.message}`;
        } finally {
            saving = false;
        }
    });
    registrationForm.addEventListener("reset", () => {
        registrationFeedback.textContent = "";
        passwordInput.type = "password";
        passwordToggle.setAttribute("aria-label", "Mostrar contraseña");
        passwordToggle.setAttribute("aria-pressed", "false");
    });
    passwordToggle.addEventListener("click", () => {
        const show = passwordInput.type === "password";
        passwordInput.type = show ? "text" : "password";
        passwordToggle.setAttribute("aria-label", show ? "Ocultar contraseña" : "Mostrar contraseña");
        passwordToggle.setAttribute("aria-pressed", String(show));
    });

    editForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (saving || !editingUser) return;
        saving = true;
        try {
            await updateUser(editingUser.id_usuario, {
                version: editingUser.version,
                nombre: element("#editFirstName").value.trim(),
                apellido: element("#editLastName").value.trim(),
                correo: element("#editEmail").value.trim(),
                documento: element("#editDocument").value.trim()
            });
            editor.hidden = true;
            editingUser = null;
            await loadUsers();
            usersListNote.textContent = "Información actualizada.";
        } catch (error) {
            editFeedback.dataset.state = "error";
            editFeedback.textContent = `No se pudo actualizar la cuenta: ${error.message}`;
        } finally {
            saving = false;
        }
    });
    element("#cancelUserEdit").addEventListener("click", () => {
        editRequestId += 1;
        editingUser = null;
        editor.hidden = true;
        editFeedback.textContent = "";
    });

    resetForm.addEventListener("submit", async event => {
        event.preventDefault();
        const user = selectedUser(resetAccount.value);
        if (saving || !user || !userActionPolicy(role, permissions, user.nombre_rol).reset) return;
        if (!isValidInitialPassword(resetPassword.value)) {
            resetFeedback.dataset.state = "error";
            resetFeedback.textContent = "La contraseña debe tener entre 12 y 128 caracteres.";
            return;
        }
        if (!window.confirm(`¿Restablecer la contraseña de ${user.nombre} ${user.apellido} y cerrar sus sesiones?`)) return;
        const password = resetPassword.value;
        resetPassword.value = "";
        saving = true;
        try {
            await resetUserPassword(user.id_usuario, { version: user.version, password });
            resetFeedback.dataset.state = "info";
            resetFeedback.textContent = "Contraseña restablecida. Entrégala personalmente al titular.";
            await loadUsers();
        } catch (error) {
            resetFeedback.dataset.state = "error";
            resetFeedback.textContent = `No se pudo restablecer la contraseña: ${error.message}`;
        } finally {
            saving = false;
        }
    });

    queryInput.addEventListener("input", () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => { activePage = 1; void loadUsers(); }, 250);
    });
    searchForm.addEventListener("submit", event => {
        event.preventDefault();
        clearTimeout(searchTimeout);
        activePage = 1;
        void loadUsers();
    });
    [roleFilter, statusFilter].forEach(filter => filter.addEventListener("change", () => {
        activePage = 1;
        void loadUsers();
    }));
    previousPage.addEventListener("click", () => {
        if (activePage > 1) { activePage -= 1; void loadUsers(); }
    });
    nextPage.addEventListener("click", () => { activePage += 1; void loadUsers(); });
    historyPrevious.addEventListener("click", () => {
        if (historyPage > 1) { historyPage -= 1; void loadHistory(); }
    });
    historyNext.addEventListener("click", () => { historyPage += 1; void loadHistory(); });
    void loadCatalogs();
    void loadUsers();
}

initProtectedPage(initUsuarios);
