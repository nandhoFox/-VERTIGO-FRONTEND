/* Inicialización del Dashboard Administrador */

import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";
import { clearSessionCsrf, logout } from "../services/authService.js";

export function initAdminLogout() {
    const button = document.getElementById("adminLogout");
    const errorMessage = document.getElementById("adminSessionError");
    if (!button || !errorMessage) throw new Error("No se encontraron los controles de sesión.");

    button.addEventListener("click", async () => {
        button.disabled = true;
        errorMessage.hidden = true;
        try {
            await logout();
            location.replace(new URL("../../pages/login.html", import.meta.url).href);
        } catch (error) {
            if (error.status === 401) {
                clearSessionCsrf();
                location.replace(new URL("../../pages/login.html?reason=session", import.meta.url).href);
            } else {
                errorMessage.textContent = error.message || "No fue posible cerrar la sesión.";
                errorMessage.hidden = false;
            }
        } finally {
            button.disabled = false;
        }
    });
}

function initAdministrador() {
    initSidebar();
    initNotifications();
    initAdminLogout();
}

initProtectedPage(initAdministrador);
