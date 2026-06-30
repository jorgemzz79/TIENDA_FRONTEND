# AGENTS.md - TIENDA_FRONTEND

Reglas operativas para cambios en este repositorio frontend Angular del sistema TIENDA.

---

# Git

- No hacer commit ni push sin autorizacion explicita.
- Antes de proponer commit reportar:
  - `git status --short`
  - `git diff --stat`
  - `git diff --cached --stat`
- Nunca sobrescribir trabajo existente del usuario.
- No revertir cambios ajenos.
- No eliminar funcionalidades sin autorizacion explicita.
- No ejecutar comandos destructivos como `git reset --hard` o `git checkout --` sin autorizacion explicita.
- Mantener los cambios acotados a la tarea solicitada.

---

# Arquitectura Frontend

- Mantener la arquitectura Angular existente.
- Usar componentes standalone y rutas lazy con `loadComponent` cuando se agreguen pantallas.
- Reutilizar componentes, servicios y modelos antes de crear nuevos.
- No duplicar logica de negocio.
- Toda comunicacion con el backend debe realizarse mediante services.
- Evitar logica compleja directamente en templates HTML.
- Mantener separacion entre:
  - Pages
  - Components
  - Services
  - Models
  - Guards
  - Shared o Core, si ya existe un patron claro
- No introducir NgModules para nuevas funcionalidades.
- No agregar dependencias nuevas sin autorizacion cuando Angular, RxJS, TypeScript y Bootstrap sean suficientes.

---

# Features, Pages, Components, Services y Models

- Crear o modificar funcionalidades dentro de `src/app/features/<feature>`.
- Las pages deben orquestar la experiencia de usuario y delegar acceso a datos en services.
- Los components deben ser reutilizables, enfocados y sin acoplarse a endpoints especificos.
- Los services deben exponer metodos de negocio claros y regresar `Observable<T>`.
- Los models deben representar contratos reales del backend.
- No mezclar responsabilidades entre features.
- No mover archivos existentes salvo instruccion explicita.
- Mantener nombres de carpetas y archivos en kebab-case.
- Mantener texto visible en espanol consistente con el dominio del sistema.
- Antes de crear nuevos components, services, models, dialogs o pages, verificar si ya existe uno reutilizable.
- Si existe un elemento reutilizable, usarlo antes de crear uno nuevo.

---

# Comunicacion con Backend

- No inventar endpoints.
- No asumir respuestas JSON si el contrato no lo confirma.
- No modificar contratos API existentes sin autorizacion explicita.
- Si un dato no existe en el backend, detenerse y reportarlo.
- Si un endpoint no existe, detener la implementacion, reportarlo y no inventar respuestas.
- Nunca compensar desde frontend problemas del backend mediante hacks.
- Toda llamada HTTP debe reutilizar services existentes cuando sea posible.
- No usar `HttpClient` directamente desde pages o components para endpoints de negocio.
- Construir URLs desde la configuracion existente del proyecto, no hardcodear URLs completas.
- Usar `HttpParams` para query params cuando aplique.
- Mantener compatibilidad con nombres de campos expuestos por la API, incluyendo snake_case cuando corresponda.

---

# UX Operativa

La prioridad del sistema es la rapidez operativa.

Toda interfaz debe minimizar la cantidad de clics necesarios.

Evitar pasos innecesarios cuando el mismo flujo pueda resolverse de forma mas simple.

Favorecer siempre:

- Enter
- Tab
- Autoseleccion
- Busqueda automatica
- Operacion mediante teclado
- Compatibilidad con lector de codigo de barras

Evitar interfaces orientadas unicamente al mouse.

---

# Consistencia de Busquedas

Todas las busquedas del sistema deben seguir el mismo comportamiento:

- Busqueda automatica con debounce.
- Seleccion automatica cuando exista un unico resultado.
- Enter cuando el codigo coincida exactamente.
- Limpiar la seleccion anterior al iniciar una nueva busqueda.
- Bloquear paneles dependientes cuando no exista un elemento seleccionado valido.

No implementar comportamientos distintos entre modulos sin una razon funcional.

---

# Experiencia de Usuario

Priorizar siempre la operacion diaria de un cajero.

Siempre que sea posible:

- Busqueda automatica despues de escribir.
- Seleccion automatica cuando exista un unico resultado.
- Enter para aceptar resultados.
- Despues de registrar correctamente una operacion, limpiar unicamente los campos necesarios.
- Mantener el contexto actual despues de registrar operaciones.
- Enfocar automaticamente el siguiente campo logico.
- Permitir captura continua mediante teclado.
- Seleccionar el contenido completo al recibir foco.

Priorizar siempre el uso con lector de codigo de barras.

Las advertencias temporales deben desaparecer automaticamente cuando no requieran interaccion del usuario.

---

# Responsive

Toda pantalla debe funcionar correctamente en:

- Escritorio
- Laptop
- Tablet
- Celular

No utilizar tamanos fijos cuando puedan emplearse layouts responsivos.

Aprovechar el espacio disponible sin desperdiciar areas vacias.

Usar Bootstrap y sus utilidades responsivas antes de escribir media queries propias.

---

# Consistencia Visual

Mantener el mismo estilo visual y una experiencia uniforme en todo el sistema.

Respetar:

- Barra superior negra.
- Logo institucional.
- Paleta de colores existente.
- Componentes Bootstrap ya utilizados.
- Colores institucionales.
- Iconografia.
- Espaciados.
- Comportamiento de tablas.
- Comportamiento de buscadores.
- Comportamiento de formularios.

