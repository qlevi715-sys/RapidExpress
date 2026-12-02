
const API_URL = "http://localhost:3000/api";

// ==========================================
// FUNCIONES GENERALES
// ==========================================

async function consultarAPI(endpoint) {
    const respuesta = await fetch(`${API_URL}${endpoint}`);
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(
            resultado.mensaje || resultado.error || "Error al consultar la API"
        );
    }

    return resultado;
}

// ==========================================
// FORMATO Y VALIDACIÓN DE DUI
// ==========================================

// Formato: 00000000-0
function formatearDUI(valor) {
    const numeros = valor.replace(/\D/g, "").slice(0, 9);

    if (numeros.length <= 8) {
        return numeros;
    }

    return numeros.slice(0, 8) + "-" + numeros.slice(8);
}

function duiValido(dui) {
    return /^[0-9]{8}-[0-9]{1}$/.test(dui);
}

// ==========================================
// FORMATO Y VALIDACIÓN DE TELÉFONO
// ==========================================

// Formato: 0000-0000
function formatearTelefono(valor) {
    const numeros = valor.replace(/\D/g, "").slice(0, 8);

    if (numeros.length <= 4) {
        return numeros;
    }

    return numeros.slice(0, 4) + "-" + numeros.slice(4);
}

function telefonoValido(telefono) {
    return /^[0-9]{4}-[0-9]{4}$/.test(telefono);
}

// ==========================================
// GENERAR CÓDIGO DE RASTREO AUTOMÁTICO
// ==========================================

// Formato: RX-AAAAMMDD-XXXXXX
function generarCodigoRastreo() {
    const fecha = new Date();

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    const fechaFormato = `${anio}${mes}${dia}`;

    const caracteres = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let aleatorio = "";

    for (let i = 0; i < 6; i++) {
        aleatorio += caracteres.charAt(
            Math.floor(Math.random() * caracteres.length)
        );
    }

    return `RX-${fechaFormato}-${aleatorio}`;
}

// ==========================================
// CARGAR ESTADÍSTICAS
// ==========================================

async function cargarEstadisticas() {
    try {
        const [clientes, envios, pagos, repartidores] = await Promise.all([
            consultarAPI("/clientes"),
            consultarAPI("/envios"),
            consultarAPI("/pagos"),
            consultarAPI("/busquedas/repartidores?disponible=true")
        ]);

        document.getElementById("totalClientes").textContent =
            Array.isArray(clientes) ? clientes.length : clientes.total ?? 0;

        document.getElementById("totalEnvios").textContent =
            Array.isArray(envios) ? envios.length : envios.total ?? 0;

        document.getElementById("totalPagos").textContent =
            Array.isArray(pagos) ? pagos.length : pagos.total ?? 0;

        document.getElementById("totalRepartidores").textContent =
            Array.isArray(repartidores)
                ? repartidores.length
                : repartidores.total ?? 0;

    } catch (error) {
        console.error("Error al cargar estadísticas:", error);
    }
}

// ==========================================
// NAVEGACIÓN ENTRE MÓDULOS
// ==========================================

