import { moeda, api, enviar, Tabela, Campo } from "../../util.jsx";
import { Escolha, EscolhaSetor } from "../../componentes/Escolha.jsx";

export function Produtos({ produtos, recarregar }) {
  return <>
    <form className="panel dashboard-filtro" onSubmit={enviar(async f => {
      await api("produtos", "POST", Object.fromEntries(new FormData(f)));
      f.reset(); await recarregar();
    })}>
      <Campo rotulo="Código" name="codigo" />
      <Campo rotulo="Código de barras" name="codigoBarras" />
      <EscolhaSetor name="setor" required defaultValue="" />
      <Escolha rotulo="Categoria" name="categoria" opcoes={["Mercearia", "Alimentos regionais", "Bebidas", "Congelados", "Doces e salgados", "Higiene e limpeza", "Outros"]} />
      <Campo rotulo="Nome" name="nome" required />
      <Campo rotulo="Unidade" name="unidade" defaultValue="un" required />
      {[["custo", "Custo"], ["precoVenda", "Preço de venda"], ["quantidade", "Quantidade"], ["estoqueMinimo", "Estoque mínimo"]].map(([n, r]) =>
        <Campo key={n} rotulo={r} name={n} type="number" min="0" step="any" required />)}
      <button className="btn btn-secondary">Salvar produto</button>
    </form>
    <Tabela colunas={["Código", "Produto", "Tipo", "Saldo", "Custo", "Preço", ""]} linhas={produtos.map(p => [p.id, p.codigo || "—", p.nome, p.setor || "—", `${p.quantidade} ${p.unidade}`, moeda(p.custo), moeda(p.precoVenda),
      <button className="btn btn-remove" onClick={async () => { if (confirm(`Excluir ${p.nome}?`)) { try { await api("produtos/" + p.id, "DELETE"); await recarregar(); } catch (e) { alert(e.message); } } }}>Excluir</button>])} />
  </>;
}
