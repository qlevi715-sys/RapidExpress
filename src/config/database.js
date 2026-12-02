const { MongoClient } = require("mongodb");

const client = new MongoClient(process.env.MONGODB_URI);

let db;

async function conectarDB() {
    try {
        await client.connect();

        db = client.db(process.env.DB_NAME);

        console.log("MongoDB conectado correctamente");

        return db;
    } catch (error) {
        console.error("Error al conectar MongoDB:", error);
        throw error;
    }
}

function obtenerDB() {
    if (!db) {
        throw new Error("La base de datos no está conectada");
    }

    return db;
}

module.exports = {
    conectarDB,
    obtenerDB
};