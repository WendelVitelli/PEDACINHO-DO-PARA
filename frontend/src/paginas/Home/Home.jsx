import { useEffect, useState } from "react";

// Cada foto: [arquivo, título, autor, licença]. Para acrescentar outra, coloque o .jpg em public/img/para e adicione uma linha aqui.
const FOTOS = [
  ["por-do-sol-rio-amazonas", "Pôr do sol no Rio Amazonas", "Carolina Teixeira de Melo Franco", "CC BY-SA 3.0"],
  ["acai", "Feira do Açaí, Belém", "Camila Neves Rodrigues da Silva", "CC BY-SA 4.0"],
  ["ver-o-peso-belem", "Mercado Ver-o-Peso, Belém", "Cayambe", "CC BY-SA 3.0"],
  ["tacaca", "Tacacá", "Ridiculopathy", "CC0"],
  ["alter-do-chao", "Praia de Alter do Chão, Santarém", "Richard N Horne", "CC BY-SA 4.0"],
  ["bufalos-marajo", "Búfalo na Ilha de Marajó, Soure", "MárciaPenna", "CC BY-SA 4.0"],
  ["cirio-de-nazare", "Círio de Nazaré, Belém", "Fora do Eixo", "CC BY-SA 2.0"],
  ["forte-do-presepio", "Forte do Presépio, Belém", "Túllio Franca", "CC BY-SA 4.0"],
  ["mangal-das-garcas", "Mangal das Garças, Belém", "Celso Abreu", "CC BY 2.0"],
  ["vitoria-regia", "Vitória-régia", "Paul R. Burley", "CC BY 4.0"],
  ["floresta-amazonica", "Floresta Nacional do Tapajós", "Mariana Cenedesi", "CC BY-SA 4.0"],
];
export function Home() {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setTimeout(() => setN((n + 1) % FOTOS.length), 6000); return () => clearTimeout(t); }, [n]);
  const [arquivo, titulo, autor, licenca] = FOTOS[n];
  return <div className="panel">
    <h2>Bem-vindo ao Pedacinho do Pará!</h2>
    <img className="home-foto" src={`/img/para/${arquivo}.jpg`} alt={titulo} />
    <p className="home-legenda"><strong>{titulo}</strong> <small>Foto: {autor} / Wikimedia Commons ({licenca})</small></p>
    <div className="home-botoes">
      {FOTOS.map((f, i) => <button key={f[0]} title={f[1]} className={"btn " + (i === n ? "btn-secondary" : "btn-outline")} onClick={() => setN(i)}>{i + 1}</button>)}
    </div>
  </div>;
}
