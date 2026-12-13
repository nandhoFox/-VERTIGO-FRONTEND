/* Inicialización del Dashboard Vendedor */

import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";
import { clearSessionCsrf, logout } from "../services/authService.js";

export function initSellerLogout() {
    const button = document.getElementById("sellerLogout");
    const errorMessage = document.getElementById("sellerSessionError");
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

function initVendedor() {
    initSidebar();
    initNotifications();
    initSellerLogout();
}

initProtectedPage(initVendedor);
