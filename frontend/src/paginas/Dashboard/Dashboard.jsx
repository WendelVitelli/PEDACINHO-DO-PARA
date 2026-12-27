import { useState } from "react";
import { moeda, dataBR, hoje, soma, enviar, Tabela, Campo } from "../../util.jsx";

export function Dashboard({ produtos, vendas, compras }) {
  const [filtro, setFiltro] = useState({ inicio: "", fim: "" });
  const no = x => (!filtro.inicio || x.data >= filtro.inicio) && (!filtro.fim || x.data <= filtro.fim);
  const v = vendas.filter(no);
  const baixo = produtos.filter(p => p.estoqueMinimo > 0 && p.quantidade <= p.estoqueMinimo);
  const cards = [
    ["Vendas de hoje", moeda(soma(vendas.filter(x => x.data === hoje())))],
    ["Vendas do mês", moeda(soma(vendas.filter(x => x.data.startsWith(hoje().slice(0, 7)))))],
    ["Vendas no período", moeda(soma(v))],
    ["Compras no período", moeda(soma(compras.filter(no)))],
    ["Produtos cadastrados", produtos.length],
    ["Estoque baixo", baixo.length],
  ];
  return <>
    <form className="panel dashboard-filtro" onSubmit={enviar(f => {
      const { inicio, fim } = Object.fromEntries(new FormData(f));
      if (inicio && fim && inicio > fim) throw new Error("A data inicial não pode ser posterior à data final.");
      setFiltro({ inicio, fim });
    })} onReset={() => setFiltro({ inicio: "", fim: "" })}>
      <Campo rotulo="Data inicial" type="date" name="inicio" />
      <Campo rotulo="Data final" type="date" name="fim" />
      <button className="btn btn-secondary">🔍 Filtrar</button>
      <button type="reset" className="btn btn-outline">Limpar filtro</button>
    </form>
    <div className="dashboard-grid">{cards.map(([t, n]) => <article className="dash-card" key={t}><div><small>{t}</small><strong>{n}</strong></div></article>)}</div>
    <h3>Vendas do período</h3>
    <Tabela colunas={["Data", "Cliente", "Total"]} linhas={[...v].reverse().map(x => [x.id, dataBR(x.data), x.cliente, moeda(x.total)])} />
    <h3>Produtos para repor</h3>
    <Tabela colunas={["Produto", "Saldo", "Mínimo"]} linhas={baixo.map(p => [p.id, p.nome, `${p.quantidade} ${p.unidade}`, p.estoqueMinimo])} />
  </>;
}
