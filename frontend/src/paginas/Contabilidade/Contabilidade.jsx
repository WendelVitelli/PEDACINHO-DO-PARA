import { useState } from "react";
import { moeda, dataBR, hoje, api, enviar, Tabela, Campo, setorDaNota } from "../../util.jsx";
import { Escolha, EscolhaSetor, FORMAS } from "../../componentes/Escolha.jsx";

import { PlanoEBalancete } from "./PlanoEBalancete.jsx";

const saldo = n => Math.max(0, Math.round((n.total - (n.pagamentos || []).reduce((s, x) => s + x.valor, 0)) * 100) / 100);
const situacao = n => !saldo(n) ? "Pago" : n.vencimento < hoje() ? "Vencida" : saldo(n) < n.total ? "Parcial" : "Pendente";

export function Contabilidade(dados) {
  const { notas, compras, vendas, recarregar } = dados;
  const [nota, setNota] = useState(null);
  const [setor, setSetor] = useState("");
  const daNota = n => setorDaNota(n, compras);
  // Com um tipo escolhido, notas, compras e vendas são filtradas. As entregas (delivery) não têm tipo e só entram em "Todos".
  const filtrados = !setor ? dados : { ...dados, vendas: vendas.filter(v => v.setor === setor), compras: compras.filter(c => c.setor === setor),
    notas: notas.filter(n => daNota(n) === setor), entregas: [] };
  return <>
    <div className="panel dashboard-filtro">
      <EscolhaSetor rotulo="Tipo de contabilidade" vazio="Todos" value={setor} onChange={e => setSetor(e.target.value)} />
    </div>
    {nota && <form key={nota.id} className="panel dashboard-filtro" onSubmit={enviar(async f => {
      await api(`notas/${nota.id}/baixa`, "POST", Object.fromEntries(new FormData(f)));
      setNota(null); await recarregar();
    })}>
      <strong>Baixa da nota {nota.numero}</strong>
      <Campo rotulo="Data" name="data" type="date" defaultValue={hoje()} required />
      <Campo rotulo="Valor" name="valor" type="number" step="0.01" min="0.01" max={saldo(nota)} defaultValue={saldo(nota)} required />
      <Escolha rotulo="Forma" name="forma" opcoes={FORMAS} />
      <button className="btn btn-primary">Confirmar baixa</button>
      <button type="button" className="btn btn-outline" onClick={() => setNota(null)}>Cancelar</button>
    </form>}
    <Tabela colunas={["Emissão", "Fornecedor", "Nota", "Tipo", "Vencimento", "Total", "Saldo", "Situação", ""]}
      linhas={filtrados.notas.map(n => [n.id, dataBR(n.emissao), n.fornecedor, n.numero, daNota(n) || "—", dataBR(n.vencimento), moeda(n.total), moeda(saldo(n)), situacao(n),
        saldo(n) > 0 && <button className="btn btn-secondary" onClick={() => setNota(n)}>Baixar</button>])} />
    <PlanoEBalancete {...filtrados} setor={setor} />
  </>;
}
