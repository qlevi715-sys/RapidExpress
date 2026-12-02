
const express = require("express");
const { ObjectId } = require("mongodb");
const { obtenerDB } = require("../config/database");

const router = express.Router();

// ==========================================
// CONFIGURACIÓN
// ==========================================

const ESTADOS_VALIDOS = [
    "pendiente",
    "en ruta",
    "entregado",
    "cancelado",
    "devuelto"
];

const USUARIO_ACTUAL = "operador.mgomez";

// ==========================================
// 1. CONSULTAR TODOS LOS ENVÍOS
// ==========================================

router.get("/", async (req, res) => {
    try {
        const db = obtenerDB();

        const envios = await db.collection("envios")
            .find({})
            .toArray();

        res.json(envios);

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al consultar envíos",
            error: error.message
        });
    }
});

// ==========================================
// 2. CONSULTAR ENVÍO POR ID
// ==========================================

router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de envío inválido"
            });
        }

        const db = obtenerDB();

        const envio = await db.collection("envios")
            .findOne({ _id: new ObjectId(id) });

        if (!envio) {
            return res.status(404).json({
                mensaje: "Envío no encontrado"
            });
        }

        res.json(envio);

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al consultar envío",
            error: error.message
        });
    }
});

// ==========================================
// 3. REGISTRAR NUEVO ENVÍO
// ==========================================

router.post("/", async (req, res) => {
    try {
        const {
            id_cliente,
            id_repartidor,
            id_ruta,
            codigo_rastreo,
            direccion_destino,
            peso_kg,
            costo,
            ubicacion
        } = req.body;

        // Validar campos obligatorios
        if (
            !id_cliente ||
            !id_repartidor ||
            !id_ruta ||
            !codigo_rastreo ||
            !direccion_destino ||
            peso_kg === undefined ||
            costo === undefined
        ) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios"
            });
        }

        // Validar identificadores
        if (
            !ObjectId.isValid(id_cliente) ||
            !ObjectId.isValid(id_repartidor) ||
            !ObjectId.isValid(id_ruta)
        ) {
            return res.status(400).json({
                mensaje: "Uno de los ID proporcionados no es válido"
            });
        }

        // Validar peso y costo
        if (
            typeof peso_kg !== "number" ||
            peso_kg <= 0 ||
            typeof costo !== "number" ||
            costo < 0
        ) {
            return res.status(400).json({
                mensaje: "El peso o el costo no son válidos"
            });
        }

        // Validar dirección
        if (
            typeof direccion_destino !== "object" ||
            direccion_destino === null ||
            Array.isArray(direccion_destino) ||
            !direccion_destino.departamento ||
            !direccion_destino.municipio ||
            !direccion_destino.colonia ||
            !direccion_destino.detalle
        ) {
            return res.status(400).json({
                mensaje: "La dirección de destino está incompleta"
            });
        }

        const db = obtenerDB();
        const coleccion = db.collection("envios");

        // Evitar códigos de rastreo duplicados
        const existente = await coleccion.findOne({
            codigo_rastreo
        });

        if (existente) {
            return res.status(409).json({
                mensaje: "Ya existe un envío con ese código de rastreo"
            });
        }

        const ahora = new Date();

        const nuevoEnvio = {
            id_cliente: new ObjectId(id_cliente),
            id_repartidor: new ObjectId(id_repartidor),
            id_ruta: new ObjectId(id_ruta),
            codigo_rastreo,
            fecha_envio: ahora,
            fecha_entrega: null,
            direccion_destino,
            peso_kg,
            costo,
            estado: "pendiente",
            historial_estados: [
                {
                    estado: "pendiente",
                    fecha_cambio: ahora,
                    ubicacion: ubicacion || "Sucursal Santa Ana",
                    comentario: "Envío registrado",
                    usuario: USUARIO_ACTUAL
                }
            ]
        };

        const resultado = await coleccion.insertOne(nuevoEnvio);

        res.status(201).json({
            mensaje: "Envío registrado correctamente",
            id: resultado.insertedId
        });

    } catch (error) {
        console.error("Error al registrar envío:", error);
        console.error(JSON.stringify(error.errInfo, null, 2));

        res.status(500).json({
            mensaje: "Error al registrar envío",
            error: error.message,
            detalle: error.errInfo || null
        });
    }
});

// ==========================================
// 4. ACTUALIZAR ENVÍO
// Si cambia el estado, se agrega al historial
// ==========================================

