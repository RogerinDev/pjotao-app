const API_BASE = '/api';

// --- Authentication State ---
let CURRENT_CLIENT_ID = sessionStorage.getItem('user_id');
let CURRENT_CLIENT_NOME = sessionStorage.getItem('user_nome');
let CURRENT_CLIENT_EMAIL = sessionStorage.getItem('user_email') || 'camila@pjotao.com';

// --- Navigation ---
function navigateTo(page) {
    window.location.href = page;
}

// --- Acessibilidade (a11y) ---
const a11yStyle = document.createElement('style');
a11yStyle.textContent = `
    html.high-contrast body { background-color: #121212 !important; color: #ffffff !important; }
    html.high-contrast .bg-surface, html.high-contrast .bg-white, html.high-contrast .bg-slate-50 { background-color: #000000 !important; border-color: #FFC107 !important; }
    html.high-contrast .text-on-surface, html.high-contrast .text-on-surface-variant, html.high-contrast .text-gray-800 { color: #ffffff !important; }
    html.high-contrast .bg-surface-variant { background-color: #333333 !important; }
    html.high-contrast .text-primary { color: #FFC107 !important; }
    html.high-contrast .border-surface-variant, html.high-contrast .border-outline-variant { border-color: #FFC107 !important; }
`;
document.head.appendChild(a11yStyle);

function applyAccessibilitySettings() {
    const fontSizeOffset = parseInt(localStorage.getItem('a11y_font_size') || '0');
    const highContrast = localStorage.getItem('a11y_high_contrast') === 'true';

    // Apply Font Size
    document.documentElement.classList.remove('text-base', 'text-lg', 'text-xl');
    if (fontSizeOffset === 0) document.documentElement.classList.add('text-base');
    else if (fontSizeOffset === 1) document.documentElement.classList.add('text-lg');
    else if (fontSizeOffset >= 2) document.documentElement.classList.add('text-xl');

    // Apply High Contrast
    if (highContrast) {
        document.documentElement.classList.add('high-contrast');
    } else {
        document.documentElement.classList.remove('high-contrast');
    }

    // Update UI if elements exist
    const toggle = document.getElementById('toggle-high-contrast');
    if (toggle) {
        toggle.checked = highContrast;
    }
}

window.changeFontSize = function(delta) {
    let current = parseInt(localStorage.getItem('a11y_font_size') || '0');
    current += delta;
    if (current < 0) current = 0;
    if (current > 2) current = 2; // Limit max zoom
    localStorage.setItem('a11y_font_size', current.toString());
    applyAccessibilitySettings();
};

window.toggleHighContrast = function(isActive) {
    localStorage.setItem('a11y_high_contrast', isActive.toString());
    applyAccessibilitySettings();
};

// Run immediately to prevent FOUC
applyAccessibilitySettings();

// --- Protected Routes Helper ---
function requireAuth() {
    if (!CURRENT_CLIENT_ID) {
        navigateTo('/login');
        return false;
    }
    return true;
}

