import { useState } from "react";
import { Tabela, acabando, api, SETORES } from "../../util.jsx";
import { EscolhaSetor } from "../../componentes/Escolha.jsx";

const situacao = p => p.quantidade <= 0 ? "⛔ Acabou" : acabando(p) ? "⚠️ Acabando" : "OK";

export function Estoque({ produtos, recarregar }) {
  const [setor, setSetor] = useState("");
  const lista = produtos.filter(p => !setor || p.setor === setor);
  const falta = lista.filter(acabando);
  // Produtos antigos não têm tipo: escolha aqui na própria tabela.
  const mudarSetor = async (p, novo) => {
    try { await api(`produtos/${p.id}/setor`, "POST", { setor: novo }); await recarregar(); } catch (e) { alert(e.message); }
  };
  return <>
    <div className="panel dashboard-filtro">
      <EscolhaSetor rotulo="Tipo de estoque" vazio="Todos" value={setor} onChange={e => setSetor(e.target.value)} />
    </div>
    {falta.length > 0 && <div className="panel" role="alert" style={{ background: "#FCE8E7", border: "2px solid var(--vermelho)" }}>
      <h2>⚠️ {falta.length} produto(s) para repor</h2>
      <p>{falta.map(p => `${p.nome} (${p.quantidade} ${p.unidade})`).join(", ")}</p>
    </div>}
    <Tabela colunas={["Produto", "Tipo", "Quantidade", "Mínimo", "Situação"]}
      linhas={lista.map(p => [p.id, p.nome,
        <select value={p.setor || ""} onChange={e => mudarSetor(p, e.target.value)}>
          <option value="" disabled>Selecione</option>{SETORES.map(s => <option key={s}>{s}</option>)}
        </select>,
        `${p.quantidade} ${p.unidade}`, p.estoqueMinimo || "5 (padrão)", situacao(p)])} />
  </>;
}
