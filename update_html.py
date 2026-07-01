import os
import re

files = [
    'templates/home.html',
    'templates/chat.html',
    'templates/meus_agendamentos.html',
    'templates/perfil_prestador.html',
    'templates/agendamento.html',
    'templates/sucesso_agendamento.html',
    'templates/avaliacao.html',
    'templates/agradecimento_avalicao.html',
    'templates/login.html',
    'templates/cadastro.html'
]

body_tag = '<body class="bg-background text-on-background font-body-md antialiased h-[100dvh] w-full max-w-md mx-auto shadow-2xl overflow-hidden flex flex-col relative">\n{% include \'components/sidebar.html\' %}'

for f in files:
    if not os.path.exists(f): continue
    with open(f, 'r') as file:
        content = file.read()
    
    # Replace body
    content = re.sub(r'<body[^>]*>', body_tag, content)
    
    # Fix hardcoded sizes
    content = re.sub(r'w-\[390px\]', 'w-full', content)
    content = re.sub(r'h-\[884px\]', 'h-full', content)
    content = re.sub(r'style="width: 390px; height: 884px;.*?"', '', content)
    
    # Fix back buttons (avoid duplicate onclick)
    content = re.sub(r'(<button[^>]*?)(?<!onclick="history.back()")(>[^<]*<span class="material-symbols-outlined[^>]*>arrow_(left|back)</span>)', 
                     r'\1 onclick="history.back()"\2', content)
    content = re.sub(r'(<button[^>]*?)(?<!onclick="history.back()")(>[^<]*<span class="material-symbols-outlined[^>]*>close</span>)', 
                     r'\1 onclick="history.back()"\2', content)

    # Remove old bottom navs
    content = re.sub(r'<!-- BottomNavBar -->\s*<nav.*?</nav>', '', content, flags=re.DOTALL)
    content = re.sub(r'<nav aria-label="Navegação Principal" class="fixed bottom-0.*?</nav>', '', content, flags=re.DOTALL)
    content = re.sub(r'<nav class="fixed bottom-0.*?</nav>', '', content, flags=re.DOTALL)
    content = re.sub(r'<nav class="absolute bottom-0.*?</nav>', '', content, flags=re.DOTALL)
    
    # Ensure includes are clean
    content = content.replace("{% include 'components/sidebar.html' %}\n{% include 'components/sidebar.html' %}", "{% include 'components/sidebar.html' %}")
    content = content.replace("{% include 'components/bottom_nav.html' %}", "")
    
    # Add bottom nav to appropriate files
    if f in ['templates/home.html', 'templates/meus_agendamentos.html']:
        content = content.replace('<script src="/static/js/app.js"></script>', '{% include \'components/bottom_nav.html\' %}\n<script src="/static/js/app.js"></script>')

    with open(f, 'w') as file:
        file.write(content)
print("Done")
