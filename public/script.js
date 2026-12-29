
const produtos = [];
const vendas = [];

const paginas = document.querySelectorAll('.page');
const botoesMenu = document.querySelectorAll('.nav-item');

const modalProduto = document.getElementById('modal-produto');
const modalVenda = document.getElementById('modal-venda');

let graficoFaturamento = null;
let graficoEstoque = null;

// FORMATAÇÃO
function formatarMoeda(valor) {
    return valor.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function escaparHTML(texto) {
    return texto.replace(/[&<>"']/g, caractere => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[caractere]);
}

// NAVEGAÇÃO
function abrirPagina(nome) {
    paginas.forEach(pagina => {
        pagina.classList.toggle('ativa', pagina.id === nome);
    });

    botoesMenu.forEach(botao => {
        botao.classList.toggle('ativo', botao.dataset.page === nome);
    });
}

botoesMenu.forEach(botao => {
    botao.addEventListener('click', () => abrirPagina(botao.dataset.page));
});

document.querySelectorAll('[data-go]').forEach(botao => {
    botao.addEventListener('click', () => {
        abrirPagina(botao.dataset.go);

        if (botao.classList.contains('quick-action') && botao.dataset.go === 'produtos') {
            modalProduto.classList.add('aberto');
            document.getElementById('nome-cadastro').focus();
        }
    });
});

// DATA
document.getElementById('data-atual').textContent =
    new Date().toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });

// MODAIS
document.getElementById('abrir-produto').addEventListener('click', () => {
    modalProduto.classList.add('aberto');
});

document.getElementById('abrir-venda').addEventListener('click', abrirModalVenda);
document.getElementById('abrir-venda-2').addEventListener('click', abrirModalVenda);

function abrirModalVenda() {
    atualizarSelecaoProdutos();
    modalVenda.classList.add('aberto');
}

document.querySelectorAll('[data-close]').forEach(botao => {
    botao.addEventListener('click', () => {
        document.getElementById(botao.dataset.close).classList.remove('aberto');
    });
});

document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', evento => {
        if (evento.target === modal) modal.classList.remove('aberto');
    });
});

// CARREGAR PRODUTOS
async function carregarProdutos() {
    try {
        const resposta = await fetch('/produtos');
        const dados = await resposta.json();

        if (!resposta.ok || !Array.isArray(dados)) {
            throw new Error('Não foi possível carregar os produtos.');
        }

        produtos.splice(0, produtos.length, ...dados);
        atualizarSistema();

    } catch (erro) {
        console.error('Erro ao carregar produtos:', erro);
        alert('Não foi possível carregar o estoque.');
    }
}

// CADASTRAR PRODUTO
document.getElementById('form-produto').addEventListener('submit', async evento => {
    evento.preventDefault();

    const nome = document.getElementById('nome-cadastro').value.trim();
    const preco = Number(document.getElementById('preco-cadastro').value);
    const estoque = Number(document.getElementById('estoque-cadastro').value);

    if (!nome || !Number.isFinite(preco) || preco <= 0 ||
        !Number.isInteger(estoque) || estoque < 0) {
        alert('Confira os dados do produto.');
        return;
    }

    try {
        const resposta = await fetch('/produtos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, preco, estoque })
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            alert(resultado.erro || 'Erro ao cadastrar produto.');
            return;
        }

        produtos.push(resultado.produto);

        evento.target.reset();
        modalProduto.classList.remove('aberto');
        atualizarSistema();

        alert('Produto cadastrado com sucesso!');

    } catch (erro) {
        console.error('Erro ao cadastrar:', erro);
        alert('Não foi possível conectar ao servidor.');
    }
});

