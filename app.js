// ========== CONFIGURAÇÃO DA API ==========
// Detecta automaticamente se está em produção (Render) ou local
const API_BASE = window.location.origin + '/api';

// Cache local para operações rápidas
let cacheProdutos = [];
let cacheClientes = [];

// ========== FUNÇÕES DE API ==========
async function fetchJSON(url, options = {}) {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error(`Erro ${response.status}`);
    return response.json();
}

// Produtos
async function carregarProdutos() {
    cacheProdutos = await fetchJSON(`${API_BASE}/produtos`);
    return cacheProdutos;
}

// Clientes
async function carregarClientes() {
    cacheClientes = await fetchJSON(`${API_BASE}/clientes`);
    return cacheClientes;
}

// Vendas
async function carregarVendas() {
    return fetchJSON(`${API_BASE}/vendas`);
}

// Relatório geral
async function relatorioGeral() {
    return fetchJSON(`${API_BASE}/relatorios/geral`);
}

// ========== UI E NAVEGAÇÃO ==========
function trocarSecao(id) {
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.nav-links a').forEach(link => link.classList.remove('active'));
    const secao = document.getElementById(id);
    if (secao) secao.classList.add('active');
    const link = document.querySelector(`[data-section="${id}"]`);
    if (link) link.classList.add('active');
    atualizarSecao(id);
}

document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        trocarSecao(link.dataset.section);
    });
});

// ========== SEÇÃO PRODUTOS ==========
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

