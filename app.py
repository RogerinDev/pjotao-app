from flask import Flask, render_template, request, jsonify, g
import sqlite3
import os

app = Flask(__name__)
DB_PATH = os.path.join(os.path.dirname(__file__), 'data', 'pjotao.db')

def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DB_PATH)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON;")
    return db

@app.teardown_appcontext
def close_connection(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

# HTML Pages
@app.route('/')
def index():
    return render_template('home.html')

@app.route('/agradecimento_avalicao')
def agradecimento_avalicao():
    return render_template('agradecimento_avalicao.html')

@app.route('/login')
def view_login():
    return render_template('login.html')

@app.route('/cadastro')
def view_cadastro():
    return render_template('cadastro.html')

@app.route('/chat/<int:contato_id>')
def view_chat(contato_id):
    return render_template('chat.html')

@app.route('/agendamento/<int:prestador_id>')
def view_agendamento(prestador_id):
    return render_template('agendamento.html')

@app.route('/configuracoes')
def configuracoes():
    return render_template('configuracoes.html')

@app.route('/ajuda')
def ajuda():
    return render_template('ajuda.html')

@app.route('/notificacoes')
def notificacoes():
    return render_template('notificacoes.html')

@app.route('/<page>')
def serve_page(page):
    # This renders exactly as before but through Flask
    if os.path.exists(os.path.join(app.template_folder, f'{page}.html')):
        return render_template(f'{page}.html')
    return "Página não encontrada", 404

# API Endpoints
@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    senha = data.get('senha')
    
    cur = get_db().cursor()
    cur.execute("SELECT id, nome, email, tipo FROM Usuarios WHERE email=? AND senha=?", (email, senha))
    user = cur.fetchone()
    
    if user:
        return jsonify({'id': user['id'], 'nome': user['nome'], 'email': user['email'], 'tipo': user['tipo']})
    return jsonify({'error': 'Credenciais inválidas'}), 401

@app.route('/api/cadastro', methods=['POST'])
def cadastro():
    data = request.json
    nome = data.get('nome')
    email = data.get('email')
    senha = data.get('senha')
    tipo = data.get('tipo', 'cliente')
    
    db = get_db()
    cur = db.cursor()
    try:
        cur.execute("INSERT INTO Usuarios (nome, email, senha, tipo) VALUES (?, ?, ?, ?)", (nome, email, senha, tipo))
        db.commit()
        return jsonify({'id': cur.lastrowid, 'nome': nome, 'email': email, 'tipo': tipo})
    except sqlite3.IntegrityError:
        return jsonify({'error': 'E-mail já cadastrado'}), 400

@app.route('/api/prestadores', methods=['GET'])
def get_prestadores():
    categoria = request.args.get('categoria')
    cur = get_db().cursor()
    
    query = """
        SELECT p.id, u.nome, p.categoria, p.descricao, p.avaliacao_media, u.foto_url, u.id as usuario_id
        FROM Prestadores p
        JOIN Usuarios u ON p.usuario_id = u.id
    """
    params = ()
    
    if categoria:
        query += " WHERE p.categoria = ?"
        params = (categoria.lower(),)
        
    cur.execute(query, params)
    rows = cur.fetchall()
    
    return jsonify([dict(r) for r in rows])

@app.route('/api/prestadores/<int:id>', methods=['GET'])
def get_prestador(id):
    cur = get_db().cursor()
    query = """
        SELECT p.id, u.nome, p.categoria, p.descricao, p.avaliacao_media, u.foto_url, u.id as usuario_id
        FROM Prestadores p
        JOIN Usuarios u ON p.usuario_id = u.id
        WHERE p.id = ?
    """
    cur.execute(query, (id,))
    row = cur.fetchone()
    if not row:
        return jsonify({'error': 'Prestador não encontrado'}), 404
        
    prestador = dict(row)
    
    cur.execute("SELECT id, nome_servico, preco_estimado FROM Servicos_Prestador WHERE prestador_id = ?", (id,))
    servicos = cur.fetchall()
    prestador['servicos'] = [dict(s) for s in servicos]
    
    return jsonify(prestador)

@app.route('/api/prestadores/<int:id>', methods=['PUT'])
def update_prestador(id):
    data = request.json
    descricao = data.get('descricao')
    servicos = data.get('servicos', [])
    
    db = get_db()
    cur = db.cursor()
    
    # Check if provider exists
    cur.execute("SELECT id FROM Prestadores WHERE id = ?", (id,))
    if not cur.fetchone():
        return jsonify({'error': 'Prestador não encontrado'}), 404
        
    try:
        # Update Description
        cur.execute("UPDATE Prestadores SET descricao = ? WHERE id = ?", (descricao, id))
        
        # Replace Services (Delete old, Insert new)
        cur.execute("DELETE FROM Servicos_Prestador WHERE prestador_id = ?", (id,))
        for srv in servicos:
            cur.execute(
                "INSERT INTO Servicos_Prestador (prestador_id, nome_servico, preco_estimado) VALUES (?, ?, ?)", 
                (id, srv['nome_servico'], float(srv['preco_estimado']))
            )
            
        db.commit()
        return jsonify({'status': 'success'})
    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/agendamentos', methods=['POST'])
def criar_agendamento():
    data = request.json
    cliente_id = data.get('cliente_id')
    prestador_id = data.get('prestador_id')
    servico_descricao = data.get('servico_descricao')
    data_hora = data.get('data_hora')
    
    if not cliente_id or not prestador_id:
        return jsonify({'error': 'ID do cliente e prestador são obrigatórios'}), 400
        
    db = get_db()
    cur = db.cursor()
    
    # Validar prestador e pegar usuario_id para a notificação
    cur.execute("SELECT id, usuario_id FROM Prestadores WHERE id = ?", (prestador_id,))
    p_row = cur.fetchone()
    if not p_row:
        return jsonify({'error': 'Prestador inválido'}), 400
        
    try:
        cur.execute(
            "INSERT INTO Agendamentos (cliente_id, prestador_id, servico_descricao, data_hora) VALUES (?, ?, ?, ?)",
            (cliente_id, prestador_id, servico_descricao, data_hora)
        )
        agendamento_id = cur.lastrowid
        
        # Gerar Notificação para o Prestador
        usuario_prestador_id = p_row['usuario_id']
        cur.execute(
            "INSERT INTO Notificacoes (usuario_id, titulo, mensagem, tipo) VALUES (?, ?, ?, ?)",
            (usuario_prestador_id, "Novo agendamento solicitado!", f"Novo serviço: {servico_descricao}", "agendamento")
        )
            
        db.commit()
        return jsonify({'id': agendamento_id, 'status': 'success'}), 201
    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/agendamentos/cancelar/<int:agendamento_id>', methods=['POST'])
def cancelar_agendamento(agendamento_id):
    db = get_db()
    cur = db.cursor()
    try:
        cur.execute("UPDATE Agendamentos SET status = 'Cancelado' WHERE id = ?", (agendamento_id,))
        if cur.rowcount == 0:
            return jsonify({'error': 'Agendamento não encontrado'}), 404
        db.commit()
        return jsonify({'status': 'success', 'message': 'Agendamento cancelado'}), 200
    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/agendamentos/<int:user_id>', methods=['GET'])
def get_agendamentos(user_id):
    cur = get_db().cursor()
    
    # First find user type
    cur.execute("SELECT tipo FROM Usuarios WHERE id = ?", (user_id,))
    user_row = cur.fetchone()
    if not user_row:
        return jsonify({'error': 'Usuário não encontrado'}), 404
        
    tipo = user_row['tipo']
    
    if tipo == 'cliente':
        query = """
            SELECT a.id, a.data_hora, a.status, a.servico_descricao, u.nome as contraparte_nome, u.foto_url as contraparte_foto
            FROM Agendamentos a
            JOIN Prestadores p ON a.prestador_id = p.id
            JOIN Usuarios u ON p.usuario_id = u.id
            WHERE a.cliente_id = ?
            ORDER BY a.data_hora DESC
        """
        cur.execute(query, (user_id,))
    else:
        # It's a prestador
        cur.execute("SELECT id FROM Prestadores WHERE usuario_id = ?", (user_id,))
        p_row = cur.fetchone()
        if not p_row:
             return jsonify({'error': 'Prestador não encontrado'}), 404
        prestador_id = p_row['id']
        
        query = """
            SELECT a.id, a.data_hora, a.status, a.servico_descricao, u.nome as contraparte_nome, u.foto_url as contraparte_foto
            FROM Agendamentos a
            JOIN Usuarios u ON a.cliente_id = u.id
            WHERE a.prestador_id = ?
            ORDER BY a.data_hora DESC
        """
        cur.execute(query, (prestador_id,))
        
    rows = cur.fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/api/conversas', methods=['GET'])
def get_conversas():
    usuario_id = request.args.get('usuario_id')
    if not usuario_id:
        return jsonify({'error': 'usuario_id is required'}), 400
    usuario_id = int(usuario_id)
        
    cur = get_db().cursor()
    # Query to get the latest message per contact, along with contact details and unread count
    query = """
        WITH RankedMessages AS (
            SELECT 
                CASE 
                    WHEN remetente_id = ? THEN destinatario_id 
                    ELSE remetente_id 
                END as contato_id,
                conteudo as ultima_mensagem,
                data_envio,
                lida,
                destinatario_id,
                ROW_NUMBER() OVER(
                    PARTITION BY 
                        CASE WHEN remetente_id = ? THEN destinatario_id ELSE remetente_id END 
                    ORDER BY data_envio DESC
                ) as rn
            FROM Mensagens
            WHERE remetente_id = ? OR destinatario_id = ?
        )
        SELECT 
            rm.contato_id,
            u.nome as contato_nome,
            u.foto_url as contato_foto,
            rm.ultima_mensagem,
            rm.data_envio,
            (
                SELECT COUNT(*) 
                FROM Mensagens m2 
                WHERE m2.remetente_id = rm.contato_id 
                  AND m2.destinatario_id = ? 
                  AND m2.lida = 0
            ) as unread_count
        FROM RankedMessages rm
        JOIN Usuarios u ON rm.contato_id = u.id
        WHERE rm.rn = 1
        ORDER BY rm.data_envio DESC
    """
    
    cur.execute(query, (usuario_id, usuario_id, usuario_id, usuario_id, usuario_id))
    rows = cur.fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/api/mensagens/<int:contato_id>', methods=['GET'])
def get_mensagens(contato_id):
    usuario_id = request.args.get('usuario_id')
    if not usuario_id:
        return jsonify({'error': 'usuario_id is required'}), 400
    usuario_id = int(usuario_id)
        
    db = get_db()
    cur = db.cursor()
    
    # Mark messages from this contact as read
    cur.execute("""
        UPDATE Mensagens 
        SET lida = 1 
        WHERE remetente_id = ? AND destinatario_id = ? AND lida = 0
    """, (contato_id, usuario_id))
    db.commit()
    
    cur.execute("""
        SELECT m.id, m.remetente_id, m.destinatario_id, m.conteudo, m.data_envio, m.lida,
               ur.nome as remetente_nome, ur.foto_url as remetente_foto
        FROM Mensagens m
        JOIN Usuarios ur ON m.remetente_id = ur.id
        WHERE (m.remetente_id = ? AND m.destinatario_id = ?)
           OR (m.remetente_id = ? AND m.destinatario_id = ?)
        ORDER BY m.data_envio ASC
    """, (usuario_id, contato_id, contato_id, usuario_id))
    
    rows = cur.fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/api/mensagens', methods=['POST'])
def send_mensagem():
    data = request.json
    remetente_id = data.get('remetente_id')
    destinatario_id = data.get('destinatario_id')
    conteudo = data.get('conteudo')
    
    if not all([remetente_id, destinatario_id, conteudo]):
        return jsonify({'error': 'Missing data'}), 400
        
    remetente_id = int(remetente_id)
    destinatario_id = int(destinatario_id)
        
    db = get_db()
    cur = db.cursor()
    cur.execute(
        "INSERT INTO Mensagens (remetente_id, destinatario_id, conteudo) VALUES (?, ?, ?)",
        (remetente_id, destinatario_id, conteudo)
    )
    msg_id = cur.lastrowid
    db.commit()
    
    cur.execute("""
        SELECT m.id, m.remetente_id, m.destinatario_id, m.conteudo, m.data_envio, m.lida,
               ur.nome as remetente_nome, ur.foto_url as remetente_foto
        FROM Mensagens m
        JOIN Usuarios ur ON m.remetente_id = ur.id
        WHERE m.id = ?
    """, (msg_id,))
    row = cur.fetchone()
    
    return jsonify(dict(row)), 201

@app.route('/api/notificacoes', methods=['GET'])
def get_notificacoes_count():
    usuario_id = request.args.get('usuario_id')
    if not usuario_id:
        return jsonify({'unread_total': 0})
    usuario_id = int(usuario_id)
        
    cur = get_db().cursor()
    # Contabiliza mensagens nao lidas + notificacoes nao lidas
    cur.execute("""
        SELECT COUNT(*) as msg_unread 
        FROM Mensagens 
        WHERE destinatario_id = ? AND lida = 0
    """, (usuario_id,))
    msg_unread = cur.fetchone()['msg_unread']
    
    cur.execute("""
        SELECT COUNT(*) as notif_unread 
        FROM Notificacoes 
        WHERE usuario_id = ? AND lida = 0
    """, (usuario_id,))
    notif_unread = cur.fetchone()['notif_unread']
    
    return jsonify({'unread_total': msg_unread + notif_unread})

@app.route('/api/notificacoes/historico/<int:user_id>', methods=['GET'])
def get_notificacoes_historico(user_id):
    cur = get_db().cursor()
    cur.execute("""
        SELECT id, titulo, mensagem, tipo, lida, data_criacao 
        FROM Notificacoes 
        WHERE usuario_id = ? 
        ORDER BY data_criacao DESC
    """, (user_id,))
    rows = cur.fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/api/notificacoes/ler_todas', methods=['POST'])
def ler_todas_notificacoes():
    data = request.json
    usuario_id = data.get('usuario_id')
    if not usuario_id:
        return jsonify({'error': 'usuario_id is required'}), 400
        
    db = get_db()
    cur = db.cursor()
    cur.execute("UPDATE Notificacoes SET lida = 1 WHERE usuario_id = ?", (usuario_id,))
    db.commit()
    
    return jsonify({'success': True}), 200

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
