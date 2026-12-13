# Conexión de autenticación

En desarrollo, con el frontend en `http://127.0.0.1:4174`, la API configurada en `js/config/api.js` utiliza `http://127.0.0.1:3000`, según el puerto inspeccionado del servidor Express. En producción utiliza `https://vertigo-backend.onrender.com`. El origen del frontend debe estar permitido por CORS en el backend.

El frontend usa las cookies con `credentials: "include"`. La cookie de sesión es HttpOnly y JavaScript no la almacena ni la lee. El token CSRF que devuelve el login se conserva en `sessionStorage` de la pestaña para las solicitudes posteriores; no es el identificador de sesión. Cuando frontend y backend comparten hostname también se puede leer la cookie CSRF no HttpOnly. Si el almacenamiento está bloqueado, se informa que el token no sobrevivirá a la navegación. No se almacenan contraseñas.

Para un backend en otro dominio, la cookie CSRF de ese dominio no es legible desde GitHub Pages. Una pestaña nueva o una sesión restaurada sin el token CSRF original no puede ejecutar operaciones protegidas: debe usarse la pestaña que inició la sesión. El backend actual no ofrece una forma autenticada de renovar ese token. La política de cookies, CORS, HTTPS y las restricciones del navegador sobre cookies de terceros deben verificarse en el despliegue real.

El backend exige `Origin` incluso en `GET /api/auth/csrf`; si en el futuro se coloca la API en el mismo origen que el frontend, debe comprobarse ese contrato con el navegador antes de usar esa topología.

La sesión y, cuando no hay cambio obligatorio, los permisos se consultan en el backend. Después de validar la sesión, el login dirige al `index.html` intermedio, que consulta de nuevo la sesión y los permisos antes de elegir un dashboard. `js/config/access.js` reconoce los nombres de rol recibidos de la sesión y comprueba los nombres de permisos efectivos. Por decisión aprobada, el dashboard del rol requiere al menos un permiso efectivo; los módulos requieren el permiso de consulta correspondiente. Ventas acepta `ventas.consultar` o `ventas.consultar_propias`, salvo para Vendedor, que requiere `ventas.registrar` o `ventas.consultar_propias`. Reportes y Configuración permanecen deshabilitados por falta de permisos de consulta definidos. Si no se reconoce el rol o faltan permisos, el index muestra el bloqueo y permite cerrar la sesión. Si falta permiso para un módulo, su enlace permanece deshabilitado y el acceso directo redirige al dashboard autorizado.

El guard valida cada página antes de inicializar su vista y revelar el contenido. Los menús y enlaces usan esa sesión y esos permisos, no el parámetro `role`; `view` solo selecciona la presentación disponible de Ventas, no concede permisos. Sin asignaciones verificadas no se considera completa la navegación por roles. Los archivos HTML estáticos son públicos: esta ocultación evita mostrar la interfaz antes de la validación, pero no sustituye la autorización del backend ni protege datos incluidos en archivos públicos. Las escrituras comerciales requieren permisos efectivos, sesión y CSRF, y el backend vuelve a validar cada operación.

Al recuperar una página protegida desde la caché del historial, el guard mantiene el contenido oculto y recarga la página para volver a validar la sesión y los permisos. Tras cerrar sesión, se comunica el cierre a otras pestañas del mismo origen mediante un aviso sin credenciales; si el almacenamiento local está bloqueado, se registra una advertencia y las demás pestañas deben volver a validar al navegar.

El Administrador no tiene acceso visual al módulo Auditoría ni a la recuperación de contraseñas; en Usuarios solo puede gestionar cuentas Vendedor según sus permisos efectivos. En Ventas presenta el historial autorizado; el POS solo aparece con `ventas.registrar`. Estas restricciones visuales no sustituyen los controles de autorización del backend.

Para Vendedor, Ventas muestra el POS solo con `ventas.registrar` y el historial propio solo con `ventas.consultar_propias`; el detalle requiere además `ventas.consultar_detalle`. El POS envía cantidades e importe recibido, pero el backend determina los precios, calcula el total y registra venta, movimientos de inventario y auditoría en una transacción. Solo se acepta efectivo; descuento e impuesto son cero.

