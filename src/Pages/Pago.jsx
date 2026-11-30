import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { usePedidos } from "../context/PedidosContext";
import "./Pago.css";

export default function Pago() {
  const { user } = useAuth();
  const { carrito, total, vaciarCarrito } = useCarrito();
  const { agregarPedido } = usePedidos();
  const navigate = useNavigate();
  
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  if (!carrito.length) return <Navigate to="/carrito" replace />;

  const handlePagar = async () => {
    setOcupado(true);
    setError("");

    try {
      // 1. Preparamos los artículos para guardarlos en la base de datos
      const articulosDB = carrito.map((item) => ({
        producto_id: Number(item.id) > 0 ? Number(item.id) : null,
        titulo: item.titulo,
        precio: Number(item.precio),
        cantidad: item.cantidad,
        talla: item.talla,
        color: item.color,
        es_personalizado: item.esPersonalizado || false,
        configuracion: item.configuracion || null,
      }));

      // 2. Creamos el pedido en Supabase a través del contexto
      await agregarPedido({
        cliente_id: user.id,
        total: total,
        estado: "Pendiente", // Aquí puedes poner "En proceso" si prefieres
        pago_metodo: "tarjeta",
        pago_estado: "simulado", // Para que sepas que no fue un pago real
        items: articulosDB
      });

      // 3. Vaciamos el carrito y redirigimos
      vaciarCarrito();
      navigate("/mis-pedidos");

    } catch (err) {
      setError(err.message || "Hubo un error al procesar el pedido.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <main className="checkout-pago">
      <Link to="/carrito">Volver al carrito</Link>
      <div className="catalog-header"><h1>Confirmar Pedido</h1></div>
      
      <div style={{ display: "grid", gap: "1rem" }}>
        <div style={{ padding: "2rem", border: "1px dashed #cbd5e1", borderRadius: "10px", background: "#f8fafc", textAlign: "center" }}>
          <p style={{ marginBottom: "1rem", color: "#4b5563" }}>
            El sistema de pagos con tarjeta está en mantenimiento.
          </p>
          <p style={{ fontSize: "1.2rem", marginBottom: "1.5rem" }}>
            Total a pagar: <strong>${total.toFixed(2)} MXN</strong>
          </p>
          
          <button 
            type="button" 
            className="btn-primary btn-large" 
            disabled={ocupado}
            onClick={handlePagar}
            style={{ width: "100%", maxWidth: "300px" }}
          >
            {ocupado ? "Procesando..." : "Confirmar Pedido (Pago Simulado)"}
          </button>
        </div>
        
        {error && <div role="alert" style={{ color: "#ef4444", padding: "1rem", background: "#fef2f2", borderRadius: "8px" }}>{error}</div>}
      </div>
    </main>
  );
}