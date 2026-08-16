const API_BASE = window.location.origin + '/api';
let cacheProdutos = [];
let cacheClientes = [];

async function fetchJSON(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Erro ${response.status}`);
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

async function carregarProdutos() {
  cacheProdutos = await fetchJSON(`${API_BASE}/produtos`);
  return cacheProdutos;
}

async function carregarClientes() {
  cacheClientes = await fetchJSON(`${API_BASE}/clientes`);
  return cacheClientes;
}

async function carregarVendas() {
  return fetchJSON(`${API_BASE}/vendas`);
}

async function relatorioGeral() {
  const response = await fetch(`${API_BASE}/relatorios/geral`);
  return response.json();
}

// ========== NAVEGAÇÃO ==========
function trocarSecao(id) {
  document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.nav-links a').forEach(link => link.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
  document.querySelector(`[data-section="${id}"]`)?.classList.add('active');
  atualizarSecao(id);
}

document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    trocarSecao(link.dataset.section);
  });
});

// ========== PRODUTOS ==========
const listaProdutos = document.getElementById('listaProdutos');
const msgProdutosVazia = document.getElementById('msgProdutosVazia');
const formProduto = document.getElementById('formProduto');
const inputNome = document.getElementById('nomeProduto');
const inputQtd = document.getElementById('qtdProduto');
const inputPreco = document.getElementById('precoProduto');
const inputId = document.getElementById('produtoId');
const btnSalvar = document.getElementById('btnSalvarProduto');
const btnCancelar = document.getElementById('btnCancelarProduto');
const buscaInput = document.getElementById('buscaProduto');

let produtosFiltrados = [];

function renderProdutos(lista = cacheProdutos) {
  if (!listaProdutos) return;
  listaProdutos.innerHTML = '';
  const arr = Array.isArray(lista) ? lista : [];
  produtosFiltrados = arr;
  if (arr.length === 0) {
    msgProdutosVazia.style.display = 'block';
  } else {
    msgProdutosVazia.style.display = 'none';
    arr.forEach(p => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span><strong>${p.nome}</strong> (Qtd: ${p.quantidade}) - R$ ${p.preco.toFixed(2)}</span>
        <span class="acoes">
          <button class="btn-editar" data-id="${p.id}">✏️</button>
          <button class="btn-remover danger" data-id="${p.id}">🗑️</button>
        </span>
      `;
      listaProdutos.appendChild(li);
    });
  }
}

buscaInput?.addEventListener('input', () => {
  const termo = buscaInput.value.trim().toLowerCase();
  const filtrados = termo === '' ? cacheProdutos : cacheProdutos.filter(p => p.nome.toLowerCase().includes(termo));
  renderProdutos(filtrados);
});

listaProdutos?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = parseInt(btn.dataset.id);
  if (btn.classList.contains('btn-remover')) {
    if (confirm('Remover este produto?')) {
      await fetch(`${API_BASE}/produtos/${id}`, { method: 'DELETE' });
      await carregarProdutos();
      renderProdutos();
    }
  } else if (btn.classList.contains('btn-editar')) {
    const produto = cacheProdutos.find(p => p.id === id);
    if (produto) {
      inputId.value = produto.id;
      inputNome.value = produto.nome;
      inputQtd.value = produto.quantidade;
      inputPreco.value = produto.preco;
      btnSalvar.textContent = 'Atualizar';
      btnCancelar.style.display = 'inline-block';
    }
  }
});

btnCancelar?.addEventListener('click', () => {
  formProduto.reset();
  inputId.value = '';
  btnSalvar.textContent = 'Adicionar';
  btnCancelar.style.display = 'none';
});

