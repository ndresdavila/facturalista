import { Link } from "react-router-dom";

export function LandingPage() {
  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">F</span>
          FacturaLista
        </Link>
        <Link to="/app" className="btn btn-primary">
          Entrar
        </Link>
      </header>

      <section className="hero">
        <div>
          <p className="muted">Facturación para negocios que venden por WhatsApp</p>
          <h1>Del mensaje del cliente a una factura lista para enviar.</h1>
          <p className="lede">
            Pega el pedido tal como llegó. FacturaLista identifica el cliente, los productos y los
            montos, te deja revisar el borrador y calcula el ITBIS antes de enviarlo.
          </p>
          <div className="actions">
            <Link to="/app" className="btn btn-primary">
              Preparar una factura
            </Link>
            <a href="#beneficios" className="btn btn-secondary">
              Ver beneficios
            </a>
          </div>
        </div>

        <aside className="phone-card" aria-label="Ejemplo de pedido y factura">
          <div className="bubble">
            Factúrale a Muebles Sol 2 sillas a RD$1,500 cada una y 1 mesa a RD$4,000, más ITBIS.
          </div>
          <div className="invoice-preview">
            <strong>Borrador · Muebles Sol</strong>
            <p className="muted">2 sillas · 1 mesa</p>
            <div className="totals">
              <div>
                <span>Subtotal</span>
                <span>RD$7,000.00</span>
              </div>
              <div>
                <span>ITBIS 18%</span>
                <span>RD$1,260.00</span>
              </div>
              <div>
                <strong>Total</strong>
                <strong>RD$8,260.00</strong>
              </div>
            </div>
          </div>
        </aside>
      </section>

      <section className="benefits" id="beneficios">
        <article className="benefit">
          <h3>Menos digitación</h3>
          <p className="muted">El pedido se lee como lo escribió el cliente, sin plantillas rígidas.</p>
        </article>
        <article className="benefit">
          <h3>Tú confirmas</h3>
          <p className="muted">Nada se envía hasta que revisas cantidades, precios y descripciones.</p>
        </article>
        <article className="benefit">
          <h3>Errores claros</h3>
          <p className="muted">Si el servicio rechaza o no responde, corriges o reintentas sin duplicar.</p>
        </article>
      </section>
    </div>
  );
}
