
from flask import Flask, Blueprint, jsonify, request, send_from_directory
import flask
import os

app = Flask(__name__)

produtos = []

# Caminho da pasta do frontend
FRONTEND = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', 'front-ending')
)


# PÁGINA INICIAL
@app.route('/')
def home():
    return send_from_directory(FRONTEND, 'index.html')


# ARQUIVOS DO FRONTEND (CSS, JS)
@app.route('/<path:arquivo>')
def arquivos_frontend(arquivo):
    return send_from_directory(FRONTEND, arquivo)


# STATUS DO SISTEMA
status_bp = Blueprint('status', __name__)


@status_bp.route('/status', methods=['GET'])
def status() -> flask.Response:
    return jsonify({
        "status": "ok",
        "sistema": "online",
        "versão": "1.0.0"
    })


app.register_blueprint(status_bp)


# LISTAR PRODUTOS
@app.route('/produtos', methods=['GET'])
def listar_produtos():
    return jsonify(produtos)


# CADASTRAR PRODUTO
@app.route('/produtos', methods=['POST'])
def cadastrar_produto():
    produto = request.get_json(silent=True)

    if not isinstance(produto, dict):
        return jsonify({"erro": "JSON inválido ou não enviado"}), 400

    nome = produto.get('nome')
    preco = produto.get('preco')
    estoque = produto.get('estoque')

    if not isinstance(nome, str) or not nome.strip():
        return jsonify({"erro": "Nome inválido"}), 400

    if (
        isinstance(preco, bool) or
        not isinstance(preco, (int, float)) or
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

    for item in produtos:
        if item['nome'].lower() == nome.lower():
            return jsonify({"erro": "Produto já cadastrado"}), 400

    novo_produto = {
        "id": max((item["id"] for item in produtos), default=0) + 1,
        "nome": nome,
        "preco": preco,
        "estoque": estoque
    }

    produtos.append(novo_produto)

    return jsonify({
        "mensagem": "Produto cadastrado com sucesso",
        "produto": novo_produto
    }), 201


# CALCULAR PRODUTO COM DESCONTO
@app.route('/produto', methods=['POST'])
def criar_produto():
    produto = request.get_json(silent=True)

    if not isinstance(produto, dict):
        return jsonify({"erro": "JSON inválido ou não enviado"}), 400

    quantidade = produto.get('quantidade', 0)
    preco = produto.get('preco', 0.0)
    desconto = produto.get('desconto', 0.0)

    if (
        isinstance(quantidade, bool) or
        not isinstance(quantidade, int) or
        isinstance(preco, bool) or
        not isinstance(preco, (int, float)) or
        isinstance(desconto, bool) or
        not isinstance(desconto, (int, float))
    ):
        return jsonify({"erro": "Tipos de dados inválidos"}), 400

    if quantidade <= 0 or preco < 0 or desconto < 0 or desconto > 100:
        return jsonify({
            "erro": "Valores inválidos. Quantidade deve ser positiva, preço não negativo e desconto entre 0 e 100."
        }), 400

    preco_final = preco - (preco * desconto / 100)
    total = preco_final * quantidade
    desconto_total = preco * quantidade - total

    return jsonify({
        "preco_final": preco_final,
        "total": total,
        "desconto_total": desconto_total
    })


if __name__ == '__main__':
    app.run(debug=True)
