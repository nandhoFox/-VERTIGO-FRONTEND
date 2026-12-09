import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";

const users = [];
const pageSize = 8;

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
        !passwordToggle
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Usuarios.");
        return;
    }

    let activePage = 1;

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

    function renderUsers() {
        const query = queryInput.value.trim().toLocaleLowerCase();
        const selectedRole = roleFilter.value;
        const filteredUsers = users.filter(user => {
            const matchesRole = !selectedRole || user.role === selectedRole;
            const searchable = `${user.fullName} ${user.username} ${user.email}`.toLocaleLowerCase();
            return matchesRole && searchable.includes(query);
        });
        const pageCount = Math.ceil(filteredUsers.length / pageSize);
        activePage = Math.min(activePage, Math.max(pageCount, 1));

        usersCount.textContent = "— usuarios";
        pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
        previousPage.disabled = activePage <= 1 || pageCount === 0;
        nextPage.disabled = activePage >= pageCount || pageCount === 0;

        const body = document.querySelector("#usersTableBody");
        if (!body) {
            console.error("VERTIGO: No se encontró la tabla del listado de usuarios.");
            return;
        }

        body.replaceChildren();
        const pageUsers = filteredUsers.slice((activePage - 1) * pageSize, activePage * pageSize);

        if (pageUsers.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 5;
            cell.className = "users-empty-cell";
            cell.textContent = "El listado está pendiente de integración; no se han consultado usuarios.";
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

    queryInput.addEventListener("input", () => {
        activePage = 1;
        renderUsers();
    });
    searchForm.addEventListener("submit", event => {
        event.preventDefault();
    });
    roleFilter.addEventListener("change", () => {
        activePage = 1;
        renderUsers();
    });
    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            renderUsers();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        renderUsers();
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

    renderUsers();
}

initProtectedPage(initUsuarios);
