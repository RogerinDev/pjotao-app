import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'data', 'pjotao.db')

def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("PRAGMA foreign_keys = ON;")

    # Drop tables if exist
    cursor.executescript('''
    DROP TABLE IF EXISTS Notificacoes;
    DROP TABLE IF EXISTS Mensagens;
    DROP TABLE IF EXISTS Mensagens_Chat;
    DROP TABLE IF EXISTS Agendamentos;
    DROP TABLE IF EXISTS Servicos_Prestador;
    DROP TABLE IF EXISTS Prestadores;
    DROP TABLE IF EXISTS Usuarios;
    ''')

    # Create tables
    cursor.executescript('''
    CREATE TABLE Usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        senha TEXT NOT NULL,
        tipo TEXT NOT NULL CHECK(tipo IN ('cliente', 'prestador')),
        foto_url TEXT
    );

    CREATE TABLE Prestadores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL,
        categoria TEXT NOT NULL,
        descricao TEXT,
        avaliacao_media REAL DEFAULT 0.0,
        FOREIGN KEY (usuario_id) REFERENCES Usuarios(id)
    );

    CREATE TABLE Servicos_Prestador (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prestador_id INTEGER NOT NULL,
        nome_servico TEXT NOT NULL,
        preco_estimado REAL NOT NULL,
        FOREIGN KEY (prestador_id) REFERENCES Prestadores(id)
    );

    CREATE TABLE Agendamentos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cliente_id INTEGER NOT NULL,
        prestador_id INTEGER NOT NULL,
        servico_descricao TEXT NOT NULL,
        data_hora TEXT NOT NULL,
        status TEXT DEFAULT 'Pendente',
        FOREIGN KEY (cliente_id) REFERENCES Usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (prestador_id) REFERENCES Prestadores(id) ON DELETE CASCADE
    );

    CREATE TABLE Mensagens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        remetente_id INTEGER NOT NULL,
        destinatario_id INTEGER NOT NULL,
        conteudo TEXT NOT NULL,
        data_envio DATETIME DEFAULT CURRENT_TIMESTAMP,
        lida BOOLEAN DEFAULT 0,
        FOREIGN KEY (remetente_id) REFERENCES Usuarios(id) ON DELETE CASCADE,
        FOREIGN KEY (destinatario_id) REFERENCES Usuarios(id) ON DELETE CASCADE
    );

    CREATE TABLE Notificacoes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL,
        titulo TEXT NOT NULL,
        mensagem TEXT NOT NULL,
        tipo TEXT NOT NULL,
        lida BOOLEAN DEFAULT 0,
        data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id) REFERENCES Usuarios(id) ON DELETE CASCADE
    );
    ''')

    # Mock Data
    cursor.executescript('''
    INSERT INTO Usuarios (nome, email, senha, tipo, foto_url) VALUES 
    ('Camila Rocha', 'camila@pjotao.com', '12345', 'cliente', '/static/img/camila.png'),
    ('Roberto Alves', 'roberto@pjotao.com', '12345', 'prestador', '/static/img/roberto.png'),
    ('Wanderson Silva', 'wanderson@email.com', '123456', 'prestador', '/static/img/wanderson.png'),
    ('Marcos Santos', 'marcos@email.com', '123456', 'prestador', '/static/img/marcos.jpeg'),
    ('Ricardo Lima', 'ricardo@email.com', '123456', 'prestador', '/static/img/ricardo.jpg');
    ''')

    # Get user IDs
    cursor.execute("SELECT id, nome FROM Usuarios WHERE tipo='prestador'")
    prestadores = cursor.fetchall()
    p_map = {p[1]: p[0] for p in prestadores}

    cursor.executescript(f'''
    INSERT INTO Prestadores (usuario_id, categoria, descricao, avaliacao_media) VALUES 
    ({p_map['Roberto Alves']}, 'marido de aluguel', 'Serviços gerais, marido de aluguel e especialista em montagem de móveis para sua casa.', 4.9),
    ({p_map['Wanderson Silva']}, 'eletricista', 'Especialista em instalações elétricas, quadros de força, chuveiros e iluminação residencial.', 4.7),
    ({p_map['Marcos Santos']}, 'encanador', 'Manutenção hidráulica geral. Troca de reparos e caça-vazamentos.', 4.8),
    ({p_map['Ricardo Lima']}, 'pintor', 'Pintura interna e externa, texturas, grafiato e aplicação de massa corrida.', 4.9);
    ''')

    # Get prestador IDs
    cursor.execute("SELECT id, usuario_id FROM Prestadores")
    prestadores_table = cursor.fetchall()
    
    # Map from usuario name to prestador table ID
    # p_map has {nome: usuario_id}. We need {nome: prestador_id}
    u_to_p = {row[1]: row[0] for row in prestadores_table}
    
    roberto_pid = u_to_p[p_map['Roberto Alves']]
    wanderson_pid = u_to_p[p_map['Wanderson Silva']]
    marcos_pid = u_to_p[p_map['Marcos Santos']]
    ricardo_pid = u_to_p[p_map['Ricardo Lima']]

    cursor.executescript(f'''
    INSERT INTO Servicos_Prestador (prestador_id, nome_servico, preco_estimado) VALUES 
    ({roberto_pid}, 'Montagem de Guarda-roupa', 150.00),
    ({roberto_pid}, 'Montagem de Estante/Rack', 80.00),
    ({roberto_pid}, 'Instalação de Suporte de TV', 120.00),
    ({wanderson_pid}, 'Instalação de Chuveiro Elétrico', 80.00),
    ({wanderson_pid}, 'Troca de Fiação (por cômodo)', 150.00),
    ({marcos_pid}, 'Desentupimento de Pia', 100.00),
    ({ricardo_pid}, 'Pintura Interna (m²)', 25.00);
    ''')

    # Insert a dummy message from Roberto to Camila
    cursor.execute("SELECT id FROM Usuarios WHERE nome='Camila Rocha'")
    camila_id = cursor.fetchone()[0]
    roberto_usuario_id = p_map['Roberto Alves']
    
    cursor.executescript(f'''
    INSERT INTO Mensagens (remetente_id, destinatario_id, conteudo, lida, data_envio) VALUES 
    ({camila_id}, {roberto_usuario_id}, 'Oi Roberto, tudo bem? Você faz revisão de fiação?', 1, datetime('now', '-2 hours')),
    ({roberto_usuario_id}, {camila_id}, 'Olá, Camila! Tudo ótimo. Faço sim, qual seria o tamanho do imóvel?', 0, datetime('now', '-1 hours'));
    ''')
    
    # Insert a dummy appointment with Wanderson and Roberto
    cursor.execute(f"INSERT INTO Agendamentos (cliente_id, prestador_id, servico_descricao, data_hora, status) VALUES ({camila_id}, {wanderson_pid}, 'Instalação de Chuveiro Elétrico', '2023-10-12T09:00:00', 'Confirmado')")
    cursor.execute(f"INSERT INTO Agendamentos (cliente_id, prestador_id, servico_descricao, data_hora, status) VALUES ({camila_id}, {roberto_pid}, 'Montagem de Guarda-roupa', '2023-10-15T14:30:00', 'Pendente')")

    # Insert dummy notifications for Camila
    cursor.executescript(f'''
    INSERT INTO Notificacoes (usuario_id, titulo, mensagem, tipo, lida, data_criacao) VALUES 
    ({camila_id}, 'Agendamento Confirmado', 'O serviço Instalação de Chuveiro Elétrico foi confirmado por Wanderson Silva.', 'agendamento', 0, datetime('now', '-5 minutes')),
    ({camila_id}, 'Nova Mensagem', 'Você recebeu uma nova mensagem de Roberto Alves.', 'mensagem', 0, datetime('now', '-1 hours')),
    ({camila_id}, 'Bem-vindo ao Pjotão', 'Conclua seu perfil para ter uma melhor experiência no app.', 'sistema', 1, datetime('now', '-1 days'));
    ''')

    conn.commit()
    conn.close()
    print("Banco de dados populado com sucesso!")

if __name__ == '__main__':
    init_db()
