const paypal = 'https://api-m.sandbox.paypal.com';
const mp = 'https://api.mercadopago.com';

function clave(nombre) {
  if (!process.env[nombre]) throw new Error('Configura ' + nombre + ' en backend/.env');
  return process.env[nombre];
}

async function solicitar(url, opciones) {
  const respuesta = await fetch(url, { ...opciones, signal: AbortSignal.timeout(15000) });
  if (!respuesta.ok) throw new Error(new URL(url).hostname + ' respondió ' + respuesta.status);
  return respuesta.json();
}

function stripeHeaders() {
  const key = clave('STRIPE_SECRET_KEY');
  if (!key.startsWith('sk_test_')) throw new Error('Usa una clave de prueba sk_test_');
  return { Authorization: 'Bearer ' + key };
}

async function paypalHeaders() {
  const credenciales = clave('PAYPAL_CLIENT_ID') + ':' + clave('PAYPAL_CLIENT_SECRET');
  const token = await solicitar(paypal + '/v1/oauth2/token', {
    method: 'POST', body: new URLSearchParams({ grant_type: 'client_credentials' }),
    headers: { Authorization: 'Basic ' + Buffer.from(credenciales).toString('base64') },
  });
  return { Authorization: 'Bearer ' + token.access_token, 'Content-Type': 'application/json' };
}

async function mpHeaders() {
  const headers = { Authorization: 'Bearer ' + clave('MP_ACCESS_TOKEN'), 'Content-Type': 'application/json' };
  const usuario = await solicitar(mp + '/users/me', { headers });
  if (!usuario.tags?.includes('test_user')) throw new Error('Usa el token del vendedor de prueba de Mercado Pago');
  return headers;
}

async function iniciar(pago) {
  const retorno = new URL('/pago', process.env.FRONTEND_URL || 'http://localhost:5173').href;
  const valor = (pago.centavos / 100).toFixed(2);
  if (pago.metodo === 'tarjeta') {
    const intent = await solicitar('https://api.stripe.com/v1/payment_intents', {
      method: 'POST', headers: { ...stripeHeaders(), 'Idempotency-Key': 'inline-' + pago.id },
      body: new URLSearchParams({
        amount: String(pago.centavos), currency: 'mxn', 'payment_method_types[0]': 'card',
        'metadata[pedido]': pago.id, description: 'Pedido PrintFlow ' + pago.id
      })
    });
    return { referencia: intent.id, url: null };
  }
  if (pago.metodo === 'paypal') {
    const orden = await solicitar(paypal + '/v2/checkout/orders', {
      method: 'POST', headers: { ...await paypalHeaders(), 'PayPal-Request-Id': pago.id },
      body: JSON.stringify({ intent: 'CAPTURE', purchase_units: [{ reference_id: pago.id, amount: { currency_code: 'MXN', value: valor } }],
        payment_source: { paypal: { experience_context: { user_action: 'PAY_NOW', return_url: retorno, cancel_url: retorno } } } }),
    });
    return { referencia: orden.id, url: orden.links.find(l => ['payer-action','approve'].includes(l.rel)).href };
  }
  const pref = await solicitar(mp + '/checkout/preferences', {
    method: 'POST', headers: await mpHeaders(),
    body: JSON.stringify({ external_reference: pago.id,
      items: [{ id: pago.id, title: 'Pedido PrintFlow', quantity: 1, currency_id: 'MXN', unit_price: Number(valor) }],
      ...(retorno.startsWith('https://') ? { back_urls: { success: retorno, failure: retorno, pending: retorno } } : {}) }),
  });
  return { referencia: pref.id, url: pref.init_point };
}

async function consultarTarjeta(pago) {
  return solicitar('https://api.stripe.com/v1/payment_intents/' + encodeURIComponent(pago.referencia), { headers: stripeHeaders() });
}

async function pagado(pago) {
  if (pago.metodo === 'tarjeta' && pago.referencia?.startsWith('pi_')) {
    const intent = await consultarTarjeta(pago);
    return intent.status === 'succeeded' && intent.livemode === false &&
      intent.metadata.pedido === pago.id && intent.currency === 'mxn' && intent.amount_received === pago.centavos;
  }
  if (pago.metodo === 'tarjeta') {
    const s = await solicitar('https://api.stripe.com/v1/checkout/sessions/' + pago.referencia, { headers: stripeHeaders() });
    return s.livemode === false && s.payment_status === 'paid' && s.client_reference_id === pago.id &&
      s.currency === 'mxn' && s.amount_total === pago.centavos;
  }
  if (pago.metodo === 'paypal') {
    const headers = await paypalHeaders();
    const url = paypal + '/v2/checkout/orders/' + pago.referencia;
    let orden = await solicitar(url, { headers });
    if (orden.status === 'APPROVED') {
      await solicitar(url + '/capture', { method: 'POST', headers: { ...headers, 'PayPal-Request-Id': 'cap-' + pago.id }, body: '{}' });
      orden = await solicitar(url, { headers });
    }
    const unidad = orden.purchase_units?.[0];
    return orden.status === 'COMPLETED' && unidad?.reference_id === pago.id &&
      unidad.payments?.captures?.some(c => c.status === 'COMPLETED' && c.amount.currency_code === 'MXN' &&
        Math.round(Number(c.amount.value) * 100) === pago.centavos);
  }
  const lista = await solicitar(mp + '/v1/payments/search?' + new URLSearchParams({ external_reference: pago.id, status: 'approved' }), { headers: await mpHeaders() });
  return lista.results.some(p => p.external_reference === pago.id && p.status === 'approved' &&
    p.currency_id === 'MXN' && Math.round(Number(p.transaction_amount) * 100) === pago.centavos);
}

module.exports = { iniciar, pagado, consultarTarjeta };
