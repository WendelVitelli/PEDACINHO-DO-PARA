import { useEffect, useRef, useState } from "react";
import { Escolha } from "../../componentes/Escolha.jsx";
import { api, enviar, moeda, dataBR, hoje, Campo, Tabela } from "../../util.jsx";

const TAXA_KM = 1.5;
// Acrescenta o 55 (Brasil) quando o número vem só com DDD.
const fone = t => { const d = t.replace(/\D/g, ""); return d.length === 10 || d.length === 11 ? "55" + d : d; };
const zap = (numero, msg) => window.open(`https://wa.me/${fone(numero)}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");

export function Delivery({ clientes, entregas = [], config = {}, recarregar }) {
  const [loja, setLoja] = useState({ endereco: config.endereco || "", whatsapp: config.whatsapp || "" });
  const [c, setC] = useState({ nome: "", telefone: "", endereco: "" });
  const [km, setKm] = useState("");
  const [achado, setAchado] = useState(null);
  const [buscando, setBuscando] = useState(false);

  const distancia = Math.max(0, Number(km) || 0);
  const taxa = Math.round(distancia * TAXA_KM * 100) / 100;
  const [pedido, setPedido] = useState("");
  const [pagamento, setPagamento] = useState("Pix");
  const valorPedido = Math.max(0, Number(pedido) || 0);
  const total = Math.round((valorPedido + taxa) * 100) / 100;
  const mudar = campos => {
    setC({ ...c, ...campos });
    if ("endereco" in campos) { setKm(""); setAchado(null); }
  };
  const rota = "https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=" + encodeURIComponent(loja.endereco) + "&destination=" + encodeURIComponent(c.endereco);
  const msg = `*Delivery Pedacinho do Pará*\nCliente: ${c.nome || "não informado"}\nEndereço: ${c.endereco}\nDistância: ${distancia.toFixed(1).replace(".", ",")} km\nPedido: ${moeda(valorPedido)}\nTaxa de entrega: ${moeda(taxa)}\n*Total: ${moeda(total)}*\nPagamento: ${pagamento}`;

  const [salva, setSalva] = useState("");
  const chave = [c.nome, c.endereco, distancia, valorPedido, pagamento].join("|");
  const salvarEntrega = enviar(async () => {
    setSalva(chave);
    try {
      await api("entregas", "POST", { data: hoje(), nome: c.nome, endereco: c.endereco, km: distancia, valor: taxa, pedido: valorPedido, pagamento });
      await recarregar();
    } catch (err) { setSalva(""); throw err; }
  });
  const excluir = id => enviar(async () => {
    if (!confirm("Excluir esta entrega?")) return;
    await api("entregas/" + id, "DELETE"); await recarregar();
  });

  const [opcoes, setOpcoes] = useState([]);
  const [aviso, setAviso] = useState("");
  const [digitando, setDigitando] = useState(false);
  const pedidoAtual = useRef(0);

  // Sugestões do Google enquanto digita (espera uma pausa para não gastar consultas).
  useEffect(() => {
    if (!digitando || c.endereco.length < 4) return setOpcoes([]);
    let valido = true;
    const t = setTimeout(() => api("delivery/sugestoes", "POST", { texto: c.endereco }).then(r => valido && setOpcoes(r)).catch(() => {}), 500);
    return () => { valido = false; clearTimeout(t); };
  }, [c.endereco, digitando]);

  async function calcular(destino) {
    setDigitando(false); setOpcoes([]); setKm(""); setAchado(null); setAviso("");
    const n = ++pedidoAtual.current;
    if (!loja.endereco || !destino) return setBuscando(false);
    setBuscando(true);
    try {
      const r = await api("delivery/distancia", "POST", { origem: loja.endereco, destino });
      if (n === pedidoAtual.current) { setKm(String(r.km)); setAchado(r); }
    } catch (err) {
      if (n === pedidoAtual.current) setAviso(err.message);
    } finally {
      if (n === pedidoAtual.current) setBuscando(false);
    }
  }

  const [dia, setDia] = useState(hoje());
  const doDia = entregas.filter(e => e.data === dia);
  const totalTaxas = doDia.reduce((s, e) => s + e.valor, 0);
  const imprimir = () => {
    const w = window.open("", "_blank");
    if (!w) return alert("Libere os pop-ups do navegador para imprimir.");
    const limpo = t => String(t).replace(/[&<>]/g, x => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[x]);
    const linhas = doDia.map(e => `<tr><td>${limpo(e.nome)}</td><td>${limpo(e.endereco)}</td><td>${e.km.toFixed(1).replace(".", ",")}</td><td>${moeda(e.valor)}</td></tr>`).join("");
    w.document.write(`<title>Taxas do motoboy ${dataBR(dia)}</title>
      <style>body{font:13px Arial}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:5px;text-align:left}</style>
      <h2>Pedacinho do Pará - Taxas do motoboy</h2><p>Data: ${dataBR(dia)} | Entregas: ${doDia.length}</p>
      <table><tr><th>Cliente</th><th>Endereço</th><th>Km</th><th>Taxa</th></tr>${linhas}</table>
      <h3>Total de taxas: ${moeda(totalTaxas)}</h3><p>Assinatura do motoboy: ______________________</p>`);
    w.document.close(); w.focus(); w.print();
  };

  return <>
    <form className="panel" onSubmit={enviar(async () => { await api("config", "POST", loja); await recarregar(); alert("Dados da loja salvos."); })}>
      <h2>Dados da loja</h2>
      <div className="form-grid">
        <Campo rotulo="Endereço de saída (rua, número, cidade, UF)" required value={loja.endereco} onChange={e => { setLoja({ ...loja, endereco: e.target.value }); setKm(""); setAchado(null); }} />
        <Campo rotulo="WhatsApp da empresa (com DDD)" type="tel" required value={loja.whatsapp} onChange={e => setLoja({ ...loja, whatsapp: e.target.value })} />
      </div>
      <button className="btn btn-outline">Salvar dados da loja</button>
    </form>

    <form className="panel" onSubmit={e => { e.preventDefault(); calcular(c.endereco); }}>
      <h2>Calcular entrega</h2>
      <label>Cliente cadastrado
        <select defaultValue="" onChange={e => { const x = clientes.find(k => String(k.id) === e.target.value); mudar({ nome: x?.nome || "", telefone: x?.telefone || "", endereco: x?.endereco || "" }); calcular(x?.endereco); }}>
          <option value="">Outro cliente</option>
          {clientes.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}
        </select>
      </label>
      <div className="form-grid">
        <Campo rotulo="Nome" value={c.nome} onChange={e => mudar({ nome: e.target.value })} />
        <Campo rotulo="WhatsApp do cliente" type="tel" value={c.telefone} onChange={e => mudar({ telefone: e.target.value })} />
        <Campo rotulo="Endereço de entrega ou coordenadas" required value={c.endereco} onChange={e => { pedidoAtual.current++; setBuscando(false); setAviso(""); setDigitando(true); mudar({ endereco: e.target.value }); }} onBlur={e => { if (digitando && !e.relatedTarget?.dataset.sugestao) calcular(c.endereco); }} />
      </div>
      {opcoes.map(o => <button type="button" data-sugestao="1" key={o} className="btn btn-outline" style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 4 }}
        onClick={() => { mudar({ endereco: o }); calcular(o); }}>{o}</button>)}
      {aviso && <p role="alert">{aviso}</p>}
      <button className="btn btn-primary" disabled={buscando || !loja.endereco}>{buscando ? "Calculando…" : "🛵 Calcular entrega"}</button>
      {achado && <p>Confira se o mapa achou o local certo:<br />Saída: {achado.origem}<br />Entrega: {achado.destino}</p>}
    </form>

    <div className="panel">
      <Campo rotulo="Distância só de ida (km) — pode corrigir ou digitar" type="number" min="0" step="0.1" value={km} onChange={e => setKm(e.target.value)} />
      <h2>Taxa do motoboy: {moeda(taxa)}</h2>
      <p>{moeda(TAXA_KM)} por km</p>
      <div className="form-grid">
        <Campo rotulo="Valor do pedido (R$, sem a taxa)" type="number" min="0" step="0.01" value={pedido} onChange={e => setPedido(e.target.value)} />
        <Escolha rotulo="Forma de pagamento" opcoes={["Pix", "Dinheiro", "Cartão", "Transferência", "Outro"]} value={pagamento} onChange={e => setPagamento(e.target.value)} />
      </div>
      <h2>Total da entrega: {moeda(total)}</h2>
      {loja.endereco && c.endereco && <p><a href={rota} target="_blank" rel="noreferrer">Ver rota no Google Maps</a></p>}
      <button className="btn btn-primary" disabled={!distancia || salva === chave} onClick={salvarEntrega}>{salva === chave ? "Entrega salva" : "💾 Salvar entrega"}</button>
      <button className="btn btn-primary" disabled={!distancia || !fone(c.telefone)} onClick={() => zap(c.telefone, msg)}>Enviar ao cliente</button>
      <button className="btn btn-secondary" disabled={!distancia || !loja.whatsapp} onClick={() => zap(loja.whatsapp, msg + `\nContato: ${c.telefone || "não informado"}\nRota: ${rota}`)}>Enviar para a empresa</button>
    </div>

    <div className="panel">
      <h2>Fechamento do motoboy</h2>
      <Campo rotulo="Dia" type="date" value={dia} onChange={e => setDia(e.target.value)} />
      <p>{doDia.length} entrega(s). Total de taxas: <strong>{moeda(totalTaxas)}</strong></p>
      <button className="btn btn-primary" disabled={!doDia.length} onClick={imprimir}>🖨️ Imprimir taxas do dia</button>
    </div>

    <h2>Entregas salvas</h2>
    <Tabela colunas={["Data", "Cliente", "Endereço", "Km", "Pedido", "Taxa", "Total", "Pagamento", ""]} linhas={[...entregas].reverse().map(e => [e.id, dataBR(e.data), e.nome, e.endereco, e.km.toFixed(1).replace(".", ","), moeda(e.pedido), moeda(e.valor), moeda(e.total ?? e.valor), e.pagamento || "—",
      <button className="btn btn-remove" onClick={excluir(e.id)}>Excluir</button>])} />
  </>;
}
