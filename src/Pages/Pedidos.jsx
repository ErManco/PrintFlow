import { useState } from "react";
import { usePedidos } from "../context/PedidosContext";
import PedidoDetalleAdmin from "../components/PedidoDetalleAdmin";

function Pedidos() {
  const { pedidos, cargandoPedidos, actualizarEstadoPedido } = usePedidos();
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);

  const handleUpdateStatus = (idPedido, nuevoEstado) => {
    actualizarEstadoPedido(idPedido, nuevoEstado);
    // Actualizamos el modal para que refleje el cambio al instante
    setPedidoSeleccionado((prev) => ({ ...prev, estado: nuevoEstado }));
  };

  return (
    <main>
      <div className="catalog-header">
        <span className="badge-collection">ADMINISTRACIÓN</span>
        <h1>Gestión de Pedidos</h1>
        <p>Revisa y actualiza el estado de los pedidos de tus clientes.</p>
      </div>

      {cargandoPedidos ? (
        <p>Cargando pedidos...</p>
      ) : pedidos.length > 0 ? (
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => (
                <tr key={pedido.id}>
                  <td><strong>PED-{pedido.id.toString().padStart(3, '0')}</strong></td>
                  <td>{pedido.fecha}</td>
                  <td>{pedido.cliente}</td>
                  <td className="total-col">{pedido.total}</td>
                  <td>
                    <span className={`status-badge status-${pedido.estado.toLowerCase().replace(" ", "-")}`}>
                      {pedido.estado}
                    </span>
                  </td>
                  <td>
                    <button className="btn-ver-detalle" onClick={() => setPedidoSeleccionado(pedido)}>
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
          <h3 className="empty-title">No hay pedidos registrados</h3>
          <p className="empty-text">Los pedidos que hagan tus clientes aparecerán aquí.</p>
        </div>
      )}

      {pedidoSeleccionado && (
        <PedidoDetalleAdmin 
          pedido={pedidoSeleccionado} 
          onClose={() => setPedidoSeleccionado(null)}
          onUpdateStatus={handleUpdateStatus}
        />
      )}
    </main>
  );
}

export default Pedidos;