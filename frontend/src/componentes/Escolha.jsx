import { SETORES } from "../util.jsx";

export const FORMAS = ["Boleto", "Pix", "Transferência", "Dinheiro", "Cartão", "Cheque", "Outro"];

export const Escolha = ({ rotulo, opcoes, ...p }) => <label>{rotulo}<select {...p}>{opcoes.map(o => <option key={o}>{o}</option>)}</select></label>;

// Caixa de seleção do tipo (Cozinha, Loja, Delícias em porções). Em filtros use vazio="Todos".
export const EscolhaSetor = ({ rotulo = "Tipo", vazio = "Selecione", ...p }) =>
  <label>{rotulo}<select {...p}><option value="">{vazio}</option>{SETORES.map(s => <option key={s}>{s}</option>)}</select></label>;
