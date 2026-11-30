import { useEffect, useRef, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";

const key = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
let stripePromise;
const campos = [
  { tipo: "cardNumber", titulo: "Número de tarjeta", opciones: { showIcon: true, placeholder: "1234 1234 1234 1234" } },
  { tipo: "cardExpiry", titulo: "Vencimiento", opciones: { placeholder: "MM / AA" } },
  { tipo: "cardCvc", titulo: "CVC", opciones: { placeholder: "CVC" } },
];
const caja = {
  boxSizing: "border-box", width: "100%", minWidth: 0, border: "1px solid #bcc3d1",
  borderRadius: 7, background: "#fff", padding: "12px", minHeight: 44,
};
const rotulo = { display: "block", fontSize: "0.875rem", marginBottom: 5, color: "#273246" };

export default function Tarjeta({ ocupado, pagar, nombreInicial }) {
  const nodos = useRef({});
  const api = useRef(null);
  const [nombre, setNombre] = useState(nombreInicial || "");
  const [estados, setEstados] = useState({});
  const [enFoco, setEnFoco] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let activo = true;
    const creados = [];
    async function montar() {
      if (!key?.startsWith("pk_test_")) throw new Error("Configura la clave pública de prueba en .env.local y reinicia Vite.");
      stripePromise ??= loadStripe(key);
      const stripe = await stripePromise;
      if (!activo) return;
      if (!stripe) throw new Error("No se pudo cargar Stripe.");
      const elements = stripe.elements({ locale: "es" });
      const style = { base: { fontSize: "16px", color: "#182235" }, invalid: { color: "#ae2635" } };
      for (const { tipo, opciones } of campos) {
        const campo = elements.create(tipo, { style, ...opciones });
        creados.push(campo);
        campo.on("change", ({ complete, error }) => {
          setEstados(prev => ({ ...prev, [tipo]: { complete, mensaje: error?.message } }));
        });
        campo.on("focus", () => setEnFoco(tipo));
        campo.on("blur", () => setEnFoco(""));
        campo.mount(nodos.current[tipo]);
        if (tipo === "cardNumber") api.current = { stripe, card: campo };
      }
    }
    montar().catch(error => { if (activo) setAviso(error.message); });
    return () => {
      activo = false;
      creados.forEach(campo => campo.destroy());
      api.current = null;
    };
  }, []);

  const lista = campos.every(({ tipo }) => estados[tipo]?.complete);
  return (
    <section aria-label="Datos de tarjeta" style={{ display: "grid", gap: 14, padding: 16, border: "1px solid #d5dae5", borderRadius: 10, background: "#fff", minWidth: 0 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "10px 12px" }}>
        {campos.map(({ tipo, titulo }) => (
          <div key={tipo} style={{ gridColumn: tipo === "cardNumber" ? "1 / -1" : "auto", minWidth: 0 }}>
            <span style={rotulo}>{titulo}</span>
            <div ref={nodo => { nodos.current[tipo] = nodo; }}
              style={{ ...caja, borderColor: estados[tipo]?.mensaje ? "#ae2635" : enFoco === tipo ? "#4f46e5" : caja.borderColor }} />
            {estados[tipo]?.mensaje && <small role="status" style={{color:"#ae2635"}}>{estados[tipo].mensaje}</small>}
          </div>
        ))}
      </div>
      <div>
        <label htmlFor="titular" style={{ ...rotulo, padding: 0, border: 0, borderRadius: 0, cursor: "text", background: "transparent" }}>Nombre del titular</label>
        <input id="titular" type="text" autoComplete="cc-name" placeholder="Nombre completo como aparece en la tarjeta"
          value={nombre} disabled={ocupado} onChange={e => setNombre(e.target.value)}
          style={{ ...caja, display: "block", fontSize: 16 }} />
      </div>
      {aviso && <div role="alert">{aviso}</div>}
      <button type="button" className="btn-primary" disabled={ocupado || !lista || !nombre.trim() || Boolean(aviso)}
        onClick={() => pagar(api.current, nombre.trim())}>{ocupado ? "Procesando…" : "Pagar con tarjeta"}</button>
    </section>
  );
}
