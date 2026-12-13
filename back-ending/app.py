
from flask import Flask, jsonify, request, send_from_directory
from datetime import datetime
import os
import json
import math

app = Flask(__name__)

BASE = os.path.dirname(os.path.abspath(__file__))
FRONTEND = os.path.abspath(os.path.join(BASE, '..', 'front-ending'))
ARQUIVO = os.path.join(BASE, 'estoque.json')

MODO_DEMO = os.environ.get("VERCEL") == "1"


def carregar_dados():
    if not os.path.exists(ARQUIVO):
        return {"produtos": [], "movimentacoes": []}

    try:
        with open(ARQUIVO, 'r', encoding='utf-8') as arquivo:
            dados = json.load(arquivo)

        return {
            "produtos": dados.get("produtos", []),
            "movimentacoes": dados.get("movimentacoes", [])
        }

    except (json.JSONDecodeError, OSError):
        return {"produtos": [], "movimentacoes": []}


def salvar_dados():
    if MODO_DEMO:
        return

    temporario = ARQUIVO + '.tmp'

    with open(temporario, 'w', encoding='utf-8') as arquivo:
        json.dump({
            "produtos": produtos,
            "movimentacoes": movimentacoes
        }, arquivo, ensure_ascii=False, indent=4)

    os.replace(temporario, ARQUIVO)


dados = carregar_dados()
produtos = dados["produtos"]
movimentacoes = dados["movimentacoes"]


def verificar_modo_demo():
    if MODO_DEMO:
        return jsonify({
            "erro": "Operação desativada na versão de demonstração."
        }), 403

    return None


def registrar_movimentacao(produto, tipo, quantidade):
    movimentacoes.append({
        "id": max((m["id"] for m in movimentacoes), default=0) + 1,
        "produto_id": produto["id"],
        "nome": produto["nome"],
        "tipo": tipo,
        "quantidade": quantidade,
        "data": datetime.now().strftime('%d/%m/%Y %H:%M')
    })


@app.route('/')
def home():
    return send_from_directory(FRONTEND, 'index.html')


@app.route('/<path:arquivo>')
def arquivos_frontend(arquivo):
    return send_from_directory(FRONTEND, arquivo)


@app.route('/status')
def status():
    return jsonify({
        "status": "ok",
        "sistema": "online",
        "modo": "demonstracao" if MODO_DEMO else "local"
    })


@app.route('/produtos', methods=['GET'])
def listar_produtos():
    return jsonify(produtos)


@app.route('/produtos/busca', methods=['GET'])
def buscar_produtos():
    termo = request.args.get('nome', '').strip().lower()

    if not termo:
        return jsonify({"erro": "Informe o nome"}), 400

    encontrados = [
        p for p in produtos if termo in p["nome"].lower()
    ]

    return jsonify(encontrados)


@app.route('/produtos', methods=['POST'])
def cadastrar_produto():
    bloqueio = verificar_modo_demo()
    if bloqueio:
        return bloqueio

    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"erro": "JSON inválido"}), 400

    nome = dados.get("nome")
    preco = dados.get("preco")
    estoque = dados.get("estoque")

    if not isinstance(nome, str) or not nome.strip():
        return jsonify({"erro": "Nome inválido"}), 400

    if (
        isinstance(preco, bool) or
        not isinstance(preco, (int, float)) or
        not math.isfinite(preco) or
        preco <= 0
    ):
        return jsonify({"erro": "Preço inválido"}), 400

    if (
        isinstance(estoque, bool) or
        not isinstance(estoque, int) or
        estoque < 0
    ):
        return jsonify({"erro": "Estoque inválido"}), 400

    nome = nome.strip()

    if any(p["nome"].lower() == nome.lower() for p in produtos):
        return jsonify({"erro": "Produto já cadastrado"}), 400

    produto = {
        "id": max((p["id"] for p in produtos), default=0) + 1,
        "nome": nome,
        "preco": preco,
        "estoque": estoque
    }

    produtos.append(produto)

    if estoque > 0:
        registrar_movimentacao(produto, "entrada", estoque)

    salvar_dados()

    return jsonify({
        "mensagem": "Produto cadastrado com sucesso",
        "produto": produto
    }), 201


