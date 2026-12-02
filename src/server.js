const dns = require('node:dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require("express");
require("dotenv").config();

const { conectarDB } = require("./config/database");

const app = express();
const clientesRoutes = require("./routes/clientes.routes");
const enviosRoutes = require("./routes/envios.routes");
const pagosRoutes = require("./routes/pagos.routes");
const busquedasRoutes = require("./routes/busquedas.routes");
const path = require("path");

app.use(express.json());
app.use("/api/clientes", clientesRoutes);
app.use("/api/envios", enviosRoutes);
app.use("/api/pagos", pagosRoutes);
app.use("/api/busquedas", busquedasRoutes);
app.use(express.static(path.join(__dirname, "../public")));

app.get("/", (req, res) => {
    res.sendFile("index.html", { root: "public" });
});

async function iniciarServidor() {
    try {
        await conectarDB();

        app.listen(process.env.PORT, () => {
            console.log(
                `Servidor ejecutándose en puerto ${process.env.PORT}`
            );
        });

    } catch (error) {
        console.error("Error al iniciar servidor:", error);
        process.exit(1);
    }
}

iniciarServidor();