function mostrarModulo(modulo) {
    const contenido = document.getElementById("contenido");

    if (modulo === "clientes") {
        contenido.innerHTML = `
            <h2>👥 Gestión de clientes</h2>
            <p>Administración de clientes registrados.</p>
            <div id="listaClientes"></div>
        `;

        cargarClientes();
    }

    if (modulo === "envios") {
        contenido.innerHTML = `
            <h2>📦 Gestión de envíos</h2>
            <p>Administración de envíos registrados.</p>
            <div id="listaEnvios"></div>
        `;

        cargarEnvios();
    }

    if (modulo === "pagos") {
        contenido.innerHTML = `
            <h2>💳 Gestión de pagos</h2>
            <p>Administración de pagos registrados.</p>
            <div id="listaPagos"></div>
        `;

        cargarPagos();
    }



    if (modulo === "busquedas") {
        contenido.innerHTML = `
        <h2>🔎 Búsquedas y reportes</h2>
        <p>Utiliza los filtros para consultar información específica de RapidExpress.</p>

        <!-- 1. ENVÍOS -->
        <div class="form-container">
            <h3>📦 1. Consultar envíos pendientes o en ruta</h3>
            <p>
                Encuentra envíos que todavía no han sido entregados.
                Puedes filtrar por departamento y rango de costo.
            </p>

            <form id="formBuscarEnvios">
                <label for="busqueda_departamento_envio">
                    Departamento de destino
                </label>
                <input
                    type="text"
                    id="busqueda_departamento_envio"
                    placeholder="Ejemplo: San Salvador"
                >

                <label for="busqueda_costo_min">
                    Costo mínimo ($)
                </label>
                <input
                    type="number"
                    id="busqueda_costo_min"
                    placeholder="Ejemplo: 5.00"
                    min="0"
                    step="0.01"
                >

                <label for="busqueda_costo_max">
                    Costo máximo ($)
                </label>
                <input
                    type="number"
                    id="busqueda_costo_max"
                    placeholder="Ejemplo: 25.00"
                    min="0"
                    step="0.01"
                >

                <small class="ayuda-busqueda">
                    Si dejas los campos vacíos, se mostrarán todos los envíos
                    pendientes o en ruta.
                </small>

                <button type="button" onclick="buscarEnvios()">
                    🔍 Consultar envíos
                </button>
            </form>

            <div id="resultadoEnvios"></div>
        </div>

        <!-- 2. REPARTIDORES -->
        <div class="form-container">
            <h3>🚚 2. Consultar repartidores por zona</h3>
            <p>
                Busca repartidores según su disponibilidad y las zonas
                geográficas que tienen asignadas.
            </p>

            <form id="formBuscarRepartidores">
                <label for="busqueda_disponible">
                    Disponibilidad del repartidor
                </label>
                <select id="busqueda_disponible">
                    <option value="true">Disponibles</option>
                    <option value="false">No disponibles</option>
                </select>

                <label for="busqueda_departamento_repartidor">
                    Departamento asignado
                </label>
                <input
                    type="text"
                    id="busqueda_departamento_repartidor"
                    placeholder="Ejemplo: La Libertad"
                >

                <label for="busqueda_municipio_repartidor">
                    Municipio asignado
                </label>
                <input
                    type="text"
                    id="busqueda_municipio_repartidor"
                    placeholder="Ejemplo: Santa Tecla"
                >

                <small class="ayuda-busqueda">
                    Puedes buscar solo por disponibilidad o agregar
                    departamento y municipio para precisar la zona.
                </small>

                <button type="button" onclick="buscarRepartidores()">
                    🔍 Consultar repartidores
                </button>
            </form>

            <div id="resultadoRepartidores"></div>
        </div>

        <!-- 3. PAGOS -->
        <div class="form-container">
            <h3>💳 3. Consultar pagos que requieren revisión</h3>
            <p>
                Identifica pagos pendientes o fallidos. Puedes limitar
                la búsqueda por método de pago y monto.
            </p>

            <form id="formBuscarPagos">
                <label for="busqueda_estado_pago">
                    Estado del pago
                </label>
                <select id="busqueda_estado_pago">
                    <option value="">Todos los estados</option>
                    <option value="pendiente">Pendiente</option>
                    <option value="fallido">Fallido</option>
                </select>

                <label for="busqueda_metodo_pago">
                    Método de pago
                </label>
                <select id="busqueda_metodo_pago">
                    <option value="">Todos los métodos</option>
                    <option value="efectivo">Efectivo</option>
                    <option value="tarjeta">Tarjeta</option>
                    <option value="contra entrega">Contra entrega</option>
                </select>

                <label for="busqueda_monto_min">
                    Monto mínimo ($)
                </label>
                <input
                    type="number"
                    id="busqueda_monto_min"
                    placeholder="Ejemplo: 5.00"
                    min="0"
                    step="0.01"
                >

                <label for="busqueda_monto_max">
                    Monto máximo ($)
                </label>
                <input
                    type="number"
                    id="busqueda_monto_max"
                    placeholder="Ejemplo: 50.00"
                    min="0"
                    step="0.01"
                >

                <small class="ayuda-busqueda">
                    Deja los filtros vacíos para consultar todos los pagos
                    que requieren revisión.
                </small>

                <button type="button" onclick="buscarPagos()">
                    🔍 Consultar pagos
                </button>
            </form>

            <div id="resultadoPagos"></div>
        </div>

        <!-- 4. CLIENTES -->
        <div class="form-container">
            <h3>👥 4. Ranking de clientes con más envíos</h3>
            <p>
                Genera un listado ordenado de los clientes que han realizado
                más envíos y consulta cuánto han acumulado en costos.
            </p>

            <button
                type="button"
                onclick="buscarClientesMayoresEnvios()"
            >
                📊 Generar ranking de clientes
            </button>

            <div id="resultadoClientesMayores"></div>
        </div>

        <!-- 5. REPARTIDORES -->
        <div class="form-container">
            <h3>🏆 5. Ranking de repartidores con más entregas</h3>
            <p>
                Consulta qué repartidores han completado más entregas.
                Puedes establecer una cantidad mínima para filtrar el ranking.
            </p>

            <form id="formBuscarRepartidoresEntregas">
                <label for="busqueda_cantidad_min">
                    Cantidad mínima de entregas realizadas
                </label>
                <input
                    type="number"
                    id="busqueda_cantidad_min"
                    placeholder="Ejemplo: 2"
                    min="1"
                    value="1"
                >

                <small class="ayuda-busqueda">
                    Si escribes 2, aparecerán repartidores con al menos
                    dos envíos entregados.
                </small>

                <button
                    type="button"
                    onclick="buscarRepartidoresMasEntregas()"
                >
                    🏆 Generar ranking de repartidores
                </button>
            </form>

            <div id="resultadoRepartidoresEntregas"></div>
        </div>
    `;
    }


}

