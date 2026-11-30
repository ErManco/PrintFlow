import { useState } from "react";
import { supabase } from "../lib/supabase";

function Contacto() {
  const [formData, setFormData] = useState({
    nombre: "", email: "", asunto: "", mensaje: "",
  });
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCargando(true);
    setError("");

    // Insertamos en la tabla de Supabase
    const { error: err } = await supabase
      .from("mensajes_contacto")
      .insert([formData]);

    if (err) {
      setError("Hubo un error al enviar el mensaje. Intenta de nuevo.");
      console.error(err);
    } else {
      setEnviado(true);
      setTimeout(() => {
        setEnviado(false);
        setFormData({ nombre: "", email: "", asunto: "", mensaje: "" });
      }, 4000);
    }
    setCargando(false);
  };

  return (
    <main>
      <div className="catalog-header" style={{ textAlign: "center" }}>
        <span className="badge-collection">SOPORTE</span>
        <h1>Ponte en contacto</h1>
        <p>¿Tienes dudas sobre un pedido o quieres cotizar un diseño personalizado? Escríbenos.</p>
      </div>

      <div className="contact-layout">
        <div className="contact-info-panel">
          <h2>Información de contacto</h2>
          <p className="contact-subtitle">Estamos aquí para ayudarte a crear la playera perfecta.</p>
          {/* ... (Los items de info de contacto se mantienen igual) ... */}
          <div className="contact-item">
            <span className="contact-icon">📞</span>
            <div><h4>Teléfono</h4><p>+52 (55) 1234-5678</p></div>
          </div>
          <div className="contact-item">
            <span className="contact-icon">✉️</span>
            <div><h4>Correo</h4><p>hola@printflow.com</p></div>
          </div>
        </div>

        <div className="contact-form-panel">
          {enviado ? (
            <div className="success-message">
              <div className="success-icon">✓</div>
              <h3>¡Mensaje enviado!</h3>
              <p>Gracias por escribirnos, te responderemos a la brevedad.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && <div className="error-msg">{error}</div>}
              <div className="campo">
                <label>Nombre completo</label>
                <input type="text" required value={formData.nombre}
                  onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
              </div>
              <div className="campo">
                <label>Correo electrónico</label>
                <input type="email" required value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})} />
              </div>
              <div className="campo">
                <label>Asunto</label>
                <input type="text" required value={formData.asunto}
                  onChange={(e) => setFormData({...formData, asunto: e.target.value})} />
              </div>
              <div className="campo">
                <label>Mensaje</label>
                <textarea rows="5" required value={formData.mensaje}
                  onChange={(e) => setFormData({...formData, mensaje: e.target.value})}></textarea>
              </div>
              <button type="submit" className="btn-primary btn-large" style={{ width: "100%" }} disabled={cargando}>
                {cargando ? "Enviando..." : "Enviar Mensaje"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export default Contacto;