En Ventas, el Propietario necesita `ventas.consultar` para la vista global o `ventas.consultar_propias` para la vista propia, y `ventas.registrar` para usar el POS. El detalle requiere `ventas.consultar_detalle` y los reportes internos permanecen deshabilitados.

El cambio de contraseña y los cierres de sesión están disponibles en la pantalla existente de login. Los dashboards de los tres roles también permiten cerrar la sesión actual; si el backend rechaza la solicitud, muestran el error sin simular el cierre. Durante el cambio obligatorio solo se ofrece el cierre individual y no se consultan permisos.

## Preparación de módulos

`js/services/apiClient.js` concentra el transporte HTTP: utiliza la configuración de API existente, cookies con credenciales, `no-store` y la misma gestión CSRF que autenticación. Acepta únicamente rutas del mismo origen bajo `/api/`; las escrituras requieren un token CSRF. `js/services/commerceService.js` valida las respuestas de catálogo y de las escrituras comerciales. Los errores HTTP y las sesiones 401 no se convierten en resultados vacíos.

| Vista | Estado de integración |
| --- | --- |
| Dashboard Propietario | Las métricas, gráficas, tablas y actividad siguen pendientes de contratos API aprobados. |
| Dashboard Administrador | Las métricas, gráficas y tablas siguen pendientes de contratos API aprobados. |
| Dashboard Vendedor | Las métricas siguen pendientes; los catálogos e historial tienen consultas API, sujetos a los permisos efectivos del usuario. |
| Productos | Listado y detalle integrados. Propietario y Administrador pueden crear productos con `productos.crear` y acceso a categorías activas; se crean sin existencias, que se agregan mediante la recepción de compras. Edición, estado y CSV siguen deshabilitados en la interfaz. |
| Categorías | El listado está integrado. Propietario y Administrador pueden crear categorías con `categorias.crear`; edición y cambio de estado siguen bloqueados. |
| Proveedores | Listado, detalle y asociaciones consultan el backend; creación y edición usan sus rutas existentes solo con los permisos efectivos. Cambio de estado y CSV siguen pendientes; no existe eliminación física. |
| Inventario | Las consultas de existencias y movimientos están integradas; los ajustes manuales están bloqueados por política. |
| Compras | Historial y detalle integrados. Con `compras.registrar`, se registra la compra como `PENDIENTE` capturando el costo real por producto; la recepción se confirma por separado y solo entonces aumenta existencias. |
| Ventas | Historial y detalle integrados con alcance y permisos del backend. Con `ventas.registrar`, el POS registra ventas en efectivo; el backend controla precios, stock, total y movimientos. |
| Usuarios | Consulta y filtros, creación, edición, cambio de estado, restablecimiento y consulta de historial sujetos a las reglas de rol y permisos del backend. El Propietario introduce la contraseña temporal y la entrega personalmente; no se almacena en el navegador. |
| Reportes | No hay una consulta de reportes integrada. Los filtros de vendedor, categoría y producto siguen deshabilitados hasta contar con catálogos y contratos aprobados. |
| Auditoría | La consulta de eventos está integrada y requiere permiso efectivo del backend. |
| Configuración | No hay lectura ni persistencia integrada. |

Las escrituras comerciales de proveedores, ventas y compras dependen de permisos efectivos, sesión y CSRF del backend. La compra se crea pendiente, usando el costo real capturado por línea; confirmar recepción es una acción separada e idempotente. El backend controla stock y auditoría dentro de transacciones. Cambio de estado de proveedores y CSV continúan deshabilitados. Las métricas de dashboard siguen pendientes de contratos aprobados. En el dashboard del Propietario, los accesos rápidos de registro y el selector de periodo permanecen deshabilitados hasta contar con sus integraciones aprobadas. `GET /api/health/ready` no se presenta como fuente de datos de los módulos.

Las pruebas frontend se ejecutan desde la raíz con `node --test frontend/test/*.test.mjs`. Las asignaciones utilizadas en las pruebas de navegación son exclusivamente sintéticas y no configuran permisos reales.
