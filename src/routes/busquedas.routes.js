
const express = require("express");
const { obtenerDB } = require("../config/database");

const router = express.Router();

// ==========================================
// 1. BUSCAR ENVÍOS PENDIENTES O EN RUTA
// FILTRAR POR DEPARTAMENTO Y COSTO
// ==========================================

router.get("/envios", async (req, res) => {
    try {
        const {
            departamento,
            costoMin,
            costoMax
        } = req.query;

        const filtro = {
            estado: {
                $in: ["pendiente", "en ruta"]
            }
        };

        // Filtro por departamento
        if (departamento) {
            filtro["direccion_destino.departamento"] = {
                $regex: departamento,
                $options: "i"
            };
        }

        // Filtro por costo mínimo
        if (costoMin !== undefined) {
            const minimo = Number(costoMin);

            if (!Number.isFinite(minimo) || minimo < 0) {
                return res.status(400).json({
                    mensaje: "El costo mínimo no es válido"
                });
            }

            filtro.costo = {
                ...filtro.costo,
                $gte: minimo
            };
        }

        // Filtro por costo máximo
        if (costoMax !== undefined) {
            const maximo = Number(costoMax);

            if (!Number.isFinite(maximo) || maximo < 0) {
                return res.status(400).json({
                    mensaje: "El costo máximo no es válido"
                });
            }

            filtro.costo = {
                ...filtro.costo,
                $lte: maximo
            };
        }

        // Validar que el costo mínimo no supere el máximo
        if (
            costoMin !== undefined &&
            costoMax !== undefined &&
            Number(costoMin) > Number(costoMax)
        ) {
            return res.status(400).json({
                mensaje: "El costo mínimo no puede ser mayor que el máximo"
            });
        }

        const db = obtenerDB();

        const envios = await db.collection("envios")
            .find(filtro)
            .toArray();

        res.json({
            mensaje: "Búsqueda de envíos realizada correctamente",
            total: envios.length,
            filtros: {
                estado: ["pendiente", "en ruta"],
                departamento: departamento || "Todos",
                costoMin: costoMin ?? "Sin límite",
                costoMax: costoMax ?? "Sin límite"
            },
            resultados: envios
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al buscar envíos",
            error: error.message
        });
    }
});


// ==========================================
// 2. BUSCAR REPARTIDORES DISPONIBLES
// FILTRAR POR DISPONIBILIDAD Y ZONAS
// ==========================================

router.get("/repartidores", async (req, res) => {
    try {
        const {
            disponible,
            departamento,
            municipio
        } = req.query;

        const filtro = {};

        // Filtrar por disponibilidad
        if (disponible !== undefined) {
            if (!["true", "false"].includes(disponible)) {
                return res.status(400).json({
                    mensaje: "El filtro disponible debe ser true o false"
                });
            }

            filtro.activo = disponible === "true";
        } else {
            filtro.activo = true;
        }

        // Filtrar por departamento
        if (departamento) {
            filtro.zonas_asignadas = {
                $elemMatch: {
                    departamento: {
                        $regex: departamento,
                        $options: "i"
                    }
                }
            };
        }

        // Filtrar por municipio
        if (municipio) {
            filtro.zonas_asignadas = {
                $elemMatch: {
                    ...(departamento && {
                        departamento: {
                            $regex: departamento,
                            $options: "i"
                        }
                    }),
                    municipios: {
                        $regex: municipio,
                        $options: "i"
                    }
                }
            };
        }

        const db = obtenerDB();

        const repartidores = await db.collection("repartidores")
            .find(filtro)
            .toArray();

        res.json({
            mensaje: "Búsqueda de repartidores realizada correctamente",
            total: repartidores.length,
            filtros: {
                disponible: disponible ?? "true",
                departamento: departamento || "Todos",
                municipio: municipio || "Todos"
            },
            resultados: repartidores
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al buscar repartidores",
            error: error.message
        });
    }
});


// ==========================================
// 3. BUSCAR PAGOS QUE REQUIEREN REVISIÓN
// FILTRAR POR ESTADO, MONTO Y MÉTODO DE PAGO
// ==========================================

