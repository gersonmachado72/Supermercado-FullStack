self.onmessage = function(e) {
    const { tipo, dados } = e.data;
    // Simula processamento pesado
    if (tipo === 'geral') {
        // Cálculo do valor do estoque (sem usar função externa, replicado)
        let totalEstoque = 0;
        for (let p of dados.produtos) {
            totalEstoque += p.quantidade * p.preco;
            // Gargalo artificial para demonstrar não-bloqueio da UI
            for (let i = 0; i < 50000; i++) {}
        }

        let totalVendas = 0;
        for (let v of dados.vendas) {
            totalVendas += v.total;
            for (let i = 0; i < 50000; i++) {}
        }

        const resultado = {
            totalProdutos: dados.produtos.length,
            totalEstoque,
            totalVendas,
            totalClientes: dados.clientes.length
        };

        // Pequeno delay para simular tempo de processamento
        setTimeout(() => {
            self.postMessage(resultado);
        }, 1500);
    } else {
        self.postMessage({ erro: 'Tipo de relatório não suportado' });
    }
};