// EXCLUIR PRODUTO
async function apagarProduto(id) {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;

    try {
        const resposta = await fetch(`/produtos/${id}`, {
            method: 'DELETE'
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            alert(resultado.erro || 'Erro ao excluir produto.');
            return;
        }

        const indice = produtos.findIndex(produto => produto.id === id);

        if (indice !== -1) produtos.splice(indice, 1);

        atualizarSistema();
        alert(resultado.mensagem);

    } catch (erro) {
        console.error('Erro ao excluir:', erro);
        alert('Não foi possível conectar ao servidor.');
    }
}

// OPÇÕES DE VENDA
function atualizarSelecaoProdutos() {
    const selecao = document.getElementById('produto-venda');

    selecao.innerHTML = '<option value="">Selecione um produto</option>';

    produtos.forEach(produto => {
        if (produto.estoque > 0) {
            const opcao = document.createElement('option');
            opcao.value = produto.id;
            opcao.textContent = `${produto.nome} — ${formatarMoeda(produto.preco)} (${produto.estoque} disponíveis)`;
            selecao.appendChild(opcao);
        }
    });

    calcularTotalVenda();
}

// CALCULAR VENDA
function calcularTotalVenda() {
    const id = Number(document.getElementById('produto-venda').value);
    const quantidade = Number(document.getElementById('quantidade-venda').value);
    const produto = produtos.find(item => item.id === id);

    const total = produto && Number.isInteger(quantidade) && quantidade > 0
        ? produto.preco * quantidade
        : 0;

    document.getElementById('valor-calculado').textContent = formatarMoeda(total);
}

document.getElementById('produto-venda').addEventListener('change', calcularTotalVenda);
document.getElementById('quantidade-venda').addEventListener('input', calcularTotalVenda);

// REGISTRAR VENDA
document.getElementById('form-venda').addEventListener('submit', evento => {
    evento.preventDefault();

    const id = Number(document.getElementById('produto-venda').value);
    const quantidade = Number(document.getElementById('quantidade-venda').value);
    const produto = produtos.find(item => item.id === id);

    if (!produto) {
        alert('Selecione um produto válido.');
        return;
    }

    if (!Number.isInteger(quantidade) || quantidade <= 0) {
        alert('Informe uma quantidade válida.');
        return;
    }

    if (quantidade > produto.estoque) {
        alert(`Estoque insuficiente. Disponível: ${produto.estoque}`);
        return;
    }

    const total = produto.preco * quantidade;

    vendas.push({
        id: Date.now(),
        produto: produto.nome,
        quantidade,
        preco: produto.preco,
        total,
        data: new Date()
    });

    produto.estoque -= quantidade;

    evento.target.reset();
    modalVenda.classList.remove('aberto');

    atualizarSistema();
    alert('Venda registrada com sucesso!');
});

// GRÁFICOS
function criarGraficos() {
    if (typeof Chart === 'undefined') {
        console.error('Chart.js não foi carregado.');
        return;
    }

    const canvasFaturamento = document.getElementById('grafico-faturamento');
    const canvasEstoque = document.getElementById('grafico-estoque');

    if (!canvasFaturamento || !canvasEstoque) return;

    graficoFaturamento = new Chart(canvasFaturamento, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Faturamento',
                data: [],
                borderColor: '#42d392',
                backgroundColor: 'rgba(66, 211, 146, 0.12)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#42d392'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: contexto => formatarMoeda(contexto.raw)
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#91a198' }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(145, 161, 152, 0.12)' },
                    ticks: {
                        color: '#91a198',
                        callback: valor => 'R$ ' + valor
                    }
                }
            }
        }
    });

    graficoEstoque = new Chart(canvasEstoque, {
        type: 'doughnut',
        data: {
            labels: ['Estoque normal', 'Estoque baixo'],
            datasets: [{
                data: [0, 0],
                backgroundColor: ['#42d392', '#e16b65'],
                borderWidth: 0,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '72%',
            plugins: {
                legend: { display: false }
            }
        }
    });

    atualizarGraficos();
}

function atualizarGraficoFaturamento() {
    const hoje = new Date();
    const labels = [];
    const valores = [];

    for (let i = 6; i >= 0; i--) {
        const dia = new Date(hoje);
        dia.setDate(hoje.getDate() - i);

        labels.push(dia.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit'
        }));

        const faturamento = vendas
            .filter(venda => venda.data.toDateString() === dia.toDateString())
            .reduce((soma, venda) => soma + venda.total, 0);

        valores.push(faturamento);
    }

    graficoFaturamento.data.labels = labels;
    graficoFaturamento.data.datasets[0].data = valores;
    graficoFaturamento.update();
}

function atualizarGraficoEstoque() {
    const normal = produtos.filter(p => p.estoque > 5).length;
    const baixo = produtos.filter(p => p.estoque <= 5).length;

    if (produtos.length === 0) {
        graficoEstoque.data.labels = ['Sem produtos'];
        graficoEstoque.data.datasets[0].data = [1];
        graficoEstoque.data.datasets[0].backgroundColor = ['#34443a'];
    } else {
        graficoEstoque.data.labels = ['Estoque normal', 'Estoque baixo'];
        graficoEstoque.data.datasets[0].data = [normal, baixo];
        graficoEstoque.data.datasets[0].backgroundColor = ['#42d392', '#e16b65'];
    }

    graficoEstoque.update();
}

function atualizarGraficos() {
    if (!graficoFaturamento || !graficoEstoque) return;

    atualizarGraficoFaturamento();
    atualizarGraficoEstoque();
}

