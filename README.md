# Conexión de autenticación

En desarrollo, con el frontend en `http://127.0.0.1:4174`, la API configurada en `js/config/api.js` utiliza `http://127.0.0.1:3000`, según el puerto inspeccionado del servidor Express. El origen del frontend debe estar permitido por CORS en el backend. La URL HTTPS de producción todavía no está aprobada: debe configurarse en ese mismo módulo antes de publicar en GitHub Pages; no se deduce del dominio de Pages.

El frontend usa las cookies con `credentials: "include"`. La cookie de sesión es HttpOnly y JavaScript no la almacena ni la lee. El token CSRF que devuelve el login se conserva en `sessionStorage` de la pestaña para las solicitudes posteriores; no es el identificador de sesión. Cuando frontend y backend comparten hostname también se puede leer la cookie CSRF no HttpOnly. Si el almacenamiento está bloqueado, se informa que el token no sobrevivirá a la navegación. No se almacenan contraseñas.

Para un backend en otro dominio, la cookie CSRF de ese dominio no es legible desde GitHub Pages. Una pestaña nueva o una sesión restaurada sin el token CSRF original no puede ejecutar operaciones protegidas: debe usarse la pestaña que inició la sesión. El backend actual no ofrece una forma autenticada de renovar ese token. La política de cookies, CORS, HTTPS y las restricciones del navegador sobre cookies de terceros deben verificarse en el despliegue real.

El backend exige `Origin` incluso en `GET /api/auth/csrf`; si en el futuro se coloca la API en el mismo origen que el frontend, debe comprobarse ese contrato con el navegador antes de usar esa topología.

La sesión y, cuando no hay cambio obligatorio, los permisos se consultan en el backend. En `js/config/access.js`, el catálogo de rutas y menús corresponde a las páginas existentes; los mapas `roles` y `pagePermissions` permanecen vacíos. Solo deben completarse con IDs reales de `usuarios.id_rol` e `id_permiso` y relaciones aprobadas. Cada página requiere una lista no vacía de permisos y todos los IDs de esa lista deben figurar en la respuesta efectiva; también se comprueba que un dashboard pertenezca al rol validado. Si falta la asignación del dashboard, la sesión permanece en login. Si falta permiso para un módulo, su enlace permanece deshabilitado y el acceso directo redirige al dashboard autorizado.

El guard valida cada página antes de inicializar su vista y revelar el contenido. Los menús y enlaces usan esa sesión y esos permisos, no el parámetro `role`; `view` solo selecciona la presentación disponible de Ventas, no concede permisos. Sin asignaciones verificadas no se considera completa la navegación por roles. Los archivos HTML estáticos son públicos: esta ocultación evita mostrar la interfaz antes de la validación, pero no sustituye la autorización del backend ni protege datos incluidos en archivos públicos. Las acciones comerciales y sus permisos finos siguen pendientes de contratos y validación en backend.

El cambio de contraseña y los cierres de sesión están disponibles en la pantalla existente de login. Durante el cambio obligatorio solo se ofrece el cierre individual y no se consultan permisos. El reset de contraseña y los módulos comerciales siguen pendientes de contratos y servicios backend; no se han habilitado.

## Preparación de módulos

`js/services/apiClient.js` concentra el transporte HTTP: utiliza la configuración de API existente, cookies con credenciales, `no-store` y la misma gestión CSRF que autenticación. Acepta únicamente rutas del mismo origen bajo `/api/`; las escrituras requieren un token CSRF. Devuelve la respuesta HTTP sin presumir un formato: cada servicio futuro debe comprobar `response.ok`, tratar explícitamente errores y sesiones 401 y validar la respuesta conforme a su contrato aprobado. No se han definido rutas de negocio, cuerpos ni permisos anticipados.

| Vista | Navegación o presentación existente | Operaciones de API pendientes |
| --- | --- | --- |
| Dashboard Propietario | Menú y accesos rápidos | Indicadores, gráficas, tablas y actividad. |
| Dashboard Administrador | Menú y panel | Indicadores, gráficas y tablas. |
| Dashboard Vendedor | Menú, POS y acceso a ventas propias | Indicadores, productos, existencias y ventas propias. |
| Productos | Búsqueda visual, filtros y paginación preparados | Consulta y detalle de catálogo; creación, edición, estado y CSV. |
| Categorías | Filtros y presentación del catálogo | Consulta, detalle, creación, edición y estado. |
| Proveedores | Filtros y presentación del catálogo | Consulta, detalle, creación, edición, estado y CSV; no hay eliminación física aprobada. |
| Inventario | Filtros y navegación a movimientos | Consulta de existencias y movimientos, entradas, salidas y ajustes. |
| Compras | Cambio entre secciones | Registro, historial, detalle, filtros y trazabilidad. |
| Ventas | Cambio entre POS, historial y secciones permitidas | Catálogo, registro, cobro, historial y reportes. |
| Usuarios | Pestañas, filtros locales y formulario visual | Listado, registro y recuperación; el reset sigue bloqueado. |
| Reportes | Selección de tipo, fechas, validación e impresión de la vista actual | Consulta de datos, exportación y catálogos; los filtros de vendedor, categoría y producto siguen deshabilitados. |
| Auditoría | Formulario y estados de presentación | Consulta y filtrado de eventos. |
| Configuración | Edición y validación visual sin persistencia | Lectura, guardado y auditoría de datos del negocio. |

Estos controles de presentación no ejecutan operaciones comerciales: las consultas y escrituras sin contrato siguen bloqueadas o informan que no se ha realizado ninguna solicitud. La única integración funcional disponible en el frontend es la de autenticación y permisos; `GET /api/health/ready` existe en el backend, pero no se presenta como fuente de datos de los módulos.

Las pruebas frontend se ejecutan desde la raíz con `node --test frontend/test/*.test.mjs`. Las asignaciones utilizadas en las pruebas de navegación son exclusivamente sintéticas y no configuran permisos reales.
