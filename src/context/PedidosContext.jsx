import { createContext, useState, useEffect, useContext, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const PedidosContext = createContext();

export function PedidosProvider({ children }) {
  const [pedidos, setPedidos] = useState([]);
  const [cargandoPedidos, setCargandoPedidos] = useState(true);
  const { user } = useAuth();

  const recargarPedidos = useCallback(async () => {
    if (!user) {
      setPedidos([]);
      setCargandoPedidos(false);
      return;
    }

    setCargandoPedidos(true);
    // Traemos los pedidos y, gracias a las relaciones, sus items y el nombre del cliente
    const { data, error } = await supabase
      .from("pedidos")
      .select(`
        *,
        cliente:profiles(nombre, email),
        items:pedido_items(*)
      `)
      .order("fecha", { ascending: false });

    if (error) {
      console.error("Error al cargar pedidos:", error);
    } else {
      // Formateamos para que la UI no se rompa (ej. el total y la fecha)
      const formateados = (data || []).map(p => ({
        ...p,
        cliente: p.cliente?.nombre || "Cliente desconocido",
        fecha: new Date(p.fecha).toLocaleDateString("es-MX"),
        total: `$${Number(p.total).toFixed(2)}`,
      }));
      setPedidos(formateados);
    }
    setCargandoPedidos(false);
  }, [user]);

  useEffect(() => {
    recargarPedidos();
  }, [recargarPedidos]);

  const actualizarEstadoPedido = async (idPedido, nuevoEstado) => {
    // Actualización optimista en la UI
    setPedidos((prev) =>
      prev.map((p) => (p.id === idPedido ? { ...p, estado: nuevoEstado } : p))
    );
    // Actualización en la base de datos
    const { error } = await supabase
      .from("pedidos")
      .update({ estado: nuevoEstado })
      .eq("id", idPedido);

    if (error) {
      console.error("Error al actualizar estado:", error);
      recargarPedidos(); // Si falla, recargamos para restaurar la verdad
    }
  };

  const agregarPedido = async (pedidoData) => {
    // pedidoData debe incluir { cliente_id, total, items: [...] }
    const { items, ...pedidoBase } = pedidoData;
    
    // 1. Insertar pedido
    const { data: nuevoPedido, error: errPedido } = await supabase
      .from("pedidos")
      .insert([pedidoBase])
      .select()
      .single();

    if (errPedido) throw new Error(errPedido.message);

    // 2. Insertar items asociados
    if (items && items.length > 0) {
      const itemsConId = items.map(item => ({
        ...item,
        pedido_id: nuevoPedido.id
      }));
      const { error: errItems } = await supabase
        .from("pedido_items")
        .insert(itemsConId);
        
      if (errItems) console.error("Error al insertar items:", errItems);
    }

    recargarPedidos(); // Refrescamos la lista
    return nuevoPedido;
  };

  return (
    <PedidosContext.Provider
      value={{ pedidos, cargandoPedidos, actualizarEstadoPedido, agregarPedido, recargarPedidos }}
    >
      {children}
    </PedidosContext.Provider>
  );
}

export const usePedidos = () => useContext(PedidosContext);