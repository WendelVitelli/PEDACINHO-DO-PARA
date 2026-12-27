import { useState } from "react";
import { moeda, dataBR, Tabela, Campo, soma, acabando } from "../../util.jsx";
import { Escolha } from "../../componentes/Escolha.jsx";

const TIPOS = ["Vendas", "Compras", "Notas fiscais", "Produtos mais vendidos", "Vendas por pagamento", "Vendas por cliente", "Vendas por tipo", "Compras por fornecedor", "Entregas (delivery)", "Contas a pagar", "Estoque baixo"];

// Soma os valores que têm o mesmo nome, do maior para o menor.
function agrupar(lista, nome, valor) {
  const g = {};
  for (const x of lista) g[nome(x) || "Não informado"] = (g[nome(x) || "Não informado"] || 0) + valor(x);
  return Object.entries(g).sort((a, b) => b[1] - a[1]);
}

export function Relatorios({ vendas, compras, notas, produtos, entregas = [] }) {
  const [tipo, setTipo] = useState("Vendas");
  const [ini, setIni] = useState("");
  const [fim, setFim] = useState("");
  const periodo = (l, data = x => x.data) => l.filter(x => (!ini || data(x) >= ini) && (!fim || data(x) <= fim));
  const agrupado = (titulo, g) => [[titulo, "Total"], g.map(([n, v]) => [n, n, moeda(v)]), g.reduce((s, x) => s + x[1], 0)];
  const simples = (l, data, nome) => [["Data", "Nome", "Total"], l.map(x => [x.id, dataBR(data(x)), nome(x), moeda(x.total)]), soma(l)];
  const saldo = n => n.total - (n.pagamentos || []).reduce((s, p) => s + p.valor, 0);

  const [colunas, linhas, total] = {
    "Vendas": () => simples(periodo(vendas), x => x.data, x => x.cliente),
    "Compras": () => simples(periodo(compras), x => x.data, x => x.fornecedor),
    "Notas fiscais": () => simples(periodo(notas, x => x.emissao), x => x.emissao, x => x.fornecedor),
    "Produtos mais vendidos": () => {
      const itens = periodo(vendas).flatMap(v => v.itens || []);
      const qtd = Object.fromEntries(agrupar(itens, i => i.nome, i => i.quantidade));
      const g = agrupar(itens, i => i.nome, i => i.quantidade * i.valor);
      return [["Produto", "Quantidade", "Total"], g.sort((a, b) => qtd[b[0]] - qtd[a[0]]).map(([n, v]) => [n, n, qtd[n], moeda(v)]), g.reduce((s, x) => s + x[1], 0)];
    },
    "Vendas por pagamento": () => agrupado("Forma de pagamento", agrupar(periodo(vendas), v => v.pagamento, v => v.total)),
    "Vendas por cliente": () => agrupado("Cliente", agrupar(periodo(vendas), v => v.cliente, v => v.total)),
    "Vendas por tipo": () => agrupado("Tipo de venda", agrupar(periodo(vendas), v => v.setor, v => v.total)),
    "Compras por fornecedor": () => agrupado("Fornecedor", agrupar(periodo(compras), c => c.fornecedor, c => c.total)),
    "Entregas (delivery)": () => {
      const l = periodo(entregas);
      return [["Data", "Cliente", "Taxa", "Total", "Pagamento"], l.map(e => [e.id, dataBR(e.data), e.nome, moeda(e.valor), moeda(e.total ?? e.valor), e.pagamento]), l.reduce((s, e) => s + (e.total ?? e.valor), 0)];
    },
    "Contas a pagar": () => {
      const l = periodo(notas, n => n.vencimento).filter(n => saldo(n) > 0.001);
      return [["Vencimento", "Fornecedor", "Nota", "Saldo"], l.map(n => [n.id, dataBR(n.vencimento), n.fornecedor, n.numero, moeda(saldo(n))]), l.reduce((s, n) => s + saldo(n), 0)];
    },
    "Estoque baixo": () => [["Produto", "Quantidade", "Mínimo"], produtos.filter(acabando).map(p => [p.id, p.nome, `${p.quantidade} ${p.unidade}`, p.estoqueMinimo || 5]), null],
  }[tipo]();

  return <>
    <div className="panel dashboard-filtro">
      <Escolha rotulo="Relatório" opcoes={TIPOS} value={tipo} onChange={e => setTipo(e.target.value)} />
      <Campo rotulo="Data inicial" type="date" value={ini} onChange={e => setIni(e.target.value)} />
      <Campo rotulo="Data final" type="date" value={fim} onChange={e => setFim(e.target.value)} />
      <button className="btn btn-secondary" onClick={() => window.print()}>Imprimir</button>
    </div>
    <Tabela colunas={colunas} linhas={linhas} />
    {total !== null && <h3>Total: {moeda(total)}</h3>}
  </>;
}
