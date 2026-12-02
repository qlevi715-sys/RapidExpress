
const express = require("express");
const { ObjectId } = require("mongodb");
const { obtenerDB } = require("../config/database");

const router = express.Router();

// Estados permitidos
const ESTADOS_PAGO = [
    "pendiente",
    "aprobado",
    "fallido"
];

const METODOS_PAGO = [
    "tarjeta",
    "efectivo",
    "contra entrega"
];

// ==========================================
// 1. CONSULTAR TODOS LOS PAGOS
// ==========================================

router.get("/", async (req, res) => {
    try {
        const db = obtenerDB();

        const pagos = await db.collection("pagos")
            .find({})
            .toArray();

        res.json(pagos);

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al consultar pagos",
            error: error.message
        });
    }
});

// ==========================================
// 2. CONSULTAR PAGO POR ID
// ==========================================

router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de pago inválido"
            });
        }

        const db = obtenerDB();

        const pago = await db.collection("pagos")
            .findOne({ _id: new ObjectId(id) });

        if (!pago) {
            return res.status(404).json({
                mensaje: "Pago no encontrado"
            });
        }

        res.json(pago);

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al consultar pago",
            error: error.message
        });
    }
});

// ==========================================
// 3. REGISTRAR NUEVO PAGO
// ==========================================

router.post("/", async (req, res) => {
    try {
        const {
            id_envio,
            id_cliente,
            monto,
            metodo_pago,
            estado_pago
        } = req.body;

        if (
            !id_envio ||
            !id_cliente ||
            monto === undefined ||
            !metodo_pago ||
            !estado_pago
        ) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios"
            });
        }

        if (
            !ObjectId.isValid(id_envio) ||
            !ObjectId.isValid(id_cliente)
        ) {
            return res.status(400).json({
                mensaje: "El ID del envío o del cliente no es válido"
            });
        }

        if (typeof monto !== "number" || monto <= 0) {
            return res.status(400).json({
                mensaje: "El monto debe ser un número mayor que cero"
            });
        }

        if (!METODOS_PAGO.includes(metodo_pago)) {
            return res.status(400).json({
                mensaje: `Método de pago inválido. Opciones: ${METODOS_PAGO.join(", ")}`
            });
        }

        if (!ESTADOS_PAGO.includes(estado_pago)) {
            return res.status(400).json({
                mensaje: `Estado de pago inválido. Opciones: ${ESTADOS_PAGO.join(", ")}`
            });
        }

        const db = obtenerDB();

        const nuevoPago = {
            id_envio: new ObjectId(id_envio),
            id_cliente: new ObjectId(id_cliente),
            monto,
            metodo_pago,
            fecha: new Date(),
            estado_pago
        };

        const resultado = await db.collection("pagos")
            .insertOne(nuevoPago);

        res.status(201).json({
            mensaje: "Pago registrado correctamente",
            id: resultado.insertedId
        });

    } catch (error) {
        console.error("Error al registrar pago:", error);

        res.status(500).json({
            mensaje: "Error al registrar pago",
            error: error.message,
            detalle: error.errInfo || null
        });
    }
});

// ==========================================
// 4. ACTUALIZAR PAGO
// ==========================================

router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de pago inválido"
            });
        }

        const {
            id_envio,
            id_cliente,
            monto,
            metodo_pago,
            estado_pago
        } = req.body;

        if (
            !id_envio ||
            !id_cliente ||
            monto === undefined ||
            !metodo_pago ||
            !estado_pago
        ) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios"
            });
        }

        if (
            !ObjectId.isValid(id_envio) ||
            !ObjectId.isValid(id_cliente)
        ) {
            return res.status(400).json({
                mensaje: "El ID del envío o del cliente no es válido"
            });
        }

        if (typeof monto !== "number" || monto <= 0) {
            return res.status(400).json({
                mensaje: "El monto debe ser un número mayor que cero"
            });
        }

        if (!METODOS_PAGO.includes(metodo_pago)) {
            return res.status(400).json({
                mensaje: "Método de pago inválido"
            });
        }

        if (!ESTADOS_PAGO.includes(estado_pago)) {
            return res.status(400).json({
                mensaje: "Estado de pago inválido"
            });
        }

        const db = obtenerDB();
        const coleccion = db.collection("pagos");

        const pagoExistente = await coleccion.findOne({
            _id: new ObjectId(id)
        });

        if (!pagoExistente) {
            return res.status(404).json({
                mensaje: "Pago no encontrado"
            });
        }

        await coleccion.updateOne(
            { _id: new ObjectId(id) },
            {
                $set: {
                    id_envio: new ObjectId(id_envio),
                    id_cliente: new ObjectId(id_cliente),
                    monto,
                    metodo_pago,
                    estado_pago
                }
            }
        );

        res.json({
            mensaje: "Pago actualizado correctamente"
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al actualizar pago",
            error: error.message,
            detalle: error.errInfo || null
        });
    }
});

// ==========================================
// 5. ELIMINAR PAGO
// ==========================================

router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de pago inválido"
            });
        }

        const db = obtenerDB();

        const resultado = await db.collection("pagos")
            .deleteOne({
                _id: new ObjectId(id)
            });

        if (resultado.deletedCount === 0) {
            return res.status(404).json({
                mensaje: "Pago no encontrado"
            });
        }

        res.json({
            mensaje: "Pago eliminado correctamente"
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al eliminar pago",
            error: error.message
        });
    }
});

module.exports = router;