// ==========================================
// GESTIÓN DE CLIENTES
// ==========================================

async function cargarClientes() {
    try {
        const clientes = await consultarAPI("/clientes");

        const contenedor = document.getElementById("listaClientes");

        contenedor.innerHTML = `
            <div class="form-container">
                <h3>Registrar nuevo cliente</h3>

                <form id="formCliente">

                    <input
                        type="text"
                        id="nombre_completo"
                        placeholder="Nombre completo"
                        required
                    >

                    <div>
                        <input
                            type="text"
                            id="dui"
                            placeholder="DUI: 00000000-0"
                            maxlength="10"
                            pattern="[0-9]{8}-[0-9]{1}"
                            title="El DUI debe tener 8 números, un guion y un número. Ejemplo: 03317745-8"
                            inputmode="numeric"
                            required
                        >
                        <small>Formato: 00000000-0. El guion se agrega automáticamente.</small>
                    </div>

                    <div>
                        <input
                            type="text"
                            id="telefono"
                            placeholder="Teléfono: 7777-1234"
                            maxlength="9"
                            pattern="[0-9]{4}-[0-9]{4}"
                            title="El teléfono debe tener el formato 0000-0000"
                            inputmode="numeric"
                            required
                        >
                        <small>Formato: 0000-0000. El guion se agrega automáticamente.</small>
                    </div>

                    <input
                        type="email"
                        id="correo"
                        placeholder="Correo electrónico"
                        required
                    >

                    <input
                        type="text"
                        id="departamento"
                        placeholder="Departamento"
                        required
                    >

                    <input
                        type="text"
                        id="municipio"
                        placeholder="Municipio"
                        required
                    >

                    <input
                        type="text"
                        id="colonia"
                        placeholder="Colonia"
                        required
                    >

                    <input
                        type="text"
                        id="detalle"
                        placeholder="Detalle de dirección"
                        required
                    >

                    <button type="submit">Registrar cliente</button>

                </form>
            </div>

            <h3 class="section-title">Clientes registrados</h3>

            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Nombre</th>
                            <th>DUI</th>
                            <th>Teléfono</th>
                            <th>Correo</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${clientes.map(cliente => `
                            <tr>
                                <td>${cliente.nombre_completo}</td>
                                <td>${cliente.dui}</td>
                                <td>${cliente.telefono}</td>
                                <td>${cliente.correo}</td>
                                <td>
                                    <button onclick="editarCliente('${cliente._id}')">
                                        Editar
                                    </button>

                                    <button
                                        class="btn-delete"
                                        onclick="eliminarCliente('${cliente._id}')"
                                    >
                                        Eliminar
                                    </button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

        // Formato automático del DUI
        document.getElementById("dui").addEventListener("input", function () {
            this.value = formatearDUI(this.value);
        });

        // Formato automático del teléfono
        document.getElementById("telefono").addEventListener("input", function () {
            this.value = formatearTelefono(this.value);
        });

        document.getElementById("formCliente").addEventListener(
            "submit",
            registrarCliente
        );

    } catch (error) {
        console.error(error);
        alert("Error al cargar clientes: " + error.message);
    }
}

// ==========================================
// REGISTRAR CLIENTE
// ==========================================

async function registrarCliente(event) {
    event.preventDefault();

    const cliente = obtenerDatosFormularioCliente();

    if (!duiValido(cliente.dui)) {
        alert("El DUI debe tener 8 números, un guion y un número. Ejemplo: 03317745-8.");
        return;
    }

    if (!telefonoValido(cliente.telefono)) {
        alert("El teléfono debe tener el formato 0000-0000.");
        return;
    }

    try {
        const respuesta = await fetch(`${API_URL}/clientes`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(cliente)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || resultado.error);
        }

        alert("Cliente registrado correctamente");

        await cargarClientes();
        await cargarEstadisticas();

    } catch (error) {
        alert(error.message);
    }
}

// ==========================================
// OBTENER DATOS DEL FORMULARIO DE CLIENTE
// ==========================================

function obtenerDatosFormularioCliente() {
    return {
        nombre_completo: document.getElementById("nombre_completo").value.trim(),
        dui: document.getElementById("dui").value.trim(),
        telefono: document.getElementById("telefono").value.trim(),
        correo: document.getElementById("correo").value.trim(),

        direccion: {
            departamento: document.getElementById("departamento").value.trim(),
            municipio: document.getElementById("municipio").value.trim(),
            colonia: document.getElementById("colonia").value.trim(),
            detalle: document.getElementById("detalle").value.trim()
        }
    };
}

// ==========================================
// EDITAR CLIENTE
// ==========================================