router.get("/pagos", async (req, res) => {
    try {
        const {
            estado,
            montoMin,
            montoMax,
            metodo_pago
        } = req.query;

        // Por defecto, buscar pagos pendientes y fallidos
        const estadosRevision = ["pendiente", "fallido"];

        const filtro = {
            estado_pago: estado
                ? estado
                : { $in: estadosRevision }
        };

        // Validar estado
        if (estado && !estadosRevision.includes(estado)) {
            return res.status(400).json({
                mensaje: "El estado debe ser pendiente o fallido"
            });
        }

        // Filtrar por monto mínimo
        if (montoMin !== undefined) {
            const minimo = Number(montoMin);

            if (!Number.isFinite(minimo) || minimo < 0) {
                return res.status(400).json({
                    mensaje: "El monto mínimo no es válido"
                });
            }

            filtro.monto = {
                ...filtro.monto,
                $gte: minimo
            };
        }

        // Filtrar por monto máximo
        if (montoMax !== undefined) {
            const maximo = Number(montoMax);

            if (!Number.isFinite(maximo) || maximo < 0) {
                return res.status(400).json({
                    mensaje: "El monto máximo no es válido"
                });
            }

            filtro.monto = {
                ...filtro.monto,
                $lte: maximo
            };
        }

        if (
            montoMin !== undefined &&
            montoMax !== undefined &&
            Number(montoMin) > Number(montoMax)
        ) {
            return res.status(400).json({
                mensaje: "El monto mínimo no puede ser mayor que el máximo"
            });
        }

        // Filtrar por método de pago
        const metodosValidos = [
            "tarjeta",
            "efectivo",
            "contra entrega"
        ];

        if (metodo_pago) {
            if (!metodosValidos.includes(metodo_pago)) {
                return res.status(400).json({
                    mensaje: "Método de pago inválido"
                });
            }

            filtro.metodo_pago = metodo_pago;
        }

        const db = obtenerDB();

        const pagos = await db.collection("pagos")
            .find(filtro)
            .toArray();

        res.json({
            mensaje: "Búsqueda de pagos realizada correctamente",
            total: pagos.length,
            filtros: {
                estado: estado || estadosRevision,
                montoMin: montoMin ?? "Sin límite",
                montoMax: montoMax ?? "Sin límite",
                metodo_pago: metodo_pago || "Todos"
            },
            resultados: pagos
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al buscar pagos",
            error: error.message
        });
    }
});


 // ==========================================
 // 4. CLIENTES CON MAYOR CANTIDAD DE ENVIOS
 // MOSTRAR CANTIDAD Y COSTO ACUMULADO
 // ==========================================

router.get("/clientes-mayores-envios", async (req, res) => {
    try {
        const db = obtenerDB();

        const clientes = await db.collection("clientes")
            .aggregate([
                // Relacionar clientes con sus envíos
                {
                    $lookup: {
                        from: "envios",
                        localField: "_id",
                        foreignField: "id_cliente",
                        as: "envios"
                    }
                },

                // Calcular cantidad y costo acumulado
                {
                    $addFields: {
                        cantidad_envios: {
                            $size: "$envios"
                        },
                        costo_acumulado: {
                            $sum: "$envios.costo"
                        }
                    }
                },

                // Mostrar solamente clientes con envíos
                {
                    $match: {
                        cantidad_envios: {
                            $gt: 0
                        }
                    }
                },

                // Ordenar de mayor a menor cantidad de envíos
                {
                    $sort: {
                        cantidad_envios: -1,
                        costo_acumulado: -1
                    }
                },

                // Seleccionar los campos que queremos mostrar
                {
                    $project: {
                        _id: 1,
                        nombre_completo: 1,
                        dui: 1,
                        cantidad_envios: 1,
                        costo_acumulado: 1
                    }
                }
            ])
            .toArray();

        res.json({
            mensaje: "Ranking de clientes generado correctamente",
            total: clientes.length,
            resultados: clientes
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al generar ranking de clientes",
            error: error.message
        });
    }
});


// ==========================================
// 5. REPARTIDORES CON MAYOR VOLUMEN DE ENTREGAS
// SOLAMENTE ENVÍOS ENTREGADOS
// FILTRO POR CANTIDAD MÍNIMA DE ENTREGAS
// ==========================================

router.get("/repartidores-mas-entregas", async (req, res) => {
    try {
        const db = obtenerDB();

        // Obtener cantidad mínima desde la URL
        const { cantidadMin = "1" } = req.query;
        const minimo = Number(cantidadMin);

        // Validar cantidad mínima
        if (!Number.isInteger(minimo) || minimo < 1) {
            return res.status(400).json({
                mensaje: "La cantidad mínima debe ser un número entero mayor que cero"
            });
        }

        const repartidores = await db.collection("repartidores")
            .aggregate([
                {
                    $lookup: {
                        from: "envios",
                        let: { repartidorId: "$_id" },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$id_repartidor", "$$repartidorId"] },
                                            { $eq: ["$estado", "entregado"] }
                                        ]
                                    }
                                }
                            }
                        ],
                        as: "envios_entregados"
                    }
                },
                {
                    $addFields: {
                        cantidad_entregas: {
                            $size: "$envios_entregados"
                        },
                        costo_acumulado: {
                            $sum: "$envios_entregados.costo"
                        }
                    }
                },
                {
                    $match: {
                        cantidad_entregas: { $gte: minimo }
                    }
                },
                {
                    $sort: {
                        cantidad_entregas: -1,
                        costo_acumulado: -1
                    }
                },
                {
                    $project: {
                        _id: 1,
                        nombre: 1,
                        cantidad_entregas: 1,
                        costo_acumulado: 1
                    }
                }
            ])
            .toArray();

        res.json({
            mensaje: "Ranking de repartidores generado correctamente",
            cantidad_minima: minimo,
            total: repartidores.length,
            resultados: repartidores
        });

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al generar ranking de repartidores",
            error: error.message
        });
    }
});

// ==========================================
// 6. CONSULTAR TODAS LAS RUTAS DE REPARTO
// ==========================================

router.get("/rutas", async (req, res) => {
    try {
        const db = obtenerDB();

        const rutas = await db.collection("rutas")
            .find({})
            .toArray();

        res.json(rutas);

    } catch (error) {
        res.status(500).json({
            mensaje: "Error al consultar las rutas",
            error: error.message
        });
    }
});

module.exports = router;