formProduto?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = inputNome.value.trim();
  const quantidade = parseInt(inputQtd.value);
  const preco = parseFloat(inputPreco.value);
  if (!nome || quantidade < 0 || preco <= 0) return alert('Preencha corretamente');
  
  const id = inputId.value ? parseInt(inputId.value) : null;
  const body = { nome, quantidade, preco };
  
  if (id) {
    await fetch(`${API_BASE}/produtos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  } else {
    await fetch(`${API_BASE}/produtos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }
  
  formProduto.reset();
  inputId.value = '';
  btnSalvar.textContent = 'Adicionar';
  btnCancelar.style.display = 'none';
  await carregarProdutos();
  renderProdutos();
  atualizarSelectsProduto();
});

// Exportação
document.getElementById('exportProdutosJSON')?.addEventListener('click', () => {
  const lista = produtosFiltrados.length ? produtosFiltrados : cacheProdutos;
  const data = JSON.stringify(lista, null, 2);
  downloadFile('produtos.json', data, 'application/json');
});

document.getElementById('exportProdutosCSV')?.addEventListener('click', () => {
  const lista = produtosFiltrados.length ? produtosFiltrados : cacheProdutos;
  let csv = 'ID,Nome,Quantidade,Preço\n';
  lista.forEach(p => {
    csv += `${p.id},"${p.nome}",${p.quantidade},${p.preco.toFixed(2)}\n`;
  });
  downloadFile('produtos.csv', csv, 'text/csv');
});

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ========== CLIENTES ==========
const listaClientes = document.getElementById('listaClientes');
const msgClientesVazia = document.getElementById('msgClientesVazia');
const formCliente = document.getElementById('formCliente');
const inputNomeCliente = document.getElementById('nomeCliente');
const inputEmailCliente = document.getElementById('emailCliente');
const clienteIdInput = document.getElementById('clienteId');
const btnSalvarCliente = document.getElementById('btnSalvarCliente');
const btnCancelarCliente = document.getElementById('btnCancelarCliente');

function renderClientes() {
  if (!listaClientes) return;
  listaClientes.innerHTML = '';
  const arr = Array.isArray(cacheClientes) ? cacheClientes : [];
  if (arr.length === 0) {
    msgClientesVazia.style.display = 'block';
  } else {
    msgClientesVazia.style.display = 'none';
    arr.forEach(c => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span>${c.nome} (${c.email || 'sem e-mail'})</span>
        <span class="acoes">
          <button class="btn-editar-cliente" data-id="${c.id}">✏️</button>
          <button class="btn-remover-cliente danger" data-id="${c.id}">🗑️</button>
        </span>
      `;
      listaClientes.appendChild(li);
    });
  }
}

listaClientes?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = parseInt(btn.dataset.id);
  if (btn.classList.contains('btn-remover-cliente')) {
    if (confirm('Remover este cliente e suas vendas?')) {
      await fetch(`${API_BASE}/clientes/${id}`, { method: 'DELETE' });
      await carregarClientes();
      renderClientes();
      atualizarSelectClientes();
    }
  } else if (btn.classList.contains('btn-editar-cliente')) {
    const cliente = cacheClientes.find(c => c.id === id);
    if (cliente) {
      clienteIdInput.value = cliente.id;
      inputNomeCliente.value = cliente.nome;
      inputEmailCliente.value = cliente.email || '';
      btnSalvarCliente.textContent = 'Atualizar';
      btnCancelarCliente.style.display = 'inline-block';
    }
  }
});

btnCancelarCliente?.addEventListener('click', () => {
  formCliente.reset();
  clienteIdInput.value = '';
  btnSalvarCliente.textContent = 'Adicionar';
  btnCancelarCliente.style.display = 'none';
});

formCliente?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = inputNomeCliente.value.trim();
  const email = inputEmailCliente.value.trim();
  if (!nome) return alert('Nome obrigatório');
  
  const id = clienteIdInput.value ? parseInt(clienteIdInput.value) : null;
  const body = { nome, email };
  
  if (id) {
    await fetch(`${API_BASE}/clientes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  } else {
    await fetch(`${API_BASE}/clientes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }
  
  formCliente.reset();
  clienteIdInput.value = '';
  btnSalvarCliente.textContent = 'Adicionar';
  btnCancelarCliente.style.display = 'none';
  await carregarClientes();
  renderClientes();
  atualizarSelectClientes();
});

// ========== VENDAS ==========
const listaVendas = document.getElementById('listaVendas');
const msgVendasVazia = document.getElementById('msgVendasVazia');
const formVenda = document.getElementById('formVenda');
const selectClienteVenda = document.getElementById('clienteVenda');
const itensVendaDiv = document.getElementById('itensVenda');
const btnAddItemVenda = document.getElementById('btnAddItemVenda');

function atualizarSelectClientes() {
  if (!selectClienteVenda) return;
  selectClienteVenda.innerHTML = '<option value="">Selecione...</option>';
  cacheClientes.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.nome;
    selectClienteVenda.appendChild(opt);
  });
}

function atualizarSelectsProduto() {
  document.querySelectorAll('.produtoVenda').forEach(select => {
    const valorAtual = select.value;
    select.innerHTML = '<option value="">Produto</option>';
    cacheProdutos.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.nome} (R$ ${p.preco.toFixed(2)})`;
      select.appendChild(opt);
    });
    if (valorAtual) select.value = valorAtual;
  });
}

