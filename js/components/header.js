
/* VERTIGO - Componentes compartidos */
/* archivo: header.js */
/* comportamiento de las notificaciones */

/* inicialización de las notificaciones */
export function initNotifications() {
    const notificationMenu = document.querySelector(".notification-menu");
    const notificationButton = document.querySelector("#notificationBtn");
    const notificationPanel = document.querySelector("#notificationPanel");

    if (!notificationMenu || !notificationButton || !notificationPanel) {
        console.warn("VERTIGO: No se encontró el contenedor, botón o panel de notificaciones.");
        return;
    }

    /* apertura del panel */
    function openNotifications() {
        notificationPanel.hidden = false;
        notificationButton.setAttribute("aria-expanded", "true");
    }

    /* cierre del panel */
    function closeNotifications(returnFocus = false) {
        notificationPanel.hidden = true;
        notificationButton.setAttribute("aria-expanded", "false");

        if (returnFocus) {
            notificationButton.focus();
        }
    }

    /* alternar panel */
    function toggleNotifications() {
        if (notificationPanel.hidden) {
            openNotifications();
        } else {
            closeNotifications();
        }
    }

    /* botón de notificaciones */
    notificationButton.addEventListener("click", toggleNotifications);

    /* cerrar al pulsar fuera del panel */
    function handleOutsideClick(event) {
        if (!notificationMenu.contains(event.target) && !notificationPanel.hidden) {
            closeNotifications();
        }
    }

    document.addEventListener("click", handleOutsideClick);

    /* cerrar con Escape */
    function handleEscape(event) {
        if (event.key === "Escape" && !notificationPanel.hidden) {
            closeNotifications(true);
        }
    }

    document.addEventListener("keydown", handleEscape);

    /* limpieza del componente */
    return function destroyNotifications() {
        notificationButton.removeEventListener("click", toggleNotifications);
        document.removeEventListener("click", handleOutsideClick);
        document.removeEventListener("keydown", handleEscape);
    };
}