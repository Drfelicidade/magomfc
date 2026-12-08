// Favoritos da página inicial: estrela em cada cartão (.card) e atalhos na seção #favoritos.
// Salva no navegador (localStorage). Se o usuário estiver logado no Firebase (mesmo login do Leitor de Exames),
// sincroniza também em usuarios/{uid}/preferencias/favoritos. Os favoritos são guardados pelo endereço (href) da ferramenta.
(function () {
    var CHAVE = 'mago-favoritos';
    var CHAVE_SYNC = 'mago-favoritos-sync'; // uid com que esta lista já foi sincronizada (depois disso a conta manda)
    var secao = document.getElementById('favoritos');
    if (!secao) return;
    var lista = document.getElementById('fav-lista');
    var vazio = document.getElementById('fav-vazio');
    var status = document.getElementById('fav-status');
    var btnOrganizar = document.getElementById('fav-organizar');
    var organizando = false;
    var aoMudar = null; // definido quando a sincronização com a conta está ativa

    function ler() {
        try { var v = JSON.parse(localStorage.getItem(CHAVE) || '[]'); return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : []; }
        catch (e) { return []; }
    }
    function gravarLocal(v) { try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch (e) { /* sem armazenamento: vale só nesta visita */ } }
    var favs = ler();

    // ---------- Cartões: mapa href -> dados e botão de estrela ----------
    var cartoes = {};
    var COR = /\b(?:hover:)?(?:bg|border)-(\w+)-(?:50|100)\b/g;
    document.querySelectorAll('.categoria .card').forEach(function (c) {
        var href = c.getAttribute('href');
        var h3 = c.querySelector('h3');
        if (!href || !h3) return;
        var cor = (c.className.match(/\bbg-(\w+)-50\b/) || [])[1] || 'gray';
        var pai = document.createElement('div');
        pai.className = 'card-fav relative';
        c.parentNode.insertBefore(pai, c);
        pai.appendChild(c);
        c.classList.add('h-full', 'pr-14');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'fav-estrela text-' + cor + '-900';
        b.addEventListener('click', function () { alternar(href); });
        pai.appendChild(b);
        cartoes[href] = { titulo: h3.textContent.trim(), classes: (c.className.match(COR) || []).join(' '), cor: cor, botao: b };
    });

    function alternar(href) {
        var i = favs.indexOf(href);
        if (i >= 0) favs.splice(i, 1); else favs.push(href);
        salvar();
    }
    function mover(href, passo) {
        var i = favs.indexOf(href), j = i + passo;
        if (i < 0 || j < 0 || j >= favs.length) return;
        favs.splice(i, 1);
        favs.splice(j, 0, href);
        salvar(href, passo);
    }
    function salvar(foco, passo) {
        gravarLocal(favs);
        desenhar(foco, passo);
        if (aoMudar) aoMudar(favs.slice());
    }

    // ---------- Desenho ----------
    function botaoMini(texto, rotulo, acao) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'fav-mini';
        b.textContent = texto;
        b.setAttribute('aria-label', rotulo);
        b.title = rotulo;
        b.addEventListener('click', acao);
        return b;
    }
    function desenhar(foco, passo) {
        var visiveis = favs.filter(function (h) { return cartoes[h]; }); // ferramenta que saiu da página: some dos atalhos
        lista.replaceChildren();
        visiveis.forEach(function (href, n) {
            var d = cartoes[href];
            var li = document.createElement('li');
            li.className = 'flex items-stretch rounded-xl border shadow-sm ' + d.classes;
            var a = document.createElement('a');
            a.href = href;
            a.className = 'flex-1 min-w-0 flex items-center px-4 py-3 font-semibold text-' + d.cor + '-900';
            a.textContent = d.titulo;
            li.appendChild(a);
            if (organizando) {
                var g = document.createElement('div');
                g.className = 'flex items-center pr-1';
                var antes = botaoMini('‹', 'Mover ' + d.titulo + ' para antes', function () { mover(href, -1); });
                var depois = botaoMini('›', 'Mover ' + d.titulo + ' para depois', function () { mover(href, 1); });
                antes.disabled = n === 0;
                depois.disabled = n === visiveis.length - 1;
                antes.dataset.acao = 'antes'; depois.dataset.acao = 'depois';
                g.appendChild(antes);
                g.appendChild(depois);
                g.appendChild(botaoMini('✕', 'Remover ' + d.titulo + ' dos favoritos', function () { alternar(href); }));
                g.querySelectorAll('button').forEach(function (b) { b.classList.add('text-' + d.cor + '-900'); });
                li.appendChild(g);
            }
            li.dataset.href = href;
            lista.appendChild(li);
        });
        vazio.classList.toggle('hidden', visiveis.length > 0);
        lista.classList.toggle('hidden', visiveis.length === 0);
        if (visiveis.length < 2 && organizando) organizando = false;
        btnOrganizar.classList.toggle('hidden', visiveis.length < 2);
        btnOrganizar.textContent = organizando ? 'Concluir' : 'Organizar';
        btnOrganizar.setAttribute('aria-pressed', organizando ? 'true' : 'false');
        Object.keys(cartoes).forEach(function (h) {
            var d = cartoes[h], on = favs.indexOf(h) >= 0;
            d.botao.textContent = on ? '★' : '☆';
            d.botao.classList.toggle('fav-on', on);
            d.botao.setAttribute('aria-pressed', on ? 'true' : 'false');
            d.botao.setAttribute('aria-label', on ? 'Remover ' + d.titulo + ' dos favoritos' : 'Adicionar ' + d.titulo + ' aos favoritos');
            d.botao.title = on ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
        });
        // mantém o foco no botão de mover depois de redesenhar (uso pelo teclado)
        if (foco && passo) {
            var li = lista.querySelector('li[data-href="' + CSS.escape(foco) + '"]');
            var b = li && li.querySelector('button[data-acao="' + (passo < 0 ? 'antes' : 'depois') + '"]');
            if (b && b.disabled) b = li.querySelector('button[data-acao="' + (passo < 0 ? 'depois' : 'antes') + '"]');
            if (b) b.focus();
        }
    }
    btnOrganizar.addEventListener('click', function () { organizando = !organizando; desenhar(); });
    window.addEventListener('storage', function (e) { if (e.key === CHAVE) { favs = ler(); desenhar(); } }); // outra aba
    desenhar();

    // ---------- Sincronização com a conta (Firebase) ----------
    // Só carrega o Firebase se já houver sessão salva neste navegador, para não pesar a página de quem não usa login.
    function haSessaoFirebase() {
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
    function mostrarStatus(html) { status.innerHTML = html; }
    var CONVITE = '<a href="leitor-exames.html" class="underline">Entre no Leitor de Exames</a> para sincronizar entre aparelhos.';

    async function sincronizar() {
        if (!(await haSessaoFirebase())) { mostrarStatus('Salvos neste navegador. ' + CONVITE); return; }
        var V = 'https://www.gstatic.com/firebasejs/11.6.1/';
        var resp = await fetch('/.netlify/functions/get-firebase-config');
        if (!resp.ok) throw new Error('config');
        var cfg = await resp.json();
        if (!cfg || !cfg.apiKey) throw new Error('config');
        var m = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);
        var fa = m[0], fauth = m[1], fs = m[2];
        var app = fa.getApps().length ? fa.getApp() : fa.initializeApp(cfg);
        var auth = fauth.getAuth(app), db = fs.getFirestore(app);
        var parar = null;
        fauth.onAuthStateChanged(auth, async function (user) {
            if (parar) { parar(); parar = null; }
            aoMudar = null;
            if (!user) { mostrarStatus('Salvos neste navegador. ' + CONVITE); return; }
            var ref = fs.doc(db, 'usuarios', user.uid, 'preferencias', 'favoritos');
            var timer = null;
            function enviar(v) {
                clearTimeout(timer);
                timer = setTimeout(function () {
                    timer = null;
                    fs.setDoc(ref, { lista: v, atualizado: fs.serverTimestamp() }).catch(function (e) {
                        console.warn('Favoritos: não foi possível salvar na conta.', e);
                        mostrarStatus('Salvos neste navegador (a conta não respondeu).');
                    });
                }, 400);
            }
            try {
                var snap = await fs.getDoc(ref);
                var remota = snap.exists() && Array.isArray(snap.data().lista) ? snap.data().lista.filter(function (x) { return typeof x === 'string'; }) : null;
                var jaSincronizado = localStorage.getItem(CHAVE_SYNC) === user.uid;
                var nova;
                if (remota && jaSincronizado) nova = remota; // a conta é a referência (inclui o que foi removido em outro aparelho)
                else if (remota) nova = remota.concat(favs.filter(function (h) { return remota.indexOf(h) < 0; })); // 1ª vez: junta os dois
                else nova = favs.slice();
                try { localStorage.setItem(CHAVE_SYNC, user.uid); } catch (e) { /* ignora */ }
                if (JSON.stringify(nova) !== JSON.stringify(favs)) { favs = nova; gravarLocal(favs); desenhar(); }
                if (!remota || JSON.stringify(nova) !== JSON.stringify(remota)) enviar(favs.slice());
                aoMudar = enviar;
                mostrarStatus('Sincronizados com sua conta.');
                // mudanças feitas em outro aparelho
                parar = fs.onSnapshot(ref, function (s) {
                    if (!s.exists() || s.metadata.hasPendingWrites) return;
                    var l = s.data().lista;
                    if (!Array.isArray(l)) return;
                    var txt = JSON.stringify(l);
                    if (timer !== null || txt === JSON.stringify(favs)) return; // há mudança local ainda por enviar
                    favs = l.filter(function (x) { return typeof x === 'string'; });
                    gravarLocal(favs);
                    desenhar();
                }, function (e) { console.warn('Favoritos: sincronização interrompida.', e); });
            } catch (e) {
                console.warn('Favoritos: não foi possível ler da conta.', e);
                mostrarStatus('Salvos neste navegador (não foi possível acessar a conta).');
            }
        });
    }
    sincronizar().catch(function () { mostrarStatus('Salvos neste navegador.'); });
})();
