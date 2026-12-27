import { Movimento } from "../../componentes/Movimento.jsx";

export function Compras({ produtos, compras, notas, clientes, recarregar }) {
  return <Movimento tipo="compras" produtos={produtos} registros={compras} notas={notas} clientes={clientes} recarregar={recarregar} />;
}
