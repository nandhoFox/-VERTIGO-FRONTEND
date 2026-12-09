/* Inicialización del Dashboard Vendedor */

import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";

function initVendedor() {
    initSidebar();
    initNotifications();
}

initProtectedPage(initVendedor);