async function editarCliente(id) {
    try {
        const cliente = await consultarAPI(`/clientes/${id}`);

        const nombre = prompt(
            "Nombre completo:",
            cliente.nombre_completo
        );
        if (nombre === null) return;

        const duiIngresado = prompt("DUI:", cliente.dui);
        if (duiIngresado === null) return;

        const dui = formatearDUI(duiIngresado);

        if (!duiValido(dui)) {
            alert("El DUI debe tener el formato 00000000-0.");
            return;
        }

        const telefonoIngresado = prompt(
            "Teléfono (formato 0000-0000):",
            cliente.telefono
        );
        if (telefonoIngresado === null) return;

        const telefono = formatearTelefono(telefonoIngresado);

        if (!telefonoValido(telefono)) {
            alert("El teléfono debe tener el formato 0000-0000.");
            return;
        }

        const correo = prompt("Correo:", cliente.correo);
        if (correo === null) return;

        const direccion = {
            departamento: prompt(
                "Departamento:",
                cliente.direccion.departamento
            ),
            municipio: prompt(
                "Municipio:",
                cliente.direccion.municipio
            ),
            colonia: prompt(
                "Colonia:",
                cliente.direccion.colonia
            ),
            detalle: prompt(
                "Detalle:",
                cliente.direccion.detalle
            )
        };

        if (Object.values(direccion).some(valor => valor === null)) return;

        const respuesta = await fetch(`${API_URL}/clientes/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                nombre_completo: nombre.trim(),
                dui,
                telefono,
                correo: correo.trim(),
                direccion
            })
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || resultado.error);
        }

        alert("Cliente actualizado correctamente");

        await cargarClientes();
        await cargarEstadisticas();

    } catch (error) {
        alert(error.message);
    }
}

// ==========================================
// ELIMINAR CLIENTE
// ==========================================

async function eliminarCliente(id) {
    if (!confirm("¿Estás seguro de eliminar este cliente?")) return;

    try {
        const respuesta = await fetch(`${API_URL}/clientes/${id}`, {
            method: "DELETE"
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || resultado.error);
        }

        alert("Cliente eliminado correctamente");

        await cargarClientes();
        await cargarEstadisticas();

    } catch (error) {
        alert(error.message);
    }
}

// ==========================================
// GESTIÓN DE ENVÍOS
// ==========================================

async function cargarEnvios() {
    try {
        const [
            envios,
            clientes,
            repartidoresInactivos,
            repartidoresActivos,
            rutas
        ] = await Promise.all([
            consultarAPI("/envios"),
            consultarAPI("/clientes"),
            consultarAPI("/busquedas/repartidores?disponible=false"),
            consultarAPI("/busquedas/repartidores?disponible=true"),
            consultarAPI("/busquedas/rutas").catch(() => [])
        ]);

        const repartidores = [
            ...(repartidoresInactivos.resultados || []),
            ...(repartidoresActivos.resultados || [])
        ];

        const listaRutas = Array.isArray(rutas)
            ? rutas
            : (rutas.resultados || []);

        const contenedor = document.getElementById("listaEnvios");

        contenedor.innerHTML = `
            <div class="form-container">
                <h3>Registrar nuevo envío</h3>

                <form id="formEnvio">

                    <div class="field">
                        <label for="id_cliente">Cliente</label>
                        <select id="id_cliente" required>
                            <option value="">Seleccionar cliente</option>
                            ${clientes.map(c => `
                                <option value="${c._id}">${c.nombre_completo}</option>
                            `).join("")}
                        </select>
                    </div>

                    <div class="field">
                        <label for="id_repartidor">Repartidor</label>
                        <select id="id_repartidor" required>
                            <option value="">Seleccionar repartidor</option>
                            ${repartidores.map(r => `
                                <option value="${r._id}">${r.nombre}</option>
                            `).join("")}
                        </select>
                    </div>

                    <div class="field">
                        <label for="id_ruta">Ruta</label>
                        <select id="id_ruta" required>
                            <option value="">Seleccionar ruta</option>
                            ${listaRutas.map(r => `
                                <option value="${r._id}">${r.nombre_ruta}</option>
                            `).join("")}
                         </select>
                    </div>

                    <div class="field">
                        <label for="codigo_rastreo">Código de rastreo</label>
                        <input type="text" id="codigo_rastreo" readonly required>
                        <small>RapidExpress genera un código único con el formato RX-AAAAMMDD-XXXXXX.</small>
                    </div>

                    <div class="field">
                        <label for="peso_kg">Peso (kg)</label>
                        <input type="number" id="peso_kg" placeholder="Peso en kg" step="0.01" min="0" required>
                    </div>

                    <div class="field">
                        <label for="costo">Costo ($)</label>
                        <input type="number" id="costo" placeholder="Costo" step="0.01" min="0" required>
                    </div>

                    <div class="field">
                        <label for="departamento_destino">Departamento de destino</label>
                        <input type="text" id="departamento_destino" placeholder="Departamento de destino" required>
                    </div>

                    <div class="field">
                        <label for="municipio_destino">Municipio de destino</label>
                        <input type="text" id="municipio_destino" placeholder="Municipio de destino" required>
                    </div>

                    <div class="field">
                        <label for="colonia_destino">Colonia</label>
                        <input type="text" id="colonia_destino" placeholder="Colonia">
                    </div>

                    <div class="field">
                        <label for="detalle_destino">Detalle de dirección</label>
                        <input type="text" id="detalle_destino" placeholder="Detalle de dirección" required>
                    </div>

                    <div class="field">
                        <label for="ubicacion">Ubicación inicial</label>
                        <input type="text" id="ubicacion" placeholder="Ubicación inicial">
                    </div>

                    <button type="submit" class="btn-full">Registrar envío</button>

                </form>
            </div>

            <h3 class="section-title">Envíos registrados</h3>

            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Rastreo</th>
                            <th>Cliente</th>
                            <th>Destino</th>
                            <th>Costo</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${envios.map(e => {
            const cliente = clientes.find(c =>
                String(c._id) === String(e.id_cliente)
            );

            return `
                                <tr>
                                    <td>${e.codigo_rastreo}</td>
                                    <td>${cliente?.nombre_completo || "No encontrado"}</td>
                                    <td>${e.direccion_destino?.departamento || ""}</td>
                                    <td>$${e.costo}</td>
                                    <td>${e.estado}</td>
                                    <td>
                                        <button onclick="editarEnvio('${e._id}')">
                                            Editar
                                        </button>

                                        <button
                                            class="btn-delete"
                                            onclick="eliminarEnvio('${e._id}')"
                                        >
                                            Eliminar
                                        </button>
                                    </td>
                                </tr>
                            `;
        }).join("")}
                    </tbody>
                </table>
            </div>
        `;

        // Generar código automáticamente al mostrar el formulario
        document.getElementById("codigo_rastreo").value =
            generarCodigoRastreo();

        document.getElementById("formEnvio").addEventListener(
            "submit",
            registrarEnvio
        );

    } catch (error) {
        console.error(error);
        alert("Error al cargar los envíos: " + error.message);
    }
}

// ==========================================
// REGISTRAR ENVÍO
// ==========================================

async function registrarEnvio(event) {
    event.preventDefault();

    const campoCodigo = document.getElementById("codigo_rastreo");

    // Generar un nuevo código justo antes de registrar
    campoCodigo.value = generarCodigoRastreo();

    const envio = obtenerDatosFormularioEnvio();

    console.log("Datos enviados:", envio);

    try {
        const respuesta = await fetch(`${API_URL}/envios`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(envio)
        });

        const resultado = await respuesta.json();

        console.log("Respuesta del servidor:", resultado);

        if (!respuesta.ok) {
            throw new Error(
                resultado.error ||
                resultado.mensaje ||
                "Error al registrar el envío"
            );
        }

        alert(
            "Envío registrado correctamente.\nCódigo de rastreo: " +
            envio.codigo_rastreo
        );

        await cargarEnvios();
        await cargarEstadisticas();

    } catch (error) {
        console.error("Error al registrar envío:", error);
        alert("No se pudo registrar el envío: " + error.message);
    }
}

// ==========================================
// OBTENER DATOS DEL FORMULARIO DE ENVÍO
// ==========================================

function obtenerDatosFormularioEnvio() {
    return {
        id_cliente: document.getElementById("id_cliente").value,
        id_repartidor: document.getElementById("id_repartidor").value,
        id_ruta: document.getElementById("id_ruta").value,

        codigo_rastreo: document.getElementById("codigo_rastreo")
            .value.trim().toUpperCase(),

        peso_kg: Number(document.getElementById("peso_kg").value),
        costo: Number(document.getElementById("costo").value),

        direccion_destino: {
            departamento: document.getElementById("departamento_destino").value.trim(),
            municipio: document.getElementById("municipio_destino").value.trim(),
            colonia: document.getElementById("colonia_destino").value.trim(),
            detalle: document.getElementById("detalle_destino").value.trim()
        },

        ubicacion: document.getElementById("ubicacion").value.trim()
    };
}

// ==========================================
// EDITAR ENVÍO
// ==========================================

async function editarEnvio(id) {
    try {
        const envio = await consultarAPI(`/envios/${id}`);

        const estado = prompt(
            "Estado: pendiente, en ruta, entregado, cancelado o devuelto",
            envio.estado
        );

        if (estado === null) return;

        const estadosValidos = [
            "pendiente",
            "en ruta",
            "entregado",
            "cancelado",
            "devuelto"
        ];

        if (!estadosValidos.includes(estado.trim().toLowerCase())) {
            alert("El estado ingresado no es válido.");
            return;
        }

        const ubicacion = prompt(
            "Ubicación actual:",
            "Sucursal Santa Ana"
        );

        if (ubicacion === null) return;

        const comentario = prompt("Comentario del cambio:");

        if (comentario === null) return;

        const respuesta = await fetch(`${API_URL}/envios/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                id_cliente: envio.id_cliente,
                id_repartidor: envio.id_repartidor,
                id_ruta: envio.id_ruta,
                codigo_rastreo: envio.codigo_rastreo,
                direccion_destino: envio.direccion_destino,
                peso_kg: envio.peso_kg,
                costo: envio.costo,
                estado: estado.trim().toLowerCase(),
                ubicacion,
                comentario
            })
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || resultado.error);
        }

        alert("Envío actualizado correctamente");

        await cargarEnvios();
        await cargarEstadisticas();

    } catch (error) {
        alert(error.message);
    }
}

