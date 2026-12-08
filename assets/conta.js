// Conta do Mago MFC: login único (Firebase Auth, e-mail e senha) para todo o site.
// Usado pela página inicial (status, Entrar/Sair), Favoritos, Leitor de Exames e Receitas A e B/B2.
//
// Leveza: o Firebase só é baixado se já houver sessão salva neste navegador, ou quando a pessoa pede para entrar,
// ou quando a página chama MagoConta.carregar() (ferramentas que precisam da conta para funcionar).
//
// Carregar como script comum, no fim do <body>, antes dos scripts da página que usam window.MagoConta.
//
// API (window.MagoConta):
//   estado()          'carregando' | 'anonimo' | 'logado' | 'indisponivel'
//   usuario()         usuário do Firebase (ou null)
//   aoMudar(fn)       fn(usuario, estado) agora (se já se sabe o estado) e a cada mudança; devolve função para cancelar
//   carregar()        Promise<{ app, auth, A }>: Firebase App + Auth prontos (A = módulo firebase-auth)
//   abrir(modo)       abre a janela de login ('entrar' ou 'criar'); se já está logado, mostra a conta e o botão Sair
//   sair()            encerra a sessão em todas as páginas
//   token()           Promise<string|null>: ID token do usuário logado (para as funções Netlify)
//   VERSAO_FIREBASE   endereço base dos módulos do Firebase (use o mesmo para importar o Firestore)
//
// Marcação declarativa (sem JS na página):
//   [data-conta-entrar]  abre a janela em "Entrar"      [data-conta-criar]  abre em "Criar conta"
//   [data-conta-sair]    sai da conta                   [data-conta-email]  recebe o e-mail do usuário logado
//   [data-conta-se="logado anonimo ..."]  só aparece nesses estados (usa a classe "hidden")
(function () {
    if (window.MagoConta) return;
    var V = 'https://www.gstatic.com/firebasejs/11.6.1/';
    var estado = 'carregando', user = null, ouvintes = [], fb = null, dlg = null, modoDlg = 'entrar', dlgVista = '';

    // ---------- Estado e avisos ----------
    function mudar(novoEstado, u) {
        estado = novoEstado; user = u || null;
        aplicarMarcacao();
        pintarPilula();
        if (dlg && dlg.open && vistaDialogo() !== dlgVista) desenharDialogo(); // não apaga o que a pessoa está digitando
        ouvintes.slice().forEach(function (fn) { try { fn(user, estado); } catch (e) { console.error(e); } });
    }
    function aoMudar(fn) {
        ouvintes.push(fn);
        if (estado !== 'carregando') { try { fn(user, estado); } catch (e) { console.error(e); } }
        return function () { var i = ouvintes.indexOf(fn); if (i >= 0) ouvintes.splice(i, 1); };
    }

    // ---------- Firebase sob demanda ----------
    function haSessaoSalva() {
        return new Promise(function (res) {
            if (!window.indexedDB) return res(false);
            var req, novo = false;
            try { req = indexedDB.open('firebaseLocalStorageDb'); } catch (e) { return res(false); }
            req.onupgradeneeded = function (e) { novo = true; e.target.transaction.abort(); }; // não cria o banco à toa
            req.onerror = function () { res(false); };
            req.onsuccess = function () {
                var db = req.result;
                if (novo || !db.objectStoreNames.contains('firebaseLocalStorage')) { db.close(); return res(false); }
                try {
                    var c = db.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').count();
                    c.onsuccess = function () { db.close(); res(c.result > 0); };
                    c.onerror = function () { db.close(); res(false); };
                } catch (e) { db.close(); res(false); }
            };
        });
    }
    function carregar() {
        if (fb) return fb;
        fb = (async function () {
            var resp = await fetch('/.netlify/functions/get-firebase-config');
            var cfg = resp.ok ? await resp.json() : null;
            if (!cfg || !cfg.apiKey) throw new Error('Firebase sem configuração');
            var m = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js')]);
            var fa = m[0], A = m[1];
            var app = fa.getApps().length ? fa.getApp() : fa.initializeApp(cfg);
            var auth = A.getAuth(app);
            auth.languageCode = 'pt-BR';
            await new Promise(function (pronto) {
                var primeiro = true;
                A.onAuthStateChanged(auth, function (u) {
                    mudar(u ? 'logado' : 'anonimo', u);
                    if (primeiro) { primeiro = false; pronto(); }
                });
            });
            return { app: app, auth: auth, A: A };
        })();
        fb.catch(function (e) {
            console.warn('Conta indisponível:', e);
            fb = null; // permite tentar de novo depois
            mudar('indisponivel', null);
        });
        return fb;
    }
    function iniciar() {
        haSessaoSalva().then(function (tem) {
            if (tem) carregar().catch(function () {});
            else if (!fb) mudar('anonimo', null);
        });
    }
    // Entrou em outra aba enquanto esta estava aberta sem Firebase: confere ao voltar para esta aba
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && !fb && estado === 'anonimo') {
            haSessaoSalva().then(function (tem) { if (tem) carregar().catch(function () {}); });
        }
    });

    function sair() {
        if (!fb) { mudar('anonimo', null); return Promise.resolve(); }
        return fb.then(function (f) { return f.A.signOut(f.auth); });
    }
    function token() {
        if (!fb || !user) return Promise.resolve(null);
        return fb.then(function (f) { return f.auth.currentUser ? f.auth.currentUser.getIdToken() : null; });
    }

    // ---------- Marcação declarativa ----------
    function aplicarMarcacao() {
        document.querySelectorAll('[data-conta-se]').forEach(function (el) {
            el.classList.toggle('hidden', el.getAttribute('data-conta-se').split(/\s+/).indexOf(estado) < 0);
        });
        document.querySelectorAll('[data-conta-email]').forEach(function (el) { el.textContent = user ? (user.email || 'sua conta') : ''; });
    }
    document.addEventListener('click', function (e) {
        var alvo = e.target.closest && e.target.closest('[data-conta-entrar],[data-conta-criar],[data-conta-sair]');
        if (!alvo) return;
        e.preventDefault();
        if (alvo.hasAttribute('data-conta-sair')) sair();
        else abrir(alvo.hasAttribute('data-conta-criar') ? 'criar' : 'entrar');
    });

    // ---------- Cores (mesmo padrão das janelas de Contato e Apoio) ----------
    function escuro() {
        if (window.MagoTema) return window.MagoTema.escuro();
        return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    function cores() {
        return escuro()
            ? { fundo: '#1f2937', texto: '#f3f4f6', suave: '#9ca3af', borda: '#374151', campo: '#111827', btn: '#2563eb', btnTxt: '#fff', ok: '#6ee7b7', erro: '#fca5a5',
                sair: { fundo: 'rgba(248,113,113,.14)', borda: '#f87171', texto: '#fecaca' },
                anon: { fundo: 'rgba(96,165,250,.14)', borda: '#60a5fa', texto: '#bfdbfe' }, logado: { fundo: 'rgba(52,211,153,.12)', borda: '#34d399', texto: '#a7f3d0' } }
            : { fundo: '#ffffff', texto: '#111827', suave: '#6b7280', borda: '#d1d5db', campo: '#f9fafb', btn: '#1d4ed8', btnTxt: '#fff', ok: '#047857', erro: '#b91c1c',
                sair: { fundo: '#fef2f2', borda: '#f87171', texto: '#b91c1c' },
                anon: { fundo: '#eff6ff', borda: '#60a5fa', texto: '#1d4ed8' }, logado: { fundo: '#ecfdf5', borda: '#34d399', texto: '#047857' } };
    }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    // ---------- Botão no alto da página (barra #topo-acoes do assets/tema.js) ----------
    var pilula = null;
    function pintarPilula() {
        if (!pilula) return;
        var C = cores(), p = estado === 'logado' ? C.logado : C.anon;
        var nome = user && user.email ? user.email.split('@')[0] : '';
        if (estado === 'logado') {
            pilula.innerHTML = '👤<span class="mago-rot conta-nome">' + esc(nome) + '</span>';
            pilula.setAttribute('aria-label', 'Conectado como ' + (user.email || '') + '. Abrir conta e sair');
            pilula.title = 'Conectado como ' + (user.email || '');
        } else if (estado === 'carregando') {
            pilula.innerHTML = '👤<span class="mago-rot"> Conta…</span>';
            pilula.setAttribute('aria-label', 'Verificando sua conta');
            pilula.title = 'Verificando sua conta';
        } else {
            pilula.innerHTML = '👤<span class="mago-rot"> Entrar</span>'; // telas estreitas: só o ícone (a página inicial tem o botão grande)
            pilula.setAttribute('aria-label', 'Entrar na sua conta do Mago MFC');
            pilula.title = 'Entrar na sua conta (a mesma em todo o site)';
        }
        pilula.style.cssText = 'border:1px solid ' + p.borda + ';background:' + p.fundo + ';color:' + p.texto +
            ';font:600 13px/20px system-ui,sans-serif;border-radius:999px;padding:1px 12px;cursor:pointer;white-space:nowrap;width:auto;margin:0';
    }
    function criarPilula() {
        var caixa = window.MagoTema && window.MagoTema.acoes();
        if (!caixa) return; // página sem a barra do alto: o login aparece só onde a página o oferece
        pilula = document.createElement('button');
        pilula.type = 'button'; pilula.id = 'conta-topo'; pilula.setAttribute('data-conta', '');
        pilula.addEventListener('click', function () { abrir('entrar'); });
        var st = document.createElement('style');
        st.textContent = '@media print{[data-conta],#conta-dialogo{display:none !important}} #conta-topo .conta-nome{display:inline-block;margin-left:.3em;max-width:12ch;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom} @media(max-width:480px){#conta-topo .conta-nome{display:none}}';
        document.head.appendChild(st);
        pintarPilula();
        window.addEventListener('mago-tema', pintarPilula);
        caixa.appendChild(pilula); // fica por último, depois de Contato e Apoio
    }

    // ---------- Janela de login / conta ----------
    var MSG = {
        'auth/invalid-credential': 'E-mail ou senha incorretos.',
        'auth/wrong-password': 'E-mail ou senha incorretos.',
        'auth/user-not-found': 'E-mail ou senha incorretos.',
        'auth/invalid-email': 'E-mail inválido.',
        'auth/missing-password': 'Digite a senha.',
        'auth/email-already-in-use': 'Já existe uma conta com este e-mail. Use "Entrar".',
        'auth/weak-password': 'A senha deve ter 6 ou mais caracteres.',
        'auth/too-many-requests': 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.',
        'auth/network-request-failed': 'Sem conexão. Verifique a internet e tente de novo.',
        'auth/user-disabled': 'Esta conta foi desativada.'
    };
    function mensagemErro(e, padrao) { return (e && MSG[e.code]) || padrao; }

    function montarDialogo() {
        dlg = document.createElement('dialog');
        dlg.id = 'conta-dialogo';
        dlg.setAttribute('aria-labelledby', 'conta-titulo');
        dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        document.body.appendChild(dlg);
    }
    function vistaDialogo() { return estado === 'logado' ? 'conta' : estado === 'indisponivel' ? 'indisponivel' : 'login'; }
    function desenharDialogo() {
        var C = cores();
        var antes = dlg.querySelector('form'), em0 = antes ? antes.elements.email.value : '', se0 = antes ? antes.elements.senha.value : '';
        dlgVista = vistaDialogo();
        dlg.style.cssText = 'border:1px solid ' + C.borda + ';border-radius:16px;padding:20px;max-width:400px;width:calc(100% - 32px);background:' + C.fundo +
            ';color:' + C.texto + ';font:14px/1.5 system-ui,sans-serif';
        var campo = 'width:100%;box-sizing:border-box;margin:4px 0 12px;padding:10px;border:1px solid ' + C.borda + ';border-radius:8px;background:' + C.campo + ';color:' + C.texto + ';font:inherit;font-size:16px';
        var btn = 'flex:1;border:0;border-radius:8px;padding:10px;background:' + C.btn + ';color:' + C.btnTxt + ';font-weight:700;cursor:pointer;width:auto;margin:0';
        var sec = 'border:1px solid ' + C.borda + ';border-radius:8px;padding:10px 14px;background:transparent;color:inherit;cursor:pointer;width:auto;margin:0';
        var link = 'border:0;background:transparent;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;padding:0;width:auto;margin:0';
        var fechar = '<button type="button" data-fechar style="' + sec + '">Fechar</button>';

        if (estado === 'logado') {
            dlg.innerHTML =
                '<h2 id="conta-titulo" style="margin:0 0 4px;font-size:18px;font-weight:700">Sua conta</h2>' +
                '<p style="margin:0 0 4px">Conectado como <strong>' + esc(user.email || 'sua conta') + '</strong>.</p>' +
                '<p style="margin:0 0 16px;color:' + C.suave + '">A mesma conta vale em todo o Mago MFC: favoritos, Leitor de Exames e Receitas A e B/B2.</p>' +
                '<div style="display:flex;gap:8px"><button type="button" data-sair style="flex:1;border:1px solid ' + C.sair.borda + ';border-radius:8px;padding:10px;background:' + C.sair.fundo +
                ';color:' + C.sair.texto + ';font-weight:700;cursor:pointer;width:auto;margin:0">Sair da conta</button>' + fechar + '</div>';
            dlg.querySelector('[data-sair]').addEventListener('click', function () { sair().then(function () { dlg.close(); }); });
        } else {
            var criar = modoDlg === 'criar';
            dlg.innerHTML =
                '<h2 id="conta-titulo" style="margin:0 0 4px;font-size:18px;font-weight:700">' + (criar ? 'Criar conta' : 'Entrar') + '</h2>' +
                '<p style="margin:0 0 12px;color:' + C.suave + '">Uma conta só para todo o Mago MFC: sincroniza os favoritos e guarda o histórico do Leitor de Exames e das Receitas A e B/B2. As calculadoras continuam livres, sem login.</p>' +
                (estado === 'indisponivel' ? '<p style="margin:0 0 12px;color:' + C.erro + '">O serviço de contas não respondeu. Verifique a conexão e tente de novo.</p>' : '') +
                '<form data-form novalidate>' +
                '<label style="font-weight:600">E-mail<input name="email" type="email" autocomplete="username" required style="' + campo + '"></label>' +
                '<label style="font-weight:600">Senha' + (criar ? ' <span style="font-weight:400;color:' + C.suave + '">(6 ou mais caracteres)</span>' : '') +
                '<input name="senha" type="password" autocomplete="' + (criar ? 'new-password' : 'current-password') + '" required style="' + campo + '"></label>' +
                '<p data-status role="status" aria-live="polite" style="margin:0 0 8px;min-height:1.2em"></p>' +
                '<div style="display:flex;gap:8px"><button type="submit" data-enviar style="' + btn + '">' + (criar ? 'Criar conta' : 'Entrar') + '</button>' + fechar + '</div>' +
                '<p style="margin:12px 0 0;display:flex;flex-wrap:wrap;gap:4px 16px;color:' + C.suave + '">' +
                (criar ? '<span>Já tem conta? <button type="button" data-trocar style="' + link + '">Entrar</button></span>'
                       : '<span>Primeira vez? <button type="button" data-trocar style="' + link + '">Criar conta</button></span>' +
                         '<button type="button" data-esqueci style="' + link + '">Esqueci a senha</button>') +
                '</p></form>';
            var f = dlg.querySelector('form'), st = dlg.querySelector('[data-status]'), env = dlg.querySelector('[data-enviar]');
            f.elements.email.value = em0; f.elements.senha.value = se0;
            var aviso = function (txt, ok) { st.style.color = ok ? C.ok : C.erro; st.textContent = txt || ''; };
            dlg.querySelector('[data-trocar]').addEventListener('click', function () {
                var em = f.elements.email.value; modoDlg = criar ? 'entrar' : 'criar'; desenharDialogo();
                dlg.querySelector('[name=email]').value = em; dlg.querySelector(em ? '[name=senha]' : '[name=email]').focus();
            });
            var esq = dlg.querySelector('[data-esqueci]');
            if (esq) esq.addEventListener('click', async function () {
                var em = f.elements.email.value.trim();
                if (!em) { aviso('Digite seu e-mail acima e toque de novo em "Esqueci a senha".'); f.elements.email.focus(); return; }
                try {
                    var x = await carregar();
                    await x.A.sendPasswordResetEmail(x.auth, em);
                    aviso('Se houver uma conta com este e-mail, enviamos um link para criar uma nova senha.', true);
                } catch (e) { aviso(mensagemErro(e, 'Não foi possível enviar o e-mail agora. Tente novamente.')); }
            });
            f.addEventListener('submit', async function (e) {
                e.preventDefault();
                var em = f.elements.email.value.trim(), se = f.elements.senha.value;
                if (!em || !se) { aviso('Preencha e-mail e senha.'); return; }
                env.disabled = true; env.textContent = criar ? 'Criando…' : 'Entrando…'; aviso('');
                try {
                    var x = await carregar();
                    if (criar) await x.A.createUserWithEmailAndPassword(x.auth, em, se);
                    else await x.A.signInWithEmailAndPassword(x.auth, em, se);
                    dlg.close();
                } catch (err) {
                    if (dlg.contains(env)) { env.disabled = false; env.textContent = criar ? 'Criar conta' : 'Entrar'; }
                    aviso(mensagemErro(err, criar ? 'Não foi possível criar a conta agora. Tente novamente.' : 'Não foi possível entrar agora. Tente novamente.'));
                }
            });
        }
        dlg.querySelectorAll('[data-fechar]').forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
    }
    function abrir(modo) {
        if (modo) modoDlg = modo === 'criar' ? 'criar' : 'entrar';
        if (!dlg) montarDialogo();
        desenharDialogo();
        if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
        var c = dlg.querySelector('[name=email]'); if (c) c.focus();
        if (estado !== 'logado') carregar().catch(function () {}); // adianta o download enquanto a pessoa digita
    }
    // o tema mudou: redesenha a janela aberta com as novas cores
    window.addEventListener('mago-tema', function () { if (dlg && dlg.open) desenharDialogo(); });

    window.MagoConta = {
        estado: function () { return estado; },
        usuario: function () { return user; },
        aoMudar: aoMudar,
        carregar: carregar,
        abrir: abrir,
        sair: sair,
        token: token,
        VERSAO_FIREBASE: V
    };

    aplicarMarcacao();
    iniciar();
    // a pílula entra depois dos botões de Contato e Apoio (scripts "defer"), para ficar no fim da barra
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', criarPilula); else criarPilula();
})();
