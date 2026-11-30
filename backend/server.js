const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

// Importación de Rutas
const productosRoutes = require("./routes/productosRoutes");
const authRoutes = require("./routes/authRoutes");
const categoriasRoutes = require("./routes/categoriasRoutes");
const pedidosRoutes = require("./routes/pedidosRoutes");

const app = express();

// 1. MIDDLEWARES (Deben ir SIEMPRE antes de las rutas)
app.use(cors());
app.use(express.json({ limit: "10mb" })); // <-- Esto procesa el req.body

// 2. REGISTRO DE RUTAS
app.use("/api/productos", productosRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/categorias", categoriasRoutes);
app.use("/api/pedidos", pedidosRoutes);

// 3. RUTAS DE PRUEBA
app.get("/", (req, res) => {
  res.send("Backend de PrintFlow funcionando");
});

app.get("/api/prueba-db", async (req, res) => {
  try {
    const [resultado] = await db.query("SELECT 1 AS conexion");
    res.json({
      mensaje: "Conexión con MySQL correcta",
      resultado,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje: "Error al conectar con MySQL",
      error: error.message,
    });
  }
});

// 4. SERVIDOR
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor PrintFlow ejecutándose en http://localhost:${PORT}`);
});