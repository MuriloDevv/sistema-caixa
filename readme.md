# Sistema Caixa — Controle de Estoque e Vendas

Sistema web desenvolvido com **Python, Flask, JavaScript, HTML e CSS**, com foco no gerenciamento de produtos, controle de estoque e registro de movimentações.

🔗 **Acesse o projeto:** https://sistema-caixa-web.vercel.app

## Sobre o projeto

O Sistema Caixa é uma aplicação desenvolvida para praticar e aplicar conceitos de desenvolvimento Backend e integração entre frontend e backend.

O projeto permite cadastrar produtos, acompanhar o estoque, registrar saídas e consultar movimentações, além de realizar cálculos de vendas com descontos.

## Funcionalidades

- Cadastro de produtos.
- Listagem e busca de produtos.
- Atualização e exclusão de produtos.
- Controle de estoque.
- Registro de saídas de produtos.
- Histórico de movimentações.
- Identificação de produtos com estoque baixo.
- Cálculo de valores e descontos.
- Validação de dados recebidos pela API.

## Tecnologias utilizadas

**Backend**
- Python
- Flask
- API REST
- Validação de dados

**Frontend**
- HTML5
- CSS3
- JavaScript

**Ferramentas**
- Git e GitHub
- Pytest
- Vercel

## Armazenamento

Na execução local, os dados são armazenados em um arquivo JSON (`estoque.json`), sem utilização de banco de dados SQL.

A versão hospedada na Vercel funciona em modo de demonstração, sem persistência das alterações de estoque.

## Executar localmente

1. Clone o repositório:

```bash
git clone https://sistema-caixa-web.vercel.app
```

2. Entre na pasta do projeto:

```bash
cd caixa-loja
```

3. Instale as dependências:

```bash
pip install -r requirements.txt
```

4. Execute a aplicação:

```bash
python -c "from app import app; app.run(debug=True)"
```

5. Acesse:

```text
http://127.0.0.1:5000
```

## Objetivo

Este projeto faz parte da minha jornada de aprendizado em desenvolvimento de software, com o objetivo de construir aplicações reais, praticar conceitos de Backend e desenvolver boas práticas de programação.
