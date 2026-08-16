const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'supermercado.db');
const db = new sqlite3.Database(dbPath);

// Cria as tabelas se não existirem
db.exec(`
  CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    quantidade INTEGER NOT NULL DEFAULT 0,
    preco REAL NOT NULL,
    ativo INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT
  );

  CREATE TABLE IF NOT EXISTS vendas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clienteId INTEGER NOT NULL,
    data TEXT NOT NULL,
    total REAL NOT NULL,
    FOREIGN KEY (clienteId) REFERENCES clientes(id)
  );

  CREATE TABLE IF NOT EXISTS itens_venda (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendaId INTEGER NOT NULL,
    produtoId INTEGER NOT NULL,
    quantidade INTEGER NOT NULL,
    precoUnitario REAL NOT NULL,
    FOREIGN KEY (vendaId) REFERENCES vendas(id),
    FOREIGN KEY (produtoId) REFERENCES produtos(id)
  );
`);

// Verifica se a coluna 'ativo' existe (para bancos criados antes da atualização)
const colunas = db.prepare("PRAGMA table_info(produtos)").all();
const temColunaAtivo = colunas.some(col => col.name === 'ativo');
if (!temColunaAtivo) {
  db.exec("ALTER TABLE produtos ADD COLUMN ativo INTEGER NOT NULL DEFAULT 1");
}

// Insere dados iniciais se as tabelas estiverem vazias
const countProdutos = db.prepare('SELECT COUNT(*) AS total FROM produtos').get().total;
if (countProdutos === 0) {
  const insertProduto = db.prepare('INSERT INTO produtos (nome, quantidade, preco) VALUES (?, ?, ?)');
  insertProduto.run('Arroz 5kg', 20, 18.90);
  insertProduto.run('Feijão 1kg', 35, 7.50);
  insertProduto.run('Óleo de Soja', 50, 6.99);
}

const countClientes = db.prepare('SELECT COUNT(*) AS total FROM clientes').get().total;
if (countClientes === 0) {
  const insertCliente = db.prepare('INSERT INTO clientes (nome, email) VALUES (?, ?)');
  insertCliente.run('João Silva', 'joao@email.com');
}

module.exports = db;