function renderProdutos(lista = null) {
    if (!listaProdutos) return;
    const exibir = lista || cacheProdutos;
    produtosFiltrados = exibir;
    listaProdutos.innerHTML = '';
    if (exibir.length === 0) {
        if (msgProdutosVazia) msgProdutosVazia.style.display = 'block';
    } else {
        if (msgProdutosVazia) msgProdutosVazia.style.display = 'none';
        exibir.forEach(p => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span>
                    <strong>${p.nome}</strong> (Qtd: ${p.quantidade}) - R$ ${p.preco.toFixed(2)}
                </span>
                <span class="acoes">
                    <button class="btn-editar" data-id="${p.id}">✏️</button>
                    <button class="btn-remover danger" data-id="${p.id}">🗑️</button>
                </span>
            `;
            listaProdutos.appendChild(li);
        });
    }
}

// ========== BUSCA/FILTRO (CORRIGIDO) ==========
if (buscaInput) {
    buscaInput.addEventListener('input', () => {
        const termo = buscaInput.value.trim().toLowerCase();
        if (termo === '') {
            renderProdutos(cacheProdutos);
        } else {
            const filtrados = cacheProdutos.filter(p => 
                p.nome.toLowerCase().includes(termo)
            );
            renderProdutos(filtrados);
        }
    });
    
    // Também buscar ao pressionar Enter (caso o input não dispare 'input')
    buscaInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
            const termo = buscaInput.value.trim().toLowerCase();
            const filtrados = termo === '' 
                ? cacheProdutos 
                : cacheProdutos.filter(p => p.nome.toLowerCase().includes(termo));
            renderProdutos(filtrados);
        }
    });
}

// Delegação de eventos para produtos
if (listaProdutos) {
    listaProdutos.addEventListener('click', async (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const id = parseInt(btn.dataset.id);
        if (btn.classList.contains('btn-remover')) {
            if (confirm('Remover este produto?')) {
                try {
                    await fetch(`${API_BASE}/produtos/${id}`, { method: 'DELETE' });
                    await carregarProdutos();
                    renderProdutos();
                } catch (err) {
                    console.error('Erro ao excluir:', err);
                    alert('Não foi possível excluir o produto.');
                }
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
}

if (btnCancelar) {
    btnCancelar.addEventListener('click', () => {
        formProduto.reset();
        inputId.value = '';
        btnSalvar.textContent = 'Adicionar';
        btnCancelar.style.display = 'none';
    });
}

if (formProduto) {
    formProduto.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nome = inputNome.value.trim();
        const quantidade = parseInt(inputQtd.value);
        const preco = parseFloat(inputPreco.value);
        if (!nome || isNaN(quantidade) || quantidade < 0 || isNaN(preco) || preco <= 0) {
            alert('Preencha os campos corretamente.');
            return;
        }
        const id = inputId.value ? parseInt(inputId.value) : null;
        const body = { nome, quantidade, preco };
        try {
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
        } catch (err) {
            console.error('Erro ao salvar produto:', err);
            alert('Erro ao salvar produto.');
        }
    });
}

// Exportação
document.getElementById('exportProdutosJSON')?.addEventListener('click', () => {
    const data = JSON.stringify(produtosFiltrados.length ? produtosFiltrados : cacheProdutos, null, 2);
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

// ========== SEÇÃO CLIENTES ==========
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
    if (cacheClientes.length === 0) {
        if (msgClientesVazia) msgClientesVazia.style.display = 'block';
    } else {
        if (msgClientesVazia) msgClientesVazia.style.display = 'none';
        cacheClientes.forEach(c => {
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

if (listaClientes) {
    listaClientes.addEventListener('click', async (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const id = parseInt(btn.dataset.id);
        if (btn.classList.contains('btn-remover-cliente')) {
            if (confirm('Remover este cliente e todas as suas vendas?')) {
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
}

if (btnCancelarCliente) {
    btnCancelarCliente.addEventListener('click', () => {
        formCliente.reset();
        clienteIdInput.value = '';
        btnSalvarCliente.textContent = 'Adicionar';
        btnCancelarCliente.style.display = 'none';
    });
}

if (formCliente) {
    formCliente.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nome = inputNomeCliente.value.trim();
        const email = inputEmailCliente.value.trim();
        if (!nome) return alert('Nome obrigatório');
        const body = { nome, email };
        const id = clienteIdInput.value ? parseInt(clienteIdInput.value) : null;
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
}

// ========== SEÇÃO VENDAS ==========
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

if (itensVendaDiv) {
    itensVendaDiv.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-remover-item')) {
            const itens = itensVendaDiv.querySelectorAll('.item-venda');
            if (itens.length > 1) {
                e.target.closest('.item-venda').remove();
            } else {
                alert('É necessário pelo menos um item na venda.');
            }
        }
    });
}

if (btnAddItemVenda) btnAddItemVenda.addEventListener('click', adicionarLinhaItemVenda);

async function renderVendas() {
    if (!listaVendas) return;
    const vendas = await carregarVendas();
    listaVendas.innerHTML = '';
    if (vendas.length === 0) {
        if (msgVendasVazia) msgVendasVazia.style.display = 'block';
    } else {
        if (msgVendasVazia) msgVendasVazia.style.display = 'none';
        vendas.forEach(v => {
            const cliente = cacheClientes.find(c => c.id === v.clienteId);
            const nomeCliente = cliente ? cliente.nome : 'Cliente Removido';
            const li = document.createElement('li');
            li.innerHTML = `
                <span>Venda #${v.id} - ${v.data} | Cliente: ${nomeCliente} | Total: R$ ${v.total.toFixed(2)}</span>
                <span class="acoes">
                    <button class="btn-remover-venda danger" data-id="${v.id}">🗑️</button>
                </span>
            `;
            listaVendas.appendChild(li);
        });
    }
}

if (listaVendas) {
    listaVendas.addEventListener('click', async (e) => {
        const btn = e.target.closest('.btn-remover-venda');
        if (btn) {
            const id = parseInt(btn.dataset.id);
            if (confirm('Remover esta venda? O estoque será restaurado.')) {
                await fetch(`${API_BASE}/vendas/${id}`, { method: 'DELETE' });
                await carregarProdutos();
                renderProdutos();
                renderVendas();
            }
        }
    });
}

if (formVenda) {
    formVenda.addEventListener('submit', async (e) => {
        e.preventDefault();
        const clienteId = parseInt(selectClienteVenda.value);
        if (!clienteId) return alert('Selecione um cliente.');

        const itens = [];
        const linhas = itensVendaDiv.querySelectorAll('.item-venda');
        for (let linha of linhas) {
            const selectProd = linha.querySelector('.produtoVenda');
            const inputQtd = linha.querySelector('.qtdVenda');
            if (!selectProd || !inputQtd) continue;
            const produtoId = parseInt(selectProd.value);
            const quantidade = parseInt(inputQtd.value);
            if (!produtoId || isNaN(quantidade) || quantidade <= 0) {
                return alert('Preencha todos os campos de item.');
            }
            itens.push({ produtoId, quantidade });
        }
        try {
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
        } catch (err) {
            console.error(err);
            alert('Erro na comunicação com o servidor');
        }
    });
}

// ========== SEÇÃO RELATÓRIOS ==========
const btnRelatorioGeral = document.getElementById('btnRelatorioGeral');
const outputRelatorio = document.getElementById('outputRelatorio');
const selectClienteRelatorio = document.getElementById('selectClienteRelatorio');
const btnRelatorioCliente = document.getElementById('btnRelatorioCliente');
const outputRelatorioCliente = document.getElementById('outputRelatorioCliente');

async function atualizarSelectRelatorioClientes() {
    if (!selectClienteRelatorio) return;
    selectClienteRelatorio.innerHTML = '<option value="">Selecione...</option>';
    const clientes = await carregarClientes();
    clientes.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.nome;
        selectClienteRelatorio.appendChild(opt);
    });
}

if (btnRelatorioGeral) {
    btnRelatorioGeral.addEventListener('click', async () => {
        if (!outputRelatorio) return;
        outputRelatorio.innerHTML = '⏳ Gerando relatório...';
        try {
            const dados = await relatorioGeral();
            outputRelatorio.innerHTML = `
                <p><strong>Relatório Geral:</strong></p>
                <p>Produtos cadastrados: ${dados.totalProdutos}</p>
                <p>Valor total em estoque: R$ ${dados.estoqueValor.toFixed(2)}</p>
                <p>Vendas realizadas: ${dados.totalVendas}</p>
                <p>Faturamento total: R$ ${dados.faturamento.toFixed(2)}</p>
                <p>Clientes cadastrados: ${dados.totalClientes}</p>
            `;
        } catch (err) {
            outputRelatorio.innerHTML = 'Erro ao gerar relatório.';
        }
    });
}

if (btnRelatorioCliente) {
    btnRelatorioCliente.addEventListener('click', async () => {
        if (!selectClienteRelatorio || !outputRelatorioCliente) return;
        const clienteId = parseInt(selectClienteRelatorio.value);
        if (!clienteId) return alert('Selecione um cliente');
        const vendas = await carregarVendas();
        const vendasCliente = vendas.filter(v => v.clienteId === clienteId);
        const totalGasto = vendasCliente.reduce((acc, v) => acc + v.total, 0);
        const cliente = cacheClientes.find(c => c.id === clienteId);
        outputRelatorioCliente.innerHTML = `
            <p><strong>Relatório do Cliente:</strong> ${cliente ? cliente.nome : 'Desconhecido'}</p>
            <p>Total de compras: ${vendasCliente.length}</p>
            <p>Valor total gasto: R$ ${totalGasto.toFixed(2)}</p>
        `;
    });
}

// ========== ATUALIZAÇÕES GERAIS ==========
async function atualizarSecao(secao) {
    if (secao === 'produtos') {
        await carregarProdutos();
        renderProdutos();
    } else if (secao === 'vendas') {
        await Promise.all([carregarProdutos(), carregarClientes()]);
        await renderVendas();
        atualizarSelectClientes();
        if (itensVendaDiv && itensVendaDiv.querySelectorAll('.item-venda').length === 0) adicionarLinhaItemVenda();
        atualizarSelectsProduto();
    } else if (secao === 'clientes') {
        await carregarClientes();
        renderClientes();
    } else if (secao === 'relatorios') {
        await atualizarSelectRelatorioClientes();
    }
}

// ========== INICIALIZAÇÃO ==========
window.addEventListener('DOMContentLoaded', async () => {
    try {
        await Promise.all([carregarProdutos(), carregarClientes()]);
    } catch (err) {
        console.error('Falha ao conectar com o backend. Certifique-se de que o servidor está rodando em http://localhost:3000');
        return;
    }
    if (!document.getElementById('produtos')) return;
    trocarSecao('produtos');
    if (itensVendaDiv && itensVendaDiv.children.length === 0) adicionarLinhaItemVenda();
    atualizarSelectsProduto();
    atualizarSelectClientes();
});
