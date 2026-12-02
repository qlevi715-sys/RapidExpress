
const express = require("express");
const { ObjectId } = require("mongodb");
const { obtenerDB } = require("../config/database");

const router = express.Router();

// CONSULTAR TODOS LOS CLIENTES
router.get("/", async (req, res) => {
    try {
        const db = obtenerDB();

        const clientes = await db.collection("clientes")
            .find({})
            .toArray();

        res.json(clientes);

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al consultar clientes",
            error: error.message
        });
    }
});

// CONSULTAR CLIENTE POR ID
router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de cliente inválido"
            });
        }

        const db = obtenerDB();

        const cliente = await db.collection("clientes")
            .findOne({ _id: new ObjectId(id) });

        if (!cliente) {
            return res.status(404).json({
                mensaje: "Cliente no encontrado"
            });
        }

        res.json(cliente);

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al consultar cliente",
            error: error.message
        });
    }
});

// REGISTRAR CLIENTE
router.post("/", async (req, res) => {
    try {
        const {
            nombre_completo,
            dui,
            telefono,
            correo,
            direccion
        } = req.body;

        if (!nombre_completo || !dui || !telefono || !correo || !direccion) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios"
            });
        }

        const db = obtenerDB();

        const nuevoCliente = {
            nombre_completo,
            dui,
            telefono,
            correo,
            direccion,
            fecha_registro: new Date(),
            fecha_ultima_modificacion: new Date(),
            usuario_ultima_modificacion: "Sistema",
            auditoria: []
        };

        const resultado = await db.collection("clientes")
            .insertOne(nuevoCliente);

        res.status(201).json({
            mensaje: "Cliente registrado correctamente",
            id: resultado.insertedId
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al registrar cliente",
            error: error.message
        });
    }
});

// ACTUALIZAR CLIENTE
router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de cliente inválido"
            });
        }

        const {
            nombre_completo,
            dui,
            telefono,
            correo,
            direccion
        } = req.body;

        if (!nombre_completo || !dui || !telefono || !correo || !direccion) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios"
            });
        }

        const db = obtenerDB();

        const resultado = await db.collection("clientes").updateOne(
            { _id: new ObjectId(id) },
            {
                $set: {
                    nombre_completo,
                    dui,
                    telefono,
                    correo,
                    direccion,
                    fecha_ultima_modificacion: new Date(),
                    usuario_ultima_modificacion: "Sistema"
                },
                $push: {
                    auditoria: {
                        fecha: new Date(),
                        usuario: "Sistema",
                        accion: "actualizacion",
                        campos_modificados: [
                            "nombre_completo",
                            "dui",
                            "telefono",
                            "correo",
                            "direccion"
                        ]
                    }
                }
            }
        );

        if (resultado.matchedCount === 0) {
            return res.status(404).json({
                mensaje: "Cliente no encontrado"
            });
        }

        res.json({
            mensaje: "Cliente actualizado correctamente"
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al actualizar cliente",
            error: error.message
        });
    }
});

// ELIMINAR CLIENTE
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: "ID de cliente inválido"
            });
        }

        const db = obtenerDB();

        const resultado = await db.collection("clientes")
            .deleteOne({ _id: new ObjectId(id) });

        if (resultado.deletedCount === 0) {
            return res.status(404).json({
                mensaje: "Cliente no encontrado"
            });
        }

        res.json({
            mensaje: "Cliente eliminado correctamente"
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al eliminar cliente",
            error: error.message
        });
    }
});

module.exports = router;
