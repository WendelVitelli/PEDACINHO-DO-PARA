import { useState } from "react";
import { moeda, dataBR, hoje, api, enviar, Tabela, Campo } from "../../util.jsx";

// Contas padrão: os lançamentos automáticos do balancete usam estes códigos.
const PADRAO = [["1.1.1", "Caixa e bancos"], ["1.1.2", "Estoque de mercadorias"], ["2.1.1", "Fornecedores a pagar"],
  ["3.1.1", "Receita de vendas"], ["3.1.2", "Receita de taxas de entrega"], ["4.1.1", "Custo das mercadorias vendidas"], ["4.1.2", "Despesa com motoboy"]];
const GRUPOS = { 1: "Ativo", 2: "Passivo", 3: "Receita", 4: "Despesa", 5: "Patrimônio líquido" };

function lancamentos({ vendas, compras, notas, produtos, entregas = [] }, ate) {
  const mov = {};
  const lancar = (data, debito, credito, valor) => {
    if (data > ate || !valor) return;
    (mov[debito] ||= { d: 0, c: 0 }).d += valor;
    (mov[credito] ||= { d: 0, c: 0 }).c += valor;
  };
  for (const v of vendas) {
    lancar(v.data, "1.1.1", "3.1.1", v.total);
    // Custo estimado pelo custo atual do produto.
    lancar(v.data, "4.1.1", "1.1.2", (v.itens || []).reduce((s, i) => s + i.quantidade * (produtos.find(p => p.nome === i.nome && p.unidade === i.unidade)?.custo || 0), 0));
  }
  const semNota = [...compras];
  for (const n of notas) {
    const k = semNota.findIndex(c => c.data === n.emissao && c.fornecedor === n.fornecedor && c.total === n.total);
    if (k >= 0) semNota.splice(k, 1);
    lancar(n.emissao, "1.1.2", "2.1.1", n.total);
    for (const p of n.pagamentos || []) lancar(p.data, "2.1.1", "1.1.1", p.valor);
  }
  for (const c of semNota) lancar(c.data, "1.1.2", "1.1.1", c.total);
  for (const e of entregas) {
    lancar(e.data, "1.1.1", "3.1.2", e.valor);
    lancar(e.data, "4.1.2", "1.1.1", e.valor);
  }
  return mov;
}

export function PlanoEBalancete(dados) {
  const { plano = [], recarregar, setor } = dados;
  const contas = [...PADRAO.map(([codigo, nome]) => ({ codigo, nome })), ...plano].sort((a, b) => a.codigo.localeCompare(b.codigo, undefined, { numeric: true }));
  const [ate, setAte] = useState(hoje());
  const [gerado, setGerado] = useState(false);
  const mov = gerado ? lancamentos(dados, ate) : {};
  const linhas = contas.filter(c => mov[c.codigo]);
  const tot = k => linhas.reduce((s, c) => s + mov[c.codigo][k], 0);
  const saldo = ({ d, c }) => moeda(Math.abs(d - c)) + (d - c > 0.004 ? " D" : c - d > 0.004 ? " C" : "");

  return <>
    <h2>Plano de contas</h2>
    <form className="panel dashboard-filtro" onSubmit={enviar(async f => {
      await api("plano", "POST", Object.fromEntries(new FormData(f))); f.reset(); await recarregar();
    })}>
      <Campo rotulo="Código (ex.: 4.1.3)" name="codigo" pattern="[1-5](\.\d+)+" required />
      <Campo rotulo="Nome da conta" name="nome" required />
      <button className="btn btn-outline">Incluir conta</button>
    </form>
    <Tabela colunas={["Código", "Conta", "Grupo"]} linhas={contas.map(c => [c.codigo, c.codigo, c.nome, GRUPOS[c.codigo[0]]])} />

    <h2>Balancete</h2>
    <div className="panel dashboard-filtro">
      <Campo rotulo="Posição até" type="date" value={ate} onChange={e => setAte(e.target.value)} />
      <button className="btn btn-primary" onClick={() => setGerado(true)}>Gerar balancete</button>
      {gerado && <button className="btn btn-secondary" onClick={() => window.print()}>Imprimir</button>}
    </div>
    {gerado && <>
      <h3>Balancete até {ate && dataBR(ate)}{setor && ` — ${setor}`}</h3>
      {setor && <p>Entregas (delivery) não têm tipo e aparecem só quando o filtro está em “Todos”.</p>}
      <Tabela colunas={["Código", "Conta", "Débito", "Crédito", "Saldo"]} linhas={linhas.map(c => [c.codigo, c.codigo, c.nome, moeda(mov[c.codigo].d), moeda(mov[c.codigo].c), saldo(mov[c.codigo])])} />
      <h3>Total de débitos: {moeda(tot("d"))} | Total de créditos: {moeda(tot("c"))}</h3>
    </>}
  </>;
}
