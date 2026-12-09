
/* VERTIGO - Componentes compartidos */
/* archivo: sidebar.js */
/* comportamiento de la barra lateral */


/* inicialización de la barra lateral */

export function initSidebar() {

    const sidebar = document.querySelector(".sidebar");
    const menuButton = document.querySelector(".menu-btn");

    if (!sidebar || !menuButton) {
        console.warn("VERTIGO: No se encontró la barra lateral o el botón de menú.");
        return;
    }


    /* configuración */

    const mobileQuery = window.matchMedia("(max-width: 760px)");

    const overlay = document.createElement("div");

    overlay.className = "sidebar-overlay";
    overlay.setAttribute("aria-hidden", "true");

    document.body.appendChild(overlay);

    menuButton.setAttribute("aria-controls", "sidebar");
    menuButton.setAttribute("aria-expanded", "false");

    if (!sidebar.id) {
        sidebar.id = "sidebar";
    }


    /* apertura del menú */

    function openSidebar() {

        if (!mobileQuery.matches) return;

        sidebar.classList.add("is-open");
        overlay.classList.add("is-visible");

        menuButton.setAttribute("aria-expanded", "true");

        document.body.classList.add("sidebar-open");

        sidebar.removeAttribute("inert");

    }


    /* cierre del menú */

    function closeSidebar(returnFocus = false) {

        sidebar.classList.remove("is-open");
        overlay.classList.remove("is-visible");

        menuButton.setAttribute("aria-expanded", "false");

        document.body.classList.remove("sidebar-open");

        if (mobileQuery.matches) {
            sidebar.setAttribute("inert", "");
        }

        if (returnFocus && mobileQuery.matches) {
            menuButton.focus();
        }

    }


    /* alternar menú */

    function toggleSidebar() {

        const isOpen = sidebar.classList.contains("is-open");

        if (isOpen) {
            closeSidebar();
        } else {
            openSidebar();
        }

    }


    /* botón de menú */

    menuButton.addEventListener("click", toggleSidebar);


    /* cerrar al pulsar fuera */

    overlay.addEventListener("click", () => {
        closeSidebar(true);
    });


    /* cerrar con Escape */

    function handleEscape(event) {

        if (
            event.key === "Escape" &&
            sidebar.classList.contains("is-open")
        ) {
            closeSidebar(true);
        }

    }

    document.addEventListener("keydown", handleEscape);


    /* adaptación al cambiar de resolución */

    function handleBreakpointChange(event) {

        if (event.matches) {
            sidebar.setAttribute("inert", "");
        } else {
            sidebar.removeAttribute("inert");
            closeSidebar();
        }

    }

    handleBreakpointChange(mobileQuery);

    mobileQuery.addEventListener("change", handleBreakpointChange);


    /* limpieza del componente */

    return function destroySidebar() {

        menuButton.removeEventListener("click", toggleSidebar);

        document.removeEventListener("keydown", handleEscape);

        overlay.remove();

        document.body.classList.remove("sidebar-open");

        mobileQuery.removeEventListener("change", handleBreakpointChange);

    };

}
