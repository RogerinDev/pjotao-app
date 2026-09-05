# 🚀 Pjotão - Marketplace de Serviços

O **Pjotão** é um Projeto de Web App feito para a matéria de **Design de Interação** do 4º Período de Sistemas De Informação do CEFET-MG Campus Varginha, é uma aplicação web focada em conectar clientes que precisam de reparos ou serviços locais com profissionais qualificados. O sistema atua como um marketplace dinâmico, fornecendo ferramentas tanto para quem contrata quanto para quem trabalha.

## ✨ Funcionalidades Principais

* **👥 Sistema Dual Role (Cliente e Prestador):** A interface e os recursos (Sidebar, Bottom Nav) se adaptam magicamente dependendo do tipo de usuário logado.
* **💬 Chat Funcional (Short Polling):** Sistema de mensageria assíncrono entre clientes e prestadores, com notificações visuais na interface e persistência em banco de dados relacional.
* **📅 Dashboard do Profissional:** Uma visão exclusiva para o prestador gerenciar sua agenda de serviços (Próximos vs. Histórico), com layout moderno em abas construído em Vanilla JS.
* **🖼️ Upload Otimizado (FileReader API):** Pré-visualização instantânea e nativa no navegador para troca de foto de perfil e adição de serviços ao portfólio.
* **🔍 Busca Responsiva:** Barra de pesquisa com estados gerenciados (Default, Searching, Empty State) baseada nas Heurísticas de Nielsen.

## 🛠️ Tecnologias Utilizadas

**Back-end:**
* [Python 3](https://www.python.org/)
* [Flask](https://flask.palletsprojects.com/) (Roteamento e API RESTful)
* [SQLite](https://www.sqlite.org/) (Banco de Dados Relacional com Integridade Referencial e Cascade)

**Front-end:**
* HTML5 e JavaScript Vanilla (Zero dependências pesadas)
* [Tailwind CSS](https://tailwindcss.com/) (Estilização utilitária e responsiva)

## ⚙️ Como rodar o projeto localmente

Siga o passo a passo abaixo para clonar e rodar o aplicativo na sua máquina:

1. **Clone o repositório:**
   ```bash
   git clone [https://github.com/RogerinDev/pjotao-app.git]

   2. **Crie e ative um ambiente virtual:**
   * **Linux/Mac:**
     ```bash
     python -m venv venv
     source venv/bin/activate
     ```
   * **Windows:**
     ```bash
     python -m venv venv
     venv\Scripts\activate
     ```

3. **Instale as dependências:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Inicialize o Banco de Dados:**
   ```bash
   python init_db.py
   ```

5. **Inicie o servidor Flask:**
   ```bash
   python app.py
   ```

6. **Acesse no navegador:**
   Abra `http://127.0.0.1:5000` ou acesse pelo IP local da sua rede caso queira testar em um dispositivo móvel.

---
*Desenvolvido como projeto acadêmico para a disciplina de Design de Interação - 4º período de Sistemas de Informação (CEFET-MG, Varginha).*
