const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

// Conectar ao banco
const dbPath = path.join(__dirname, 'supermercado.db');
const db = new sqlite3.Database(dbPath);

// Criar tabelas
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    quantidade INTEGER NOT NULL DEFAULT 0,
    preco REAL NOT NULL,
    ativo INTEGER NOT NULL DEFAULT 1
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS vendas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clienteId INTEGER NOT NULL,
    data TEXT NOT NULL,
    total REAL NOT NULL
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS itens_venda (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendaId INTEGER NOT NULL,
    produtoId INTEGER NOT NULL,
    quantidade INTEGER NOT NULL,
    precoUnitario REAL NOT NULL
  )`);

  // Dados iniciais
  db.get('SELECT COUNT(*) as total FROM produtos', [], (err, row) => {
    if (row.total === 0) {
      db.run("INSERT INTO produtos (nome, quantidade, preco) VALUES ('Arroz 5kg', 20, 18.90)");
      db.run("INSERT INTO produtos (nome, quantidade, preco) VALUES ('Feijão 1kg', 35, 7.50)");
      db.run("INSERT INTO produtos (nome, quantidade, preco) VALUES ('Óleo de Soja', 50, 6.99)");
    }
  });

  db.get('SELECT COUNT(*) as total FROM clientes', [], (err, row) => {
    if (row.total === 0) {
      db.run("INSERT INTO clientes (nome, email) VALUES ('João Silva', 'joao@email.com')");
    }
  });
});

// Helper para queries
function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

// ========== ROTAS ==========

// GET /api/produtos - retorna ARRAY DIRETO
app.get('/api/produtos', async (req, res) => {
  try {
    const produtos = await query('SELECT * FROM produtos WHERE ativo = 1');
    res.json(produtos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/clientes - retorna ARRAY DIRETO
app.get('/api/clientes', async (req, res) => {
  try {
    const clientes = await query('SELECT * FROM clientes');
    res.json(clientes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/vendas - retorna ARRAY DIRETO
app.get('/api/vendas', async (req, res) => {
  try {
    const vendas = await query('SELECT * FROM vendas ORDER BY id DESC');
    res.json(vendas);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/produtos
app.post('/api/produtos', async (req, res) => {
  const { nome, quantidade, preco } = req.body;
  try {
    const result = await run(
      'INSERT INTO produtos (nome, quantidade, preco, ativo) VALUES (?, ?, ?, 1)',
      [nome, quantidade, preco]
    );
    res.status(201).json({ id: result.id, nome, quantidade, preco, ativo: 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/produtos/:id
app.put('/api/produtos/:id', async (req, res) => {
  const { nome, quantidade, preco } = req.body;
  try {
    const result = await run(
      'UPDATE produtos SET nome = ?, quantidade = ?, preco = ? WHERE id = ? AND ativo = 1',
      [nome, quantidade, preco, req.params.id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json({ id: Number(req.params.id), nome, quantidade, preco, ativo: 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/produtos/:id (soft delete)
app.delete('/api/produtos/:id', async (req, res) => {
  try {
    await run('UPDATE produtos SET ativo = 0 WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/clientes
app.post('/api/clientes', async (req, res) => {
  const { nome, email } = req.body;
  try {
    const result = await run(
      'INSERT INTO clientes (nome, email) VALUES (?, ?)',
      [nome, email || null]
    );
    res.status(201).json({ id: result.id, nome, email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/clientes/:id
app.put('/api/clientes/:id', async (req, res) => {
  const { nome, email } = req.body;
  try {
    const result = await run(
      'UPDATE clientes SET nome = ?, email = ? WHERE id = ?',
      [nome, email, req.params.id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Cliente não encontrado' });
    res.json({ id: Number(req.params.id), nome, email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/clientes/:id
app.delete('/api/clientes/:id', async (req, res) => {
  try {
    await run('DELETE FROM itens_venda WHERE vendaId IN (SELECT id FROM vendas WHERE clienteId = ?)', [req.params.id]);
    await run('DELETE FROM vendas WHERE clienteId = ?', [req.params.id]);
    await run('DELETE FROM clientes WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/vendas
app.post('/api/vendas', async (req, res) => {
  const { clienteId, itens } = req.body;
  try {
    let total = 0;
    const itensProcessados = [];
    
    for (let item of itens) {
      const produtos = await query('SELECT * FROM produtos WHERE id = ? AND ativo = 1', [item.produtoId]);
      if (produtos.length === 0) {
        return res.status(400).json({ error: 'Produto não encontrado ou inativo' });
      }
      const produto = produtos[0];
      if (produto.quantidade < item.quantidade) {
        return res.status(400).json({ error: `Estoque insuficiente para ${produto.nome}` });
      }
      total += item.quantidade * produto.preco;
      itensProcessados.push({ ...item, precoUnitario: produto.preco });
    }
    
    const data = new Date().toLocaleString('pt-BR');
    const result = await run('INSERT INTO vendas (clienteId, data, total) VALUES (?, ?, ?)', [clienteId, data, total]);
    
    for (let item of itensProcessados) {
      await run(
        'INSERT INTO itens_venda (vendaId, produtoId, quantidade, precoUnitario) VALUES (?, ?, ?, ?)',
        [result.id, item.produtoId, item.quantidade, item.precoUnitario]
      );
      await run('UPDATE produtos SET quantidade = quantidade - ? WHERE id = ?', [item.quantidade, item.produtoId]);
    }
    
    res.status(201).json({ success: true, id: result.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/vendas/:id
app.delete('/api/vendas/:id', async (req, res) => {
  try {
    const vendas = await query('SELECT * FROM vendas WHERE id = ?', [req.params.id]);
    if (vendas.length === 0) return res.status(404).json({ error: 'Venda não encontrada' });
    
    const itens = await query('SELECT * FROM itens_venda WHERE vendaId = ?', [req.params.id]);
    for (let item of itens) {
      await run('UPDATE produtos SET quantidade = quantidade + ? WHERE id = ?', [item.quantidade, item.produtoId]);
    }
    await run('DELETE FROM itens_venda WHERE vendaId = ?', [req.params.id]);
    await run('DELETE FROM vendas WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Relatório geral
app.get('/api/relatorios/geral', async (req, res) => {
  try {
    const totalProdutos = (await query('SELECT COUNT(*) as total FROM produtos WHERE ativo = 1'))[0].total;
    const totalClientes = (await query('SELECT COUNT(*) as total FROM clientes'))[0].total;
    const totalVendas = (await query('SELECT COUNT(*) as total FROM vendas'))[0].total;
    const faturamento = (await query('SELECT SUM(total) as total FROM vendas'))[0].total || 0;
    const estoqueValor = (await query('SELECT SUM(quantidade * preco) as total FROM produtos WHERE ativo = 1'))[0].total || 0;
    
    res.json({ totalProdutos, totalClientes, totalVendas, faturamento, estoqueValor });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
