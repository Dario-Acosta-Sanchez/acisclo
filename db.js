/* Capa de datos de Calzados Acisclo (MVP).
   Hoy guarda en el navegador (localStorage) para la demo; la misma API se puede
   pasar a Supabase sin tocar las páginas: solo hay que reescribir este archivo. */
const CONFIG = { whatsapp: '34600000000', tienda: 'Calzados Acisclo', horasReserva: 48 };

const DB = (() => {
  const K = 'acisclo-db-v2';
  const hoy = () => new Date().toISOString();
  const uid = () => Math.random().toString(36).slice(2, 9);
  let d;

  function semilla() {
    const T = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
    const P = [
      ['Oxford negro con puntera', 'caballero', 'zapato', 69.9, '#1b1b1b', T(39, 46), 'oxford-negro-puntera'],
      ['Blucher piel chocolate', 'caballero', 'zapato', 64.9, '#3b2418', T(40, 45), 'blucher-chocolate'],
      ['Blucher piel coñac', 'caballero', 'zapato', 64.9, '#8a4a24', T(40, 45), 'blucher-conac'],
      ['Oxford coñac', 'caballero', 'zapato', 69.9, '#8a4a24', T(39, 45), 'oxford-conac'],
      ['Oxford marrón suela vista', 'caballero', 'zapato', 74.9, '#5a3220', T(40, 46), 'oxford-marron-suela'],
      ['Mocasín antifaz coñac', 'caballero', 'zapato', 59.9, '#8a4a24', T(39, 45), 'mocasin-conac'],
      ['Mocasín burdeos', 'caballero', 'zapato', 59.9, '#4e1620', T(39, 45), 'mocasin-burdeos'],
      ['Mocasín negro', 'caballero', 'zapato', 54.9, '#1b1b1b', T(39, 46), 'mocasin-negro'],
      ['Blucher ante negro', 'caballero', 'zapato', 52, '#1b1b1b', T(40, 46), 'blucher-ante-negro'],
      ['Deportiva gris confort', 'caballero', 'deportiva', 39.9, '#777', T(39, 46), 'deportiva-gris'],
      ['Botín piel tacón ancho', 'senora', 'bota', 74.9, '#3a2a22', T(36, 41)],
      ['Salón piel burdeos', 'senora', 'salon', 54.9, '#4e1620', T(35, 41)],
      ['Deportiva velcro', 'nino', 'deportiva', 34.9, '#2c3e66', T(24, 34)],
      ['Zapatilla casa piel vuelta', 'casa', 'casa', 24.9, '#8a4a24', T(36, 45)],
    ];
    const productos = P.map(([nombre, categoria, tipo, precio, color, tallas, foto], i) => ({
      id: 'p' + (i + 1), nombre, categoria, tipo, precio, color, foto, activo: true,
      stock: Object.fromEntries(tallas.map(t => [t, Math.floor(Math.random() * 4)])),
    }));
    // Histórico de ventas de ejemplo (últimos 120 días)
    const ventas = [];
    for (let i = 0; i < 160; i++) {
      const p = productos[Math.floor(Math.random() * productos.length)];
      const ts = Object.keys(p.stock); const t = ts[Math.floor(Math.random() * ts.length)];
      const f = new Date(Date.now() - (1 + Math.random() * 119) * 864e5);
      if (f.getDay() === 0) f.setDate(f.getDate() - 1);
      f.setHours(Math.random() < .6 ? 10 + Math.floor(Math.random() * 4) : 17 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 60));
      ventas.push({ id: uid(), productoId: p.id, nombre: p.nombre, categoria: p.categoria, talla: t, precio: p.precio, origen: Math.random() < .2 ? 'reserva web' : 'mostrador', fecha: f.toISOString() });
    }
    ventas.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return { productos, reservas: [], ventas, creada: hoy() };
  }
  function cargar() { try { d = JSON.parse(localStorage.getItem(K)); } catch { d = null; } if (!d) { d = semilla(); guardar(); } }
  function guardar() { try { localStorage.setItem(K, JSON.stringify(d)); } catch {} }
  function caducar() {
    const lim = Date.now() - CONFIG.horasReserva * 36e5; let c = false;
    d.reservas.forEach(r => { if (r.estado === 'pendiente' && Date.parse(r.fecha) < lim) { r.estado = 'caducada'; mover(r.productoId, r.talla, +1); c = true; } });
    if (c) guardar();
  }
  function mover(id, talla, n) { const p = prod(id); if (p) p.stock[talla] = Math.max(0, (p.stock[talla] || 0) + n); }
  const prod = id => d.productos.find(p => p.id === id);
  cargar(); caducar();

  return {
    productos: (cat) => d.productos.filter(p => p.activo && (!cat || cat === 'todo' || p.categoria === cat)),
    todos: () => d.productos,
    producto: prod,
    ajustarStock(id, talla, n) { mover(id, talla, n); guardar(); },
    guardarProducto(p) { if (!p.id) { p.id = 'p' + uid(); p.activo = true; d.productos.push(p); } else Object.assign(prod(p.id), p); guardar(); return p; },
    reservar({ productoId, talla, nombre, telefono }) {
      const p = prod(productoId); if (!p || !(p.stock[talla] > 0)) throw new Error('Esa talla se acaba de agotar');
      mover(productoId, talla, -1);
      const r = { id: uid(), productoId, nombre: p.nombre, talla, precio: p.precio, cliente: nombre, telefono, estado: 'pendiente', fecha: hoy() };
      d.reservas.unshift(r); guardar(); return r;
    },
    reservas: () => (caducar(), d.reservas),
    recoger(id) { const r = d.reservas.find(x => x.id === id); r.estado = 'recogida'; d.ventas.unshift({ id: uid(), productoId: r.productoId, nombre: r.nombre, categoria: prod(r.productoId)?.categoria, talla: r.talla, precio: r.precio, origen: 'reserva web', fecha: hoy() }); guardar(); },
    cancelar(id) { const r = d.reservas.find(x => x.id === id); r.estado = 'cancelada'; mover(r.productoId, r.talla, +1); guardar(); },
    vender({ productoId, talla, precio }) {
      const p = prod(productoId); if (!(p.stock[talla] > 0)) throw new Error('No queda esa talla en stock');
      mover(productoId, talla, -1);
      d.ventas.unshift({ id: uid(), productoId, nombre: p.nombre, categoria: p.categoria, talla, precio: +precio || p.precio, origen: 'mostrador', fecha: hoy() }); guardar();
    },
    ventas: () => d.ventas,
    reiniciar() { d = semilla(); guardar(); },
  };
})();

