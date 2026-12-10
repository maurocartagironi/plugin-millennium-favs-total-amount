/**
 * Total de Deseados: en la página de tu lista de deseados de Steam muestra
 * un panel con lo que costaría comprar todo, en dólares y en pesos.
 */

type Pricing = { rate: number; source: string; iva: number; extra: number; error?: string };

const PANEL_ID = 'fta-wishlist-panel';


let pricing: Pricing | null = null;

// Millennium a veces entrega el JSON ya parseado
const asObject = <T,>(v: unknown): T => (typeof v === 'string' ? JSON.parse(v) : v) as T;



/** Dólar oficial + IVA (lo que paga cualquiera con tarjeta argentina) */
function toArs(usd: number, p: Pricing) {
	return usd * p.rate * (1 + p.iva / 100);
}

/** Además con Ingresos Brutos (CABA / Prov. Buenos Aires y otras provincias) */
function toArsIibb(usd: number, p: Pricing) {
	return usd * p.rate * (1 + p.iva / 100 + p.extra / 100);
}

const arsFmt = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const rateFmt = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
const usdFmt = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Escapa texto que viene de Steam antes de insertarlo en el HTML */
const esc = (v: unknown) =>
	String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);


function injectStyles() {
	if (document.getElementById('fta-styles')) return;
	const style = document.createElement('style');
	style.id = 'fta-styles';
	style.textContent = `
		#${PANEL_ID} { position: fixed; right: 16px; bottom: 16px; z-index: 99999; min-width: 260px;
			background: #1b2838f2; color: #c7d5e0; border: 1px solid #66c0f4; border-radius: 6px;
			padding: 12px 14px; font-family: "Motiva Sans", Arial, sans-serif; font-size: 13px; box-shadow: 0 4px 16px #0008; }
		#${PANEL_ID} h4 { margin: 0 0 8px; color: #fff; font-size: 14px; display: flex; justify-content: space-between; }
		#${PANEL_ID} .row { display: flex; justify-content: space-between; gap: 12px; margin: 3px 0; }
		#${PANEL_ID} .big { color: #9fd36b; font-size: 18px; font-weight: bold; }
		#${PANEL_ID} .mid { color: #9fd36b; font-size: 15px; font-weight: bold; }
		#${PANEL_ID} .sec { padding: 6px 0; border-top: 1px solid #ffffff1a; }
		#${PANEL_ID} .sec.grand { border-top: 1px solid #66c0f4; margin-top: 2px; }
		#${PANEL_ID} .t { color: #fff; }
		#${PANEL_ID} .sub { font-size: 11px; opacity: .65; max-width: 280px; }
		#${PANEL_ID} .muted { opacity: .65; font-size: 11px; margin-top: 6px; }
		#${PANEL_ID} button { background: none; border: none; color: #66c0f4; cursor: pointer; font-size: 12px; padding: 0; }
	`;
	document.head.appendChild(style);
}

/* ---------- Total de la lista de deseados ---------- */

type PriceOverview = { currency: string; initial: number; final: number; discount_percent: number };

async function getMyWishlistAppIds(): Promise<number[]> {
	const res = await fetch('/dynamicstore/userdata/', { credentials: 'include' });
	const data = await res.json();
	return Array.isArray(data?.rgWishlist) ? data.rgWishlist : [];
}

async function getPrices(appids: number[], onProgress: (done: number) => void) {
	const result: Record<number, PriceOverview | null> = {};
	const BATCH = 50;
	for (let i = 0; i < appids.length; i += BATCH) {
		const chunk = appids.slice(i, i + BATCH);
		try {
			const res = await fetch(`/api/appdetails?appids=${chunk.join(',')}&filters=price_overview&cc=ar`);
			const data = await res.json();
			for (const id of chunk) {
				const entry = data?.[id];
				result[id] = entry?.success && entry.data?.price_overview ? entry.data.price_overview : null;
			}
		} catch (e) {
			console.error('[Total de Deseados] Error pidiendo precios', e);
			for (const id of chunk) result[id] = null;
		}
		onProgress(Math.min(i + BATCH, appids.length));
	}
	return result;
}

/* Tipo de cada artículo (game, dlc, hardware…). No cambia, así que se cachea. */
const TYPE_CACHE_KEY = 'fta-app-types-v1';

function loadTypeCache(): Record<string, { type: string; name: string }> {
	try {
		return JSON.parse(localStorage.getItem(TYPE_CACHE_KEY) || '{}');
	} catch {
		return {};
	}
}

function saveTypeCache(cache: Record<string, { type: string; name: string }>) {
	try {
		localStorage.setItem(TYPE_CACHE_KEY, JSON.stringify(cache));
	} catch {
		/* sin storage, no pasa nada */
	}
}

async function getTypes(appids: number[], onProgress: (done: number) => void) {
	const cache = loadTypeCache();
	const missing = appids.filter((id) => !cache[id]);
	let done = appids.length - missing.length;
	onProgress(done);

	const CONCURRENCY = 4;
	let next = 0;
	const worker = async () => {
		while (next < missing.length) {
			const id = missing[next++];
			try {
				const res = await fetch(`/api/appdetails?appids=${id}&filters=basic&cc=ar`);
				const data = await res.json();
				const d = data?.[id]?.data;
				if (d?.type) cache[id] = { type: String(d.type).toLowerCase(), name: d.name ?? String(id) };
			} catch {
				/* si falla, se trata como juego */
			}
			onProgress(++done);
		}
	};
	await Promise.all(Array.from({ length: CONCURRENCY }, worker));
	saveTypeCache(cache);
	return cache;
}

