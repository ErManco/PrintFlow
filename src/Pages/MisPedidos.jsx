import { useState } from "react";
import { usePedidos } from "../context/PedidosContext"; 
import { useAuth } from "../context/AuthContext";
import PedidoDetalleCliente from "../components/PedidoDetalleCliente";

function MisPedidos() {
  const { pedidos, cargandoPedidos } = usePedidos();
  const { user } = useAuth();
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
  
  // Filtramos usando el ID de Supabase en lugar del nombre
  const misPedidos = pedidos.filter(
    (pedido) => pedido.cliente_id === user?.id
  );

  return (
    <main>
      <div className="catalog-header">
        <span className="badge-collection">MI CUENTA</span>
        <h1>Mis pedidos</h1>
        <p>Consulta el estado de tus compras recientes, {user?.name || "Cliente"}.</p>
      </div>

      {cargandoPedidos ? (
        <p>Cargando tus pedidos...</p>
      ) : misPedidos.length > 0 ? (
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {misPedidos.map((pedido) => (
                <tr key={pedido.id}>
                  <td><strong>PED-{pedido.id.toString().padStart(3, '0')}</strong></td>
                  <td>{pedido.fecha}</td>
                  <td className="total-col">{pedido.total}</td>
                  <td>
                    <span className={`status-badge status-${pedido.estado.toLowerCase().replace(" ", "-")}`}>
                      {pedido.estado}
                    </span>
                  </td>
                  <td>
                    <button 
                      className="btn-ver-detalle" 
                      onClick={() => setPedidoSeleccionado(pedido)}
                    >
                      Ver seguimiento
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon-container">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
            </svg>
          </div>
          <h3 className="empty-title">Aún no tienes pedidos</h3>
          <p className="empty-text">Parece que aún no has comprado nada. ¡Explora nuestro catálogo!</p>
          <button className="btn-primary" style={{ marginTop: "1.5rem" }} onClick={() => window.location.href = "/catalogo"}>
            Ir al catálogo
          </button>
        </div>
      )}

      {pedidoSeleccionado && (
        <PedidoDetalleCliente 
          pedido={pedidoSeleccionado} 
          onClose={() => setPedidoSeleccionado(null)}
        />
      )}
    </main>
  );
}

export default MisPedidos;