const CATS = { senora: 'Señora', caballero: 'Caballero', nino: 'Niño', casa: 'Zapatilla de casa' };
const eur = n => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
/* Ilustración de ejemplo por tipo de calzado (se sustituye por fotos reales) */
function zapatoSVG(tipo, color) {
  const sh = {
    deportiva: '<path d="M14 66V50q0-7 7-7h17l17-15q6-4 11 1l15 17q14 7 27 8 12 2 12 12Z" fill="C"/><path d="M10 66h112v6q0 5-5 5H15q-5 0-5-5Z" fill="#fff" stroke="#222" stroke-width="2"/><path d="M46 37l9 6M53 31l9 6M60 27l8 7" stroke="#222" stroke-width="2.5" stroke-linecap="round"/>',
    bota: '<path d="M30 14h30v38q0 6 6 7l34 6q16 3 16 14v2H24V20q0-6 6-6Z" fill="C"/><path d="M22 79h96v4q0 4-4 4H26q-4 0-4-4Z" fill="#2a2a2a"/>',
    zapato: '<path d="M12 62q0-14 14-16l30-6q10-2 18 4l12 8q16 2 30 4 10 2 10 9v3H12Z" fill="C"/><path d="M10 68h118v4q0 4-4 4H14q-4 0-4-4Z" fill="#2a2a2a"/><path d="M60 44q8 6 16 4" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/>',
    salon: '<path d="M20 52q2-10 14-8l40 10q20 4 40 8 8 2 8 8H30q-4 0-6-4l-4 16h-6Z" fill="C"/><path d="M14 76l8-22" stroke="#2a2a2a" stroke-width="5" stroke-linecap="round"/>',
    casa: '<path d="M10 64q0-16 22-18 22-2 44-10 22-6 40 4 12 8 12 18v6H10Z" fill="C"/><path d="M8 64h122v6q0 5-5 5H13q-5 0-5-5Z" fill="#3a3a3a"/><path d="M30 46q30 10 60-10" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none"/>',
  }[tipo];
  return `<svg viewBox="0 0 136 96" aria-hidden="true">${sh.replaceAll('"C"', `"${color}" stroke="#2a1a12" stroke-width="2"`)}</svg>`;
}
const fotoProducto = p => p.foto ? `<img src="img/zapatos/${p.foto}.jpg" alt="${p.nombre}" loading="lazy">` : zapatoSVG(p.tipo, p.color);