router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de envío inválido"
            });
        }

        const {
            id_cliente,
            id_repartidor,
            id_ruta,
            codigo_rastreo,
            direccion_destino,
            peso_kg,
            costo,
            estado,
            fecha_entrega,
            ubicacion,
            comentario
        } = req.body;

        // Validar campos obligatorios
        if (
            !id_cliente ||
            !id_repartidor ||
            !id_ruta ||
            !codigo_rastreo ||
            !direccion_destino ||
            peso_kg === undefined ||
            costo === undefined ||
            !estado
        ) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios"
            });
        }

        // Validar estado
        if (!ESTADOS_VALIDOS.includes(estado)) {
            return res.status(400).json({
                mensaje: `El estado debe ser uno de: ${ESTADOS_VALIDOS.join(", ")}`
            });
        }

        // Validar identificadores
        if (
            !ObjectId.isValid(id_cliente) ||
            !ObjectId.isValid(id_repartidor) ||
            !ObjectId.isValid(id_ruta)
        ) {
            return res.status(400).json({
                mensaje: "Uno de los ID proporcionados no es válido"
            });
        }

        // Validar peso y costo
        if (
            typeof peso_kg !== "number" ||
            peso_kg <= 0 ||
            typeof costo !== "number" ||
            costo < 0
        ) {
            return res.status(400).json({
                mensaje: "El peso o el costo no son válidos"
            });
        }

        // Validar dirección
        if (
            typeof direccion_destino !== "object" ||
            direccion_destino === null ||
            Array.isArray(direccion_destino) ||
            !direccion_destino.departamento ||
            !direccion_destino.municipio ||
            !direccion_destino.colonia ||
            !direccion_destino.detalle
        ) {
            return res.status(400).json({
                mensaje: "La dirección de destino está incompleta"
            });
        }

        // Validar fecha de entrega
        if (
            fecha_entrega !== undefined &&
            fecha_entrega !== null &&
            (
                typeof fecha_entrega !== "string" ||
                Number.isNaN(Date.parse(fecha_entrega))
            )
        ) {
            return res.status(400).json({
                mensaje: "La fecha de entrega no es válida"
            });
        }

        const db = obtenerDB();
        const coleccion = db.collection("envios");

        // Buscar envío actual
        const actual = await coleccion.findOne({
            _id: new ObjectId(id)
        });

        if (!actual) {
            return res.status(404).json({
                mensaje: "Envío no encontrado"
            });
        }

        // Evitar códigos de rastreo duplicados
        if (codigo_rastreo !== actual.codigo_rastreo) {
            const repetido = await coleccion.findOne({
                codigo_rastreo,
                _id: { $ne: actual._id }
            });

            if (repetido) {
                return res.status(409).json({
                    mensaje: "Ya existe otro envío con ese código de rastreo"
                });
            }
        }

        const ahora = new Date();

        const cambioEstado = actual.estado !== estado;

        // Conservar la fecha anterior si no se envía una nueva
        let fechaEntregaFinal =
            fecha_entrega !== undefined
                ? (
                    fecha_entrega === null
                        ? null
                        : new Date(fecha_entrega)
                )
                : actual.fecha_entrega;

        // Si el envío se entrega, registrar la fecha automáticamente
        if (estado === "entregado" && !fechaEntregaFinal) {
            fechaEntregaFinal = ahora;
        }

        // Preparar actualización
        const actualizacion = {
            $set: {
                id_cliente: new ObjectId(id_cliente),
                id_repartidor: new ObjectId(id_repartidor),
                id_ruta: new ObjectId(id_ruta),
                codigo_rastreo,
                direccion_destino,
                peso_kg,
                costo,
                estado,
                fecha_entrega: fechaEntregaFinal
            }
        };

        // Agregar al historial solamente si cambia el estado
        if (cambioEstado) {
            actualizacion.$push = {
                historial_estados: {
                    estado,
                    fecha_cambio: ahora,
                    ubicacion: ubicacion || "Sin especificar",
                    comentario: comentario || `Estado cambiado a ${estado}`,
                    usuario: USUARIO_ACTUAL
                }
            };
        }

        await coleccion.updateOne(
            { _id: new ObjectId(id) },
            actualizacion
        );

        res.json({
            mensaje: "Envío actualizado correctamente",
            estado_cambiado: cambioEstado
        });

    } catch (error) {
        console.error("Error al actualizar envío:", error);
        console.error(JSON.stringify(error.errInfo, null, 2));

        res.status(500).json({
            mensaje: "Error al actualizar envío",
            error: error.message,
            detalle: error.errInfo || null
        });
    }
});

// ==========================================
// 5. ELIMINAR ENVÍO
// ==========================================

router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de envío inválido"
            });
        }

        const db = obtenerDB();

        const resultado = await db.collection("envios")
            .deleteOne({
                _id: new ObjectId(id)
            });

        if (resultado.deletedCount === 0) {
            return res.status(404).json({
                mensaje: "Envío no encontrado"
            });
        }

        res.json({
            mensaje: "Envío eliminado correctamente"
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al eliminar envío",
            error: error.message
        });
    }
});

module.exports = router;
