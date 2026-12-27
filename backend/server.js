import express from "express";
import fs from "node:fs";
import { distancia, sugestoes } from "./delivery.js";

const ARQUIVO = new URL("./dados.json", import.meta.url);
const db = fs.existsSync(ARQUIVO) ? JSON.parse(fs.readFileSync(ARQUIVO, "utf8")) : { produtos: [], vendas: [], compras: [] };
const salvar = () => {
  const tmp = new URL("./dados.tmp", import.meta.url);
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, ARQUIVO);
};
const texto = v => String(v ?? "").trim();
const igual = (a, b) => texto(a).toLowerCase() === texto(b).toLowerCase();
const exigir = (ok, msg) => { if (!ok) throw Object.assign(new Error(msg), { status: 400 }); };
const dataValida = d => /^\d{4}-\d{2}-\d{2}$/.test(d);
const num = v => Number(v || 0);
// Os três tipos usados em vendas, compras, produtos (estoque) e contabilidade.
const SETORES = ["Cozinha", "Loja", "Delícias em porções"];
const lerSetor = v => {
  const s = texto(v);
  exigir(SETORES.includes(s), "Escolha o tipo: Cozinha, Loja ou Delícias em porções.");
  return s;
};
let ultimoId = Date.now();
const novoId = () => (ultimoId = Math.max(ultimoId + 1, Date.now()));

const app = express();
db.notas ||= []; db.entregas ||= []; db.plano ||= []; db.clientes ||= [];
const r2 = n => Math.round(n * 100) / 100;
const saldo = n => r2(n.total - (n.pagamentos || []).reduce((s, p) => s + p.valor, 0));
app.use(express.json({ limit: "20mb" }));
app.get("/api/dados", (req, res) => res.json(db));

app.post("/api/produtos", (req, res) => {
  const b = req.body;
  const p = { id: novoId(), setor: lerSetor(b.setor), categoria: texto(b.categoria), codigoBarras: texto(b.codigoBarras), codigo: texto(b.codigo), nome: texto(b.nome), unidade: texto(b.unidade) || "un",
    custo: num(b.custo), precoVenda: num(b.precoVenda), quantidade: num(b.quantidade), estoqueMinimo: num(b.estoqueMinimo) };
  exigir(p.nome, "Informe o nome do produto.");
  exigir(p.precoVenda > 0 && [p.custo, p.quantidade, p.estoqueMinimo].every(n => n >= 0), "Confira os preços e as quantidades.");
  exigir(!db.produtos.some(x => p.codigo && igual(x.codigo, p.codigo)), "Já existe um produto com esse código.");
  exigir(!db.produtos.some(x => igual(x.nome, p.nome) && x.unidade === p.unidade), "Já existe um produto com esse nome e unidade.");
  exigir(!db.produtos.some(x => p.codigoBarras && x.codigoBarras === p.codigoBarras), "Código de barras já cadastrado.");
  db.produtos.push(p); salvar(); res.status(201).json(p);
});

// Define (ou corrige) o tipo de um produto já cadastrado.
app.post("/api/produtos/:id/setor", (req, res) => {
  const p = db.produtos.find(x => x.id === Number(req.params.id));
  exigir(p, "Produto não encontrado.");
  p.setor = lerSetor(req.body.setor); salvar(); res.json(p);
});

app.delete("/api/produtos/:id", (req, res) => {
  db.produtos = db.produtos.filter(p => p.id !== Number(req.params.id));
  salvar(); res.status(204).end();
});

function lerItens(b) {
  exigir(dataValida(b.data), "Informe a data.");
  exigir(Array.isArray(b.itens) && b.itens.length, "Acrescente pelo menos um produto.");
  return b.itens.map(i => {
    const item = { nome: texto(i.nome), unidade: texto(i.unidade), quantidade: num(i.quantidade), valor: num(i.valor) };
    exigir(item.nome && item.quantidade > 0 && item.valor >= 0, "Item inválido.");
    return item;
  });
}
const total = itens => Math.round(itens.reduce((s, i) => s + i.quantidade * i.valor, 0) * 100) / 100;
const achar = (lista, i) => lista.find(p => igual(p.nome, i.nome) && p.unidade === i.unidade);

app.post("/api/vendas", (req, res) => {
  const itens = lerItens(req.body);
  const estoque = structuredClone(db.produtos);
  for (const i of itens) {
    const p = achar(estoque, i);
    exigir(p && p.quantidade >= i.quantidade && i.valor > 0, `Estoque insuficiente ou item inválido: ${i.nome}.`);
    p.quantidade -= i.quantidade;
  }
  const venda = { id: novoId(), data: req.body.data, cliente: texto(req.body.pessoa) || "Consumidor final", itens, total: total(itens), pagamento: texto(req.body.pagamento), setor: lerSetor(req.body.setor) };
  db.produtos = estoque; db.vendas.push(venda); salvar(); res.status(201).json(venda);
});

