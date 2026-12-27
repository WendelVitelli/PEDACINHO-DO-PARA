import fs from "node:fs";

// Com a chave em google-key.txt usa o Google Maps; sem ela, o OpenStreetMap.
const ARQ = new URL("./google-key.txt", import.meta.url);
const CHAVE = process.env.GOOGLE_MAPS_KEY || (fs.existsSync(ARQ) ? fs.readFileSync(ARQ, "utf8").trim() : "");
// Distância de carro/moto usando o OpenStreetMap (serviços públicos gratuitos, sem chave).
const cache = new Map();
let ultima = 0;
const falha = msg => Object.assign(new Error(msg), { status: 400 });

async function buscar(url) {
  const r = await fetch(url, { headers: { "User-Agent": "PedacinhoDoPara/1.0 (delivery)" }, signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (!r?.ok) throw falha("Mapa indisponível agora. Veja a rota no Google Maps e digite os km.");
  return r.json();
}

async function localizar(texto) {
  const coord = texto.match(/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/);
  if (coord) return { lat: coord[1], lon: coord[2], nome: texto };
  if (cache.has(texto)) return cache.get(texto);
  // O Nominatim aceita no máximo 1 consulta por segundo.
  const vez = Math.max(Date.now(), ultima + 1100);
  ultima = vez;
  await new Promise(ok => setTimeout(ok, vez - Date.now()));
  const [p] = await buscar("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=" + encodeURIComponent(texto));
  if (!p) throw falha(`Endereço não encontrado: ${texto}. Tente com cidade e UF, cole as coordenadas ou digite os km.`);
  const local = { lat: p.lat, lon: p.lon, nome: p.display_name };
  cache.set(texto, local);
  return local;
}

async function google(url, corpo, campos) {
  const r = await fetch(url, { method: "POST", body: JSON.stringify(corpo), signal: AbortSignal.timeout(10000),
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": CHAVE, ...(campos && { "X-Goog-FieldMask": campos }) } }).catch(() => null);
  if (!r?.ok) throw falha("O Google Maps não respondeu. Confira a chave e as APIs ativadas, ou digite os km.");
  return r.json();
}

export async function sugestoes(texto) {
  if (!CHAVE || texto.length < 4) return [];
  const d = await google("https://places.googleapis.com/v1/places:autocomplete", { input: texto, includedRegionCodes: ["br"], languageCode: "pt-BR" });
  return (d.suggestions || []).flatMap(s => s.placePrediction?.text?.text || []);
}

const ponto = t => {
  const m = t.match(/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/);
  return m ? { location: { latLng: { latitude: Number(m[1]), longitude: Number(m[2]) } } } : { address: t };
};

export async function distancia(origem, destino) {
  if (!origem || !destino) throw falha("Informe o endereço da loja e o de entrega.");
  if (CHAVE) {
    const g = await google("https://routes.googleapis.com/directions/v2:computeRoutes",
      { origin: ponto(origem), destination: ponto(destino), travelMode: "DRIVE", regionCode: "br" }, "routes.distanceMeters");
    const m = g.routes?.[0]?.distanceMeters;
    if (m == null) throw falha("Não há rota entre os endereços. Digite os km.");
    return { km: Math.round(m / 100) / 10, origem, destino };
  }
  const a = await localizar(origem), b = await localizar(destino);
  const d = await buscar(`https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false`);
  if (!d.routes?.length) throw falha("Não há rota entre os endereços. Digite os km.");
  return { km: Math.round(d.routes[0].distance / 100) / 10, origem: a.nome, destino: b.nome };
}