// ATUALIZAR SISTEMA
function atualizarSistema() {
    const faturamento = vendas.reduce((soma, venda) => soma + venda.total, 0);

    document.getElementById('total-vendas').textContent = formatarMoeda(faturamento);
    document.getElementById('quantidade-vendas').textContent = vendas.length;
    document.getElementById('quantidade-produtos').textContent = produtos.length;
    document.getElementById('estoque-baixo').textContent =
        produtos.filter(p => p.estoque <= 5).length;
    document.getElementById('contador-vendas').textContent =
        `${vendas.length} VENDAS`;

    atualizarTabelaProdutos();
    atualizarTabelaEstoque();
    atualizarTabelaVendas();
    atualizarTabelaRecentes();
    atualizarGraficos();
}

// TABELA DE PRODUTOS
function atualizarTabelaProdutos() {
    const tabela = document.getElementById('tabela-produtos');

    const busca = document.getElementById('buscar-produto').value.trim().toLowerCase();
    const filtro = document.getElementById('filtro-estoque').value;
    const ordenacao = document.getElementById('ordenar-preco').value;

    let filtrados = [...produtos];

    if (busca) {
        filtrados = filtrados.filter(p => p.nome.toLowerCase().includes(busca));
    }

    if (filtro === 'baixo') {
        filtrados = filtrados.filter(p => p.estoque <= 5);
    }

    if (ordenacao === 'menor') {
        filtrados.sort((a, b) => a.preco - b.preco);
    } else if (ordenacao === 'maior') {
        filtrados.sort((a, b) => b.preco - a.preco);
    }

    document.getElementById('contador-produtos').textContent =
        `${filtrados.length} DE ${produtos.length} ITENS`;

    if (filtrados.length === 0) {
        tabela.innerHTML = `
            <tr>
                <td colspan="5" class="empty">Nenhum produto encontrado.</td>
            </tr>
        `;
        return;
    }

    tabela.innerHTML = filtrados.map(produto => {
        const situacao = produto.estoque <= 5
            ? '<span class="stock-tag baixo">Estoque baixo</span>'
            : '<span class="stock-tag">Disponível</span>';

        return `
            <tr>
                <td>${escaparHTML(produto.nome)}</td>
                <td>${formatarMoeda(produto.preco)}</td>
                <td>${produto.estoque}</td>
                <td>${situacao}</td>
                <td>
                    <button class="btn-apagar" data-id="${produto.id}">
                        Apagar
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// BUSCA E FILTROS
document.getElementById('buscar-produto').addEventListener('input', atualizarTabelaProdutos);
document.getElementById('filtro-estoque').addEventListener('change', atualizarTabelaProdutos);
document.getElementById('ordenar-preco').addEventListener('change', atualizarTabelaProdutos);

// EVENTO DE EXCLUSÃO
document.getElementById('tabela-produtos').addEventListener('click', evento => {
    const botao = evento.target.closest('.btn-apagar');

    if (botao) apagarProduto(Number(botao.dataset.id));
});

// TABELA DE ESTOQUE
function atualizarTabelaEstoque() {
    const tabela = document.getElementById('tabela-estoque');

    if (produtos.length === 0) {
        tabela.innerHTML = '<tr><td colspan="3" class="empty">Nenhum produto cadastrado.</td></tr>';
        return;
    }

    tabela.innerHTML = produtos.map(produto => {
        const situacao = produto.estoque <= 5
            ? '<span class="stock-tag baixo">Repor estoque</span>'
            : '<span class="stock-tag">Normal</span>';

        return `
            <tr>
                <td>${escaparHTML(produto.nome)}</td>
                <td>${produto.estoque}</td>
                <td>${situacao}</td>
            </tr>
        `;
    }).join('');
}

// TABELA DE VENDAS
function atualizarTabelaVendas() {
    const tabela = document.getElementById('tabela-vendas');

    if (vendas.length === 0) {
        tabela.innerHTML = '<tr><td colspan="4" class="empty">Nenhuma venda registrada.</td></tr>';
        return;
    }

    tabela.innerHTML = [...vendas].reverse().map(venda => `
        <tr>
            <td>${escaparHTML(venda.produto)}</td>
            <td>${venda.quantidade}</td>
            <td>${formatarMoeda(venda.preco)}</td>
            <td><strong>${formatarMoeda(venda.total)}</strong></td>
        </tr>
    `).join('');
}

// VENDAS RECENTES
function atualizarTabelaRecentes() {
    const tabela = document.getElementById('tabela-recentes');

    if (vendas.length === 0) {
        tabela.innerHTML = '<tr><td colspan="3" class="empty">Nenhuma venda registrada.</td></tr>';
        return;
    }

    tabela.innerHTML = [...vendas].reverse().slice(0, 5).map(venda => `
        <tr>
            <td>${escaparHTML(venda.produto)}</td>
            <td>${venda.quantidade}</td>
            <td><strong>${formatarMoeda(venda.total)}</strong></td>
        </tr>
    `).join('');
}

// INICIALIZAÇÃO
criarGraficos();
carregarProdutos();