function adicionarLinhaItemVenda() {
  if (!itensVendaDiv) return;
  const div = document.createElement('div');
  div.className = 'item-venda';
  div.innerHTML = `
    <select class="produtoVenda" required>
      <option value="">Produto</option>
    </select>
    <input type="number" class="qtdVenda" min="1" value="1" required>
    <button type="button" class="btn-remover-item secondary">X</button>
  `;
  itensVendaDiv.appendChild(div);
  atualizarSelectsProduto();
}

itensVendaDiv?.addEventListener('click', (e) => {
  if (e.target.classList.contains('btn-remover-item')) {
    const itens = itensVendaDiv.querySelectorAll('.item-venda');
    if (itens.length > 1) {
      e.target.closest('.item-venda').remove();
    } else {
      alert('É necessário pelo menos um item.');
    }
  }
});

btnAddItemVenda?.addEventListener('click', adicionarLinhaItemVenda);

async function renderVendas() {
  if (!listaVendas) return;
  const vendas = await carregarVendas();
  listaVendas.innerHTML = '';
  const arr = Array.isArray(vendas) ? vendas : [];
  if (arr.length === 0) {
    msgVendasVazia.style.display = 'block';
  } else {
    msgVendasVazia.style.display = 'none';
    arr.forEach(v => {
      const cliente = cacheClientes.find(c => c.id === v.clienteId);
      const nomeCliente = cliente ? cliente.nome : 'Cliente Removido';
      const li = document.createElement('li');
      li.innerHTML = `
        <span>Venda #${v.id} - ${v.data} | Cliente: ${nomeCliente} | Total: R$ ${v.total.toFixed(2)}</span>
        <button class="btn-remover-venda danger" data-id="${v.id}">🗑️</button>
      `;
      listaVendas.appendChild(li);
    });
  }
}

listaVendas?.addEventListener('click', async (e) => {
  const btn = e.target.closest('.btn-remover-venda');
  if (btn) {
    if (confirm('Remover esta venda? Estoque será restaurado.')) {
      await fetch(`${API_BASE}/vendas/${btn.dataset.id}`, { method: 'DELETE' });
      await carregarProdutos();
      renderProdutos();
      renderVendas();
    }
  }
});

