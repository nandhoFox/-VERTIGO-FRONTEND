/* inicialización del dashboard del propietario */
/* componentes */

import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";
import { clearSessionCsrf, logout } from "../services/authService.js";

export function initOwnerControls() {
    const time = document.getElementById("dashboardTime");
    const date = document.getElementById("dashboardDate");
    const logoutButton = document.getElementById("dashboardLogout");
    const sessionError = document.getElementById("dashboardSessionError");
    if (!time || !date || !logoutButton || !sessionError) {
        throw new Error("No se encontraron los controles del dashboard.");
    }

    function updateClock() {
        const now = new Date();
        time.textContent = now.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
        date.textContent = now.toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
    }

    updateClock();
    setInterval(updateClock, 60000);

    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        sessionError.hidden = true;
        try {
            await logout();
            location.replace(new URL("../../pages/login.html", import.meta.url).href);
        } catch (error) {
            if (error.status === 401) {
                clearSessionCsrf();
                location.replace(new URL("../../pages/login.html?reason=session", import.meta.url).href);
            } else {
                sessionError.textContent = error.message || "No fue posible cerrar la sesión.";
                sessionError.hidden = false;
            }
        } finally {
            logoutButton.disabled = false;
        }
    });
}

/* inicialización de la vista */

function initPropietario() {

    /* barra lateral */

    initSidebar();

    /* notificaciones */

    initNotifications();
    initOwnerControls();

}

/* inicio del dashboard */

initProtectedPage(initPropietario);
