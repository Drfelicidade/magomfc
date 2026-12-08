/*
 * Nomes e endereços em MAIÚSCULAS -> capitalização de nome próprio ("MARIA DAS DORES" -> "Maria das Dores").
 *
 * Usado nas receitas (campos de nome do paciente e endereço). Só mexe em texto que está todo em maiúsculas:
 * o que o usuário escreveu de propósito em caixa mista (ex.: "McDonald", "João da SILVA") fica como está.
 *   - Ao colar: se o texto colado está todo em maiúsculas, entra já convertido.
 *   - Ao sair do campo: se o campo inteiro ficou em maiúsculas (ex.: digitado com Caps Lock), é convertido.
 *
 * Regras (português do Brasil):
 *   - preposições e artigos de nomes ficam minúsculos no meio do texto: da, de, do, das, dos, e, di, du, del;
 *   - numerais romanos (II, III, IV, XV, XXIII...) e palavras com números (BR-101, 3B, KM12) ficam como estão;
 *   - no endereço: siglas sem vogal (QNM, SQS, CEP) e a UF no fim (- SP, /GO) ficam em maiúsculas;
 *     abreviações comuns viram Av., Apto, Bl., Qd., Lt., nº, s/n.
 */
(function () {
    var PARTICULAS = { da: 1, de: 1, 'do': 1, das: 1, dos: 1, e: 1, di: 1, du: 1, del: 1, della: 1, dello: 1, van: 1, von: 1 };
    // abreviações de endereço (sem ponto; o ponto digitado é mantido)
    var ABREV = {
        av: 'Av', r: 'R', tv: 'Tv', trav: 'Trav', al: 'Al', rod: 'Rod', est: 'Est', estr: 'Estr', pc: 'Pç', pca: 'Pça', 'pça': 'Pça',
        apto: 'Apto', apt: 'Apt', ap: 'Ap', bl: 'Bl', qd: 'Qd', qda: 'Qda', lt: 'Lt', cs: 'Cs', cj: 'Cj', conj: 'Conj', jd: 'Jd', jard: 'Jard',
        pq: 'Pq', res: 'Res', cond: 'Cond', ed: 'Ed', edif: 'Edif', st: 'St', sl: 'Sl', km: 'Km', loj: 'Loj', lj: 'Lj',
        sn: 's/n', 'nº': 'nº', 'n°': 'nº', 'no.': 'nº', 'nro': 'nº', 'num': 'nº',
        dr: 'Dr', dra: 'Dra', prof: 'Prof', profa: 'Profa', sr: 'Sr', sra: 'Sra', sto: 'Sto', sta: 'Sta', pe: 'Pe', gal: 'Gal', cel: 'Cel', ten: 'Ten', cap: 'Cap', mal: 'Mal', pres: 'Pres', gov: 'Gov', des: 'Des', eng: 'Eng'
    };
    var SEMPRE = { av: 1, tv: 1, apto: 1, apt: 1, bl: 1, qd: 1, qda: 1, lt: 1, cj: 1, conj: 1, jd: 1, km: 1, sn: 1, nro: 1, cond: 1, edif: 1, trav: 1, rod: 1 };
    var SIGLAS = { cep: 1, ubs: 1, usf: 1, esf: 1, inss: 1, sus: 1, cohab: 1, bnh: 1 };
    var UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
    var ROMANO = /^X{0,3}(IX|IV|V?I{0,3})$/; // até XXXIX: cobre os números de nomes (Pedro II) e de ruas (XV de Novembro)
    var LETRA = /[A-Za-zÀ-ÖØ-öø-ÿ]/;
    var VOGAL = /[AEIOUYÀ-ÆÈ-ÏÒ-ÖØ-Ýaeiouyà-æè-ïò-öø-ý]/;

    function minusc(s) { return s.toLocaleLowerCase('pt-BR'); }
    function maiusc(s) { return s.toLocaleUpperCase('pt-BR'); }

    // Texto "todo em maiúsculas": tem pelo menos duas letras e nenhuma minúscula.
    function emMaiusculas(t) {
        t = String(t || '');
        var letras = t.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g);
        return !!letras && letras.length >= 2 && t === maiusc(t) && t !== minusc(t);
    }

    // Primeira letra maiúscula, inclusive em partes ligadas por hífen ou apóstrofo (Maria-José, D'Ávila, Sant'Ana).
    function inicial(p) {
        return minusc(p).replace(/(^|[-'’])([^-'’])/g, function (m, sep, c) { return sep + maiusc(c); });
    }

    /*
     * Converte um texto em maiúsculas. opcoes.endereco = true liga as regras de endereço;
     * opcoes.continuacao = true quando o texto entra no meio de outro (ex.: colado depois de "Maria "),
     * para que "DA SILVA" vire "da Silva" e não "Da Silva".
     */
    function capitalizar(texto, opcoes) {
        opcoes = opcoes || {};
        var end = !!opcoes.endereco;
        // separa em palavras e o que está entre elas (espaços, vírgulas, travessões...)
        var partes = String(texto).split(/(\s+|[,;()]+|\s*[–—]\s*|\s+-\s+|\/(?=\s*[A-Za-zÀ-ÿ]{2}\s*$))/);
        var palavras = [];
        partes.forEach(function (p, i) { if (i % 2 === 0 && p) palavras.push(i); });
        var primeira = palavras.length ? palavras[0] : -1;
        palavras.forEach(function (i, n) {
            var p = partes[i];
            var semPonto = p.replace(/\.+$/, ''), ponto = p.slice(semPonto.length);
            var chave = minusc(semPonto);
            var anterior = partes.slice(0, i).join('').replace(/\s+$/, '').slice(-1);
            var proxima = n + 1 < palavras.length ? partes[palavras[n + 1]] : '';
            var ultima = n === palavras.length - 1;
            if (!LETRA.test(p)) return; // números, "123", "-"
            if (/\d/.test(p)) return; // BR-101, 3B, 1º, KM12: fica como está
            if (end && chave === 's/n') { partes[i] = 's/n'; return; }
            if (end && /^n[º°]$/i.test(semPonto)) { partes[i] = 'nº'; return; }
            if (end && /^no$/i.test(semPonto) && /^\d/.test(proxima)) { partes[i] = 'nº'; return; }
            // UF no fim do endereço ("- SP", "/GO", ", MG")
            if (end && ultima && semPonto.length === 2 && UFS.indexOf(maiusc(semPonto)) >= 0 && /[-\/,–—]/.test(anterior)) { partes[i] = maiusc(semPonto) + ponto; return; }
            if (semPonto.length >= 2 && ROMANO.test(maiusc(semPonto)) && i !== primeira) { partes[i] = maiusc(semPonto) + ponto; return; }
            // abreviações: as da lista SEMPRE mesmo sem ponto (APTO, BL, QD); as outras só com ponto (R., DR., ED.)
            if (end && ABREV[chave] && (ponto || SEMPRE[chave])) { partes[i] = ABREV[chave] + (/^(nº|s\/n)$/.test(ABREV[chave]) ? '' : ponto); return; }
            // siglas de endereço sem vogal (QNM, SQS, CJ) e algumas com vogal (CEP, UBS)
            if (end && (SIGLAS[chave] || semPonto.length >= 2 && !VOGAL.test(semPonto))) { partes[i] = maiusc(semPonto) + ponto; return; }
            // partículas minúsculas no meio, quando seguidas de outra palavra com letras
            var noMeio = i !== primeira || opcoes.continuacao;
            if (PARTICULAS[chave] && !ponto && noMeio && proxima && LETRA.test(proxima.charAt(0))) { partes[i] = chave; return; }
            partes[i] = inicial(semPonto) + ponto;
        });
        return partes.join('');
    }

    // Liga a conversão a um campo de texto.
    function ligar(campo, opcoes) {
        if (!campo || campo.dataset.nomesProprios) return;
        campo.dataset.nomesProprios = '1';
        opcoes = opcoes || {};
        function avisar() { campo.dispatchEvent(new Event('input', { bubbles: true })); }
        campo.addEventListener('paste', function (ev) {
            var dt = ev.clipboardData || window.clipboardData;
            var txt = dt && dt.getData('text');
            if (!txt || !emMaiusculas(txt)) return;
            ev.preventDefault();
            var ini = campo.selectionStart, fim = campo.selectionEnd;
            if (ini == null) { ini = fim = campo.value.length; }
            var antes = campo.value.slice(0, ini);
            var novo = capitalizar(txt.replace(/\s*[\r\n]+\s*/g, ' '), { endereco: opcoes.endereco, continuacao: /\S\s*$/.test(antes) });
            campo.setRangeText(novo, ini, fim, 'end');
            avisar();
        });
        campo.addEventListener('blur', function () {
            if (!emMaiusculas(campo.value)) return;
            var novo = capitalizar(campo.value, opcoes);
            if (novo !== campo.value) { campo.value = novo; avisar(); }
        });
    }

    // Para textos que chegam de outro jeito (ex.: receita antiga do histórico): converte só se estiver em maiúsculas.
    function ajustar(texto, opcoes) { return emMaiusculas(texto) ? capitalizar(texto, opcoes) : texto; }

    var api = { capitalizar: capitalizar, emMaiusculas: emMaiusculas, ajustar: ajustar, ligar: ligar };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.NomesProprios = api;
})();