formVenda?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const clienteId = parseInt(selectClienteVenda.value);
  if (!clienteId) return alert('Selecione um cliente');
  
  const itens = [];
  const linhas = itensVendaDiv.querySelectorAll('.item-venda');
  for (let linha of linhas) {
    const selectProd = linha.querySelector('.produtoVenda');
    const inputQtd = linha.querySelector('.qtdVenda');
    const produtoId = parseInt(selectProd.value);
    const quantidade = parseInt(inputQtd.value);
    if (produtoId && quantidade > 0) {
      itens.push({ produtoId, quantidade });
    }
  }
  
  if (itens.length === 0) return alert('Adicione pelo menos um item');
  
  const response = await fetch(`${API_BASE}/vendas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clienteId, itens })
  });
  
  if (!response.ok) {
    const err = await response.json();
    return alert(err.error || 'Erro ao registrar venda');
  }
  
  formVenda.reset();
  itensVendaDiv.innerHTML = '';
  adicionarLinhaItemVenda();
  await carregarProdutos();
  renderProdutos();
  await renderVendas();
});

// ========== RELATÓRIOS ==========
const btnRelatorioGeral = document.getElementById('btnRelatorioGeral');
const outputRelatorio = document.getElementById('outputRelatorio');
const selectClienteRelatorio = document.getElementById('selectClienteRelatorio');
const btnRelatorioCliente = document.getElementById('btnRelatorioCliente');
const outputRelatorioCliente = document.getElementById('outputRelatorioCliente');

async function atualizarSelectRelatorioClientes() {
  if (!selectClienteRelatorio) return;
  selectClienteRelatorio.innerHTML = '<option value="">Selecione...</option>';
  cacheClientes.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.nome;
    selectClienteRelatorio.appendChild(opt);
  });
}

btnRelatorioGeral?.addEventListener('click', async () => {
  outputRelatorio.innerHTML = '⏳ Gerando relatório...';
  try {
    const dados = await relatorioGeral();
    outputRelatorio.innerHTML = `
      <p><strong>Relatório Geral:</strong></p>
      <p>Produtos: ${dados.totalProdutos}</p>
      <p>Estoque valor: R$ ${dados.estoqueValor.toFixed(2)}</p>
      <p>Vendas: ${dados.totalVendas}</p>
      <p>Faturamento: R$ ${dados.faturamento.toFixed(2)}</p>
      <p>Clientes: ${dados.totalClientes}</p>
    `;
  } catch (err) {
    outputRelatorio.innerHTML = 'Erro ao gerar relatório.';
  }
});

btnRelatorioCliente?.addEventListener('click', async () => {
  const clienteId = parseInt(selectClienteRelatorio.value);
  if (!clienteId) return alert('Selecione um cliente');
  const vendas = await carregarVendas();
  const vendasCliente = vendas.filter(v => v.clienteId === clienteId);
  const totalGasto = vendasCliente.reduce((acc, v) => acc + v.total, 0);
  const cliente = cacheClientes.find(c => c.id === clienteId);
  outputRelatorioCliente.innerHTML = `
    <p><strong>${cliente ? cliente.nome : 'Cliente'}</strong></p>
    <p>Compras: ${vendasCliente.length}</p>
    <p>Total gasto: R$ ${totalGasto.toFixed(2)}</p>
  `;
});

// ========== ATUALIZAÇÕES ==========
async function atualizarSecao(secao) {
  if (secao === 'produtos') {
    await carregarProdutos();
    renderProdutos();
  } else if (secao === 'vendas') {
    await Promise.all([carregarProdutos(), carregarClientes()]);
    await renderVendas();
    atualizarSelectClientes();
    if (itensVendaDiv.children.length === 0) adicionarLinhaItemVenda();
    atualizarSelectsProduto();
  } else if (secao === 'clientes') {
    await carregarClientes();
    renderClientes();
  } else if (secao === 'relatorios') {
    await carregarClientes();
    atualizarSelectRelatorioClientes();
  }
}

// ========== INICIALIZAÇÃO ==========
window.addEventListener('DOMContentLoaded', async () => {
  try {
    await Promise.all([carregarProdutos(), carregarClientes()]);
  } catch (err) {
    console.error('Erro ao conectar:', err);
    return;
  }
  trocarSecao('produtos');
  if (itensVendaDiv.children.length === 0) adicionarLinhaItemVenda();
  atualizarSelectsProduto();
  atualizarSelectClientes();
});
