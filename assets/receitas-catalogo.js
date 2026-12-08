/*
 * Lista de medicamentos e lógica de sugestões compartilhadas pelas páginas de receita
 * (receita-tipo-a.html e receita-tipo-b.html).
 *
 * Cada medicamento tem apresentações; cada apresentação tem forma, doses, posologias e a unidade
 * usada na quantidade. As sugestões de dose, quantidade e posologia saem só das apresentações
 * compatíveis com o que já foi digitado: escolheu gotas, só aparecem posologias em gotas.
 *
 * Fontes: Portaria SVS/MS 344/98 e atualizações (listas A1, A3, B1 e B2). Confira sempre a
 * apresentação disponível na farmácia/REMUME.
 */
(function () {
    // Unidades: chave -> [singular, plural, feminino]
    var UNIDADES = {
        comprimido: ['comprimido', 'comprimidos', false],
        capsula: ['cápsula', 'cápsulas', true],
        solucao: ['frasco', 'frascos', false],
        injetavel: ['ampola', 'ampolas', true],
        adesivo: ['adesivo', 'adesivos', false]
    };
    var QTDS = {
        comprimido: [10, 14, 15, 20, 28, 30, 45, 60, 90, 120],
        capsula: [10, 14, 15, 20, 28, 30, 45, 60, 90, 120],
        solucao: [1, 2, 3],
        injetavel: [5, 10, 20, 30],
        adesivo: [5, 10, 15]
    };
    var LIMITE_QTD = { comprimido: 999, capsula: 999, solucao: 10, injetavel: 100, adesivo: 30 };
    // Usadas só quando o medicamento não está na lista (digitado livremente).
    var POSO_GERAIS = {
        comprimido: ['Tomar 1 comprimido por via oral à noite', 'Tomar 1 comprimido por via oral pela manhã', 'Tomar 1 comprimido por via oral de 12 em 12 horas', 'Tomar 1 comprimido por via oral de 8 em 8 horas'],
        capsula: ['Tomar 1 cápsula por via oral pela manhã', 'Tomar 1 cápsula por via oral à noite', 'Tomar 1 cápsula por via oral de 12 em 12 horas'],
        solucao: [],
        injetavel: [],
        adesivo: []
    };

    var CP = 'Comprimido', CLP = 'Comprimido de liberação prolongada';
    var MEDICAMENTOS = [
        // ---------- Notificação de Receita A (listas A1 e A3) ----------
        { nome: 'Sulfato de morfina', receita: 'A', apres: [
            { forma: CP, doses: ['10 mg', '30 mg'],
              poso: ['Tomar 1 comprimido por via oral de 4 em 4 horas', 'Tomar 1 comprimido por via oral de 4 em 4 horas se dor'] },
            { forma: 'Cápsula de liberação prolongada', doses: ['30 mg', '60 mg', '100 mg'],
              poso: ['Tomar 1 cápsula por via oral de 12 em 12 horas. Não abrir nem mastigar'] },
            { forma: 'Solução oral', doses: ['10 mg/mL'], vol: '60 mL', poso: [] },
            { forma: 'Solução injetável', doses: ['10 mg/mL'], poso: [] }
        ] },
        { nome: 'Cloridrato de metadona', receita: 'A', apres: [
            { forma: CP, doses: ['5 mg', '10 mg'],
              poso: ['Tomar 1 comprimido por via oral de 8 em 8 horas', 'Tomar 1 comprimido por via oral de 12 em 12 horas', 'Tomar 1/2 comprimido por via oral de 12 em 12 horas'] },
            { forma: 'Solução injetável', doses: ['10 mg/mL'], poso: [] }
        ] },
        { nome: 'Cloridrato de oxicodona', receita: 'A', apres: [
            { forma: CLP, doses: ['10 mg', '20 mg', '40 mg'],
              poso: ['Tomar 1 comprimido por via oral de 12 em 12 horas. Não partir nem mastigar'] }
        ] },
        { nome: 'Fentanila', receita: 'A', apres: [
            { forma: 'Adesivo transdérmico', doses: ['12 mcg/h', '25 mcg/h', '50 mcg/h', '75 mcg/h', '100 mcg/h'],
              poso: ['Aplicar 1 adesivo na pele a cada 72 horas, trocando o local de aplicação'] }
        ] },
        { nome: 'Cloridrato de metilfenidato', receita: 'A', apres: [
            { forma: CP, doses: ['10 mg'],
              poso: ['Tomar 1 comprimido por via oral pela manhã', 'Tomar 1 comprimido por via oral pela manhã e 1 ao meio-dia'] },
            { forma: CLP, doses: ['18 mg', '36 mg', '54 mg'],
              poso: ['Tomar 1 comprimido por via oral pela manhã. Não partir nem mastigar'] },
            { forma: 'Cápsula de liberação modificada', doses: ['10 mg', '20 mg', '30 mg', '40 mg'],
              poso: ['Tomar 1 cápsula por via oral pela manhã'] }
        ] },
        { nome: 'Dimesilato de lisdexanfetamina', receita: 'A', apres: [
            { forma: 'Cápsula', doses: ['30 mg', '50 mg', '70 mg'], poso: ['Tomar 1 cápsula por via oral pela manhã'] }
        ] },

        // ---------- Notificação de Receita B (lista B1) ----------
        { nome: 'Clonazepam', receita: 'B', apres: [
            { forma: CP, doses: ['0,5 mg', '2 mg'],
              poso: ['Tomar 1 comprimido por via oral à noite', 'Tomar 1/2 comprimido por via oral à noite', 'Tomar 1 comprimido por via oral de 12 em 12 horas'] },
            { forma: 'Solução oral (gotas)', doses: ['2,5 mg/mL'], vol: '20 mL',
              poso: ['Tomar 5 gotas por via oral à noite', 'Tomar 10 gotas por via oral à noite', 'Tomar 5 gotas por via oral de 12 em 12 horas'] }
        ] },
        { nome: 'Diazepam', receita: 'B', apres: [
            { forma: CP, doses: ['5 mg', '10 mg'],
              poso: ['Tomar 1 comprimido por via oral à noite', 'Tomar 1 comprimido por via oral de 12 em 12 horas', 'Tomar 1 comprimido por via oral de 8 em 8 horas'] }
        ] },
        { nome: 'Alprazolam', receita: 'B', apres: [
            { forma: CP, doses: ['0,25 mg', '0,5 mg', '1 mg', '2 mg'],
              poso: ['Tomar 1 comprimido por via oral à noite', 'Tomar 1 comprimido por via oral de 12 em 12 horas'] }
        ] },
        { nome: 'Lorazepam', receita: 'B', apres: [
            { forma: CP, doses: ['1 mg', '2 mg'],
              poso: ['Tomar 1 comprimido por via oral à noite', 'Tomar 1 comprimido por via oral de 12 em 12 horas'] }
        ] },
        { nome: 'Bromazepam', receita: 'B', apres: [
            { forma: CP, doses: ['3 mg', '6 mg'],
              poso: ['Tomar 1 comprimido por via oral à noite', 'Tomar 1 comprimido por via oral de 12 em 12 horas'] }
        ] },
        { nome: 'Clobazam', receita: 'B', apres: [
            { forma: CP, doses: ['10 mg', '20 mg'],
              poso: ['Tomar 1 comprimido por via oral à noite', 'Tomar 1 comprimido por via oral de 12 em 12 horas'] }
        ] },
        { nome: 'Nitrazepam', receita: 'B', apres: [
            { forma: CP, doses: ['5 mg'], poso: ['Tomar 1 comprimido por via oral à noite'] }
        ] },
        { nome: 'Fenobarbital', receita: 'B', apres: [
            { forma: CP, doses: ['50 mg', '100 mg'],
              poso: ['Tomar 1 comprimido por via oral à noite', 'Tomar 1 comprimido por via oral de 12 em 12 horas'] },
            { forma: 'Solução oral (gotas)', doses: ['40 mg/mL'], vol: '20 mL', poso: [] }
        ] },
        { nome: 'Hemitartarato de zolpidem', receita: 'B', apres: [
            { forma: CP, doses: ['10 mg'],
              poso: ['Tomar 1 comprimido por via oral ao deitar', 'Tomar 1/2 comprimido por via oral ao deitar'] },
            { forma: 'Comprimido sublingual', doses: ['5 mg'], poso: ['Dissolver 1 comprimido sob a língua ao deitar'] },
            { forma: CLP, doses: ['6,25 mg', '12,5 mg'], poso: ['Tomar 1 comprimido por via oral ao deitar. Não partir nem mastigar'] }
        ] },
        { nome: 'Midazolam', receita: 'B', apres: [
            { forma: CP, doses: ['7,5 mg', '15 mg'], poso: ['Tomar 1 comprimido por via oral ao deitar'] }
        ] },

        // ---------- Notificação de Receita B2 (anorexígenos) ----------
        { nome: 'Cloridrato de sibutramina', receita: 'B2', apres: [
            { forma: 'Cápsula', doses: ['10 mg', '15 mg'], poso: ['Tomar 1 cápsula por via oral pela manhã'] }
        ] },
        { nome: 'Cloridrato de anfepramona', receita: 'B2', apres: [
            { forma: CP, doses: ['25 mg'], poso: ['Tomar 1 comprimido por via oral antes do café da manhã e 1 antes do almoço'] },
            { forma: CLP, doses: ['75 mg'], poso: ['Tomar 1 comprimido por via oral pela manhã'] }
        ] },
        { nome: 'Femproporex', receita: 'B2', apres: [
            { forma: 'Cápsula', doses: ['25 mg'], poso: ['Tomar 1 cápsula por via oral pela manhã'] }
        ] },
        { nome: 'Mazindol', receita: 'B2', apres: [
            { forma: CP, doses: ['1 mg', '2 mg'], poso: ['Tomar 1 comprimido por via oral pela manhã'] }
        ] }
    ];

    var norm = function (t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };

    // Unidade de uma forma farmacêutica.
    function unidadeDaForma(forma) {
        var f = norm(forma);
        if (/adesivo/.test(f)) return 'adesivo';
        if (/injet|ampola/.test(f)) return 'injetavel';
        if (/solucao|gota|xarope|suspensao|frasco/.test(f)) return 'solucao';
        if (/capsula/.test(f)) return 'capsula';
        if (/comprimido/.test(f)) return 'comprimido';
        return null;
    }
    // Unidade que um texto livre (quantidade, posologia) indica, ou null se não indica nenhuma.
    function unidadeDoTexto(texto) {
        var t = norm(texto);
        if (!t) return null;
        if (/adesivo/.test(t)) return 'adesivo';
        if (/ampola|injet|subcutane|intramuscular|endovenos|intravenos/.test(t)) return 'injetavel';
        if (/gota|frasco|\bml\b|solucao|xarope/.test(t)) return 'solucao';
        if (/capsula/.test(t)) return 'capsula';
        if (/comprimido/.test(t)) return 'comprimido';
        return null;
    }
    // A posologia "Tomar 5 gotas" só serve para gotas; "Tomar 1 mL" serve para solução em mL, não para gotas.
    function posoCombina(poso, ap) {
        var u = unidadeDoTexto(poso);
        if (!u) return true;
        if (u !== unidadeDaForma(ap.forma)) return false;
        if (u === 'solucao') {
            var gotasAp = /gota/.test(norm(ap.forma)), gotasP = /gota/.test(norm(poso));
            if (gotasP && !gotasAp) return false;
        }
        return true;
    }

    function buscar(nome) {
        var n = norm(nome);
        if (!n) return null;
        for (var i = 0; i < MEDICAMENTOS.length; i++) if (norm(MEDICAMENTOS[i].nome) === n) return MEDICAMENTOS[i];
        for (i = 0; i < MEDICAMENTOS.length; i++) {
            var m = norm(MEDICAMENTOS[i].nome);
            if (m.indexOf(n) >= 0 || n.indexOf(m.split(' ').pop()) >= 0) return MEDICAMENTOS[i];
        }
        return null;
    }

    // Apresentações do medicamento compatíveis com o que já foi preenchido.
    // filtro: { forma, dose, textos: [qualquer texto que indique unidade, ex. quantidade ou posologia] }
    function apresentacoes(med, filtro) {
        if (!med) return [];
        filtro = filtro || {};
        var lista = med.apres.slice();
        var tenta = function (cond) { var r = lista.filter(cond); if (r.length) lista = r; };
        if (filtro.forma) {
            var f = norm(filtro.forma), uf = unidadeDaForma(filtro.forma);
            var exatas = lista.filter(function (a) { return norm(a.forma) === f; });
            if (exatas.length) lista = exatas; else if (uf) tenta(function (a) { return unidadeDaForma(a.forma) === uf; });
        }
        (filtro.textos || []).forEach(function (t) {
            var u = unidadeDoTexto(t);
            if (!u) return;
            tenta(function (a) { return unidadeDaForma(a.forma) === u && posoCombina(t, a); });
        });
        if (filtro.dose) {
            var d = norm(filtro.dose).replace(/\s+/g, '');
            tenta(function (a) { return a.doses.some(function (x) { return norm(x).replace(/\s+/g, '') === d; }); });
        }
        return lista;
    }

    var UNID = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
    var DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
    var CEM = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
    function extenso(n, fem) {
        if (n === 0) return 'zero';
        if (n === 100) return 'cem';
        var p = [], c = Math.floor(n / 100), r = n % 100;
        if (c) p.push(CEM[c]);
        if (r) {
            if (r < 20) p.push(UNID[r]);
            else p.push(DEZ[Math.floor(r / 10)] + (r % 10 ? ' e ' + UNID[r % 10] : ''));
        }
        var t = p.join(' e ');
        if (fem) t = t.replace(/\bum$/, 'uma').replace(/\bdois$/, 'duas').replace(/entos\b/g, 'entas');
        return t;
    }
    // "30 (trinta) comprimidos", "1 (um) frasco de 20 mL", "10 (dez) ampolas"
    function textoQtd(n, apOuForma) {
        var ap = typeof apOuForma === 'object' && apOuForma ? apOuForma : { forma: apOuForma || '' };
        var u = UNIDADES[unidadeDaForma(ap.forma) || 'comprimido'];
        return n + ' (' + extenso(n, u[2]) + ') ' + (n === 1 ? u[0] : u[1]) + (ap.vol ? ' de ' + ap.vol : '');
    }
    // Quantidades sugeridas para as apresentações (o número digitado vem primeiro).
    function quantidades(aps, digitado) {
        var r = [];
        aps.forEach(function (ap) {
            var u = unidadeDaForma(ap.forma) || 'comprimido';
            var ns = digitado > 0 && digitado < 1000 ? [digitado] : QTDS[u];
            // número digitado sem sentido para a unidade (ex.: 30 frascos) não vira sugestão
            ns.forEach(function (n) { if (n <= LIMITE_QTD[u]) r.push(textoQtd(n, ap)); });
        });
        return r;
    }
    function posologias(aps) {
        var r = [];
        aps.forEach(function (ap) { r = r.concat(ap.poso); });
        return r;
    }
    function doses(aps) {
        var r = [];
        aps.forEach(function (ap) { r = r.concat(ap.doses); });
        return r;
    }
    // Para medicamento fora da lista: posologias genéricas da unidade indicada (ou de comprimido).
    function posologiasGerais(unidade) {
        return unidade ? (POSO_GERAIS[unidade] || []) : POSO_GERAIS.comprimido;
    }
    // Filtra textos já usados (histórico) para manter só os da mesma unidade das apresentações.
    function filtrarPorApresentacao(textos, aps, unidade) {
        return textos.filter(function (t) {
            if (!t) return false;
            if (aps && aps.length) return !unidadeDoTexto(t) || aps.some(function (a) { return posoCombina(t, a); });
            var u = unidadeDoTexto(t);
            return !unidade || !u || u === unidade;
        });
    }

    window.ReceitasCatalogo = {
        MEDICAMENTOS: MEDICAMENTOS,
        norm: norm,
        buscar: buscar,
        apresentacoes: apresentacoes,
        unidadeDaForma: unidadeDaForma,
        unidadeDoTexto: unidadeDoTexto,
        extenso: extenso,
        textoQtd: textoQtd,
        quantidades: quantidades,
        posologias: posologias,
        doses: doses,
        posologiasGerais: posologiasGerais,
        filtrarPorApresentacao: filtrarPorApresentacao,
        nomes: function (receita) {
            var primeiro = MEDICAMENTOS.filter(function (m) { return m.receita === receita; });
            var resto = MEDICAMENTOS.filter(function (m) { return m.receita !== receita; });
            return primeiro.concat(receita === 'A' ? [] : resto.filter(function (m) { return m.receita !== 'A'; })).map(function (m) { return m.nome; });
        }
    };
})();
