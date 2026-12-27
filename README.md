# Pedacinho do Pará (React + Node.js)

Requer Node.js 18 ou superior. Abra dois terminais:

    cd backend && npm install && npm start
    cd frontend && npm install && npm run dev

Abra o endereço que o Vite mostrar (normalmente http://localhost:5173).
Os dados ficam em backend/dados.json.

## Google Maps no Delivery

Crie uma chave no Google Cloud (com faturamento ativado), habilite **Places API (New)** e **Routes API** e salve a chave no arquivo `backend/google-key.txt`. Reinicie o backend. Não compartilhe esse arquivo. Sem a chave, o sistema usa o OpenStreetMap.

## Organização das páginas

Cada página do sistema fica na sua própria pasta, dentro de `frontend/src/paginas`:

    frontend/src/
      main.jsx            inicia o sistema
      App.jsx             menu lateral e troca de páginas
      util.jsx            funções usadas por todas as páginas (moeda, datas, api, Tabela, Campo)
      style.css           aparência
      componentes/        peças usadas por mais de uma página
        Escolha.jsx       caixa de seleção e formas de pagamento
        CamposNota.jsx    campos da nota fiscal (Compras)
        Movimento.jsx     tela compartilhada por Vendas e Compras
      paginas/
        Home/Home.jsx
        Dashboard/Dashboard.jsx
        Produtos/Produtos.jsx
        Vendas/Vendas.jsx
        Delivery/Delivery.jsx   taxa do motoboy, mapa e WhatsApp
        Compras/Compras.jsx
        Contabilidade/Contabilidade.jsx
        Estoque/Estoque.jsx
        Clientes/Clientes.jsx
        Relatorios/Relatorios.jsx
        Backup/Backup.jsx

Para criar uma página nova, crie uma pasta em `paginas` e registre-a em `App.jsx`.

## Tipos: Cozinha, Loja e Delícias em porções

Os três tipos aparecem em Vendas, Compras, Produtos, Estoque e Contabilidade.
Produtos e compras guardam o tipo; em **Estoque** e **Contabilidade** há um filtro "Tipo" (Todos / Cozinha / Loja / Delícias em porções).
Produtos antigos, sem tipo, podem ser classificados direto na tabela do Estoque. As entregas (delivery) não têm tipo e só entram no balancete em "Todos".
