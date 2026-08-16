const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'supermercado.db');
const db = new sqlite3.Database(dbPath);

// Serializa para garantir ordem de execução
db.serialize(() => {
  // Cria as tabelas se não existirem (com coluna ativo)
  db.run(`
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      quantidade INTEGER NOT NULL DEFAULT 0,
      preco REAL NOT NULL,
      ativo INTEGER NOT NULL DEFAULT 1
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS vendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clienteId INTEGER NOT NULL,
      data TEXT NOT NULL,
      total REAL NOT NULL,
      FOREIGN KEY (clienteId) REFERENCES clientes(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS itens_venda (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vendaId INTEGER NOT NULL,
      produtoId INTEGER NOT NULL,
      quantidade INTEGER NOT NULL,
      precoUnitario REAL NOT NULL,
      FOREIGN KEY (vendaId) REFERENCES vendas(id),
      FOREIGN KEY (produtoId) REFERENCES produtos(id)
    )
  `);

  // Insere dados iniciais se tabelas vazias
  db.get('SELECT COUNT(*) AS total FROM produtos', [], (err, row) => {
    if (!err && row.total === 0) {
      db.run('INSERT INTO produtos (nome, quantidade, preco) VALUES (?, ?, ?)', ['Arroz 5kg', 20, 18.90]);
      db.run('INSERT INTO produtos (nome, quantidade, preco) VALUES (?, ?, ?)', ['Feijão 1kg', 35, 7.50]);
      db.run('INSERT INTO produtos (nome, quantidade, preco) VALUES (?, ?, ?)', ['Óleo de Soja', 50, 6.99]);
    }
  });

  db.get('SELECT COUNT(*) AS total FROM clientes', [], (err, row) => {
    if (!err && row.total === 0) {
      db.run('INSERT INTO clientes (nome, email) VALUES (?, ?)', ['João Silva', 'joao@email.com']);
    }
  });
});

module.exports = db;