@app.route('/produtos/<int:produto_id>', methods=['PUT'])
def atualizar_produto(produto_id):
    bloqueio = verificar_modo_demo()
    if bloqueio:
        return bloqueio

    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"erro": "JSON inválido"}), 400

    produto = next(
        (p for p in produtos if p["id"] == produto_id),
        None
    )

    if produto is None:
        return jsonify({"erro": "Produto não encontrado"}), 404

    nome = dados.get("nome")
    preco = dados.get("preco")

    if not isinstance(nome, str) or not nome.strip():
        return jsonify({"erro": "Nome inválido"}), 400

    if (
        isinstance(preco, bool) or
        not isinstance(preco, (int, float)) or
        not math.isfinite(preco) or
        preco <= 0
    ):
        return jsonify({"erro": "Preço inválido"}), 400

    nome = nome.strip()

    duplicado = any(
        p["id"] != produto_id and
        p["nome"].lower() == nome.lower()
        for p in produtos
    )

    if duplicado:
        return jsonify({
            "erro": "Já existe um produto com esse nome"
        }), 400

    produto["nome"] = nome
    produto["preco"] = preco

    salvar_dados()

    return jsonify({
        "mensagem": "Produto atualizado com sucesso",
        "produto": produto
    }), 200


@app.route('/produtos/<int:produto_id>', methods=['DELETE'])
def excluir_produto(produto_id):
    bloqueio = verificar_modo_demo()
    if bloqueio:
        return bloqueio

    produto = next(
        (p for p in produtos if p["id"] == produto_id),
        None
    )

    if produto is None:
        return jsonify({"erro": "Produto não encontrado"}), 404

    produtos.remove(produto)
    salvar_dados()

    return jsonify({
        "mensagem": "Produto excluído com sucesso"
    })


@app.route('/movimentacoes', methods=['GET'])
def listar_movimentacoes():
    return jsonify(movimentacoes)


@app.route('/produtos/<int:produto_id>/saida', methods=['POST'])
def registrar_saida(produto_id):
    bloqueio = verificar_modo_demo()
    if bloqueio:
        return bloqueio

    produto = next(
        (p for p in produtos if p["id"] == produto_id),
        None
    )

    if produto is None:
        return jsonify({"erro": "Produto não encontrado"}), 404

    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"erro": "Dados inválidos"}), 400

    quantidade = dados.get("quantidade")

    if (
        isinstance(quantidade, bool) or
        not isinstance(quantidade, int) or
        quantidade <= 0
    ):
        return jsonify({"erro": "Quantidade inválida"}), 400

    if produto["estoque"] < quantidade:
        return jsonify({"erro": "Estoque insuficiente"}), 400

    produto["estoque"] -= quantidade

    registrar_movimentacao(produto, "saida", quantidade)
    salvar_dados()

    return jsonify({
        "mensagem": "Saída registrada com sucesso",
        "produto": produto
    })


@app.route('/produto', methods=['POST'])
def calcular_produto():
    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"erro": "JSON inválido"}), 400

    quantidade = dados.get("quantidade")
    preco = dados.get("preco")
    desconto = dados.get("desconto")

    if (
        isinstance(quantidade, bool) or
        not isinstance(quantidade, int) or
        isinstance(preco, bool) or
        not isinstance(preco, (int, float)) or
        isinstance(desconto, bool) or
        not isinstance(desconto, (int, float))
    ):
        return jsonify({"erro": "Tipos de dados inválidos"}), 400

    if (
        not math.isfinite(preco) or
        not math.isfinite(desconto) or
        quantidade <= 0 or
        preco < 0 or
        desconto < 0 or
        desconto > 100
    ):
        return jsonify({"erro": "Valores inválidos"}), 400

    total_bruto = quantidade * preco
    valor_desconto = total_bruto * desconto / 100
    total_final = total_bruto - valor_desconto

    return jsonify({
        "total": total_bruto,
        "desconto_total": valor_desconto,
        "preco_final": total_final
    })


if __name__ == '__main__':
    app.run(debug=True)