// ==========================================
// ELIMINAR ENVÍO
// ==========================================

async function eliminarEnvio(id) {
    if (!confirm("¿Deseas eliminar este envío?")) return;

    try {
        const respuesta = await fetch(`${API_URL}/envios/${id}`, {
            method: "DELETE"
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || resultado.error);
        }

        alert("Envío eliminado correctamente");

        await cargarEnvios();
        await cargarEstadisticas();

    } catch (error) {
        alert(error.message);
    }
}


// ==========================================
// GESTIÓN COMPLETA DE PAGOS
// ==========================================

async function cargarPagos() {
    try {
        const [pagos, clientes, envios] = await Promise.all([
            consultarAPI("/pagos"),
            consultarAPI("/clientes"),
            consultarAPI("/envios")
        ]);

        const contenedor = document.getElementById("listaPagos");

        contenedor.innerHTML = `
            <div class="form-container">
                <h3>Registrar nuevo pago</h3>

                <form id="formPago">

                    <label>Cliente</label>
                    <select id="pago_id_cliente" required>
                        <option value="">Seleccionar cliente</option>
                        ${clientes.map(c => `
                            <option value="${c._id}">
                                ${c.nombre_completo}
                            </option>
                        `).join("")}
                    </select>

                    <label>Envío</label>
                    <select id="pago_id_envio" required>
                        <option value="">Seleccionar envío</option>
                        ${envios.map(e => `
                            <option value="${e._id}">
                                ${e.codigo_rastreo}
                            </option>
                        `).join("")}
                    </select>

                    <label>Monto del pago ($)</label>
                    <input
                        type="number"
                        id="pago_monto"
                        placeholder="Ejemplo: 15.50"
                        min="0.01"
                        step="0.01"
                        required
                    >

                    <label>Método de pago</label>
                    <select id="pago_metodo" required>
                        <option value="">Seleccionar método</option>
                        <option value="efectivo">Efectivo</option>
                        <option value="tarjeta">Tarjeta</option>
                        <option value="contra entrega">Contra entrega</option>
                    </select>

                    <label>Estado del pago</label>
                    <select id="pago_estado" required>
                        <option value="">Seleccionar estado</option>
                        <option value="pendiente">Pendiente</option>
                        <option value="aprobado">Aprobado</option>
                        <option value="fallido">Fallido</option>
                    </select>

                    <button type="submit">Registrar pago</button>

                </form>
            </div>

            <h3 class="section-title">Pagos registrados</h3>

            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Cliente</th>
                            <th>Código de envío</th>
                            <th>Monto</th>
                            <th>Método</th>
                            <th>Fecha</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${pagos.length === 0 ? `
                            <tr>
                                <td colspan="7">No hay pagos registrados.</td>
                            </tr>
                        ` : pagos.map(p => {
            const cliente = clientes.find(c =>
                String(c._id) === String(p.id_cliente)
            );

            const envio = envios.find(e =>
                String(e._id) === String(p.id_envio)
            );

            const fecha = p.fecha
                ? new Date(p.fecha).toLocaleDateString("es-SV")
                : "Sin fecha";

            return `
                                <tr>
                                    <td>${cliente?.nombre_completo || "No encontrado"}</td>
                                    <td>${envio?.codigo_rastreo || "No encontrado"}</td>
                                    <td>$${Number(p.monto).toFixed(2)}</td>
                                    <td>${p.metodo_pago}</td>
                                    <td>${fecha}</td>
                                    <td>${p.estado_pago}</td>
                                    <td>
                                        <button onclick="editarPago('${p._id}')">
                                            Editar
                                        </button>

                                        <button
                                            class="btn-delete"
                                            onclick="eliminarPago('${p._id}')"
                                        >
                                            Eliminar
                                        </button>
                                    </td>
                                </tr>
                            `;
        }).join("")}
                    </tbody>
                </table>
            </div>
        `;

        document.getElementById("formPago").addEventListener(
            "submit",
            registrarPago
        );

    } catch (error) {
        console.error(error);
        alert("Error al cargar los pagos: " + error.message);
    }
}

