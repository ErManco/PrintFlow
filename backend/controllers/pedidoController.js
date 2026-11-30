const crearPedido = async (req, res) => {
  const { id_cliente, total, items } = req.body;
  const db = require("../config/db");

  try {
    // 1. Generar un ID único para el pedido (Ej. PED-1234)
    const nuevoIdPedido = `PED-${Math.floor(1000 + Math.random() * 9000)}`;
    const fechaActual = new Date().toISOString().split('T')[0];

    // 2. Insertar en la tabla 'pedidos'
    await db.query(
      "INSERT INTO pedidos (id_pedido, fecha, id_cliente, total, estado) VALUES (?, ?, ?, ?, 'Pendiente')",
      [nuevoIdPedido, fechaActual, id_cliente, total]
    );

    // 3. Insertar cada playera en 'pedido_detalles'
    for (const item of items) {
      await db.query(
        "INSERT INTO pedido_detalles (id_pedido, id_producto, cantidad, talla, color, precio_unitario) VALUES (?, ?, ?, ?, ?, ?)",
        [nuevoIdPedido, item.id, item.cantidad, item.talla, item.color || null, item.precio]
      );
    }

    res.status(201).json({ mensaje: "Pedido creado con éxito", id_pedido: nuevoIdPedido });
  } catch (error) {
    console.error("Error al crear pedido:", error);
    res.status(500).json({ error: "No se pudo procesar el pedido" });
  }
};

module.exports = { /* ...tus otras funciones, */ crearPedido };