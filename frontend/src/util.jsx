export const moeda = v => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dataBR = d => d.split("-").reverse().join("/");
export const hoje = () => new Date().toLocaleDateString("sv-SE");
export const soma = l => l.reduce((s, x) => s + x.total, 0);

// Os três tipos de produto/venda/compra.
export const SETORES = ["Cozinha", "Loja", "Delícias em porções"];
// Notas antigas não guardavam o tipo: usa o da compra correspondente.
export const setorDaNota = (n, compras) => n.setor || compras.find(c => c.data === n.emissao && c.fornecedor === n.fornecedor && c.total === n.total)?.setor || "";

// Acabando: chegou no estoque mínimo (ou 5, se o produto não tiver mínimo).
export const acabando = p => p.quantidade <= (p.estoqueMinimo || 5);

export async function api(url, method = "GET", body) {
  const r = await fetch("/api/" + url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const json = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new Error(json?.erro || "Servidor indisponível.");
  return json;
}
export const enviar = fn => async e => {
  e.preventDefault();
  try { await fn(e.target); } catch (err) { alert(err.message); }
};

export function Tabela({ colunas, linhas }) {
  return <div className="panel table-wrap"><table>
    <thead><tr>{colunas.map(c => <th key={c}>{c}</th>)}</tr></thead>
    <tbody>{linhas.length ? linhas.map(([id, ...l]) => <tr key={id}>{l.map((c, i) => <td key={i}>{c}</td>)}</tr>)
      : <tr className="empty-row"><td colSpan={colunas.length}>Nenhum registro.</td></tr>}</tbody>
  </table></div>;
}
export const Campo = ({ rotulo, ...p }) => <label>{rotulo}<input {...p} /></label>;

