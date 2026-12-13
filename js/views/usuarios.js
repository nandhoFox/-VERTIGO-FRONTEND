import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";
import { listUsers } from "../services/commerceService.js";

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

export function restrictAdministratorUsers(tabs, registrationForm) {
    const recoveryTab = tabs.find(tab => tab.dataset.userTab === "recovery");
    const adminOption = registrationForm.querySelector('#newUserRole option[value="administrador"]');
    const roleNote = document.querySelector("#roleAssignmentNote");
    const submitButton = registrationForm.querySelector('button[type="submit"]');
    if (!recoveryTab || !adminOption || !roleNote || !submitButton) {
        throw new Error("No se encontraron las restricciones de usuarios del Administrador.");
    }
    recoveryTab.remove();
    tabs.splice(tabs.indexOf(recoveryTab), 1);
    adminOption.remove();
    registrationForm.querySelectorAll("input, select, button").forEach(control => {
        control.disabled = true;
    });
    roleNote.textContent = "El Administrador solo puede gestionar cuentas Vendedor. Las operaciones están pendientes de integración y autorización en Backend.";
}

function initUsuarios() {
    initSidebar();
    initNotifications();

    const tabs = [...document.querySelectorAll("[data-user-tab]")];
    const panels = [...document.querySelectorAll("[data-user-panel]")];
    const searchForm = document.querySelector("#usersSearch");
    const queryInput = document.querySelector("#userQuery");
    const roleFilter = document.querySelector("#roleFilter");
    const emptyState = document.querySelector("#usersEmptyState");
    const usersCount = document.querySelector("#usersCount");
    const pageIndicator = document.querySelector("#pageIndicator");
    const previousPage = document.querySelector("#previousPage");
    const nextPage = document.querySelector("#nextPage");
    const registrationForm = document.querySelector("#userRegistrationForm");
    const registrationFeedback = document.querySelector("#registrationFeedback");
    const passwordInput = document.querySelector("#newPassword");
    const passwordToggle = document.querySelector("#togglePassword");
    const usersListNote = document.querySelector("#usersListNote");
    const kpiValues = document.querySelectorAll(".users-kpi .kpi__value");

    if (
        tabs.length === 0 ||
        panels.length === 0 ||
        !searchForm ||
        !queryInput ||
        !roleFilter ||
        !emptyState ||
        !usersCount ||
        !pageIndicator ||
        !previousPage ||
        !nextPage ||
        !registrationForm ||
        !registrationFeedback ||
        !passwordInput ||
        !passwordToggle ||
        !usersListNote ||
        kpiValues.length < 3
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Usuarios.");
        return;
    }

    const currentRole = getVerifiedRole();
    if (currentRole === "administrador") {
        restrictAdministratorUsers(tabs, registrationForm);
    } else {
        registrationForm.querySelectorAll("input, select, button").forEach(control => {
            control.disabled = true;
        });
        const roleNote = document.querySelector("#roleAssignmentNote");
        if (roleNote) {
            roleNote.textContent =
                "El registro permanece deshabilitado hasta aprobar el endpoint y la entrega segura de credenciales.";
        }
    }

    let activePage = 1;
    let requestId = 0;
    let searchTimeout;

    function selectTab(tab) {
        tabs.forEach(item => {
            const isSelected = item === tab;
            item.setAttribute("aria-selected", String(isSelected));
            item.tabIndex = isSelected ? 0 : -1;
            item.classList.toggle("is-active", isSelected);
        });

        panels.forEach(panel => {
            panel.hidden = panel.dataset.userPanel !== tab.dataset.userTab;
        });
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => selectTab(tab));
        tab.addEventListener("keydown", event => {
            let targetIndex = index;

            if (event.key === "ArrowRight") {
                targetIndex = (index + 1) % tabs.length;
            } else if (event.key === "ArrowLeft") {
                targetIndex = (index - 1 + tabs.length) % tabs.length;
            } else if (event.key === "Home") {
                targetIndex = 0;
            } else if (event.key === "End") {
                targetIndex = tabs.length - 1;
            } else {
                return;
            }

            event.preventDefault();
            tabs[targetIndex].focus();
            selectTab(tabs[targetIndex]);
        });
    });

    function renderUsers(pageUsers, total) {
        const pageCount = Math.ceil(total / pageSize);
        activePage = Math.min(activePage, Math.max(pageCount, 1));

        usersCount.textContent = `${total} usuarios`;
        pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
        previousPage.disabled = activePage <= 1 || pageCount === 0;
        nextPage.disabled = activePage >= pageCount || pageCount === 0;

        const body = document.querySelector("#usersTableBody");
        if (!body) {
            console.error("VERTIGO: No se encontró la tabla del listado de usuarios.");
            return;
        }

        body.replaceChildren();
        if (pageUsers.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 5;
            cell.className = "users-empty-cell";
            cell.textContent = "No se encontraron usuarios para esta consulta.";
            row.append(cell);
            body.append(row);
            return;
        }

        pageUsers.forEach((user, index) => {
            const row = document.createElement("tr");
            const values = [
                String((activePage - 1) * pageSize + index + 1),
                user.fullName,
                user.username,
                user.roleLabel,
                user.active ? "Activo" : "Inactivo"
            ];

            values.forEach((value, cellIndex) => {
                const cell = document.createElement("td");
                cell.textContent = value;
                if (cellIndex === 3) {
                    cell.className = `user-role-badge user-role-badge--${user.role}`;
                }
                if (cellIndex === 4) {
                    cell.className = `user-status user-status--${user.active ? "active" : "inactive"}`;
                }
                row.append(cell);
            });
            body.append(row);
        });
    }

    async function loadUsers() {
        const currentRequest = ++requestId;
        const role = backendRoleNames[roleFilter.value] || "";
        usersListNote.textContent = "Consultando usuarios autorizados por el Backend.";
        registrationFeedback.textContent = "";
        try {
            const [result, all, active, inactive] = await Promise.all([
                listUsers({
                    page: activePage,
                    pageSize,
                    search: queryInput.value,
                    role
                }),
                listUsers({ page: 1, pageSize: 1 }),
                listUsers({ page: 1, pageSize: 1, status: "active" }),
                listUsers({ page: 1, pageSize: 1, status: "inactive" })
            ]);
            if (currentRequest !== requestId) return;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== activePage) return loadUsers();
            const mappedUsers = result.data.map(user => ({
                fullName: `${user.nombre || ""} ${user.apellido || ""}`.trim(),
                username: user.usuario,
                role: roleSlugs[user.nombre_rol] || "other",
                roleLabel: user.nombre_rol,
                active: user.estado
            }));
            kpiValues[0].textContent = String(all.total);
            kpiValues[1].textContent = String(active.total);
            kpiValues[2].textContent = String(inactive.total);
            usersListNote.textContent = result.total
                ? "Usuarios consultados desde el Backend; las operaciones de gestión permanecen deshabilitadas."
                : "No se encontraron usuarios para esta consulta.";
            renderUsers(mappedUsers, result.total);
        } catch (error) {
            if (currentRequest !== requestId) return;
            usersListNote.textContent = "No se pudo cargar el listado de usuarios.";
            registrationFeedback.dataset.state = "error";
            registrationFeedback.textContent = error.message;
            usersCount.textContent = "— usuarios";
            pageIndicator.textContent = "—";
            previousPage.disabled = true;
            nextPage.disabled = true;
            const body = document.querySelector("#usersTableBody");
            if (body) {
                body.replaceChildren();
                const row = document.createElement("tr");
                const cell = document.createElement("td");
                cell.colSpan = 5;
                cell.className = "users-empty-cell";
                cell.textContent = "No fue posible consultar los usuarios.";
                row.append(cell);
                body.append(row);
            }
            kpiValues.forEach(value => { value.textContent = "—"; });
        }
    }

    queryInput.addEventListener("input", () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            activePage = 1;
            loadUsers();
        }, 250);
    });
    searchForm.addEventListener("submit", event => {
        event.preventDefault();
        clearTimeout(searchTimeout);
        activePage = 1;
        loadUsers();
    });
    roleFilter.addEventListener("change", () => {
        activePage = 1;
        loadUsers();
    });
    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            loadUsers();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        loadUsers();
    });

    registrationForm.addEventListener("submit", event => {
        event.preventDefault();
        registrationFeedback.dataset.state = "info";
        registrationFeedback.textContent =
            "Registro pendiente: no existe una integración aprobada para crear usuarios.";
    });
    registrationForm.addEventListener("reset", () => {
        registrationFeedback.textContent = "";
        passwordInput.type = "password";
        passwordToggle.setAttribute("aria-label", "Mostrar contraseña");
        passwordToggle.setAttribute("aria-pressed", "false");
        const icon = passwordToggle.querySelector("img");
        if (icon) {
            icon.src = "../../assets/img/icons/ojo.svg";
        }
    });
    passwordToggle.addEventListener("click", () => {
        const shouldShow = passwordInput.type === "password";
        passwordInput.type = shouldShow ? "text" : "password";
        passwordToggle.setAttribute(
            "aria-label",
            shouldShow ? "Ocultar contraseña" : "Mostrar contraseña"
        );
        passwordToggle.setAttribute("aria-pressed", String(shouldShow));
        const icon = passwordToggle.querySelector("img");
        if (icon) {
            icon.src = shouldShow
                ? "../../assets/img/icons/ojo-cerrado.svg"
                : "../../assets/img/icons/ojo.svg";
        }
    });

    loadUsers();
}

initProtectedPage(initUsuarios);
