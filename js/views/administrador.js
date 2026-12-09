/* Inicialización del Dashboard Administrador */

import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";

function initAdministrador() {
    initSidebar();
    initNotifications();
}

initProtectedPage(initAdministrador);
