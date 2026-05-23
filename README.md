# 🛒 Supermercado FullStack

Sistema completo de gerenciamento de supermercado, desenvolvido com **Node.js**, **Express**, **SQLite** e **JavaScript puro (Vanilla JS)** no frontend. O projeto abrange cadastro de produtos, clientes, registro de vendas, controle de estoque, relatórios e exportação de dados, aplicando conceitos avançados de JavaScript como assincronia, memoização, Web Workers, delegação de eventos e muito mais.

![Status](https://img.shields.io/badge/status-ativo-brightgreen)
![Licença](https://img.shields.io/badge/licença-MIT-blue)
![Versão](https://img.shields.io/badge/versão-1.0.0-orange)

---

## 📋 Funcionalidades

- **📦 Gestão de Produtos**
  - Adicionar, editar, excluir e buscar produtos.
  - Visualização dinâmica da lista com busca em tempo real.
  - Exportação dos dados em **JSON** e **CSV**.
- **💰 Registro de Vendas**
  - Registrar vendas associando cliente e um ou mais produtos.
  - Validação de estoque em tempo real.
  - Histórico de vendas com opção de exclusão (restaura estoque).
- **👥 Cadastro de Clientes**
  - Adicionar, editar e excluir clientes.
  - Visualização do total gasto por cliente no relatório.
- **📊 Relatórios**
  - Relatório geral com totais de produtos, estoque, faturamento e clientes.
  - Relatório individual por cliente, com total de compras e valor gasto.
- **⚡ Performance e Técnicas Avançadas**
  - **Memoização** para cálculos repetitivos.
  - **Assincronia** com `async/await` e Promises simulando APIs.
  - **Web Worker** (opcional) para processamento pesado.
  - **Delegação de eventos** para manipulação eficiente da UI.
  - **Persistência de dados** via API REST + SQLite.
- **🎨 Interface Moderna**
  - Navegação por abas (SPA-like).
  - Layout responsivo com CSS Grid e Flexbox.
  - Acessibilidade (ARIA labels, roles, navegação por teclado).

---

## 🚀 Tecnologias Utilizadas

| Camada       | Tecnologia                                      |
|--------------|-------------------------------------------------|
| **Backend**  | Node.js, Express, better-sqlite3                |
| **Frontend** | HTML5, CSS3, JavaScript (Vanilla)               |
| **Banco de dados** | SQLite (arquivo local)                     |
| **Extras**   | Web Workers, Memoização, localStorage (fallback)|

---

## 📁 Estrutura de Diretórios
Supermercado FullStack/
├── index.html # Página principal com estrutura das abas
├── style.css # Estilos modernos e responsivos
├── app.js # Lógica do frontend (UI, API, Workers)
├── worker.js # Web Worker para cálculos pesados (opcional)
├── backend/
│ ├── package.json # Configuração do npm
│ ├── server.js # Servidor Express + API REST
│ ├── database.js # Conexão e inicialização do SQLite
│ └── supermercado.db # Banco de dados (gerado automaticamente)
└── .gitignore

text

---

## 🔧 Como Executar Localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) (v14 ou superior)
- [Git](https://git-scm.com/) (opcional)

### Passos

1. **Clone o repositório**
   ```bash
   git clone https://github.com/gersonmachado72/Supermercado-FullStack.git
   cd Supermercado-FullStack
Instale as dependências do backend

bash
cd backend
npm install
cd ..
Inicie o servidor

bash
cd backend
npm start
O servidor será iniciado em http://localhost:3000.

Acesse a aplicação
Abra o navegador e vá para http://localhost:3000.

🧠 Conceitos Demonstrados
Conceito	Aplicação no projeto
Hoisting & Escopo	Estrutura de escopo dos scripts e closures
Protótipos / POO	Uso de objetos e funções construtoras implícitas
Delegação de Eventos	Listeners únicos em listas para ações de editar/excluir
Assincronia	async/await para chamadas à API simulada
Memoização	Cache de cálculos com Map para evitar reprocessamento
Web Workers	Cálculo de relatório pesado em thread separada (opcional)
Worker Threads	Exemplo separado com worker_threads do Node.js
Persistência	De localStorage para API REST com SQLite
📊 API Endpoints
Método	Rota	Descrição
GET	/api/produtos	Listar todos os produtos
POST	/api/produtos	Criar um novo produto
PUT	/api/produtos/:id	Atualizar um produto
DELETE	/api/produtos/:id	Excluir um produto
GET	/api/clientes	Listar clientes
POST	/api/clientes	Criar cliente
PUT	/api/clientes/:id	Atualizar cliente
DELETE	/api/clientes/:id	Excluir cliente e suas vendas
GET	/api/vendas	Listar vendas com itens
POST	/api/vendas	Registrar nova venda (atualiza estoque)
DELETE	/api/vendas/:id	Excluir venda e restaurar estoque
GET	/api/relatorios/geral	Relatório geral (totais)
📦 Exportação de Dados
Na aba Produtos, estão disponíveis dois botões:

JSON: baixa um arquivo produtos.json com a lista.

CSV: baixa um arquivo produtos.csv compatível com Excel/Google Sheets.

Os dados exportados respeitam o filtro de busca ativo no momento.

🤝 Contribuição
Contribuições são bem-vindas! Sinta-se à vontade para abrir issues, sugerir melhorias ou enviar pull requests.

📝 Licença
Este projeto está sob a licença MIT. Veja o arquivo LICENSE para mais detalhes.

Desenvolvido com 💚 para fins educacionais e demonstração de conceitos avançados de JavaScript.