app.post("/api/compras", (req, res) => {
  const itens = lerItens(req.body);
  exigir(texto(req.body.pessoa), "Informe o fornecedor.");
  const b = req.body, lancar = Boolean(b.lancar), setor = lerSetor(b.setor);
  if (lancar) {
    exigir(texto(b.numero) && dataValida(b.vencimento) && b.vencimento >= b.data, "Informe o número da nota e um vencimento igual ou posterior à compra.");
    const pago = b.status === "Pago" ? total(itens) : b.status === "Parcial" ? num(b.valorPago) : 0;
    exigir(b.status !== "Parcial" || (pago > 0 && pago < total(itens)), "Valor parcial inválido.");
    db.notas.push({ id: novoId(), setor, emissao: b.data, fornecedor: texto(b.pessoa), cnpj: texto(b.cnpj), numero: texto(b.numero), total: total(itens),
      vencimento: b.vencimento, forma: texto(b.forma), pagamentos: pago > 0 ? [{ data: b.data, valor: pago, forma: texto(b.forma) }] : [] });
  }
  for (const i of itens) {
    const p = achar(db.produtos, i);
    if (p) { p.quantidade += i.quantidade; p.custo = i.valor; p.setor ||= setor; }
    else db.produtos.push({ id: novoId(), setor, codigo: "", nome: i.nome, unidade: i.unidade, custo: i.valor, precoVenda: 0, quantidade: i.quantidade, estoqueMinimo: 0 });
  }
  const compra = { id: novoId(), setor, data: req.body.data, fornecedor: texto(req.body.pessoa), numero: texto(b.numero), itens, total: total(itens) };
  db.compras.push(compra); salvar(); res.status(201).json(compra);
});

app.post("/api/notas/:id/baixa", (req, res) => {
  const n = db.notas.find(x => x.id === Number(req.params.id)), valor = r2(num(req.body.valor));
  exigir(n && valor > 0 && valor <= saldo(n) && dataValida(req.body.data), "Valor ou data da baixa inválidos.");
  (n.pagamentos ||= []).push({ data: req.body.data, valor, forma: texto(req.body.forma) }); salvar(); res.json(n);
});
app.post("/api/clientes", (req, res) => {
  const c = { id: novoId(), nome: texto(req.body.nome), telefone: texto(req.body.telefone), endereco: texto(req.body.endereco) };
  exigir(c.nome, "Informe o nome do cliente.");
  exigir(!db.clientes.some(x => igual(x.nome, c.nome) && x.telefone === c.telefone), "Cliente já cadastrado.");
  db.clientes.push(c); salvar(); res.status(201).json(c);
});
app.delete("/api/clientes/:id", (req, res) => {
  db.clientes = db.clientes.filter(c => c.id !== Number(req.params.id)); salvar(); res.status(204).end();
});
app.post("/api/config", (req, res) => {
  db.config = { endereco: texto(req.body.endereco), whatsapp: texto(req.body.whatsapp) }; salvar(); res.json(db.config);
});
app.post("/api/delivery/sugestoes", (req, res, next) => {
  sugestoes(texto(req.body.texto)).then(r => res.json(r), next);
});
app.post("/api/delivery/distancia", (req, res, next) => {
  distancia(texto(req.body.origem), texto(req.body.destino)).then(r => res.json(r), next);
});
app.post("/api/entregas", (req, res) => {
  const b = req.body;
  const e = { id: novoId(), data: texto(b.data), nome: texto(b.nome), endereco: texto(b.endereco), km: num(b.km), valor: r2(num(b.valor)),
    pedido: r2(num(b.pedido)), pagamento: texto(b.pagamento) };
  e.total = r2(e.pedido + e.valor);
  exigir(e.nome && e.endereco, "Informe o nome e o endereço do cliente.");
  exigir(e.pedido >= 0 && e.pagamento, "Confira o valor do pedido e a forma de pagamento.");
  exigir(dataValida(e.data) && e.km > 0 && e.valor > 0, "Calcule a entrega antes de salvar.");
  db.entregas.push(e); salvar(); res.status(201).json(e);
});
app.delete("/api/entregas/:id", (req, res) => {
  db.entregas = db.entregas.filter(e => e.id !== Number(req.params.id)); salvar(); res.status(204).end();
});
app.post("/api/plano", (req, res) => {
  const c = { codigo: texto(req.body.codigo), nome: texto(req.body.nome) };
  exigir(/^[1-5](\.\d+)+$/.test(c.codigo) && c.nome, "Informe um código de 1 a 5 (ex.: 4.1.3) e o nome.");
  exigir(!["1.1.1", "1.1.2", "2.1.1", "3.1.1", "3.1.2", "4.1.1", "4.1.2", ...db.plano.map(x => x.codigo)].includes(c.codigo), "Já existe uma conta com esse código.");
  db.plano.push(c); salvar(); res.status(201).json(c);
});
// Aceita o backup do sistema antigo (chaves pp_*) e o da versão nova.
app.post("/api/backup", (req, res) => {
  const d = req.body?.dados || req.body || {};
  const novo = {};
  for (const k of ["produtos", "vendas", "compras", "notas", "clientes"]) {
    const lista = d[k === "produtos" && d.pp_estoque ? "pp_estoque" : "pp_" + k] ?? d[k];
    exigir(Array.isArray(lista) && lista.every(x => x && typeof x === "object"), "Arquivo de backup inválido.");
    novo[k] = lista.map(x => ({ ...x, id: x.id || novoId(), ...(x.itens && { itens: x.itens.map(i => ({ ...i, valor: num(i.valor ?? i.valorUnitario ?? i.custo) })) }) }));
  }
  // Backups antigos não têm entregas: nesse caso, as atuais são mantidas.
  if (Array.isArray(d.entregas)) novo.entregas = d.entregas;
  if (Array.isArray(d.plano)) novo.plano = d.plano;
  if (fs.existsSync(ARQUIVO)) fs.copyFileSync(ARQUIVO, new URL("./dados.anterior.json", import.meta.url));
  Object.assign(db, novo); salvar(); res.json({ ok: true });
});

app.use((err, req, res, next) => res.status(err.status || 500).json({ erro: err.message }));
app.listen(3001, "127.0.0.1", () => console.log("API em http://localhost:3001"));