// ==========================================
// REGISTRAR PAGO
// ==========================================

async function registrarPago(event) {
    event.preventDefault();

    const id_cliente = document.getElementById("pago_id_cliente").value;
    const id_envio = document.getElementById("pago_id_envio").value;
    const monto = Number(document.getElementById("pago_monto").value);
    const metodo_pago = document.getElementById("pago_metodo").value;
    const estado_pago = document.getElementById("pago_estado").value;

    if (!id_cliente || !id_envio || !monto || monto <= 0) {
        alert("Completa todos los campos correctamente.");
        return;
    }

    try {
        const respuesta = await fetch(`${API_URL}/pagos`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id_cliente,
                id_envio,
                monto,
                metodo_pago,
                estado_pago
            })
        });

        const resultado = await respuesta.json();

        console.log("Respuesta de la API:", resultado);

        if (!respuesta.ok) {
            throw new Error(resultado.error || resultado.mensaje || JSON.stringify(resultado));
        }

        alert("Pago registrado correctamente.");

        event.target.reset();
        await cargarPagos();
        await cargarEstadisticas();

    } catch (error) {
        console.error("Error al registrar pago:", error);
        alert("No se pudo registrar el pago: " + error.message);
    }
}

// ==========================================
// EDITAR PAGO
// ==========================================