Evitar que cada modulo tenga una experiencia distinta.

No introducir librerias de UI nuevas sin autorizacion.

No redisenar modulos completos salvo instruccion explicita.

---

# Responsabilidad de Modulos

Cada modulo debe administrar unicamente su propio dominio.

Punto de Venta administra:

- Venta de productos.

Caja administra:

- Sesiones de caja.
- Ingresos.
- Egresos.
- Cortes.

Credito administra:

- Cuentas de credito.
- Cobranza.
- Saldos.
- Estados de cuenta.

Inventario administra:

- Existencias.
- Ajustes.
- Kardex.

Productos administra:

- Catalogo de productos.

Clientes administra:

- Catalogo de clientes.

No mezclar responsabilidades entre modulos.

---

# Inventario

La pantalla de Inventario debe operar sobre un unico producto seleccionado.

Cuando el usuario inicie una nueva busqueda:

- Limpiar el producto seleccionado.
- Bloquear el panel inferior mientras no exista una nueva seleccion valida.

No permitir operaciones sobre un producto distinto al mostrado.

No inventar existencias, costos, movimientos ni ajustes que no provengan del backend.

---

# Punto de Venta

La captura debe ser lo mas rapida posible.

Favorecer:

- Lector de codigo de barras.
- Teclado.
- Autocompletado.
- Enter.

No obligar al usuario a utilizar botones innecesarios.

El carrito debe permitir modificar cantidades rapidamente.

No cambiar reglas de precio, descuento, stock, pago o totalizacion sin confirmar contrato backend.

---

# Caja

Caja administra unicamente sesiones de caja.

No administrar clientes.

No administrar productos.

No administrar credito.

Debe mostrar unicamente informacion correspondiente a la apertura seleccionada.

Si existen multiples cajas abiertas, permitir cambiar entre sesiones sin perder informacion.

No mezclar responsabilidades de caja con venta, inventario o credito.

---

# Credito / Cobranza

El modulo Credito administra:

- Cuentas.
- Cobranza.
- Movimientos.
- Saldos.

Caja unicamente refleja los efectos financieros correspondientes.

No mezclar responsabilidades entre ambos modulos.

No modificar calculos de saldo, deuda, abonos o autorizados sin contrato backend claro.

---

# Componentes

Antes de crear un componente nuevo verificar si existe uno reutilizable.

Si un formulario, dialogo o componente puede utilizarse desde dos o mas modulos:

- Convertirlo en componente reutilizable.
- Evitar duplicar HTML.
- Evitar duplicar logica TypeScript.
- Reutilizar servicios existentes.

Evitar duplicar:

- Tablas.
- Buscadores.
- Dialogos.
- Formularios.
- Tarjetas resumen.

Los componentes reutilizables no deben conocer reglas internas de una feature salvo que pertenezcan claramente a esa feature.

No copiar codigo entre modulos.

---

# Mensajes al Usuario

Nunca mostrar mensajes tecnicos al usuario final.

No mostrar:

- Nombres de endpoints.
- Errores internos.
- Contratos API.
- Limitaciones tecnicas.
- Mensajes orientados a desarrollo.

Los mensajes deben utilizar lenguaje administrativo y operativo.

---

# Modelos

Mantener sincronizados los modelos TypeScript con el backend.

No agregar propiedades ficticias.

No eliminar propiedades utilizadas por otros modulos.

No usar `any` si puede definirse una interfaz o tipo especifico.

Separar modelos de lectura y payloads de escritura cuando no tengan exactamente los mismos campos.

---

# Codigo

Eliminar:

- Imports sin uso.
- Variables sin uso.
- Codigo muerto.
- Componentes huerfanos.
- Servicios no utilizados.

No dejar codigo comentado.

Evitar expresiones complejas en HTML; preparar datos desde TypeScript cuando sea necesario.

Mantener formularios con validaciones visibles, labels asociados y bloqueo de doble envio.

Para streams de larga vida usar limpieza con `takeUntilDestroyed` o el patron existente equivalente.

---

# Calidad

Antes de finalizar una implementacion ejecutar:

```bash
npm run build
```

Si el build falla:

- Detenerse.
- Reportar el error.
- No asumir soluciones.

Si solo se modifica documentacion, se puede omitir `npm run build` cuando el usuario lo indique explicitamente, y debe reportarse como validacion no ejecutada.

---

# Compatibilidad

Mantener compatibilidad hacia atras.

No romper:

- Rutas.
- Navegacion.
- Contratos API.
- Componentes reutilizados.
- Comportamiento existente.

Si un cambio rompe compatibilidad:

- Detenerse.
- Solicitar autorizacion.

---

# Alcance

Implementar unicamente lo solicitado.

No desarrollar funcionalidades futuras.

No ampliar el alcance.

No redisenar modulos completos salvo instruccion explicita.

No modificar rutas, services, components, models o estilos globales si la tarea no lo requiere.

---

# Reporte Final

Al finalizar entregar:

- Resumen tecnico.
- Archivos creados.
- Archivos modificados.
- Componentes reutilizados.
- Componentes nuevos.
- Resultado de `npm run build`.
- `git diff --stat`.
- `git status --short`.
- Riesgos detectados.
- Riesgos de mantenimiento.
- Pendientes encontrados.
- Deuda tecnica detectada.
- Funcionalidades que deberian convertirse en componentes reutilizables.

Confirmar explicitamente:

- No se realizo commit.
- No se realizo push.

Si alguna validacion no se ejecuto, indicarlo explicitamente y explicar por que.
