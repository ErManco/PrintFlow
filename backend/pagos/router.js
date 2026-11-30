const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');
const db = require('../config/db');
const proveedor = require('./proveedores');

router.use((req, res, next) => {
  try {
    const token = req.get('Authorization')?.split(' ');
    if (token?.[0] !== 'Bearer') throw new Error();
    req.cliente = jwt.verify(token[1], process.env.JWT_SECRET, { algorithms: ['HS256'] }).id_cliente;
    if (!Number.isInteger(req.cliente)) throw new Error();
    next();
  } catch {
    res.status(401).json({ mensaje: 'Inicia sesión para continuar.' });
  }
});

function fallo(mensaje, status = 400) {
  return Object.assign(new Error(mensaje), { status });
}

async function transaccion(accion) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const resultado = await accion(conn);
    await conn.commit();
    return resultado;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

router.post('/', async (req, res) => {
  const { metodo, intento, articulos } = req.body;
  if (!['tarjeta', 'paypal', 'mercadopago'].includes(metodo) || !/^[a-f0-9-]{36}$/.test(intento) ||
      !Array.isArray(articulos) || !articulos.length || articulos.length > 100) throw fallo('Revisa el carrito y el método.');
  const detalle = articulos.map(({ id, cantidad, talla, color }) => {
    if (!Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > 999)
      throw fallo('Producto o cantidad inválidos.');
    return { id, cantidad, talla: String(talla || '').slice(0, 80), color: String(color || '').slice(0, 80) };
  });
  const [productos] = await db.query('SELECT id_producto, precio FROM productos WHERE id_producto IN (?)', [detalle.map(a => a.id)]);
  const precios = new Map(productos.map(p => [p.id_producto, Math.round(Number(p.precio) * 100)]));
  const centavos = detalle.reduce((s, a) => s + precios.get(a.id) * a.cantidad, 0);
  if (!Number.isSafeInteger(centavos) || centavos < 1 || centavos > 99999999) throw fallo('Revisa la disponibilidad y el total del carrito.');
  if (req.body.centavos !== centavos) throw fallo('El precio cambió. Actualiza el carrito antes de pagar.', 409);
  const nuevoId = 'PED-' + randomBytes(8).toString('hex');
  await db.query('INSERT INTO pagos_checkout (id, cliente, intento, metodo, centavos, articulos) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE intento=intento',
    [nuevoId, req.cliente, intento, metodo, centavos, JSON.stringify(detalle)]);
  const salida = await transaccion(async conn => {
    const [[p]] = await conn.query('SELECT * FROM pagos_checkout WHERE cliente=? AND intento=? FOR UPDATE', [req.cliente, intento]);
    const guardados = typeof p.articulos === 'string' ? JSON.parse(p.articulos) : p.articulos;
    if (p.metodo !== metodo || p.centavos !== centavos || JSON.stringify(guardados.map(a => [a.id,a.cantidad,a.talla,a.color])) !== JSON.stringify(detalle.map(a => [a.id,a.cantidad,a.talla,a.color])))
      throw fallo('El intento corresponde a otro carrito.', 409);
    if (!p.referencia) {
      const sesion = await proveedor.iniciar(p);
      await conn.query('UPDATE pagos_checkout SET referencia=?, url=? WHERE id=?', [sesion.referencia, sesion.url, p.id]);
      p.url = sesion.url;
      p.referencia = sesion.referencia;
    }
    if (p.metodo === 'tarjeta' && p.referencia.startsWith('pi_')) {
      const intent = await proveedor.consultarTarjeta(p);
      return { id: p.id, clientSecret: intent.client_secret, estado: intent.status };
    }
    return { id: p.id, url: p.url };
  });
  res.set("Cache-Control", "no-store").json(salida);
});

router.post('/:id/verificar', async (req, res) => {
  const resultado = await transaccion(async conn => {
    const [[p]] = await conn.query('SELECT * FROM pagos_checkout WHERE id=? AND cliente=? FOR UPDATE', [req.params.id, req.cliente]);
    if (!p) throw fallo('Intento de pago desconocido.', 404);
    if (!p.confirmado) {
      if (!await proveedor.pagado(p)) return { pagado: false };
      await conn.query("INSERT INTO pedidos (id_pedido,fecha,id_cliente,total,estado) VALUES (?,CURRENT_DATE,?,?,'Pendiente')",
        [p.id, p.cliente, (p.centavos / 100).toFixed(2)]);
      await conn.query('UPDATE pagos_checkout SET confirmado=TRUE WHERE id=?', [p.id]);
    }
    const [[pedido]] = await conn.query("SELECT p.id_pedido AS id, DATE_FORMAT(p.fecha,'%Y-%m-%d') AS fecha, c.nombre AS cliente, CONCAT('$',p.total) AS total, p.estado FROM pedidos p JOIN clientes c ON c.id_cliente=p.id_cliente WHERE p.id_pedido=?", [p.id]);
    return { pagado: true, pedido: { ...pedido, metodoPago: p.metodo } };
  });
  res.json(resultado);
});

router.use((error, req, res, next) => {
  console.error('Pago PrintFlow:', error.message);
  res.status(error.status || 502).json({ mensaje: error.status ? error.message : 'No se pudo completar la operación. Revisa la terminal del backend y vuelve a intentar.' });
});
module.exports = router;
