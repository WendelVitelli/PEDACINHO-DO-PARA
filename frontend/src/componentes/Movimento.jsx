// Tela usada pelas páginas Vendas e Compras (elas só mudam o "tipo").
import { useState } from "react";
import { moeda, dataBR, hoje, api, enviar, Tabela, Campo } from "../util.jsx";
import { Escolha, EscolhaSetor } from "./Escolha.jsx";
import { CamposNota } from "./CamposNota.jsx";

export function Movimento({ tipo, produtos, registros, notas = [], clientes, recarregar }) {
  const venda = tipo === "vendas";
  const [itens, setItens] = useState([]);
  const [busca, setBusca] = useState({ fornecedor: "", numero: "", produto: "" });
  const tem = (t, b) => String(t || "").toLowerCase().includes(b.trim().toLowerCase());
  // Compras antigas não guardavam o número: procura na nota fiscal correspondente.
  const nf = x => x.numero || notas.find(n => n.emissao === x.data && n.fornecedor === x.fornecedor && n.total === x.total)?.numero || "";
  const historico = [...registros].reverse().filter(x => venda || (tem(x.fornecedor, busca.fornecedor) && tem(nf(x), busca.numero) && (!busca.produto.trim() || x.itens?.some(i => tem(i.nome, busca.produto)))));
  const quem = venda ? "Cliente" : "Fornecedor";
  return <>
    <form className="panel dashboard-filtro" onSubmit={enviar(f => {
      const d = Object.fromEntries(new FormData(f));
      const p = venda ? produtos.find(x => x.id === Number(d.produto)) : { nome: d.nome, unidade: d.unidade };
      setItens([...itens, { nome: p.nome, unidade: p.unidade, quantidade: Number(d.quantidade), valor: Number(d.valor) }]);
      f.reset();
    })}>
      {venda ? <label>Produto<select name="produto" required><option value="">Selecione</option>
        {produtos.map(p => <option key={p.id} value={p.id}>{p.nome} ({p.quantidade} {p.unidade}) · {moeda(p.precoVenda)}</option>)}</select></label>
        : <><Campo rotulo="Produto" name="nome" required /><Campo rotulo="Unidade" name="unidade" defaultValue="un" required /></>}
      <Campo rotulo="Quantidade" name="quantidade" type="number" min="0.001" step="any" required />
      <Campo rotulo="Valor unitário" name="valor" type="number" min="0" step="0.01" required />
      <button className="btn btn-outline">Acrescentar item</button>
    </form>
    <Tabela colunas={["Item", "Qtd.", "Valor", ""]} linhas={itens.map((i, n) => [n, i.nome, `${i.quantidade} ${i.unidade}`, moeda(i.valor),
      <button className="btn btn-remove" onClick={() => setItens(itens.filter((_, k) => k !== n))}>Remover</button>])} />
    <form className="panel dashboard-filtro" onSubmit={enviar(async f => {
      if (!itens.length) throw new Error("Acrescente pelo menos um produto.");
      if (venda && !confirm("Finalizar esta venda?")) return;
      await api(tipo, "POST", { ...Object.fromEntries(new FormData(f)), itens });
      setItens([]); f.reset(); await recarregar();
      if (venda) alert("Venda finalizada!");
    })}>
      <Campo rotulo="Data" type="date" name="data" defaultValue={hoje()} required />
      <Campo rotulo={quem} name="pessoa" required={!venda} list={venda ? "clientes" : undefined} />
      <datalist id="clientes">{clientes.map(c => <option key={c.id} value={c.nome} />)}</datalist>
      <EscolhaSetor rotulo={venda ? "Tipo de venda" : "Tipo da compra"} name="setor" required defaultValue="" />
      {venda ? <Escolha rotulo="Pagamento" name="pagamento" opcoes={["Dinheiro", "Pix", "Cartão de débito", "Cartão de crédito", "Outro"]} /> : <><Campo rotulo="Número da NF" name="numero" /><CamposNota /></>}
      <strong>Total: {moeda(itens.reduce((s, i) => s + i.quantidade * i.valor, 0))}</strong>
      <button className={"btn " + (venda ? "btn-primary" : "btn-secondary")} disabled={!itens.length}>{venda ? "✅ Finalizar venda" : "Salvar compra"}</button>
    </form>
    {venda ? <Tabela colunas={["Data", quem, "Tipo", "Total"]} linhas={historico.map(x => [x.id, dataBR(x.data), x.cliente, x.setor || "—", moeda(x.total)])} />
      : <>
        <div className="panel dashboard-filtro">
          {[["fornecedor", "Fornecedor"], ["numero", "Número da NF"], ["produto", "Produto"]].map(([k, r]) =>
            <Campo key={k} rotulo={"Buscar por " + r} value={busca[k]} onChange={e => setBusca({ ...busca, [k]: e.target.value })} />)}
        </div>
        <Tabela colunas={["Data", quem, "Tipo", "Número da NF", "Produtos", "Total"]} linhas={historico.map(x => [x.id, dataBR(x.data), x.fornecedor, x.setor || "—", nf(x) || "—", x.itens?.map(i => i.nome).join(", "), moeda(x.total)])} />
      </>}
  </>;
}
