import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "../lib/supabase";

const CategoriasContext = createContext();

export function CategoriasProvider({ children }) {
  const [categorias, setCategorias] = useState([]);
  const [cargandoCategorias, setCargandoCategorias] = useState(true);

  useEffect(() => {
    let activo = true;

    const cargar = async () => {
      const { data, error } = await supabase
        .from("categorias")
        .select("id, nombre, slug")
        .order("nombre", { ascending: true });

      if (!activo) return;

      if (error) {
        console.error("Error al cargar categorías:", error);
        setCategorias([]);
      } else {
        // Normalizamos para que Catalogo.jsx use .id_categoria o .id sin romperse
        setCategorias(
          (data || []).map((c) => ({
            ...c,
            id_categoria: c.id,
          }))
        );
      }
      setCargandoCategorias(false);
    };

    cargar();

    return () => {
      activo = false;
    };
  }, []);

  return (
    <CategoriasContext.Provider value={{ categorias, cargandoCategorias }}>
      {children}
    </CategoriasContext.Provider>
  );
}

export const useCategorias = () => useContext(CategoriasContext);