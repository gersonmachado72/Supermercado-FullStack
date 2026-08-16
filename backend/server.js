const express = require('express');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

// ========== API ROUTES ==========

// --- PRODUTOS ---
// GET: lista apenas produtos ativos
app.get('/api/produtos', (req, res) => {
  const produtos = db.prepare('SELECT * FROM produtos WHERE ativo = 1').all();
  res.json(produtos);
});

// POST: cria produto (ativo por padrão)
app.post('/api/produtos', (req, res) => {
  const { nome, quantidade, preco } = req.body;
  if (!nome || quantidade == null || preco == null) {
    return res.status(400).json({ error: 'Campos obrigatórios: nome, quantidade, preco' });
  }
  const stmt = db.prepare('INSERT INTO produtos (nome, quantidade, preco, ativo) VALUES (?, ?, ?, 1)');
  const result = stmt.run(nome, quantidade, preco);
  res.status(201).json({ id: result.lastInsertRowid, nome, quantidade, preco, ativo: 1 });
});

// PUT: atualiza produto
app.put('/api/produtos/:id', (req, res) => {
  const { id } = req.params;
  const { nome, quantidade, preco } = req.body;
  const stmt = db.prepare('UPDATE produtos SET nome = ?, quantidade = ?, preco = ? WHERE id = ? AND ativo = 1');
  const result = stmt.run(nome, quantidade, preco, id);
  if (result.changes === 0) return res.status(404).json({ error: 'Produto não encontrado' });
  res.json({ id: Number(id), nome, quantidade, preco, ativo: 1 });
});

// DELETE: soft delete (marca como inativo)
app.delete('/api/produtos/:id', (req, res) => {
  const { id } = req.params;
  const stmt = db.prepare('UPDATE produtos SET ativo = 0 WHERE id = ?');
  const result = stmt.run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Produto não encontrado' });
  res.json({ success: true, message: 'Produto desativado com sucesso' });
});

// --- CLIENTES ---
app.get('/api/clientes', (req, res) => {
  const clientes = db.prepare('SELECT * FROM clientes').all();
  res.json(clientes);
});

app.post('/api/clientes', (req, res) => {
  const { nome, email } = req.body;
  if (!nome) return res.status(400).json({ error: 'Nome é obrigatório' });
  const stmt = db.prepare('INSERT INTO clientes (nome, email) VALUES (?, ?)');
  const result = stmt.run(nome, email || null);
  res.status(201).json({ id: result.lastInsertRowid, nome, email });
});

app.put('/api/clientes/:id', (req, res) => {
  const { id } = req.params;
  const { nome, email } = req.body;
  const stmt = db.prepare('UPDATE clientes SET nome = ?, email = ? WHERE id = ?');
  const result = stmt.run(nome, email, id);
  if (result.changes === 0) return res.status(404).json({ error: 'Cliente não encontrado' });
  res.json({ id: Number(id), nome, email });
});

app.delete('/api/clientes/:id', (req, res) => {
  const { id } = req.params;
  const deleteItens = db.prepare('DELETE FROM itens_venda WHERE vendaId IN (SELECT id FROM vendas WHERE clienteId = ?)');
  const deleteVendas = db.prepare('DELETE FROM vendas WHERE clienteId = ?');
  const deleteCliente = db.prepare('DELETE FROM clientes WHERE id = ?');
  
  const transaction = db.transaction(() => {
    deleteItens.run(id);
    deleteVendas.run(id);
    deleteCliente.run(id);
  });
  transaction();
  res.json({ success: true });
});

// --- VENDAS ---
app.get('/api/vendas', (req, res) => {
  const vendas = db.prepare('SELECT * FROM vendas ORDER BY id DESC').all();
  for (let venda of vendas) {
    venda.itens = db.prepare('SELECT * FROM itens_venda WHERE vendaId = ?').all(venda.id);
  }
  res.json(vendas);
});

app.post('/api/vendas', (req, res) => {
  const { clienteId, itens } = req.body;
  if (!clienteId || !itens || itens.length === 0) {
    return res.status(400).json({ error: 'clienteId e itens são obrigatórios' });
  }
  
  let total = 0;
  const itensProcessados = [];
  
  for (let item of itens) {
    const produto = db.prepare('SELECT * FROM produtos WHERE id = ? AND ativo = 1').get(item.produtoId);
    if (!produto) return res.status(400).json({ error: `Produto ${item.produtoId} não encontrado ou inativo` });
    if (produto.quantidade < item.quantidade) {
      return res.status(400).json({ error: `Estoque insuficiente para ${produto.nome}` });
    }
    const subtotal = item.quantidade * produto.preco;
    total += subtotal;
    itensProcessados.push({ ...item, precoUnitario: produto.preco });
  }
  
  const data = new Date().toLocaleString('pt-BR');
  
  const transaction = db.transaction(() => {
    const insertVenda = db.prepare('INSERT INTO vendas (clienteId, data, total) VALUES (?, ?, ?)');
    const resultVenda = insertVenda.run(clienteId, data, total);
    const vendaId = resultVenda.lastInsertRowid;
    
    const insertItem = db.prepare('INSERT INTO itens_venda (vendaId, produtoId, quantidade, precoUnitario) VALUES (?, ?, ?, ?)');
    const updateEstoque = db.prepare('UPDATE produtos SET quantidade = quantidade - ? WHERE id = ?');
    
    for (let item of itensProcessados) {
      insertItem.run(vendaId, item.produtoId, item.quantidade, item.precoUnitario);
      updateEstoque.run(item.quantidade, item.produtoId);
    }
  });
  
  transaction();
  res.status(201).json({ success: true, id: db.prepare('SELECT last_insert_rowid() as id').get().id });
});

app.delete('/api/vendas/:id', (req, res) => {
  const { id } = req.params;
  const venda = db.prepare('SELECT * FROM vendas WHERE id = ?').get(id);
  if (!venda) return res.status(404).json({ error: 'Venda não encontrada' });
  
  const itens = db.prepare('SELECT * FROM itens_venda WHERE vendaId = ?').all(id);
  const updateEstoque = db.prepare('UPDATE produtos SET quantidade = quantidade + ? WHERE id = ?');
  
  const transaction = db.transaction(() => {
    for (let item of itens) {
      updateEstoque.run(item.quantidade, item.produtoId);
    }
    db.prepare('DELETE FROM itens_venda WHERE vendaId = ?').run(id);
    db.prepare('DELETE FROM vendas WHERE id = ?').run(id);
  });
  transaction();
  res.json({ success: true });
});

// --- RELATÓRIOS ---
app.get('/api/relatorios/geral', (req, res) => {
  const totalProdutos = db.prepare('SELECT COUNT(*) AS total FROM produtos WHERE ativo = 1').get().total;
  const totalClientes = db.prepare('SELECT COUNT(*) AS total FROM clientes').get().total;
  const totalVendas = db.prepare('SELECT COUNT(*) AS total FROM vendas').get().total;
  const faturamento = db.prepare('SELECT SUM(total) as total FROM vendas').get().total || 0;
  const estoqueValor = db.prepare('SELECT SUM(quantidade * preco) as total FROM produtos WHERE ativo = 1').get().total || 0;
  
  res.json({
    totalProdutos,
    totalClientes,
    totalVendas,
    faturamento,
    estoqueValor
  });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