// --- Global UX Heuristics (Toast & Loading) ---
window.showToast = function(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full text-sm font-bold shadow-lg z-50 transition-all transform translate-y-[-100%] opacity-0 flex items-center gap-2 ${
        type === 'success' ? 'bg-[#10b981] text-white' : 'bg-[#ef4444] text-white'
    }`;
    toast.innerHTML = `<span class="material-symbols-outlined text-[20px]">${type === 'success' ? 'check_circle' : 'error'}</span> ${message}`;
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.classList.remove('translate-y-[-100%]', 'opacity-0');
        toast.classList.add('translate-y-0', 'opacity-100');
    }, 10);
    
    // Animate out
    setTimeout(() => {
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('translate-y-[-100%]', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

window.setLoading = function(buttonId, isLoading, defaultText = 'Salvar') {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    if (isLoading) {
        btn.disabled = true;
        btn.dataset.originalText = btn.innerHTML;
        btn.innerHTML = `<span class="material-symbols-outlined animate-spin text-[20px]">progress_activity</span> <span class="text-sm">Carregando...</span>`;
        btn.classList.add('opacity-70', 'cursor-not-allowed');
    } else {
        btn.disabled = false;
        btn.innerHTML = btn.dataset.originalText || defaultText;
        btn.classList.remove('opacity-70', 'cursor-not-allowed');
    }
}

// --- Sidebar Hydration ---
function hydrateSidebar() {
    const avatar = document.getElementById('sidebar-avatar');
    const nome = document.getElementById('sidebar-nome');
    const footer = document.getElementById('sidebar-footer');
    
    if (!avatar || !nome || !footer) return;

    if (CURRENT_CLIENT_ID) {
        avatar.innerText = CURRENT_CLIENT_NOME ? CURRENT_CLIENT_NOME.charAt(0).toUpperCase() : 'U';
        nome.innerText = CURRENT_CLIENT_NOME || 'Usuário';
        
        const userTipo = sessionStorage.getItem('user_tipo') || 'cliente';
        
        // Avaliacao (both client and prestador have it now)
        const avaliacaoEl = document.getElementById('sidebar-avaliacao');
        const avaliacaoValEl = document.getElementById('sidebar-avaliacao-val');
        if (avaliacaoEl && avaliacaoValEl) {
            avaliacaoValEl.innerText = sessionStorage.getItem('user_avaliacao') || '5.0';
        }
        
        if (userTipo === 'prestador') {
            // Agenda Text and Route
            const agendaBtn = document.getElementById('sidebar-agenda-btn');
            const agendaText = document.getElementById('sidebar-agenda-text');
            if (agendaBtn && agendaText) {
                agendaText.innerText = 'Programação de Serviços';
                agendaBtn.setAttribute('data-route', '/agenda_prestador');
            }
        }
        
        footer.innerHTML = `
            <button id="btn-logout" class="w-full text-left p-3 hover:bg-error-container text-error rounded-xl font-semibold flex items-center gap-3 transition-colors active:scale-95"><span class="material-symbols-outlined">logout</span> Sair</button>
        `;
        
        document.getElementById('btn-logout').addEventListener('click', doLogout);
    } else {
        avatar.innerText = 'G';
        nome.innerText = 'Visitante';
        
        footer.innerHTML = `
            <button onclick="navigateTo('/login')" class="w-full text-left p-3 hover:bg-surface-variant text-primary rounded-xl font-semibold flex items-center gap-3 transition-colors active:scale-95"><span class="material-symbols-outlined">login</span> Entrar</button>
        `;
    }
}

function doLogout() {
    sessionStorage.clear();
    navigateTo('/home');
}

window.toggleSidebar = function(forceClose = false) {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (!sidebar || !backdrop) return;

    const isClosed = sidebar.classList.contains('-translate-x-full');
    if (forceClose || !isClosed) {
        sidebar.classList.add('-translate-x-full');
        backdrop.classList.add('opacity-0', 'pointer-events-none');
        backdrop.classList.remove('opacity-100');
    } else {
        sidebar.classList.remove('-translate-x-full');
        backdrop.classList.remove('opacity-0', 'pointer-events-none');
        backdrop.classList.add('opacity-100');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    let page = path.split('/').pop() || 'home'; 
    page = page.replace('.html', '');

    hydrateSidebar();

    // Setup generic sidebar click outside
    const backdrop = document.getElementById('sidebar-backdrop');
    if(backdrop) {
        backdrop.addEventListener('click', () => window.toggleSidebar(true));
    }

    // Hydrate Header Greeting
    const headerTitle = document.getElementById('header-title');
    if (headerTitle) {
        if (CURRENT_CLIENT_NOME) {
            headerTitle.innerHTML = `Olá, <span id="header-user-name">${CURRENT_CLIENT_NOME.split(' ')[0]}</span> 👋`;
        } else {
            headerTitle.innerHTML = `Bem-vindo ao Pjotão! 👋`;
        }
    }

    // Sidebar link routing handling with Auth
    document.querySelectorAll('.sidebar-link').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const route = e.currentTarget.getAttribute('data-route');
            if (route) {
                if (route !== '/home' && route !== '/login' && route !== '/' && !CURRENT_CLIENT_ID) {
                    navigateTo('/login');
                } else {
                    navigateTo(route);
                }
            }
        });
    });

    // Bottom Navigation Logic
    const bottomNavMenu = document.getElementById('btn-menu-bottom');
    if (bottomNavMenu) {
        bottomNavMenu.addEventListener('click', () => window.toggleSidebar());
    }

    const bottomNavPerfil = document.getElementById('btn-perfil-bottom');
    if (bottomNavPerfil) {
        bottomNavPerfil.addEventListener('click', () => {
            if (!CURRENT_CLIENT_ID) {
                navigateTo('/login');
            } else {
                const tipo = sessionStorage.getItem('user_tipo');
                if (tipo === 'prestador') {
                    navigateTo('/painel_prestador');
                } else {
                    navigateTo('/perfil_cliente'); 
                }
            }
        });
    }

    // --- HOME ---
    if (page === 'home' || page === '' || page === '/') {
        const section = document.getElementById('profissionais-container');
        if (section) {
            function loadPrestadores(categoria = '') {
                const url = categoria ? `${API_BASE}/prestadores?categoria=${categoria}` : `${API_BASE}/prestadores`;
                fetch(url)
                    .then(res => res.json())
                    .then(data => {
                        section.innerHTML = '';
                        if (data.length === 0) {
                            section.innerHTML = '<p class="text-center mt-8 text-on-surface-variant font-body-md">Nenhum profissional encontrado.</p>';
                            return;
                        }
                        data.forEach(p => {
                            const card = document.createElement('div');
                            card.className = 'prof-card bg-white rounded-2xl p-4 flex gap-4 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer active:scale-95 border border-outline-variant/30';
                            
                            card.innerHTML = `
                                <div class="relative w-20 h-20 shrink-0">
                                    <img class="w-full h-full rounded-xl object-cover" src="${p.foto_url || '/static/img/roberto.png'}">
                                    <div class="absolute -bottom-2 -right-2 bg-green-100 text-green-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-white shadow-sm flex items-center gap-1">
                                        <span class="w-1.5 h-1.5 rounded-full bg-green-600"></span> Hoje
                                    </div>
                                </div>
                                <div class="flex flex-col justify-center flex-1">
                                    <div class="flex justify-between items-start">
                                        <h3 class="font-title-lg text-[16px] text-on-surface leading-tight font-bold">${p.nome}</h3>
                                        <span class="bg-surface-container-low text-on-surface-variant text-[9px] uppercase font-bold px-1.5 py-0.5 rounded tracking-wider">${p.categoria}</span>
                                    </div>
                                    <p class="font-label-sm text-[12px] text-on-surface-variant mt-1 line-clamp-1">${p.descricao || 'Especialista local'}</p>
                                    <div class="flex items-center gap-3 mt-2">
                                        <div class="flex items-center gap-1">
                                            <span class="text-[14px]">⭐</span>
                                            <span class="font-bold text-[12px] text-on-surface">${p.avaliacao_media || '4.9'}</span>
                                            <span class="text-on-surface-variant text-[10px]">(120 av.)</span>
                                        </div>
                                        <div class="flex items-center gap-1 text-on-surface-variant">
                                            <span class="material-symbols-outlined text-[14px]">task_alt</span>
                                            <span class="text-[11px]">15 serv.</span>
                                        </div>
                                    </div>
                                </div>
                            `;
                            card.addEventListener('click', () => {
                                localStorage.setItem('selected_prestador_id', p.id);
                                localStorage.setItem('selected_prestador_usuario_id', p.usuario_id);
                                localStorage.setItem('selected_prestador_nome', p.nome);
                                navigateTo('/perfil_prestador');
                            });
                            section.appendChild(card);
                        });
                    });
            }

            loadPrestadores();

            const quickServicesContainer = document.getElementById('quick-services-container');
            if (quickServicesContainer) {
                const mockServices = [
                    { name: "Instalação de Chuveiro", price: "A partir de R$ 80", image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=300&q=80" },
                    { name: "Montagem de Móveis", price: "A partir de R$ 120", image: "https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=300&q=80" },
                    { name: "Pintura de Parede", price: "A partir de R$ 150", image: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=300&q=80" },
                    { name: "Limpeza Pesada", price: "A partir de R$ 200", image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=300&q=80" }
                ];

                mockServices.forEach(service => {
                    const card = document.createElement('div');
                    card.className = 'w-40 h-48 shrink-0 rounded-2xl snap-start relative overflow-hidden flex flex-col justify-end p-4 cursor-pointer shadow-sm hover:shadow-md active:scale-95 transition-all duration-200 border border-surface-variant group';
                    
                    card.innerHTML = `
                        <img src="${service.image}" alt="${service.name}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                        <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                        <div class="relative z-10 flex flex-col items-start gap-1.5">
                            <h3 class="font-title-lg text-[15px] text-white font-bold leading-tight drop-shadow-md">${service.name}</h3>
                            <span class="bg-primary/90 backdrop-blur-md text-on-primary text-[10px] font-bold px-2.5 py-1 rounded-lg shadow-sm border border-primary-fixed/20">${service.price}</span>
                        </div>
                    `;
                    
                    card.addEventListener('click', () => {
                        alert(`Buscando profissionais para: ${service.name}...`);
                    });
                    
                    quickServicesContainer.appendChild(card);
                });
            }

            const catButtons = document.querySelectorAll('.cat-btn');
            catButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const cat = e.currentTarget.getAttribute('data-cat');
                    loadPrestadores(cat);
                });
            });
        }
    }

    // --- LOGIN ---
    if (page === 'login') {
        const form = document.getElementById('form-login');
        const errorMsg = document.getElementById('error-msg');
        
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const email = document.getElementById('email').value;
                const senha = document.getElementById('senha').value;
                const btnSubmit = form.querySelector('button[type="submit"]');
                
                if (btnSubmit) window.setLoading(btnSubmit.id || 'btn-submit-login', true, 'Entrar');
                
                fetch(`${API_BASE}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, senha })
                })
                .then(res => res.json().then(data => ({ status: res.status, body: data })))
                .then(({ status, body }) => {
                    if (btnSubmit) window.setLoading(btnSubmit.id || 'btn-submit-login', false, 'Entrar');
                    
                    if (status === 200) {
                        sessionStorage.setItem('user_id', body.id);
                        sessionStorage.setItem('user_nome', body.nome);
                        sessionStorage.setItem('user_email', body.email);
                        sessionStorage.setItem('user_tipo', body.tipo);
                        navigateTo('/home');
                    } else {
                        errorMsg.innerText = body.error || 'Erro ao logar';
                        errorMsg.classList.remove('hidden');
                    }
                })
                .catch(() => {
                    if (btnSubmit) window.setLoading(btnSubmit.id || 'btn-submit-login', false, 'Entrar');
                    errorMsg.innerText = 'Erro de conexão';
                    errorMsg.classList.remove('hidden');
                });
            });
        }
    }

    // --- CADASTRO ---
    if (page === 'cadastro') {
        const form = document.getElementById('form-cadastro');
        const errorMsg = document.getElementById('error-msg');
        
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const nome = document.getElementById('nome').value;
                const email = document.getElementById('email').value;
                const senha = document.getElementById('senha').value;
                const btnSubmit = form.querySelector('button[type="submit"]');
                
                if (btnSubmit) window.setLoading(btnSubmit.id || 'btn-submit-cadastro', true, 'Criar Conta');
                
                fetch(`${API_BASE}/cadastro`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nome, email, senha })
                })
                .then(res => res.json().then(data => ({ status: res.status, body: data })))
                .then(({ status, body }) => {
                    if (btnSubmit) window.setLoading(btnSubmit.id || 'btn-submit-cadastro', false, 'Criar Conta');
                    
                    if (status === 200) {
                        sessionStorage.setItem('user_id', body.id);
                        sessionStorage.setItem('user_nome', body.nome);
                        sessionStorage.setItem('user_email', body.email);
                        sessionStorage.setItem('user_tipo', 'cliente');
                        navigateTo('/home');
                    } else {
                        errorMsg.innerText = body.error || 'Erro ao cadastrar';
                        errorMsg.classList.remove('hidden');
                    }
                })
                .catch(() => {
                    if (btnSubmit) window.setLoading(btnSubmit.id || 'btn-submit-cadastro', false, 'Criar Conta');
                    errorMsg.innerText = 'Erro de conexão';
                    errorMsg.classList.remove('hidden');
                });
            });
        }
    }

    // --- PERFIL CLIENTE ---
    if (page === 'perfil_cliente') {
        if (!requireAuth()) return;
        
        const avatar = document.getElementById('perfil-avatar');
        const nome = document.getElementById('perfil-nome');
        const email = document.getElementById('perfil-email');
        const btnLogout = document.getElementById('btn-logout-perfil');
        
        if(avatar) avatar.innerText = CURRENT_CLIENT_NOME ? CURRENT_CLIENT_NOME.charAt(0).toUpperCase() : 'C';
        if(nome) nome.innerText = CURRENT_CLIENT_NOME || 'Usuário';
        if(email) email.innerText = CURRENT_CLIENT_EMAIL;
        
        if(btnLogout) {
            btnLogout.addEventListener('click', doLogout);
        }
    }

    // --- PERFIL PRESTADOR ---
    if (page === 'perfil_prestador') {
        const prestadorId = localStorage.getItem('selected_prestador_id');
        if (prestadorId) {
            fetch(`${API_BASE}/prestadores/${prestadorId}`)
                .then(res => res.json())
                .then(data => {
                    if (data.error) return;
                    
                    const imgUrl = data.foto_url || '/static/img/roberto.png';
                    const elHeaderImg = document.getElementById('perfil-header-img');
                    if(elHeaderImg) elHeaderImg.src = imgUrl;
                    
                    const elImg = document.getElementById('perfil-img');
                    if(elImg) elImg.src = imgUrl;
                    
                    const elNome = document.getElementById('perfil-nome');
                    if(elNome) elNome.innerText = data.nome;
                    
                    const btnAgendar = document.getElementById('btn-agendar-bottom');
                    if (btnAgendar) {
                        btnAgendar.onclick = () => window.location.href = '/agendamento/' + prestadorId;
                    }
                    
                    const btnContatar = document.getElementById('btn-contatar-bottom');
                    if (btnContatar) {
                        btnContatar.onclick = () => window.location.href = '/chat/' + data.usuario_id;
                    }
                    
                    const elRating = document.getElementById('perfil-rating');
                    if(elRating) elRating.innerText = data.avaliacao_media || '4.9';
                    
                    const elRatingNum = document.getElementById('perfil-rating-num');
                    if(elRatingNum) elRatingNum.innerText = `(120 avaliações)`;
                    
                    const elSobre = document.getElementById('perfil-sobre');
                    if(elSobre) elSobre.innerText = data.descricao || 'Nenhuma descrição fornecida.';
                    
                    const tagsContainer = document.getElementById('perfil-tags');
                    if (tagsContainer) {
                        tagsContainer.innerHTML = '';
                        ['Residencial', 'Rápido', data.categoria].forEach(tag => {
                            const span = document.createElement('span');
                            span.className = 'px-3 py-1 bg-surface-container-high text-on-surface-variant text-[11px] font-bold rounded-full uppercase tracking-wider';
                            span.innerText = tag;
                            tagsContainer.appendChild(span);
                        });
                    }

                    const servicosContainer = document.getElementById('perfil-servicos');
                    if (servicosContainer) {
                        servicosContainer.innerHTML = '';
                        if (data.servicos && data.servicos.length > 0) {
                            data.servicos.forEach(srv => {
                                const el = document.createElement('div');
                                el.className = 'flex justify-between items-center bg-white p-3 rounded-xl border border-outline-variant/30 shadow-sm';
                                el.innerHTML = `
                                    <span class="font-semibold text-on-surface text-sm">${srv.nome_servico}</span>
                                    <span class="text-primary font-bold text-sm">R$ ${srv.preco_estimado.toFixed(2).replace('.', ',')}</span>
                                `;
                                servicosContainer.appendChild(el);
                            });
                        } else {
                            servicosContainer.innerHTML = '<p class="text-sm text-on-surface-variant">Nenhum serviço cadastrado.</p>';
                        }
                    }
                });
        }

        const btnContatar = document.getElementById('btn-contatar');
        if (btnContatar) {
            btnContatar.addEventListener('click', () => {
                if (requireAuth()) navigateTo('/chat');
            });
        }
        
        const btnAgendar = document.getElementById('btn-agendar');
        if (btnAgendar) {
            btnAgendar.addEventListener('click', () => {
                if (requireAuth()) navigateTo('/agendamento');
            });
        }
    }

    // --- AGENDAMENTO ---
    if (path.startsWith('/agendamento')) {
        if (!requireAuth()) return;

        // Extract ID from URL path (e.g. /agendamento/1)
        const pathParts = path.split('/');
        const prestadorId = pathParts[pathParts.length - 1];
        
        function applyFallback() {
            document.getElementById('agendamento-prestador-img').src = '/static/img/roberto.png';
            document.getElementById('agendamento-prestador-nome').innerText = 'Roberto Alves';
            document.getElementById('agendamento-prestador-rating').innerText = '4.9 (120 avaliações)';
        }

        if (prestadorId && !isNaN(prestadorId)) {
            fetch(`${API_BASE}/prestadores/${prestadorId}`)
                .then(res => {
                    if (!res.ok) throw new Error('Not found');
                    return res.json();
                })
                .then(data => {
                    if (data.error) {
                        applyFallback();
                        return;
                    }
                    const imgUrl = data.foto_url || '/static/img/roberto.png';
                    document.getElementById('agendamento-prestador-img').src = imgUrl;
                    document.getElementById('agendamento-prestador-nome').innerText = data.nome;
                    document.getElementById('agendamento-prestador-rating').innerText = data.avaliacao_media || '4.9 (120 avaliações)';
                })
                .catch(() => {
                    applyFallback();
                });
        } else {
            applyFallback();
        }

        // Set min date to today for the native date input
        const dateInput = document.getElementById('data-agendamento');
        if (dateInput) {
            const today = new Date().toISOString().split('T')[0];
            dateInput.setAttribute('min', today);
        }

        const confirmBtn = document.getElementById('btn-confirm-booking');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                
                const dataInput = document.getElementById('data-agendamento')?.value;
                const horaInput = document.getElementById('hora-agendamento')?.value;
                const tipoServico = document.getElementById('tipo-servico')?.value;
                const descricao = document.getElementById('agendamento-descricao')?.value || '';
                
                if (!dataInput || !horaInput) {
                    alert('Por favor, preencha a data e hora.');
                    return;
                }
                
                if (!tipoServico) {
                    alert('Por favor, selecione o Tipo de Serviço.');
                    return;
                }
                
                const servicoFinal = `[${tipoServico}] ${descricao}`.trim();
                
                try {
                    const res = await fetch(`${API_BASE}/agendamentos`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            cliente_id: CURRENT_CLIENT_ID,
                            prestador_id: prestadorId || '2', // Fallback to Roberto's ID (usually 2) if missing
                            servico_descricao: servicoFinal,
                            data_hora: `${dataInput}T${horaInput}:00`
                        })
                    });
                    if (res.status === 201 || res.status === 200) {
                        const prestadorNomeEl = document.getElementById('agendamento-prestador-nome');
                        const nomePrestador = prestadorNomeEl ? prestadorNomeEl.innerText : 'Profissional';
                        sessionStorage.setItem('ultimoAgendamento', JSON.stringify({ data: dataInput, hora: horaInput, prestador: nomePrestador }));
                        window.location.href = '/sucesso_agendamento';
                    } else {
                        const data = await res.json();
                        alert('Erro: ' + (data.error || 'Não foi possível agendar.'));
                    }
                } catch (err) {
                    alert('Erro de conexão ao tentar agendar.');
                }
            });
        }
    }

    // --- MEUS AGENDAMENTOS ---
    if (page === 'meus_agendamentos') {
        if (!requireAuth()) return;
        
        window.cancelarAgendamento = async function(agendamentoId) {
            if (confirm('Tem certeza que deseja cancelar este agendamento? Esta ação não pode ser desfeita.')) {
                try {
                    const res = await fetch(`${API_BASE}/agendamentos/cancelar/${agendamentoId}`, {
                        method: 'POST'
                    });
                    if (res.status === 200) {
                        alert('Agendamento cancelado com sucesso.');
                        loadAgendamentos();
                    } else {
                        const data = await res.json();
                        alert('Erro ao cancelar: ' + (data.error || 'Erro desconhecido.'));
                    }
                } catch (e) {
                    alert('Erro de conexão ao tentar cancelar.');
                }
            }
        };
        
        async function loadAgendamentos() {
            try {
                const res = await fetch(`${API_BASE}/agendamentos/${CURRENT_CLIENT_ID}`);
                const data = await res.json();
                console.log("Agendamentos JSON:", data);
                
                const containerProximos = document.getElementById('content-proximos');
                const containerHistorico = document.getElementById('content-historico');
                if (!containerProximos || !containerHistorico) return;
                
                containerProximos.innerHTML = '';
                containerHistorico.innerHTML = '';
                
                const hoje = new Date();
                let hasProximos = false;
                let hasHistorico = false;
                
                data.forEach(agendamento => {
                    const dataAgendamento = new Date(agendamento.data_hora);
                    const dataFormatada = dataAgendamento.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    const horaFormatada = dataAgendamento.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                    const imgUrl = agendamento.contraparte_foto || '/static/img/roberto.png';
                    
                    const statusAge = agendamento.status || 'Pendente';
                    const isCancelable = statusAge === 'Pendente' || statusAge === 'Confirmado';
                    const cancelarBtn = isCancelable ? `
                        <div class="mt-1 border-t border-outline-variant/30 pt-3">
                            <button onclick="cancelarAgendamento(${agendamento.id})" class="w-full text-center text-red-500 border border-red-500 hover:bg-red-50 font-label-lg font-bold py-2 rounded-lg transition-colors">
                                Cancelar Agendamento
                            </button>
                        </div>
                    ` : '';
                    
                    const cardHtml = `
                        <div class="bg-surface-container-lowest p-md rounded-xl shadow-sm border border-outline-variant/30 flex flex-col gap-3">
                            <div class="flex items-center gap-3">
                                <img src="${imgUrl}" class="w-12 h-12 rounded-full object-cover">
                                <div>
                                    <h3 class="font-title-lg text-title-lg text-on-surface">${agendamento.contraparte_nome || 'Usuário'}</h3>
                                    <p class="font-body-md text-body-md text-on-surface-variant">${agendamento.servico_descricao || 'Serviço'}</p>
                                </div>
                            </div>
                            <div class="flex items-center justify-between border-t border-outline-variant/30 pt-2 mt-1">
                                <div class="flex items-center gap-2 text-on-surface-variant">
                                    <span class="material-symbols-outlined text-sm">calendar_today</span>
                                    <span class="font-label-lg">${dataFormatada} às ${horaFormatada}</span>
                                </div>
                                <span class="px-2 py-1 bg-primary-container text-on-primary-container rounded-md font-label-sm uppercase">${statusAge}</span>
                            </div>
                            ${cancelarBtn}
                        </div>
                    `;
                    
                    const statusAge = agendamento.status || 'Pendente';
                    if (statusAge === 'Pendente' || statusAge === 'Confirmado') {
                        containerProximos.innerHTML += cardHtml;
                        hasProximos = true;
                    } else if (statusAge === 'Concluído' || statusAge === 'Cancelado') {
                        containerHistorico.innerHTML += cardHtml;
                        hasHistorico = true;
                    }
                });
                
                const emptyStateHtml = `
                    <div class="flex flex-col items-center justify-center p-8 text-center bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/30 mt-4">
                        <span class="material-symbols-outlined text-4xl text-on-surface-variant mb-2" style="font-variation-settings: 'FILL' 0;">event_busy</span>
                        <h3 class="font-title-lg text-on-surface mb-1">Nenhum agendamento</h3>
                        <p class="text-body-md text-on-surface-variant">Você ainda não tem agendamentos nesta aba.</p>
                    </div>
                `;
                
                if (!hasProximos) containerProximos.innerHTML = emptyStateHtml;
                if (!hasHistorico) containerHistorico.innerHTML = emptyStateHtml;
                
            } catch (error) {
                console.error("Erro ao carregar agendamentos:", error);
            }
        }
        
        loadAgendamentos();
    }

    // --- AVALIACAO ---
    if (page === 'avaliacao') {
        if (!requireAuth()) return;
        const stars = document.querySelectorAll('.flex.justify-center.gap-2.mb-8 button .material-symbols-outlined');
        let rating = 0;

        stars.forEach((star, index) => {
            star.parentElement.addEventListener('click', () => {
                rating = index + 1;
                stars.forEach((s, i) => {
                    if (i < rating) {
                        s.style.fontVariationSettings = "'FILL' 1";
                        s.classList.add('text-primary');
                        s.classList.remove('text-outline-variant');
                    } else {
                        s.style.fontVariationSettings = "'FILL' 0";
                        s.classList.remove('text-primary');
                        s.classList.add('text-outline-variant');
                    }
                });
            });
        });

        const sendBtn = document.querySelector('main > button.bg-primary');
        if (sendBtn) {
            sendBtn.addEventListener('click', () => {
                navigateTo('/agradecimento_avalicao');
            });
        }
    }

    // --- PAINEL PRESTADOR ---
    if (page === 'painel_prestador') {
        if (!requireAuth()) return;
        if (sessionStorage.getItem('user_tipo') !== 'prestador') {
            navigateTo('/home');
            return;
        }

        const inputDescricao = document.getElementById('input-descricao');
        const servicosContainer = document.getElementById('servicos-container');
        const btnAddServico = document.getElementById('btn-add-servico');
        const btnSalvar = document.getElementById('btn-salvar-perfil');
        let prestadorId = null;

        // Fetch user data (We need the provider ID). We'll assume the client ID maps to user_id, 
        // we can fetch the prestador data by user_id. Let's do a quick lookup via home logic or just hit a custom endpoint.
        // Actually, our API /api/prestadores doesn't filter by usuario_id directly, but let's fetch all and find ours.
        fetch(`${API_BASE}/prestadores`)
            .then(res => res.json())
            .then(data => {
                const me = data.find(p => p.usuario_id == CURRENT_CLIENT_ID);
                if (me) {
                    prestadorId = me.id;
                    // Load specific details including services
                    return fetch(`${API_BASE}/prestadores/${prestadorId}`);
                }
            })
            .then(res => res ? res.json() : null)
            .then(data => {
                if (data) {
                    inputDescricao.value = data.descricao || '';
                    if (data.servicos) {
                        data.servicos.forEach(srv => appendServicoRow(srv.nome_servico, srv.preco_estimado));
                    }
                }
            });

        function appendServicoRow(nome = '', preco = '') {
            const row = document.createElement('div');
            row.className = 'flex gap-2 items-center bg-white p-2 rounded-xl border border-outline-variant/30 shadow-sm';
            row.innerHTML = `
                <input type="text" class="flex-1 bg-transparent border-none text-sm focus:ring-0 px-2" placeholder="Ex: Pintura" value="${nome}" required>
                <input type="number" step="0.01" class="w-24 bg-surface-container-low rounded-lg border-none text-sm focus:ring-0 px-2 py-1.5" placeholder="R$ 0,00" value="${preco}" required>
                <button type="button" class="p-1 text-error hover:bg-error-container rounded-lg active:scale-95 transition-all" onclick="this.parentElement.remove()">
                    <span class="material-symbols-outlined text-[20px]">delete</span>
                </button>
            `;
            servicosContainer.appendChild(row);
        }

        if (btnAddServico) {
            btnAddServico.addEventListener('click', () => appendServicoRow());
        }

        if (btnSalvar) {
            btnSalvar.addEventListener('click', () => {
                if (!prestadorId) return;
                
                const descricao = inputDescricao.value;
                const rows = servicosContainer.querySelectorAll('div.flex.gap-2');
                const servicos = [];
                
                rows.forEach(r => {
                    const inputs = r.querySelectorAll('input');
                    if (inputs[0].value && inputs[1].value) {
                        servicos.push({
                            nome_servico: inputs[0].value,
                            preco_estimado: parseFloat(inputs[1].value)
                        });
                    }
                });

                window.setLoading('btn-salvar-perfil', true);
                fetch(`${API_BASE}/prestadores/${prestadorId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ descricao, servicos })
                })
                .then(res => res.json())
                .then(data => {
                    window.setLoading('btn-salvar-perfil', false);
                    if (data.status === 'success') {
                        window.showToast('Perfil atualizado com sucesso!', 'success');
                    } else {
                        window.showToast('Erro ao atualizar perfil', 'error');
                    }
                })
                .catch(() => {
                    window.setLoading('btn-salvar-perfil', false);
                    window.showToast('Erro de conexão', 'error');
                });
            });
        }
    }
});

// ---- DYNAMIC UI ADDITIONS ----
document.addEventListener('DOMContentLoaded', () => {
    // 1. Home Search Filter
    const searchInput = document.getElementById('search-input');
    const profContainer = document.getElementById('profissionais-container');
    const defaultHomeContent = document.getElementById('default-home-content');
    const emptyStateContent = document.getElementById('empty-state-content');
    const btnLimparBusca = document.getElementById('btn-limpar-busca');

    if (searchInput && profContainer && defaultHomeContent && emptyStateContent) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            const cards = profContainer.querySelectorAll('.prof-card');
            
            if (term.length === 0) {
                // Default State
                defaultHomeContent.classList.remove('hidden');
                emptyStateContent.classList.add('hidden');
                profContainer.parentElement.classList.remove('hidden');
                profContainer.parentElement.querySelector('h2').innerText = "Profissionais Recomendados";
                cards.forEach(card => card.style.display = '');
                return;
            }

            // Searching State
            defaultHomeContent.classList.add('hidden');
            profContainer.parentElement.querySelector('h2').innerText = "Resultados da Busca";
            let visibleCount = 0;
            
            cards.forEach(card => {
                const text = card.textContent.toLowerCase();
                if (text.includes(term)) {
                    card.style.display = '';
                    visibleCount++;
                } else {
                    card.style.display = 'none';
                }
            });

            // Empty State
            if (visibleCount === 0) {
                emptyStateContent.classList.remove('hidden');
                profContainer.parentElement.classList.add('hidden');
            } else {
                emptyStateContent.classList.add('hidden');
                profContainer.parentElement.classList.remove('hidden');
            }
        });

        if (btnLimparBusca) {
            btnLimparBusca.addEventListener('click', () => {
                searchInput.value = '';
                searchInput.dispatchEvent(new Event('input'));
            });
        }
    }

    // 2. Agendamento Radio Buttons
    const dayBtns = document.querySelectorAll('.day-btn');
    dayBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            dayBtns.forEach(b => {
                b.classList.remove('bg-primary-container', 'text-on-primary-container', 'font-semibold', 'shadow-md');
                b.classList.add('hover:bg-surface-container', 'text-surface-dim'); // basic reset
            });
            btn.classList.add('bg-primary-container', 'text-on-primary-container', 'font-semibold', 'shadow-md');
            btn.classList.remove('hover:bg-surface-container', 'text-surface-dim');
        });
    });

    const timeBtns = document.querySelectorAll('.time-btn');
    timeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            timeBtns.forEach(b => {
                b.classList.remove('border-2', 'border-primary', 'bg-primary-container', 'text-on-primary-container', 'font-semibold');
                b.classList.add('border-surface-variant', 'text-on-surface');
            });
            btn.classList.remove('border-surface-variant', 'text-on-surface');
            btn.classList.add('border-2', 'border-primary', 'bg-primary-container', 'text-on-primary-container', 'font-semibold');
        });
    });

    // 4. Painel Prestador - Image Previews via FileReader
    const handleImagePreview = (inputElement, targetImageElement, isBackground = false) => {
        if (!inputElement || !targetImageElement) return;
        inputElement.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    if (isBackground) {
                        targetImageElement.style.backgroundImage = `url(${e.target.result})`;
                    } else {
                        targetImageElement.src = e.target.result;
                        targetImageElement.classList.remove('opacity-0');
                        targetImageElement.classList.add('opacity-100');
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    };

    // 4.1 Foto de Perfil
    handleImagePreview(
        document.getElementById('input-foto-perfil'),
        document.getElementById('preview-foto-perfil')
    );

    // 4.2 Miniaturas de Serviços
    document.querySelectorAll('.file-servico').forEach(input => {
        const targetId = input.getAttribute('data-target');
        const targetImg = document.getElementById(targetId);
        handleImagePreview(input, targetImg);
    });

    // 4.3 Portfolio Add
    const inputPortfolioAdd = document.getElementById('input-portfolio-add');
    const portfolioGrid = document.getElementById('portfolio-grid');
    if (inputPortfolioAdd && portfolioGrid) {
        inputPortfolioAdd.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const newPhotoHtml = `
                    <div class="relative w-full aspect-square rounded-xl overflow-hidden group">
                        <img src="${event.target.result}" class="w-full h-full object-cover">
                        <button onclick="this.parentElement.remove()" class="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full active:scale-95"><span class="material-symbols-outlined text-[16px]">delete</span></button>
                    </div>`;
                    // Inserir antes do botão '+' (que é o parentElement do input)
                    inputPortfolioAdd.parentElement.insertAdjacentHTML('beforebegin', newPhotoHtml);
                    // Reset input
                    inputPortfolioAdd.value = '';
                };
                reader.readAsDataURL(file);
            }
        });
    }
});

// --- 5. MENSAGENS E CHAT (Inbox) ---
window.loadConversas = async () => {
        if (!CURRENT_CLIENT_ID) return;
        try {
            const response = await fetch(`/api/conversas?usuario_id=${CURRENT_CLIENT_ID}`);
            const conversas = await response.json();
            const conversasList = document.getElementById('conversas-list');
            const conversasEmpty = document.getElementById('conversas-empty');
            
            if (conversas.length === 0) {
                if (conversasEmpty) conversasEmpty.classList.remove('hidden');
                if (conversasList) conversasList.innerHTML = '';
                return;
            }
            
            if (conversasEmpty) conversasEmpty.classList.add('hidden');
            if (conversasList) {
                conversasList.innerHTML = conversas.map(c => `
                    <div onclick="navigateTo('/chat/${c.contato_id}')" class="flex items-center gap-4 p-3 bg-white rounded-2xl cursor-pointer hover:bg-surface-container-low transition-colors shadow-sm border border-outline-variant/30">
                        <div class="relative">
                            <img src="${c.contato_foto || '/static/img/roberto.png'}" class="w-14 h-14 rounded-full object-cover">
                            ${c.unread_count > 0 ? `<div class="absolute -top-1 -right-1 bg-error text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white">${c.unread_count}</div>` : ''}
                        </div>
                        <div class="flex-1 min-w-0">
                            <div class="flex justify-between items-center mb-1">
                                <h3 class="font-bold text-on-surface truncate">${c.contato_nome}</h3>
                                <span class="text-xs text-on-surface-variant shrink-0">${new Date(c.data_envio).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                            <p class="text-sm text-on-surface-variant truncate ${c.unread_count > 0 ? 'font-bold text-on-surface' : ''}">${c.ultima_mensagem}</p>
                        </div>
                    </div>
                `).join('');
            }
        } catch (error) {
            console.error("Erro ao carregar conversas:", error);
        }
    };

    // --- 6. CHAT DINÂMICO ---
    window.initChat = async (contatoId) => {
        if (!CURRENT_CLIENT_ID) return;
        
        let currentContato = null;

        const loadMessages = async () => {
            try {
                const res = await fetch(`/api/mensagens/${contatoId}?usuario_id=${CURRENT_CLIENT_ID}`);
                const messages = await res.json();
                
                const chatMessages = document.getElementById('chat-messages');
                if (!chatMessages) return;
                
                chatMessages.innerHTML = '';
                
                messages.forEach(msg => {
                    const isMe = msg.remetente_id == CURRENT_CLIENT_ID;
                    if (!isMe) currentContato = { nome: msg.remetente_nome, foto: msg.remetente_foto };
                    
                    const timeStr = new Date(msg.data_envio).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
                    
                    if (isMe) {
                        chatMessages.insertAdjacentHTML('beforeend', `
                        <div class="flex items-end gap-3 justify-end">
                            <div class="flex flex-1 flex-col gap-1 items-end">
                                <p class="text-on-surface-variant text-label-sm max-w-[280px] text-right font-label-sm pr-1">Você • ${timeStr}</p>
                                <p class="text-body-md font-body-md flex max-w-[280px] rounded-2xl rounded-br-sm px-4 py-3 bg-[#ffc107] text-[#000000] shadow-sm break-words">
                                    ${msg.conteudo}
                                </p>
                            </div>
                        </div>`);
                    } else {
                        chatMessages.insertAdjacentHTML('beforeend', `
                        <div class="flex items-end gap-3">
                            <div class="bg-center bg-no-repeat aspect-square bg-cover rounded-full w-10 shrink-0" style="background-image: url('${msg.remetente_foto || '/static/img/roberto.png'}')"></div>
                            <div class="flex flex-1 flex-col gap-1 items-start">
                                <p class="text-on-surface-variant text-label-sm max-w-[280px] font-label-sm pl-1">${msg.remetente_nome} • ${timeStr}</p>
                                <p class="text-body-md font-body-md flex max-w-[280px] rounded-2xl rounded-bl-sm px-4 py-3 bg-surface-container text-on-surface break-words">
                                    ${msg.conteudo}
                                </p>
                            </div>
                        </div>`);
                    }
                });
                chatMessages.scrollTop = chatMessages.scrollHeight;
            } catch (error) {
                console.error("Erro ao carregar mensagens:", error);
            }
        };

        await loadMessages();

        // Send logic
        const btnSend = document.getElementById('btn-send');
        const chatInput = document.getElementById('chat-input');
        
        const sendMsg = async () => {
            const conteudo = chatInput.value.trim();
            if (!conteudo) return;
            
            chatInput.value = ''; // clear immediately for UX
            
            try {
                await fetch('/api/mensagens', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        remetente_id: CURRENT_CLIENT_ID,
                        destinatario_id: contatoId,
                        conteudo: conteudo
                    })
                });
                await loadMessages();
            } catch (error) {
                console.error("Erro ao enviar mensagem:", error);
            }
        };

        if (btnSend && chatInput) {
            const newBtnSend = btnSend.cloneNode(true);
            btnSend.parentNode.replaceChild(newBtnSend, btnSend);
            newBtnSend.addEventListener('click', sendMsg);
            
            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') newBtnSend.click();
            });
        }
    };

    // --- 7. NOTIFICAÇÕES POLLING ---
    window.startNotificationPolling = () => {
        setInterval(async () => {
            if (!CURRENT_CLIENT_ID) return;
            try {
                const res = await fetch(`/api/notificacoes?usuario_id=${CURRENT_CLIENT_ID}`);
                if (!res.ok) return;
                const data = await res.json();
                
                const bellIconContainer = document.getElementById('header-bell-icon');
                const messagesNavContainer = document.getElementById('sidebar-messages-btn');
                
                const updateBadge = (container) => {
                    if (!container) return;
                    let badge = container.querySelector('.notification-badge');
                    if (data.unread_total > 0) {
                        if (!badge) {
                            badge = document.createElement('div');
                            badge.className = 'notification-badge w-3 h-3 bg-error rounded-full absolute top-1 right-2 border-2 border-white shadow-sm';
                            container.appendChild(badge);
                            container.classList.add('relative');
                        }
                    } else {
                        if (badge) badge.remove();
                    }
                };
                
                updateBadge(bellIconContainer);
                updateBadge(messagesNavContainer);
                
            } catch (e) {
                console.error("Erro no polling:", e);
            }
        }, 5000);
    };

    // Iniciar polling imediatamente
    window.startNotificationPolling();
