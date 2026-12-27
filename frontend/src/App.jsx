import { useEffect, useState } from "react";
import { api, acabando } from "./util.jsx";
import { Home } from "./paginas/Home/Home.jsx";
import { Dashboard } from "./paginas/Dashboard/Dashboard.jsx";
import { Produtos } from "./paginas/Produtos/Produtos.jsx";
import { Delivery } from "./paginas/Delivery/Delivery.jsx";
import { Vendas } from "./paginas/Vendas/Vendas.jsx";
import { Compras } from "./paginas/Compras/Compras.jsx";
import { Contabilidade } from "./paginas/Contabilidade/Contabilidade.jsx";
import { Estoque } from "./paginas/Estoque/Estoque.jsx";
import { Clientes } from "./paginas/Clientes/Clientes.jsx";
import { Relatorios } from "./paginas/Relatorios/Relatorios.jsx";
import { Backup } from "./paginas/Backup/Backup.jsx";

// Nome que aparece no menu para cada página.
const PAGINAS = { home: "🏠 Home", dashboard: "📊 Dashboard", produtos: "📦 Produtos", vendas: "🛒 Vendas", delivery: "🛵 Delivery", compras: "🚚 Compras", contabilidade: "🧾 Contabilidade", estoque: "🏬 Estoque", clientes: "👥 Clientes", relatorios: "📈 Relatórios", backup: "💾 Backup" };
// Arquivo (componente) de cada página. Para criar uma página nova: crie a pasta em
// src/paginas, importe o componente acima e acrescente uma linha aqui e em PAGINAS.
const TELAS = { home: Home, dashboard: Dashboard, produtos: Produtos, vendas: Vendas, delivery: Delivery, compras: Compras, contabilidade: Contabilidade, estoque: Estoque, clientes: Clientes, relatorios: Relatorios, backup: Backup };

export function App() {
  const [pagina, setPagina] = useState("home");
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const recarregar = () => api("dados").then(setDados).catch(e => setErro(e.message));
  useEffect(() => { recarregar(); }, []);
  return <>
    <aside className="sidebar">
      <img src="/img/logo.webp" alt="Pedacinho do Pará" style={{ maxWidth: "100%" }} />
      <nav>{Object.entries(PAGINAS).map(([k, r]) => <a key={k} href="#" className={k === pagina ? "active" : ""} onClick={e => { e.preventDefault(); setPagina(k); }}>{r}{k === "estoque" && dados?.produtos.some(acabando) ? ` ⚠️ ${dados.produtos.filter(acabando).length}` : ""}</a>)}</nav>
    </aside>
    <main className="main-content">
      <header><h1>{PAGINAS[pagina]}</h1></header>
      <section className="page active">
        {erro ? <p role="alert">{erro} Verifique o back-end e recarregue a página.</p> : !dados ? <p>Carregando…</p>
          : (() => { const Tela = TELAS[pagina]; return <Tela key={pagina} {...dados} recarregar={recarregar} />; })()}
      </section>
    </main>
  </>;
}