async function editarPago(id) {
    try {
        const pago = await consultarAPI(`/pagos/${id}`);

        const montoIngresado = prompt(
            "Monto del pago:",
            pago.monto
        );

        if (montoIngresado === null) return;

        const monto = Number(montoIngresado);

        if (!Number.isFinite(monto) || monto <= 0) {
            alert("El monto debe ser un número mayor que cero.");
            return;
        }

        const metodo = prompt(
            "Método de pago: efectivo, tarjeta o contra entrega",
            pago.metodo_pago
        );

        if (metodo === null) return;

        const metodosValidos = [
            "efectivo",
            "tarjeta",
            "contra entrega"
        ];

        if (!metodosValidos.includes(metodo.trim().toLowerCase())) {
            alert("El método de pago no es válido.");
            return;
        }

        const estado = prompt(
            "Estado: pendiente, aprobado o fallido",
            pago.estado_pago
        );

        if (estado === null) return;

        const estadosValidos = [
            "pendiente",
            "aprobado",
            "fallido"
        ];

        if (!estadosValidos.includes(estado.trim().toLowerCase())) {
            alert("El estado del pago no es válido.");
            return;
        }

        const respuesta = await fetch(`${API_URL}/pagos/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id_envio: pago.id_envio,
                id_cliente: pago.id_cliente,
                monto,
                metodo_pago: metodo.trim().toLowerCase(),
                estado_pago: estado.trim().toLowerCase()
            })
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || resultado.error);
        }

        alert("Pago actualizado correctamente.");

        await cargarPagos();
        await cargarEstadisticas();

    } catch (error) {
        console.error(error);
        alert("No se pudo actualizar el pago: " + error.message);
    }
}


// ==========================================
// ELIMINAR PAGO
// ==========================================

async function eliminarPago(id) {
    if (!confirm("¿Estás seguro de eliminar este pago?")) return;

    try {
        const respuesta = await fetch(`${API_URL}/pagos/${id}`, {
            method: "DELETE"
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || resultado.error);
        }

        alert("Pago eliminado correctamente.");

        await cargarPagos();
        await cargarEstadisticas();

    } catch (error) {
        console.error(error);
        alert("No se pudo eliminar el pago: " + error.message);
    }
}


// ==========================================
// 1. BUSCAR ENVÍOS PENDIENTES O EN RUTA
// ==========================================

async function buscarEnvios() {
    try {
        const departamento = document.getElementById(
            "busqueda_departamento_envio"
        ).value.trim();

        const costoMin = document.getElementById(
            "busqueda_costo_min"
        ).value;

        const costoMax = document.getElementById(
            "busqueda_costo_max"
        ).value;

        const parametros = new URLSearchParams();

        if (departamento) parametros.append("departamento", departamento);
        if (costoMin !== "") parametros.append("costoMin", costoMin);
        if (costoMax !== "") parametros.append("costoMax", costoMax);

        const resultado = await consultarAPI(
            `/busquedas/envios?${parametros.toString()}`
        );

        mostrarTablaBusqueda(
            "resultadoEnvios",
            ["Código", "Departamento", "Municipio", "Costo", "Estado"],
            (resultado.resultados || []).map(e => [
                e.codigo_rastreo,
                e.direccion_destino?.departamento || "",
                e.direccion_destino?.municipio || "",
                `$${Number(e.costo).toFixed(2)}`,
                e.estado
            ])
        );

    } catch (error) {
        console.error(error);
        alert("Error al buscar envíos: " + error.message);
    }
}

// ==========================================
// 2. BUSCAR REPARTIDORES POR ZONA
// ==========================================

async function buscarRepartidores() {
    try {
        const disponible = document.getElementById(
            "busqueda_disponible"
        ).value;

        const departamento = document.getElementById(
            "busqueda_departamento_repartidor"
        ).value.trim();

        const municipio = document.getElementById(
            "busqueda_municipio_repartidor"
        ).value.trim();

        const parametros = new URLSearchParams();

        parametros.append("disponible", disponible);

        if (departamento) parametros.append("departamento", departamento);
        if (municipio) parametros.append("municipio", municipio);

        const resultado = await consultarAPI(
            `/busquedas/repartidores?${parametros.toString()}`
        );

        mostrarTablaBusqueda(
            "resultadoRepartidores",
            ["Nombre", "Teléfono", "Licencia", "Estado", "Zonas asignadas"],
            (resultado.resultados || []).map(r => [
                r.nombre,
                r.telefono,
                r.licencia,
                r.activo ? "Disponible" : "No disponible",
                (r.zonas_asignadas || []).map(z =>
                    `${z.departamento}: ${(z.municipios || []).join(", ")}`
                ).join(" | ")
            ])
        );

    } catch (error) {
        console.error(error);
        alert("Error al buscar repartidores: " + error.message);
    }
}

// ==========================================
// 3. BUSCAR PAGOS QUE REQUIEREN REVISIÓN
// ==========================================

async function buscarPagos() {
    try {
        const estado = document.getElementById(
            "busqueda_estado_pago"
        ).value;

        const metodo = document.getElementById(
            "busqueda_metodo_pago"
        ).value;

        const montoMin = document.getElementById(
            "busqueda_monto_min"
        ).value;

        const montoMax = document.getElementById(
            "busqueda_monto_max"
        ).value;

        const parametros = new URLSearchParams();

        if (estado) parametros.append("estado", estado);
        if (metodo) parametros.append("metodo", metodo);
        if (montoMin !== "") parametros.append("montoMin", montoMin);
        if (montoMax !== "") parametros.append("montoMax", montoMax);

        const resultado = await consultarAPI(
            `/busquedas/pagos?${parametros.toString()}`
        );

        mostrarTablaBusqueda(
            "resultadoPagos",
            ["Cliente ID", "Envío ID", "Monto", "Método", "Fecha", "Estado"],
            (resultado.resultados || []).map(p => [
                p.id_cliente,
                p.id_envio,
                `$${Number(p.monto).toFixed(2)}`,
                p.metodo_pago,
                p.fecha ? new Date(p.fecha).toLocaleDateString("es-SV") : "",
                p.estado_pago
            ])
        );

    } catch (error) {
        console.error(error);
        alert("Error al buscar pagos: " + error.message);
    }
}

// ==========================================
// 4. RANKING DE CLIENTES CON MÁS ENVÍOS
// ==========================================

async function buscarClientesMayoresEnvios() {
    try {
        const resultado = await consultarAPI(
            "/busquedas/clientes-mayores-envios"
        );

        mostrarTablaBusqueda(
            "resultadoClientesMayores",
            ["Cliente", "DUI", "Cantidad de envíos", "Costo acumulado"],
            (resultado.resultados || []).map(c => [
                c.nombre_completo,
                c.dui,
                c.cantidad_envios,
                `$${Number(c.costo_acumulado).toFixed(2)}`
            ])
        );

    } catch (error) {
        console.error(error);
        alert("Error al generar ranking de clientes: " + error.message);
    }
}

// ==========================================
// 5. RANKING DE REPARTIDORES CON MÁS ENTREGAS
// ==========================================

async function buscarRepartidoresMasEntregas() {
    try {
        const cantidadMin = document.getElementById(
            "busqueda_cantidad_min"
        ).value;

        if (!cantidadMin || Number(cantidadMin) < 1) {
            alert("Ingresa una cantidad mínima de entregas válida.");
            return;
        }

        const resultado = await consultarAPI(
            `/busquedas/repartidores-mas-entregas?cantidadMin=${encodeURIComponent(cantidadMin)}`
        );

        mostrarTablaBusqueda(
            "resultadoRepartidoresEntregas",
            ["Repartidor", "Cantidad de entregas", "Costo acumulado"],
            (resultado.resultados || []).map(r => [
                r.nombre,
                r.cantidad_entregas,
                `$${Number(r.costo_acumulado).toFixed(2)}`
            ])
        );

    } catch (error) {
        console.error(error);
        alert("Error al generar ranking de repartidores: " + error.message);
    }
}

// ==========================================
// FUNCIÓN GENERAL PARA MOSTRAR RESULTADOS
// ==========================================

function mostrarTablaBusqueda(contenedorId, encabezados, filas) {
    const contenedor = document.getElementById(contenedorId);

    if (!filas.length) {
        contenedor.innerHTML = "<p>No se encontraron resultados.</p>";
        return;
    }

    contenedor.innerHTML = `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        ${encabezados.map(t => `<th>${t}</th>`).join("")}
                    </tr>
                </thead>

                <tbody>
                    ${filas.map(fila => `
                        <tr>
                            ${fila.map(valor => `
                                <td>${valor ?? ""}</td>
                            `).join("")}
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}


// ==========================================
// INICIAR APLICACIÓN
// ==========================================

cargarEstadisticas();
