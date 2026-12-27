import { Movimento } from "../../componentes/Movimento.jsx";

export function Vendas({ produtos, vendas, clientes, recarregar }) {
  return <Movimento tipo="vendas" produtos={produtos} registros={vendas} clientes={clientes} recarregar={recarregar} />;
}
