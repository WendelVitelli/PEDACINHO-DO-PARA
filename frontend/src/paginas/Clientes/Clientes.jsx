import { api, enviar, Tabela, Campo } from "../../util.jsx";

export function Clientes({ clientes, recarregar }) {
  return <>
    <form className="panel dashboard-filtro" onSubmit={enviar(async f => { await api("clientes", "POST", Object.fromEntries(new FormData(f))); f.reset(); await recarregar(); })}>
      <Campo rotulo="Nome" name="nome" required />
      <Campo rotulo="Telefone" name="telefone" />
      <Campo rotulo="Endereço" name="endereco" />
      <button className="btn btn-primary">Salvar cliente</button>
    </form>
    <Tabela colunas={["Nome", "Telefone", "Endereço", ""]} linhas={clientes.map(c => [c.id, c.nome, c.telefone, c.endereco,
      <button className="btn btn-remove" onClick={async () => { if (confirm(`Excluir ${c.nome}?`)) try { await api("clientes/" + c.id, "DELETE"); await recarregar(); } catch (e) { alert(e.message); } }}>Excluir</button>])} />
  </>;
}
