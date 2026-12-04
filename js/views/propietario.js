/* inicialización del dashboard del propietario */
/* componentes */

import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";


/* inicialización de la vista */

function initPropietario() {

    /* barra lateral */

    initSidebar();

    /* notificaciones */

    initNotifications();

}

/* inicio del dashboard */

document.addEventListener("DOMContentLoaded", initPropietario);
