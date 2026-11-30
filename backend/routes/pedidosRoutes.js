const express = require("express");
const router = express.Router();
const db = require("../config/db"); 

// 1. CREAR UN PEDIDO (POST)
router.post("/", async (req, res) => {
  const { id_cliente, total, items } = req.body;

  try {
    const nuevoIdPedido = `PED-${Math.floor(1000 + Math.random() * 9000)}`;
    const fechaActual = new Date().toISOString().split('T')[0];

    await db.query(
      "INSERT INTO pedidos (id_pedido, fecha, id_cliente, total, estado) VALUES (?, ?, ?, ?, 'Pendiente')",
      [nuevoIdPedido, fechaActual, id_cliente, total]
    );

    for (const item of items) {
      await db.query(
        "INSERT INTO pedido_detalles (id_pedido, id_producto, cantidad, talla, color, precio_unitario) VALUES (?, ?, ?, ?, ?, ?)",
        [nuevoIdPedido, item.id, item.cantidad, item.talla, item.color || null, item.precio]
      );
    }

    res.status(201).json({ mensaje: "Pedido creado", id_pedido: nuevoIdPedido });
  } catch (error) {
    console.error("Error al crear pedido:", error);
    res.status(500).json({ error: error.message });
  }
});

// 2. OBTENER TODOS LOS PEDIDOS CON NOMBRE DEL CLIENTE (GET)
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*, c.nombre AS cliente 
      FROM pedidos p 
      LEFT JOIN clientes c ON p.id_cliente = c.id_cliente
      ORDER BY p.fecha DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error("Error al obtener pedidos:", error);
    res.status(500).json({ error: error.message });
  }
});

// 3. OBTENER PEDIDOS DE UN CLIENTE (GET)
router.get("/cliente/:id", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*, c.nombre AS cliente 
      FROM pedidos p 
      LEFT JOIN clientes c ON p.id_cliente = c.id_cliente
      WHERE p.id_cliente = ?
      ORDER BY p.fecha DESC
    `, [req.params.id]);
    res.json(rows);
  } catch (error) {
    console.error("Error al obtener pedidos del cliente:", error);
    res.status(500).json({ error: error.message });
  }
});

// 4. ACTUALIZAR EL ESTADO (PUT)
router.put("/:id/estado", async (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;

  try {
    const [result] = await db.query(
      "UPDATE pedidos SET estado = ? WHERE id_pedido = ?",
      [estado, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ mensaje: "Pedido no encontrado" });
    }

    res.json({ mensaje: "Estado actualizado correctamente" });
  } catch (error) {
    console.error("Error al actualizar estado:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;