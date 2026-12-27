import { useState } from "react";
import { Campo } from "../util.jsx";
import { Escolha, FORMAS } from "./Escolha.jsx";

export function CamposNota() {
  const [lancar, setLancar] = useState(false);
  return <>
    <label><input type="checkbox" name="lancar" onChange={e => setLancar(e.target.checked)} /> Lançar nota fiscal</label>
    {lancar && <>
      <Campo rotulo="CNPJ" name="cnpj" />
      <Campo rotulo="Vencimento" name="vencimento" type="date" required />
      <Escolha rotulo="Forma" name="forma" opcoes={FORMAS} />
      <Escolha rotulo="Status" name="status" opcoes={["Pendente", "Pago", "Parcial"]} />
      <Campo rotulo="Valor pago (se parcial)" name="valorPago" type="number" min="0" step="0.01" />
    </>}
  </>;
}