const SOFTWARE_TYPES = new Set(['game', 'dlc', 'demo', 'music', 'mod', 'episode', 'series', 'video', 'application', 'advertising']);

function renderPanel(html: string) {
	let panel = document.getElementById(PANEL_ID);
	if (!panel) {
		panel = document.createElement('div');
		panel.id = PANEL_ID;
		// Avisa a otros plugins (como Steam en Pesos) que no conviertan los montos de este panel
		panel.setAttribute('data-no-ars', '');
		document.body.appendChild(panel);
	}
	panel.innerHTML = html;
	panel.querySelector('[data-fta="close"]')?.addEventListener('click', () => panel!.remove());
	panel.querySelector('[data-fta="refresh"]')?.addEventListener('click', () => showWishlistTotal());
}

const header = `<h4>Lista de deseados <span><button data-fta="refresh">↻</button>&nbsp;&nbsp;<button data-fta="close">✕</button></span></h4>`;

async function showWishlistTotal() {
	if (!pricing) return;
	renderPanel(`${header}<div>Leyendo tu lista…</div>`);

	let appids: number[];
	try {
		appids = await getMyWishlistAppIds();
	} catch {
		renderPanel(`${header}<div>No pude leer tu lista. ¿Estás logueado en la tienda?</div>`);
		return;
	}
	if (appids.length === 0) {
		renderPanel(`${header}<div>Tu lista de deseados está vacía.</div>`);
		return;
	}

	const prices = await getPrices(appids, (done) => renderPanel(`${header}<div>Consultando precios… ${done}/${appids.length}</div>`));
	const priced = appids.filter((id) => prices[id]);
	const types = await getTypes(priced, (done) => renderPanel(`${header}<div>Revisando artículos… ${done}/${priced.length}</div>`));

	let finalCents = 0, initialCents = 0, count = 0, onSale = 0, noPrice = 0, hwCents = 0;
	const hwNames: string[] = [];
	const detail: string[] = [];

	for (const id of appids) {
		const p = prices[id];
		if (!p) { noPrice++; detail.push(`${id}: sin precio`); continue; }
		const t = types[id];
		const isHardware = t ? !SOFTWARE_TYPES.has(t.type) : false;
		detail.push(`${id} [${t?.type ?? '?'}] ${t?.name ?? ''}: ${p.currency} ${(p.final / 100).toFixed(2)}${isHardware ? '  (excluido)' : ''}`);
		if (isHardware) { hwCents += p.final; hwNames.push(t!.name); continue; }
		count++;
		finalCents += p.final;
		initialCents += p.initial;
		if (p.discount_percent > 0) onSale++;
	}
	console.log('[Total de Deseados] Precios usados:\n' + detail.join('\n'));

	const usd = finalCents / 100;
	const usdFull = initialCents / 100;
	const savingUsd = usdFull - usd;

	const p = pricing!;
	const otherUsd = hwCents / 100;
	const allUsd = usd + otherUsd;

	const section = (title: string, subtitle: string, amountUsd: number, big = false) => `
		<div class="sec ${big ? 'grand' : ''}">
			<div class="row"><span class="t">${title}</span><span>US$ ${usdFmt.format(amountUsd)}</span></div>
			${subtitle ? `<div class="sub">${subtitle}</div>` : ''}
			<div class="${big ? 'big' : 'mid'}">${arsFmt.format(toArs(amountUsd, p))}</div>
			${p.extra > 0 ? `<div class="sub">con IIBB (${p.extra}%) ≈ ${arsFmt.format(toArsIibb(amountUsd, p))}</div>` : ''}
		</div>`;

	renderPanel(`
		${header}
		${section('Juegos y DLCs', `${count} artículos${onSale ? ` · ${onSale} en oferta (ahorrás ${arsFmt.format(toArs(savingUsd, pricing))})` : ''}`, usd)}
		${hwNames.length ? section('Resto de la lista', esc(hwNames.join(', ')), otherUsd) : ''}
		${hwNames.length ? section('Total de toda la lista', `${count + hwNames.length} artículos con precio`, allUsd, true) : ''}
		<div class="muted">
			${noPrice ? `${noPrice} sin precio (gratis, sin lanzar o no disponibles en tu región)<br>` : ''}
			Dólar $ ${rateFmt.format(pricing.rate)} · IVA ${pricing.iva}%${pricing.extra ? ` · IIBB ${pricing.extra}%` : ''}
		</div>
	`);
}


function isWishlistPage() {
	return /^https:\/\/store\.steampowered\.com\/wishlist\//.test(location.href);
}

/* ---------- Arranque ---------- */

export default async function main() {
	if (!isWishlistPage()) return;

	try {
		pricing = asObject<Pricing>(await backend.getPricing());
	} catch (e) {
		console.error('[Total de Deseados] No se pudo obtener la cotización', e);
		return;
	}
	if (!pricing || pricing.rate <= 0) {
		console.warn('[Total de Deseados] Sin cotización disponible', pricing?.error);
		return;
	}

	const start = () => {
		injectStyles();
		showWishlistTotal().catch((e) => console.error('[Total de Deseados]', e));
	};

	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
	else start();
}
