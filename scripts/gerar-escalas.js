// Gera as páginas das escalas e regras clínicas simples (CURB-65, Centor/McIsaac, CHA2DS2-VASc,
// PHQ-9, GAD-7, AUDIT-C, MDQ, Ottawa do tornozelo, IPSS e outras) a partir dos conteúdos definidos abaixo.
// Uso: node scripts/gerar-escalas.js
const fs = require('fs');
const raiz = __dirname + '/..';

// ---------- esqueleto comum ----------
function pagina({ arquivo, titulo, sub, hue, corpo, script, refs }) {
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${titulo}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        body { font-family: 'Inter', system-ui, sans-serif; background-color: #f0f4f8; }
        input:focus-visible, select:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }
    </style>
    <link rel="stylesheet" href="assets/tema-escuro.css" media="screen and (prefers-color-scheme: dark)">
    <script src="assets/tema.js"></script>
    <link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
    <link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
    <link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
</head>
<body class="bg-gray-100 min-h-screen p-4 md:p-8">
<main class="max-w-3xl mx-auto bg-white rounded-3xl shadow-xl overflow-hidden">
    <header class="bg-${hue}-700 p-6 md:p-8 text-white text-center">
        <h1 class="text-2xl md:text-4xl font-bold mb-2">${titulo}</h1>
        <p class="text-${hue}-100 text-sm md:text-base">${sub}</p>
        <a href="index.html" class="inline-flex items-center mt-5 px-5 py-2 bg-${hue}-800 hover:bg-${hue}-900 text-white text-sm font-medium rounded-full transition">&larr; Voltar ao Menu Principal</a>
    </header>
    <form id="form" class="p-6 md:p-8 space-y-6" onsubmit="return false">
${corpo}
        <div class="flex flex-wrap gap-3">
            <button type="button" id="btn-limpar" class="px-4 py-2 text-sm font-bold text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg transition">Limpar</button>
        </div>
        <div id="resultado" class="hidden p-5 rounded-2xl border-2 space-y-2" role="status" aria-live="polite"></div>
        <details class="text-sm text-gray-600">
            <summary class="cursor-pointer font-semibold">Referências e observações</summary>
            <ul class="list-disc pl-5 mt-2 space-y-1">
${refs.map(r => '                <li>' + r + '</li>').join('\n')}
            </ul>
        </details>
    </form>
</main>
<script>
const $ = id => document.getElementById(id);
const CORES = {
    verde: 'bg-green-50 border-green-500 text-green-800',
    amarelo: 'bg-yellow-50 border-yellow-400 text-yellow-800',
    laranja: 'bg-orange-50 border-orange-500 text-orange-800',
    vermelho: 'bg-red-50 border-red-500 text-red-800',
    azul: 'bg-blue-50 border-blue-500 text-blue-800',
    cinza: 'bg-gray-50 border-gray-300 text-gray-800'
};
function valorRadio(nome) {
    const el = document.querySelector('input[name="' + nome + '"]:checked');
    return el ? Number(el.value) : null;
}
function numero(id) {
    const v = $(id).value;
    return v === '' ? null : Number(v);
}
// Mostra o resultado; "linhas" são parágrafos (texto simples, sem HTML de terceiros)
function mostrar(cor, titulo, linhas, extras) {
    const r = $('resultado');
    r.className = 'p-5 rounded-2xl border-2 space-y-2 ' + CORES[cor];
    r.textContent = '';
    const h = document.createElement('p');
    h.className = 'text-2xl font-black';
    h.textContent = titulo;
    r.appendChild(h);
    (linhas || []).forEach(t => { const p = document.createElement('p'); p.className = 'text-sm font-medium'; p.textContent = t; r.appendChild(p); });
    (extras || []).forEach(x => {
        const p = document.createElement('p');
        p.className = 'text-sm font-bold mt-2 p-3 rounded-lg bg-red-100 text-red-900 border border-red-300';
        p.textContent = x; r.appendChild(p);
    });
}
function ocultar() { $('resultado').className = 'hidden'; }
function aviso(texto) {
    const r = $('resultado');
    r.className = 'p-4 rounded-2xl border-2 ' + CORES.cinza;
    r.textContent = texto;
}
$('form').addEventListener('input', () => atualizar());
$('form').addEventListener('change', () => atualizar());
$('btn-limpar').addEventListener('click', () => { $('form').reset(); ocultar(); });
${script}
</script>
<script src="assets/aviso.js" defer></script>
<script src="assets/apoio.js" defer></script>
<script src="assets/contato.js" defer></script>
</body>
</html>
`;
  fs.writeFileSync(`${raiz}/${arquivo}`, html);
  console.log('gerado', arquivo);
}

// ---------- componentes ----------
const check = (id, txt, ajuda) => `        <label class="flex items-start gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
            <input type="checkbox" id="${id}" class="w-5 h-5 mt-0.5 shrink-0">
            <span><span class="font-medium text-gray-800">${txt}</span>${ajuda ? `<span class="block text-sm text-gray-500">${ajuda}</span>` : ''}</span>
        </label>`;
const radio = (nome, rotulo, ops, ajuda) => `        <fieldset class="space-y-1">
            <legend class="font-semibold text-gray-800">${rotulo}</legend>${ajuda ? `\n            <p class="text-sm text-gray-500">${ajuda}</p>` : ''}
${ops.map(([t, v]) => `            <label class="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer"><input type="radio" name="${nome}" value="${v}" class="w-5 h-5 shrink-0"> <span>${t}</span></label>`).join('\n')}
        </fieldset>`;
const num = (id, rotulo, ajuda, extra) => `        <div>
            <label for="${id}" class="block font-semibold text-gray-800 mb-1">${rotulo}</label>
            <input type="number" id="${id}" inputmode="decimal" ${extra || ''} class="w-full p-3 border border-gray-300 rounded-xl text-lg">${ajuda ? `\n            <p class="text-sm text-gray-500 mt-1">${ajuda}</p>` : ''}
        </div>`;
const nota = txt => `        <p class="text-sm p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">${txt}</p>`;

const FREQ = [['Nenhuma vez', 0], ['Vários dias', 1], ['Mais da metade dos dias', 2], ['Quase todos os dias', 3]];

// ======================= CURB-65 =======================
pagina({
  arquivo: 'calculadora-curb65.html',
  titulo: 'Calculadora CURB-65',
  sub: 'Gravidade da pneumonia adquirida na comunidade e local de tratamento',
  hue: 'sky',
  corpo: [
    check('conf', 'Confusão mental (desorientação nova no tempo, no espaço ou na pessoa)'),
    num('ureia', 'Ureia (mg/dL)', 'Ponto se acima de 50 mg/dL (critério das diretrizes brasileiras). O critério original é ureia acima de 7 mmol/L (cerca de 42 mg/dL), o que equivale a BUN acima de 19 mg/dL.', 'min="0"'),
    num('fr', 'Frequência respiratória (irpm)', 'Ponto se 30 ou mais.', 'min="0"'),
    num('pas', 'Pressão arterial sistólica (mmHg)', 'Ponto se sistólica abaixo de 90 mmHg ou diastólica igual ou abaixo de 60 mmHg.', 'min="0"'),
    num('pad', 'Pressão arterial diastólica (mmHg)', '', 'min="0"'),
    num('idade', 'Idade (anos)', 'Ponto se 65 anos ou mais.', 'min="0" max="120"'),
    nota('Uso em pneumonia adquirida na comunidade confirmada ou suspeita, em adultos. O escore ajuda, mas não substitui o julgamento clínico: saturação de O₂ abaixo de 90%, comorbidade descompensada, incapacidade de usar via oral e fatores sociais também pesam na decisão de internar.')
  ].join('\n'),
  script: `
function atualizar() {
    const conf = $('conf').checked ? 1 : 0;
    const ureia = numero('ureia'), fr = numero('fr'), pas = numero('pas'), pad = numero('pad'), idade = numero('idade');
    const u = ureia !== null && ureia > 50 ? 1 : 0;
    const r = fr !== null && fr >= 30 ? 1 : 0;
    const b = (pas !== null && pas < 90) || (pad !== null && pad <= 60) ? 1 : 0;
    const i = idade !== null && idade >= 65 ? 1 : 0;
    const faltam = [];
    if (ureia === null) faltam.push('ureia');
    if (fr === null) faltam.push('frequência respiratória');
    if (pas === null && pad === null) faltam.push('pressão arterial');
    if (idade === null) faltam.push('idade');
    if (faltam.length === 4 && !conf) { ocultar(); return; }
    const crb = conf + r + b + i;
    const total = crb + u;
    let cor, titulo, txt;
    if (total <= 1) { cor = 'verde'; titulo = 'CURB-65: ' + total + ' ponto(s), baixo risco'; txt = 'Mortalidade em 30 dias de cerca de 1,5%. Em geral, tratamento ambulatorial, se não houver hipoxemia, comorbidade descompensada, fatores sociais desfavoráveis ou incapacidade de usar via oral.'; }
    else if (total === 2) { cor = 'amarelo'; titulo = 'CURB-65: 2 pontos, risco intermediário'; txt = 'Mortalidade de cerca de 9%. Considerar internação (mesmo que curta) ou seguimento hospitalar.'; }
    else { cor = 'vermelho'; titulo = 'CURB-65: ' + total + ' pontos, alto risco'; txt = 'Mortalidade de cerca de 22% ou mais. Indicar internação; com 4 ou 5 pontos, avaliar UTI.'; }
    const linhas = [txt, 'Critérios: confusão ' + conf + ', ureia ' + u + ', FR ' + r + ', PA ' + b + ', idade ' + i + '.',
        'CRB-65 (sem ureia, útil quando não há exame): ' + crb + ' ponto(s). ' + (crb === 0 ? 'Baixo risco, tratamento domiciliar provável.' : crb <= 2 ? 'Considerar encaminhamento hospitalar.' : 'Risco alto, encaminhar com urgência.')];
    if (faltam.length) linhas.push('Campos não preenchidos (contam como zero): ' + faltam.join(', ') + '.');
    mostrar(cor, titulo, linhas);
}`,
  refs: [
    'Lim WS et al. Thorax 2003;58:377-82 (escore original) e diretrizes da British Thoracic Society.',
    'Diretrizes brasileiras para pneumonia adquirida na comunidade em adultos imunocompetentes (SBPT, 2009): ureia acima de 50 mg/dL.',
    'As taxas de mortalidade são aproximadas e vêm da validação original; variam entre populações.'
  ]
});

// ======================= Centor / McIsaac =======================
pagina({
  arquivo: 'calculadora-centor-mcisaac.html',
  titulo: 'Centor modificado (McIsaac)',
  sub: 'Probabilidade de faringoamigdalite estreptocócica em pacientes com dor de garganta',
  hue: 'amber',
  corpo: [
    check('exsudato', 'Exsudato ou edema nas amígdalas'),
    check('linfonodo', 'Linfonodos cervicais anteriores dolorosos ou aumentados'),
    check('febre', 'Febre (história de temperatura acima de 38 °C)'),
    check('semtosse', 'Ausência de tosse'),
    radio('idade', 'Faixa etária', [['3 a 14 anos (+1)', 1], ['15 a 44 anos (0)', 0], ['45 anos ou mais (−1)', -1]], 'O escore não se aplica a menores de 3 anos.'),
    nota('Aplicar em pacientes com dor de garganta aguda. Não use para quem tem sinais de infecção viral evidente (coriza, rouquidão, conjuntivite, úlceras orais) como decisão isolada, nem para suspeita de abscesso ou complicação.')
  ].join('\n'),
  script: `
function atualizar() {
    const idade = valorRadio('idade');
    if (idade === null) { aviso('Selecione a faixa etária para calcular.'); return; }
    const total = ['exsudato', 'linfonodo', 'febre', 'semtosse'].filter(id => $(id).checked).length + idade;
    let cor, prob, conduta;
    if (total <= 0) { cor = 'verde'; prob = '1 a 2,5%'; conduta = 'Não testar nem prescrever antibiótico.'; }
    else if (total === 1) { cor = 'verde'; prob = '5 a 10%'; conduta = 'Não testar nem prescrever antibiótico.'; }
    else if (total === 2) { cor = 'amarelo'; prob = '11 a 17%'; conduta = 'Testar (teste rápido ou cultura) e tratar apenas se positivo.'; }
    else if (total === 3) { cor = 'laranja'; prob = '28 a 35%'; conduta = 'Testar e tratar se positivo; considerar tratamento empírico se o teste não estiver disponível.'; }
    else { cor = 'vermelho'; prob = '51 a 53%'; conduta = 'Testar; considerar antibiótico empírico se o teste não estiver disponível.'; }
    mostrar(cor, 'Escore ' + total + ': probabilidade de estreptococo de ' + prob, [conduta,
        'Se tratar, a penicilina benzatina intramuscular em dose única ou a amoxicilina por via oral por 10 dias são as opções habituais; evite antibiótico para dor de garganta sem indicação.']);
}`,
  refs: [
    'McIsaac WJ et al. CMAJ 1998;158:75-83 e JAMA 2004;291:1587-95 (probabilidades por escore).',
    'IDSA (Shulman 2012): não tratar empiricamente sem teste positivo, quando o teste está disponível.',
    'Faringite estreptocócica é autolimitada; o tratamento reduz a duração dos sintomas e previne febre reumática.'
  ]
});

// ======================= CHA2DS2-VASc =======================
pagina({
  arquivo: 'calculadora-chads-vasc.html',
  titulo: 'Calculadora CHA₂DS₂-VASc',
  sub: 'Risco de AVC em fibrilação atrial não valvar e indicação de anticoagulação',
  hue: 'rose',
  corpo: [
    radio('sexo', 'Sexo', [['Masculino', 'M'], ['Feminino (+1)', 'F']]),
    radio('idade', 'Idade', [['Menos de 65 anos (0)', 0], ['65 a 74 anos (+1)', 1], ['75 anos ou mais (+2)', 2]]),
    check('icc', 'Insuficiência cardíaca ou disfunção ventricular esquerda (+1)'),
    check('has', 'Hipertensão arterial (+1)'),
    check('dm', 'Diabetes mellitus (+1)'),
    check('avc', 'AVC, AIT ou tromboembolismo prévio (+2)'),
    check('vasc', 'Doença vascular (infarto prévio, doença arterial periférica ou placa aórtica) (+1)'),
    nota('Vale para fibrilação atrial não valvar. Com estenose mitral moderada a grave ou prótese valvar mecânica, a anticoagulação com varfarina está indicada independentemente do escore. Veja também a <a class="underline" href="calculadora-has-bled.html">calculadora HAS-BLED</a>.')
  ].join('\n'),
  script: `
function atualizar() {
    const sexo = document.querySelector('input[name="sexo"]:checked');
    const idade = valorRadio('idade');
    if (!sexo || idade === null) { aviso('Selecione o sexo e a idade para calcular.'); return; }
    const fem = sexo.value === 'F' ? 1 : 0;
    const comorb = ($('icc').checked ? 1 : 0) + ($('has').checked ? 1 : 0) + ($('dm').checked ? 1 : 0) + ($('avc').checked ? 2 : 0) + ($('vasc').checked ? 1 : 0);
    const semSexo = comorb + idade;
    const total = semSexo + fem;
    let cor, titulo, txt;
    if (semSexo === 0) { cor = 'verde'; titulo = 'Baixo risco'; txt = 'Anticoagulação não é recomendada (sem fatores de risco além do sexo).'; }
    else if (semSexo === 1) { cor = 'amarelo'; titulo = 'Risco intermediário'; txt = 'Considerar anticoagulação oral, avaliando risco de sangramento e a preferência do paciente.'; }
    else { cor = 'vermelho'; titulo = 'Alto risco'; txt = 'Anticoagulação oral recomendada, salvo contraindicação. Os anticoagulantes diretos são preferidos à varfarina na FA não valvar.'; }
    mostrar(cor, 'CHA₂DS₂-VASc: ' + total + ' ponto(s). ' + titulo, [txt,
        'O sexo feminino conta ponto, mas isoladamente não indica anticoagulação: a decisão usa o escore sem o ponto do sexo (' + semSexo + ').',
        'Antes de iniciar, calcule o risco de sangramento (HAS-BLED) e corrija os fatores modificáveis (pressão, álcool, AINEs).']);
}`,
  refs: [
    'Lip GYH et al. Chest 2010;137:263-72 (escore original).',
    'Diretriz de Fibrilação Atrial da ESC 2020 (recomendação por escore e sexo) e Diretriz Brasileira de Fibrilação Atrial (SBC).',
    'A ESC 2024 propõe o CHA₂DS₂-VA (sem o critério de sexo); nesta calculadora o critério de decisão já desconta o ponto do sexo.'
  ]
});

// ======================= PHQ-9 =======================
const PHQ = [
  'Pouco interesse ou pouco prazer em fazer as coisas',
  'Se sentir para baixo, deprimido(a) ou sem perspectiva',
  'Dificuldade para pegar no sono ou permanecer dormindo, ou dormir mais do que o costume',
  'Se sentir cansado(a) ou com pouca energia',
  'Falta de apetite ou comer demais',
  'Se sentir mal consigo mesmo(a), ou achar que é um fracasso ou que decepcionou a família ou a si mesmo(a)',
  'Dificuldade para se concentrar nas coisas, como ler o jornal ou ver televisão',
  'Lentidão para se movimentar ou falar, a ponto de outras pessoas perceberem, ou o oposto: estar tão agitado(a) ou inquieto(a) que fica andando de um lado para o outro muito mais do que de costume',
  'Pensar em se ferir de alguma maneira ou que seria melhor estar morto(a)'
];
pagina({
  arquivo: 'questionario-phq9.html',
  titulo: 'Questionário PHQ-9',
  sub: 'Rastreio e gravidade de sintomas depressivos',
  hue: 'indigo',
  corpo: [
    '        <p class="text-gray-700">Nas <strong>últimas 2 semanas</strong>, com que frequência o(a) paciente foi incomodado(a) por cada problema abaixo?</p>',
    ...PHQ.map((t, i) => radio('q' + (i + 1), (i + 1) + '. ' + t, FREQ)),
    radio('func', 'Se algum problema foi assinalado, o quanto ele dificultou o trabalho, as tarefas de casa ou o convívio com as pessoas? (não entra no escore)',
      [['Nenhuma dificuldade', 0], ['Alguma dificuldade', 1], ['Muita dificuldade', 2], ['Extrema dificuldade', 3]]),
    nota('O PHQ-9 é uma ferramenta de rastreio e acompanhamento: o diagnóstico de depressão é clínico. Antes de iniciar antidepressivo, pergunte sobre episódios de mania ou hipomania; o <a class="underline" href="questionario-mdq.html">MDQ</a> ajuda a rastrear o espectro bipolar.')
  ].join('\n'),
  script: `
function atualizar() {
    let total = 0, respondidas = 0;
    for (let i = 1; i <= 9; i++) { const v = valorRadio('q' + i); if (v !== null) { total += v; respondidas++; } }
    if (respondidas === 0) { ocultar(); return; }
    if (respondidas < 9) { aviso(respondidas + ' de 9 perguntas respondidas. Responda todas para ver o resultado.'); return; }
    let cor, faixa, conduta;
    if (total <= 4) { cor = 'verde'; faixa = 'Sintomas mínimos'; conduta = 'Em geral não requer tratamento; reavaliar se houver queixa.'; }
    else if (total <= 9) { cor = 'verde'; faixa = 'Depressão leve'; conduta = 'Conduta expectante com reavaliação, orientação e medidas de apoio; considerar psicoterapia.'; }
    else if (total <= 14) { cor = 'amarelo'; faixa = 'Depressão moderada'; conduta = 'Plano de tratamento com psicoterapia e/ou antidepressivo, com seguimento próximo.'; }
    else if (total <= 19) { cor = 'laranja'; faixa = 'Depressão moderadamente grave'; conduta = 'Tratamento ativo com antidepressivo e/ou psicoterapia; considerar apoio matricial ou encaminhamento.'; }
    else { cor = 'vermelho'; faixa = 'Depressão grave'; conduta = 'Iniciar tratamento sem demora e encaminhar ao serviço especializado (CAPS ou psiquiatria).'; }
    const linhas = [conduta, 'Pontuação de 10 ou mais sugere depressão maior provável (sensibilidade e especificidade cerca de 88%), a confirmar clinicamente.'];
    const extras = [];
    if (valorRadio('q9') > 0) extras.push('Item 9 positivo: avalie o risco de suicídio hoje (ideação, plano, meios, tentativas prévias), faça plano de segurança e restrinja o acesso a meios letais. Apoio: CVV 188 (24 h) e SAMU 192 em emergência.');
    mostrar(cor, 'PHQ-9: ' + total + ' de 27. ' + faixa, linhas, extras);
}`,
  refs: [
    'Kroenke K, Spitzer RL, Williams JB. J Gen Intern Med 2001;16:606-13.',
    'Validação brasileira: Santos IS et al. Cad Saude Publica 2013;29:1533-43.',
    'Faixas de gravidade: 0-4, 5-9, 10-14, 15-19 e 20-27. Item 9 positivo exige avaliação de risco de suicídio, qualquer que seja o total.'
  ]
});

// ======================= GAD-7 =======================
const GAD = [
  'Sentir-se nervoso(a), ansioso(a) ou muito tenso(a)',
  'Não ser capaz de impedir ou de controlar as preocupações',
  'Preocupar-se muito com diversas coisas',
  'Dificuldade para relaxar',
  'Ficar tão agitado(a) que se torna difícil permanecer sentado(a)',
  'Ficar facilmente aborrecido(a) ou irritado(a)',
  'Sentir medo como se algo horrível fosse acontecer'
];
pagina({
  arquivo: 'questionario-gad7.html',
  titulo: 'Questionário GAD-7',
  sub: 'Rastreio e gravidade de ansiedade generalizada',
  hue: 'violet',
  corpo: [
    '        <p class="text-gray-700">Nas <strong>últimas 2 semanas</strong>, com que frequência o(a) paciente foi incomodado(a) por cada problema abaixo?</p>',
    ...GAD.map((t, i) => radio('q' + (i + 1), (i + 1) + '. ' + t, FREQ)),
    radio('func', 'Se algum problema foi assinalado, o quanto ele dificultou o trabalho, as tarefas de casa ou o convívio com as pessoas? (não entra no escore)',
      [['Nenhuma dificuldade', 0], ['Alguma dificuldade', 1], ['Muita dificuldade', 2], ['Extrema dificuldade', 3]]),
    nota('O GAD-7 rastreia transtorno de ansiedade generalizada e também detecta transtorno de pânico, fobia social e estresse pós-traumático. Ansiedade pode ter causas orgânicas (tireoide, cafeína, medicamentos, álcool): investigue. Veja também o <a class="underline" href="questionario-phq9.html">PHQ-9</a>.')
  ].join('\n'),
  script: `
function atualizar() {
    let total = 0, respondidas = 0;
    for (let i = 1; i <= 7; i++) { const v = valorRadio('q' + i); if (v !== null) { total += v; respondidas++; } }
    if (respondidas === 0) { ocultar(); return; }
    if (respondidas < 7) { aviso(respondidas + ' de 7 perguntas respondidas. Responda todas para ver o resultado.'); return; }
    let cor, faixa, conduta;
    if (total <= 4) { cor = 'verde'; faixa = 'Ansiedade mínima'; conduta = 'Sem indicação de tratamento; reavaliar se houver queixa.'; }
    else if (total <= 9) { cor = 'verde'; faixa = 'Ansiedade leve'; conduta = 'Orientação, medidas de manejo do estresse e reavaliação.'; }
    else if (total <= 14) { cor = 'amarelo'; faixa = 'Ansiedade moderada'; conduta = 'Avaliação clínica para confirmar o transtorno; considerar psicoterapia e/ou tratamento medicamentoso.'; }
    else { cor = 'laranja'; faixa = 'Ansiedade grave'; conduta = 'Tratamento ativo e seguimento próximo; considerar encaminhamento ao serviço especializado.'; }
    mostrar(cor, 'GAD-7: ' + total + ' de 21. ' + faixa, [conduta,
        'Pontuação de 10 ou mais é o ponto de corte para avaliação adicional (sensibilidade 89% e especificidade 82% para ansiedade generalizada), a confirmar clinicamente.',
        'Investigue causas orgânicas, uso de substâncias e depressão associada (PHQ-9).']);
}`,
  refs: [
    'Spitzer RL et al. Arch Intern Med 2006;166:1092-7.',
    'Kroenke K et al. Ann Intern Med 2007;146:317-25 (uso na atenção primária). Há versão validada para o português do Brasil (Moreno AL et al., 2016).',
    'Faixas: 0-4 mínima, 5-9 leve, 10-14 moderada e 15-21 grave.'
  ]
});

// ======================= MDQ =======================
// Texto: versão brasileira validada (B-MDQ), apêndice de Castelo MS et al., Rev Bras Psiquiatr 2010 (acesso aberto, CC BY).
// O item 9 (mais ativo / fez mais coisas) não consta do apêndice publicado: texto adaptado da tradução usada em
// Soares OT (tese, USP, 2010), no estilo verbal do restante da versão. Marcado com * na página.
const MDQ = [
  'você se sentia tão bem ou tão para cima a ponto das outras pessoas pensarem que você não estava no seu jeito normal, ou você estava tão para cima a ponto de se envolver em problemas?',
  'você ficava tão irritado a ponto de gritar com as pessoas ou começava brigas ou discussões?',
  'você se sentia muito mais confiante em você mesmo do que o normal?',
  'você dormia menos que de costume e nem sequer sentia falta do sono?',
  'você falava muito mais ou falava mais rápido que o seu normal?',
  'os pensamentos corriam rapidamente em sua cabeça ou você não conseguia acalmar sua mente?',
  'você se distraía com tanta facilidade com as coisas ao seu redor, a ponto de ter dificuldade em manter a concentração ou o foco em uma atividade?',
  'você se sentia com muito mais energia que o seu normal?',
  'você ficava muito mais ativo ou fazia muito mais coisas do que o seu normal? *',
  'você ficava mais dado com as pessoas e mais expansivo que o seu normal, por exemplo, telefonava para os amigos no meio da noite?',
  'você ficava mais interessado em sexo que o normal?',
  'você fazia coisas que não eram comuns para você ou que faziam outras pessoas pensarem que você era exagerado, bobo ou se arriscava mais?',
  'gastar dinheiro causava problemas para você ou para sua família?'
];
pagina({
  arquivo: 'questionario-mdq.html',
  titulo: 'Questionário MDQ (Transtorno Bipolar)',
  sub: 'Questionário de Transtornos do Humor (MDQ): rastreio de transtorno do espectro bipolar, versão brasileira validada',
  hue: 'purple',
  corpo: [
    nota('Instrumento de <strong>rastreio</strong>, não de diagnóstico. Texto da <strong>versão brasileira validada</strong> (B-MDQ; Castelo et al., 2010). Marque os itens em que o(a) paciente respondeu <strong>sim</strong>.'),
    '        <p class="text-gray-700"><strong>Pergunta 1.</strong> Já ocorreu algum período na sua vida em que seu jeito de ser mudou? E que…</p>',
    ...MDQ.map((t, i) => check('s' + (i + 1), (i + 1) + '. … ' + t)),
    radio('simult', 'Pergunta 2. Se você marcou SIM em mais de uma das perguntas acima, várias delas ocorreram durante o mesmo período de tempo?', [['Sim', 1], ['Não', 0]], 'Só é necessária se houver 7 ou mais itens marcados.'),
    radio('impacto', 'Pergunta 3. Até que ponto o problema o afetou, como sentir-se incapaz de trabalhar, ter dificuldades com a família, com dinheiro ou problemas com a justiça, envolver-se em discussões ou brigas?', [['Nenhum problema', 0], ['Problema pouco grave', 1], ['Problema mais ou menos grave', 2], ['Problema muito grave', 3]], 'Só é necessária se houver 7 ou mais itens marcados. Para os critérios originais, «mais ou menos grave» e «muito grave» correspondem a problema moderado ou sério.'),
    '        <p class="text-gray-700"><strong>Informações complementares</strong> (fora do instrumento e do escore):</p>',
    check('fam', 'Parente consanguíneo com transtorno bipolar (maníaco-depressivo)'),
    check('diag', 'Já recebeu o diagnóstico de transtorno bipolar de um profissional de saúde')
  ].join('\n'),
  script: `
function atualizar() {
    let n = 0;
    for (let i = 1; i <= 13; i++) if ($('s' + i).checked) n++;
    const simult = valorRadio('simult'), impacto = valorRadio('impacto');
    if (n === 0 && simult === null && impacto === null && !$('fam').checked && !$('diag').checked) { ocultar(); return; }
    const br = n >= 8;
    const fam = $('fam').checked ? ' História familiar de transtorno bipolar.' : '';
    const diag = $('diag').checked ? ' Diagnóstico prévio de transtorno bipolar referido.' : '';
    const pre = 'MDQ (versão brasileira): ' + n + '/13 sintomas';
    const nomesImp = ['nenhum problema', 'problema pouco grave', 'problema mais ou menos grave', 'problema muito grave'];
    const linhaBr = 'Corte da versão brasileira validada (8 ou mais itens): ' + (br ? 'atingido' : 'não atingido') + '.';
    const desempenho = 'Na validação brasileira (ambulatório psiquiátrico, n = 114), o corte de 8 ou mais itens teve sensibilidade de 0,91 e especificidade de 0,70. O desempenho na atenção primária ainda não foi determinado.';
    const condutaPos = 'Sugere transtorno do espectro bipolar, a confirmar com entrevista clínica (história de mania ou hipomania, episódios depressivos, história familiar, uso de substâncias). Não é diagnóstico. Se houver depressão atual, investigue mania ou hipomania antes de prescrever antidepressivo e avalie também depressão, ansiedade (PHQ-9, GAD-7) e risco de suicídio.';
    if (n < 7) {
        mostrar('verde', 'MDQ: ' + n + ' de 13 sintomas. Rastreio negativo', [
            'Menos de 7 sintomas: nem o corte da versão brasileira (8 ou mais itens) nem os critérios originais (7 ou mais itens) são atingidos. As perguntas 2 e 3 não alteram o resultado.',
            'Um rastreio negativo não exclui o transtorno, principalmente se a suspeita clínica for alta: na população geral a sensibilidade do MDQ foi de apenas 0,28.',
            'Resumo: ' + pre + '; rastreio negativo.' + fam + diag
        ]);
        return;
    }
    if (simult === null || impacto === null) {
        if (br) {
            mostrar('laranja', 'MDQ: ' + n + ' de 13 sintomas. Rastreio positivo pelo corte brasileiro', [
                linhaBr + ' Responda as perguntas 2 e 3 para verificar também os critérios originais (mesmo período e problema moderado ou sério).',
                condutaPos, desempenho,
                'Resumo: ' + pre + '; corte brasileiro (8 ou mais) atingido; perguntas 2 e 3 não preenchidas.' + fam + diag
            ]);
        } else {
            aviso(n + ' sintomas marcados (7 ou mais). Responda a pergunta 2 (mesmo período) e a pergunta 3 (problemas causados) para concluir.');
        }
        return;
    }
    const c2 = simult === 1, c3 = impacto >= 2, orig = c2 && c3;
    const falhas = [];
    if (!c2) falhas.push('os sintomas não ocorreram no mesmo período');
    if (!c3) falhas.push('o problema causado foi ' + (impacto === 0 ? 'nenhum' : 'pouco grave'));
    if (br && orig) {
        mostrar('laranja', 'MDQ: ' + n + ' de 13 sintomas. Rastreio positivo', [
            'O corte da versão brasileira (8 ou mais itens) e os critérios originais (7 ou mais itens, no mesmo período, com ' + nomesImp[impacto] + ') foram atendidos.',
            condutaPos, desempenho,
            'Resumo: ' + pre + '; sintomas no mesmo período; ' + nomesImp[impacto] + '; rastreio positivo (corte brasileiro e critérios originais).' + fam + diag
        ]);
    } else if (br) {
        mostrar('laranja', 'MDQ: ' + n + ' de 13 sintomas. Rastreio positivo pelo corte brasileiro', [
            linhaBr + ' Os critérios originais não foram atendidos: ' + falhas.join('; ') + '.',
            condutaPos, desempenho,
            'Resumo: ' + pre + '; corte brasileiro (8 ou mais) atingido; critérios originais não atendidos (' + falhas.join('; ') + ').' + fam + diag
        ]);
    } else if (orig) {
        mostrar('laranja', 'MDQ: ' + n + ' de 13 sintomas. Rastreio positivo pelos critérios originais', [
            'Os critérios originais foram atendidos (7 sintomas, no mesmo período, com ' + nomesImp[impacto] + '), mas o corte da versão brasileira (8 ou mais itens) não foi atingido.',
            condutaPos,
            'Resumo: ' + pre + '; critérios originais atendidos; corte brasileiro não atingido.' + fam + diag
        ]);
    } else {
        mostrar('amarelo', 'MDQ: ' + n + ' de 13 sintomas. Rastreio negativo pelos critérios completos', [
            'Há 7 sintomas, mas: ' + falhas.join('; ') + '. ' + linhaBr,
            'Se a suspeita clínica persistir, avalie o histórico de humor e reaplique o questionário em outro momento.',
            'Resumo: ' + pre + '; ' + falhas.join('; ') + '; rastreio negativo.' + fam + diag
        ]);
    }
}`,
  refs: [
    'Versão brasileira validada: Castelo MS, Carvalho ER, Gerhard ES, Costa CMC, Ferreira ED, Carvalho AF. Validity of the Mood Disorder Questionnaire in a Brazilian psychiatric population. Rev Bras Psiquiatr 2010 (acesso aberto, licença CC BY; PMID 21308264). Amostra: 114 pacientes de ambulatório psiquiátrico, padrão-ouro SCID. Melhor ponto de corte: 8 ou mais itens (sensibilidade 0,91; especificidade 0,70; VPP 0,82; VPN 0,84). Os autores indicam que falta validação em outros contextos, como a atenção primária. O texto das perguntas foi transcrito do apêndice do artigo (imagem de baixa resolução): confira com o original.',
    '* O item 9 (muito mais ativo ou fazendo muito mais coisas) é citado no artigo (fator energia-atividade), mas não aparece no apêndice publicado. O texto foi adaptado da tradução usada em Soares OT (tese, USP, 2010), no estilo do restante da versão.',
    'Instrumento original: Hirschfeld RM et al. Am J Psychiatry 2000;157:1873-5. Rastreio positivo: 7 ou mais sintomas (pergunta 1), no mesmo período (pergunta 2) e com problema moderado ou sério (pergunta 3); sensibilidade 0,73 e especificidade 0,90 em pacientes psiquiátricos. © University of Texas Medical Branch.',
    'Na população geral, o MDQ teve boa especificidade (0,97), mas sensibilidade baixa (0,28): Hirschfeld RM et al. Am J Psychiatry 2003;160:178-80. Por isso, um resultado negativo não afasta o transtorno bipolar.',
    'O MDQ rastreia o espectro bipolar ao longo da vida; pode haver resultados falso-positivos em outras condições com impulsividade, irritabilidade e instabilidade afetiva (por exemplo, TDAH e transtorno de personalidade borderline).'
  ]
});

// ======================= AUDIT-C =======================
pagina({
  arquivo: 'questionario-audit-c.html',
  titulo: 'Questionário AUDIT-C',
  sub: 'Triagem breve de uso de risco de álcool',
  hue: 'orange',
  corpo: [
    radio('sexo', 'Sexo', [['Masculino', 'M'], ['Feminino', 'F']]),
    radio('q1', '1. Com que frequência o(a) paciente consome bebidas que contêm álcool?',
      [['Nunca', 0], ['Uma vez por mês ou menos', 1], ['2 a 4 vezes por mês', 2], ['2 a 3 vezes por semana', 3], ['4 ou mais vezes por semana', 4]]),
    radio('q2', '2. Quantas doses contendo álcool consome em um dia normal?',
      [['1 ou 2', 0], ['3 ou 4', 1], ['5 ou 6', 2], ['7 a 9', 3], ['10 ou mais', 4]],
      'Uma dose equivale a cerca de 10 a 12 g de álcool: uma lata de cerveja (350 mL), uma taça pequena de vinho (100 a 150 mL) ou uma dose de destilado (30 a 40 mL).'),
    radio('q3', '3. Com que frequência consome seis ou mais doses em uma única ocasião?',
      [['Nunca', 0], ['Menos de uma vez por mês', 1], ['Mensalmente', 2], ['Semanalmente', 3], ['Todos ou quase todos os dias', 4]]),
    nota('Triagem, não diagnóstico. Se o paciente relata que nunca bebe (pergunta 1), as demais perguntas valem zero.')
  ].join('\n'),
  script: `
function atualizar() {
    const sexo = document.querySelector('input[name="sexo"]:checked');
    const q1 = valorRadio('q1'), q2 = valorRadio('q2'), q3 = valorRadio('q3');
    if (q1 === null && q2 === null && q3 === null) { ocultar(); return; }
    if (q1 === null || q2 === null || q3 === null || !sexo) { aviso('Responda o sexo e as 3 perguntas para ver o resultado.'); return; }
    const total = q1 + q2 + q3;
    const corte = sexo.value === 'M' ? 4 : 3;
    if (total >= corte) {
        mostrar(total >= 8 ? 'vermelho' : 'laranja', 'AUDIT-C: ' + total + ' de 12. Triagem positiva', [
            'Ponto de corte para ' + (sexo.value === 'M' ? 'homens: 4 ou mais' : 'mulheres: 3 ou mais') + '.',
            'Conduta: aplicar o AUDIT completo (10 perguntas), avaliar padrão de uso, dependência e danos, e oferecer intervenção breve. Investigar comorbidades, medicações e sinais de abstinência.',
            total >= 8 ? 'Pontuação de 8 ou mais sugere uso de risco elevado: avaliar dependência e necessidade de tratamento especializado (CAPS-AD).' : 'Reavaliar em consulta de seguimento.']);
    } else {
        mostrar('verde', 'AUDIT-C: ' + total + ' de 12. Triagem negativa', [
            'Abaixo do ponto de corte (' + corte + ') para ' + (sexo.value === 'M' ? 'homens' : 'mulheres') + '.',
            'Reforçar o consumo de baixo risco e repetir a triagem periodicamente. Gestantes, adolescentes e pessoas em uso de medicações que interagem com álcool devem evitar qualquer consumo.']);
    }
}`,
  refs: [
    'Bush K et al. Arch Intern Med 1998;158:1789-95 (AUDIT-C).',
    'Pontos de corte: 4 para homens e 3 para mulheres (Bradley KA et al. Alcohol Clin Exp Res 2007;31:1208-17).',
    'AUDIT completo: Babor TF et al., OMS. Versão brasileira validada por Lima CT et al. (2005).'
  ]
});

// ======================= Ottawa tornozelo =======================
pagina({
  arquivo: 'regras-ottawa-tornozelo.html',
  titulo: 'Regras de Ottawa do tornozelo e do pé',
  sub: 'Quando pedir radiografia após trauma de tornozelo ou médio-pé',
  hue: 'teal',
  corpo: [
    '        <div class="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 space-y-2"><p class="font-bold">Antes de aplicar, confirme que não há nenhum destes fatores (as regras não valem):</p>',
    check('ex1', 'Intoxicação, rebaixamento da consciência ou déficit neurológico'),
    check('ex2', 'Lesões dolorosas associadas que distraiam a atenção (múltiplas lesões)'),
    check('ex3', 'Gestante, ou lesão com mais de 10 dias'),
    check('ex4', 'Menor de 5 anos, ou suspeita de fratura exposta, luxação ou fratura já conhecida'),
    '        </div>',
    '        <p class="font-semibold text-gray-800">Região da dor</p>',
    radio('zona', 'Onde está a dor?', [['Zona maleolar (tornozelo)', 'tornozelo'], ['Zona do médio-pé', 'pe'], ['As duas regiões', 'ambas']]),
    '        <div id="crit-tornozelo" class="space-y-3"><p class="font-semibold text-gray-800">Tornozelo</p>',
    check('t1', 'Dor à palpação óssea na borda posterior ou na ponta do maléolo lateral (últimos 6 cm distais)'),
    check('t2', 'Dor à palpação óssea na borda posterior ou na ponta do maléolo medial (últimos 6 cm distais)'),
    check('t3', 'Incapacidade de dar 4 passos, logo após a lesão e no exame', 'Passos com carga: mesmo mancando conta como capaz de andar.'),
    '        </div>',
    '        <div id="crit-pe" class="space-y-3"><p class="font-semibold text-gray-800">Médio-pé</p>',
    check('p1', 'Dor à palpação óssea na base do 5º metatarso'),
    check('p2', 'Dor à palpação óssea do osso navicular'),
    check('p3', 'Incapacidade de dar 4 passos, logo após a lesão e no exame'),
    '        </div>'
  ].join('\n'),
  script: `
function atualizar() {
    const zona = document.querySelector('input[name="zona"]:checked');
    if (!zona) { aviso('Selecione a região da dor.'); return; }
    $('crit-tornozelo').classList.toggle('hidden', zona.value === 'pe');
    $('crit-pe').classList.toggle('hidden', zona.value === 'tornozelo');
    if (['ex1', 'ex2', 'ex3', 'ex4'].some(id => $(id).checked)) {
        mostrar('amarelo', 'Regras de Ottawa não se aplicam', ['Há um fator de exclusão marcado. Avalie a necessidade de radiografia por julgamento clínico.']);
        return;
    }
    const tornozelo = zona.value !== 'pe' && ['t1', 't2', 't3'].some(id => $(id).checked);
    const pe = zona.value !== 'tornozelo' && ['p1', 'p2', 'p3'].some(id => $(id).checked);
    const series = [];
    if (tornozelo) series.push('tornozelo (AP, perfil e incidência de mortise)');
    if (pe) series.push('pé (AP, oblíqua e perfil)');
    if (series.length) {
        mostrar('vermelho', 'Radiografia indicada', ['Solicitar série radiográfica de: ' + series.join(' e ') + '.',
            'Imobilizar, orientar não apoiar e encaminhar conforme o resultado.']);
    } else {
        mostrar('verde', 'Radiografia não indicada pela regra', ['Nenhum critério positivo. A regra tem sensibilidade próxima de 100% para fraturas do tornozelo e do médio-pé, então fratura clinicamente importante é muito improvável.',
            'Tratar como entorse (repouso relativo, gelo, compressão, elevação, analgesia e retorno progressivo às atividades) e reavaliar em 5 a 7 dias se persistir dor ou incapacidade de apoiar.']);
    }
}`,
  refs: [
    'Stiell IG et al. JAMA 1994;271:827-32 e Ann Emerg Med 1992;21:384-90 (regras de Ottawa).',
    'Bachmann LM et al. BMJ 2003;326:417 (revisão sistemática: sensibilidade próxima de 100% e redução de radiografias em cerca de 30 a 40%).',
    'Validada em adultos; há adaptações para crianças a partir de 5 anos, que exigem cuidado adicional.',
    'Não substitui o exame físico completo (palpação da fíbula proximal, sinais de lesão ligamentar, vascular e neurológica).'
  ]
});

// ======================= Glasgow (GCS) e GCS-Pupilas (GCS-P) =======================
const gcsOps = (nome, rotulo, ops, ajuda) => radio(nome, rotulo, ops.concat([['Não testável (ex.: olho fechado por edema, intubado, sedado)', 'nt']]), ajuda);
pagina({
  arquivo: 'calculadora-glasgow.html',
  titulo: 'Escala de Coma de Glasgow (GCS-P)',
  sub: 'Nível de consciência com resposta pupilar: Glasgow (3 a 15) e GCS-Pupilas (1 a 15)',
  hue: 'violet',
  corpo: [
    nota('Pontue a <strong>melhor resposta</strong> observada. Use estímulo sonoro (voz) antes do estímulo doloroso; para a dor, use pressão no leito ungueal, na região supraorbitária ou no trapézio.'),
    gcsOps('olho', 'Abertura ocular (O)', [['Espontânea (4)', 4], ['Ao estímulo sonoro (3)', 3], ['À pressão/dor (2)', 2], ['Nenhuma (1)', 1]]),
    gcsOps('verbal', 'Melhor resposta verbal (V)', [['Orientado (5)', 5], ['Confuso (4)', 4], ['Palavras inapropriadas (3)', 3], ['Sons incompreensíveis (2)', 2], ['Nenhuma (1)', 1]]),
    gcsOps('motor', 'Melhor resposta motora (M)', [['Obedece comandos (6)', 6], ['Localiza a dor (5)', 5], ['Flexão normal, retirada (4)', 4], ['Flexão anormal, decorticação (3)', 3], ['Extensão, descerebração (2)', 2], ['Nenhuma (1)', 1]]),
    '        <p class="font-semibold text-gray-800 pt-2">Resposta pupilar à luz</p>',
    radio('pupd', 'Pupila direita', [['Reage à luz', 'reage'], ['Não reage à luz', 'nao'], ['Não avaliável (ex.: trauma ocular, prótese, cirurgia prévia)', 'na']], 'Considere sem reação quando não há resposta à luz intensa e direta (alteração menor que 1 mm).'),
    radio('pupe', 'Pupila esquerda', [['Reage à luz', 'reage'], ['Não reage à luz', 'nao'], ['Não avaliável (ex.: trauma ocular, prótese, cirurgia prévia)', 'na']])
  ].join('\n'),
  script: `
function lerGcs(nome) {
    const el = document.querySelector('input[name="' + nome + '"]:checked');
    return el ? el.value : null;
}
function atualizar() {
    const o = lerGcs('olho'), v = lerGcs('verbal'), m = lerGcs('motor'), pd = lerGcs('pupd'), pe = lerGcs('pupe');
    if (o === null || v === null || m === null) { aviso('Selecione a abertura ocular, a resposta verbal e a resposta motora.'); return; }
    const letra = (l, x) => x === 'nt' ? l + 'NT' : l + x;
    const componentes = letra('O', o) + ' ' + letra('V', v) + ' ' + letra('M', m);
    if ([o, v, m].includes('nt')) {
        mostrar('cinza', 'Glasgow: ' + componentes, ['Há componente não testável: o total não é calculado, pois somar apenas os itens testáveis subestima a pontuação. Registre os componentes (por exemplo, O1 VNT M4) e use outros dados clínicos.']);
        return;
    }
    const gcs = Number(o) + Number(v) + Number(m);
    let cor, grau;
    if (gcs <= 8) { cor = 'vermelho'; grau = 'grave (3 a 8)'; }
    else if (gcs <= 12) { cor = 'laranja'; grau = 'moderado (9 a 12)'; }
    else if (gcs <= 14) { cor = 'amarelo'; grau = 'leve (13 e 14)'; }
    else { cor = 'verde'; grau = 'leve (15)'; }
    const linhas = ['Componentes: ' + componentes + '. Classificação clássica do rebaixamento (usada no traumatismo cranioencefálico): ' + grau + '.'];
    const extras = [];
    if (gcs <= 8) extras.push('Glasgow igual ou abaixo de 8 é o limiar clássico para considerar via aérea definitiva e atendimento de emergência/neurocirurgia; a decisão é clínica.');
    if (pd === null || pe === null) {
        linhas.push('Informe a resposta de cada pupila à luz para calcular o GCS-Pupilas (GCS-P).');
        mostrar(cor, 'Glasgow ' + gcs + '/15', linhas, extras);
        return;
    }
    if (pd === 'na' || pe === 'na') {
        linhas.push('Pupila não avaliável: o GCS-P não é calculado. Registre o Glasgow isolado e a pupila avaliável.');
        mostrar(cor, 'Glasgow ' + gcs + '/15', linhas, extras);
        return;
    }
    const prs = (pd === 'nao' ? 1 : 0) + (pe === 'nao' ? 1 : 0);
    const gcsp = gcs - prs;
    linhas.push('Reatividade pupilar: ' + (prs === 0 ? 'as duas pupilas reagem (escore pupilar 0)' : prs === 1 ? 'uma pupila não reage (escore pupilar 1)' : 'nenhuma pupila reage (escore pupilar 2)') + '.');
    linhas.push('GCS-P = Glasgow (' + gcs + ') − escore pupilar (' + prs + ') = ' + gcsp + ' (variação de 1 a 15). Quanto menor, pior o prognóstico; o GCS-P descreve melhor a gravidade do que o Glasgow isolado em lesão cerebral aguda.');
    if (prs > 0) extras.push('Pupila(s) sem reação à luz: avalie sinais de herniação ou lesão expansiva (e outras causas, como trauma ocular ou fármacos) e acione a emergência e a neurocirurgia sem atraso se houver suspeita de lesão intracraniana.');
    mostrar(cor, 'GCS-P ' + gcsp + '/15 (Glasgow ' + gcs + ')', linhas, extras);
}`,
  refs: [
    'Teasdale G, Jennett B. Assessment of coma and impaired consciousness. Lancet 1974;2:81-84 (escala original).',
    'Teasdale G et al. The Glasgow Coma Scale at 40 years: standing the test of time. Lancet Neurol 2014;13:844-854 (abordagem estruturada; componente não testável não entra na soma).',
    'Brennan PM, Murray GD, Teasdale GM. Simplifying the use of prognostic information in traumatic brain injury. Part 1: the GCS-Pupils score. J Neurosurg 2018 (GCS-P = Glasgow menos o número de pupilas sem reação, de 1 a 15).',
    'A classificação leve, moderada e grave por faixas de Glasgow é convenção usada no traumatismo cranioencefálico; outros contextos (intoxicação, sedação, AVC) exigem interpretação própria.',
    'Apoio à decisão: não substitui a avaliação neurológica completa nem protocolos de trauma (ATLS) e de via aérea.'
  ]
});

// ======================= Reposição de ferro endovenoso (Ganzoni) =======================
pagina({
  arquivo: 'calculadora-ferro-endovenoso.html',
  titulo: 'Reposição de ferro endovenoso',
  sub: 'Déficit de ferro (Ganzoni) e plano de reposição em ampolas, mL e soro: Noripurum EV, ferripolimaltose IM e Ferinject',
  hue: 'red',
  corpo: [
    nota('Confirme a deficiência de ferro (ferritina, saturação de transferrina) e que a via oral foi insuficiente, não tolerada ou inadequada. Déficit pela fórmula de Ganzoni; apresentações, diluição, tempos e regras de aplicação seguem o POP da SEMUS Blumenau (2026) e, onde ele não define, as bulas. Ferramenta educacional para adultos; não substitui o julgamento clínico.'),
    num('peso', 'Peso (kg)', 'Massa corporal real do paciente.', 'min="1" max="300" step="0.1"'),
    num('hb', 'Hemoglobina atual (g/dL)', 'Valor do hemograma.', 'min="1" max="20" step="0.1"'),
    num('alvo', 'Hemoglobina-alvo (g/dL)', 'Sugerida pelo peso: 13 g/dL abaixo de 35 kg e 15 g/dL com 35 kg ou mais. Pode ser alterada.', 'min="5" max="20" step="0.1" value="15"'),
    check('reserva', 'Incluir reserva de ferro no cálculo', '15 mg/kg abaixo de 35 kg e 500 mg com 35 kg ou mais. Pode ser excluída conforme a indicação clínica.'),
    '        <p class="text-sm text-gray-600">Fórmula: déficit total de ferro (mg) = peso (kg) × (Hb-alvo − Hb atual, em g/dL) × 2,4 + reservas (mg).</p>'
  ].join('\n'),
  script: `
$('reserva').checked = true;
let alvoEditado = false;
$('alvo').addEventListener('input', () => { alvoEditado = true; });
$('btn-limpar').addEventListener('click', () => { alvoEditado = false; setTimeout(() => { $('reserva').checked = true; }, 0); });
const f1 = x => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const pl = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
function el(tag, cls, texto) { const e = document.createElement(tag); if (cls) e.className = cls; if (texto !== undefined) e.textContent = texto; return e; }
function bloco(titulo, sub, pares, notas) {
    const d = el('div', 'bg-white border border-gray-200 rounded-xl p-4 space-y-2 text-gray-800');
    d.appendChild(el('p', 'font-bold text-base', titulo));
    if (sub) d.appendChild(el('p', 'text-xs text-gray-500', sub));
    const lista = el('div', 'divide-y divide-gray-100 text-sm');
    pares.forEach(par => {
        const r = el('div', 'flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-1.5');
        r.appendChild(el('span', 'text-gray-600', par[0]));
        r.appendChild(el('span', 'font-semibold sm:text-right', par[1]));
        lista.appendChild(r);
    });
    d.appendChild(lista);
    (notas || []).forEach(n => d.appendChild(el('p', 'text-xs text-gray-600', n)));
    return d;
}
// doses cheias + sobra: devolve [[dose, vezes], ...]
function plano(total, max) {
    const cheias = Math.floor(total / max), sobra = total - cheias * max, r = [];
    if (cheias > 0) r.push([max, cheias]);
    if (sobra > 0) r.push([sobra, 1]);
    return r;
}
// quadro de infusão do POP (sacarato EV): 100 e 200 mg, mínimo de 2 h; 300 a 500 mg, mínimo de 3 h 30 min
const tempoPop = amp => amp <= 2 ? '2 h' : '3 h 30 min';
// Ferinject (bulas): volume máximo de soro (mL) e tempo mínimo (min) por faixa de dose
const sfFcm = mg => mg <= 200 ? [50, 3] : mg <= 500 ? [100, 6] : [250, 15];

function atualizar() {
    const peso = numero('peso'), hb = numero('hb');
    if (peso !== null && peso > 0 && !alvoEditado) $('alvo').value = peso < 35 ? 13 : 15;
    const alvo = numero('alvo');
    if (peso === null || hb === null || alvo === null) { aviso('Informe peso e hemoglobina atual para calcular.'); return; }
    if (peso <= 0 || peso > 300 || hb <= 0 || hb > 20 || alvo <= 0) { aviso('Confira os valores informados.'); return; }
    if (alvo <= hb) { mostrar('cinza', 'Sem déficit pela fórmula', ['A hemoglobina atual já está igual ou acima da hemoglobina-alvo informada. Reavalie a indicação de ferro endovenoso (ferritina e saturação de transferrina).']); return; }
    const kids = peso < 35;
    const reserva = $('reserva').checked ? (kids ? Math.round(15 * peso) : 500) : 0;
    const deficit = Math.round(peso * (alvo - hb) * 2.4 + reserva);

    const r = $('resultado');
    r.className = 'p-5 rounded-2xl border-2 space-y-3 ' + CORES.azul;
    r.textContent = '';
    r.appendChild(el('p', 'text-xs font-bold uppercase tracking-widest', 'Déficit total estimado de ferro'));
    r.appendChild(el('p', 'text-4xl font-black', deficit + ' mg'));
    r.appendChild(el('p', 'text-sm font-medium', 'Peso ' + f1(peso) + ' kg, Hb atual ' + f1(hb) + ' g/dL, Hb-alvo ' + f1(alvo) + ' g/dL, reserva ' + (reserva ? reserva + ' mg' : 'não incluída') + '. Dose total teórica: ajuste à clínica e à bula; nunca ultrapasse o déficit calculado.'));

    // ---- Sacarato de hidróxido férrico EV (Noripurum EV): ampola de 100 mg em 5 mL (POP SEMUS Blumenau) ----
    const subNori = 'Sacarato de hidróxido férrico, 20 mg/mL, ampola de 100 mg em 5 mL. Exclusivamente endovenoso; diluir só em soro fisiológico 0,9%.';
    if (kids) {
        const porAplic = Math.floor(3 * peso), n = Math.ceil(deficit / porAplic);
        r.appendChild(bloco('Noripurum EV', subNori, [
            ['Ferro total', deficit + ' mg'],
            ['Volume total', f1(deficit / 20) + ' mL (' + f1(deficit / 100) + ' ampolas)'],
            ['Dose por aplicação', 'até 3 mg/kg: cerca de ' + porAplic + ' mg (' + f1(porAplic / 20) + ' mL) em soro fisiológico 0,9%'],
            ['Número mínimo de aplicações', n + ' (no máximo 3 por semana)']
        ], ['Crianças: dose da bula do Noripurum EV (o POP não detalha). Não recomendado abaixo de 4 meses. Esta calculadora é voltada para adultos; confira a bula e a avaliação médica.']));
    } else {
        const ampTotal = Math.floor(deficit / 100);
        const ampMax = Math.max(1, Math.min(Math.floor(7 * peso / 100), 5)); // teto de 500 mg do POP e limite de 7 mg/kg da bula
        if (ampTotal === 0) {
            r.appendChild(bloco('Noripurum EV', subNori, [
                ['Ferro total', deficit + ' mg (menos de 1 ampola)'],
                ['Volume total', f1(deficit / 20) + ' mL'],
                ['Diluição e tempo', f1(deficit / 20 * 20) + ' mL de soro fisiológico 0,9%, em no mínimo 2 h']
            ], []));
        } else {
            const usado = ampTotal * 100, nInf = Math.ceil(ampTotal / ampMax), nInj = Math.ceil(ampTotal / 2);
            const doses = plano(ampTotal, ampMax).map(x => pl(x[1], 'infusão', 'infusões') + ' de ' + pl(x[0], 'ampola', 'ampolas') + ' (' + x[0] * 100 + ' mg = ' + x[0] * 5 + ' mL) em ' + x[0] * 100 + ' mL de soro, mínimo ' + tempoPop(x[0]));
            r.appendChild(bloco('Noripurum EV', subNori, [
                ['Ferro total (ampolas inteiras)', usado + ' mg'],
                ['Volume total', ampTotal * 5 + ' mL (calculado: ' + f1(deficit / 20) + ' mL)'],
                ['Número de ampolas (100 mg)', String(ampTotal)],
                ['Dose por aplicação (infusão)', doses.join('; ')],
                ['Número mínimo de aplicações', nInf + ' (1 por semana)']
            ], [
                'Ampolas inteiras para não ultrapassar o calculado; sobra de ' + (deficit - usado) + ' mg, reavalie com Hb e ferritina ao fim do tratamento.',
                'Máximo por infusão neste paciente: ' + pl(ampMax, 'ampola', 'ampolas') + ' (' + ampMax * 100 + ' mg): o quadro do POP vai até 500 mg e a bula limita a 7 mg/kg.',
                'Alternativa, injeção direta (bolus) sem diluir: no máximo 200 mg (2 ampolas = 10 mL) por aplicação, a 1 mL por minuto (200 mg em no mínimo 10 minutos), cerca de ' + pl(nInj, 'aplicação', 'aplicações') + ' de 2 ampolas, 1 a 3 vezes por semana; manter o braço estendido.'
            ]));
        }
    }

    if (!kids) {
        // ---- Ferripolimaltose IM: ampola de 100 mg em 2 mL (POP) ----
        const ampIm = Math.floor(deficit / 100);
        r.appendChild(bloco('Ferripolimaltose IM', 'Ampola de 100 mg em 2 mL (50 mg/mL). Exclusivamente intramuscular; não diluir nem misturar com outros medicamentos.', [
            ['Ferro total (ampolas inteiras)', ampIm * 100 + ' mg'],
            ['Volume total', ampIm * 2 + ' mL (calculado: ' + f1(deficit / 50) + ' mL)'],
            ['Número de ampolas (100 mg)', String(ampIm)],
            ['Dose-teste (antes da 1ª dose)', '¼ a ½ ampola (25 a 50 mg = 0,5 a 1 mL), técnica em Z; observar 30 min'],
            ['Dose por aplicação e intervalo', 'conforme prescrição e bula (o POP não define)']
        ], ['Ventroglúteo como 1ª escolha, técnica em Z obrigatória, não massagear o local e observar 30 minutos após cada aplicação.']));

        // ---- Carboximaltose férrica (Ferinject): fora do POP municipal; dados das bulas ----
        const maxFcm = Math.floor(Math.min(1000, 20 * peso) / 50) * 50;
        let planoCm = plano(deficit, maxFcm), sobraCm = 0;
        const ult = planoCm[planoCm.length - 1];
        if (planoCm.length > 1 && ult[0] < 100) { sobraCm = ult[0]; planoCm.pop(); } // sobra pequena não justifica outra administração
        const dosesCm = planoCm.map(x => { const sf = sfFcm(x[0]); return pl(x[1], 'administração', 'administrações') + ' de ' + x[0] + ' mg (' + f1(x[0] / 50) + ' mL) em até ' + sf[0] + ' mL de soro, mínimo ' + sf[1] + ' min'; });
        const nCm = planoCm.reduce((t, x) => t + x[1], 0);
        let simp;
        if (hb < 10) simp = peso >= 70 ? 2000 : 1500;
        else if (hb < 14) simp = peso >= 70 ? 1500 : 1000;
        else simp = 500;
        r.appendChild(bloco('Ferinject (carboximaltose férrica)', 'Carboximaltose férrica, 50 mg/mL; frascos de 100 mg/2 mL, 500 mg/10 mL e 1.000 mg/20 mL. Não consta no POP municipal: valores das bulas.', [
            ['Ferro total', deficit + ' mg'],
            ['Volume total', f1(deficit / 50) + ' mL'],
            ['Número de frascos (500 mg/10 mL)', Math.ceil(deficit / 500) + ' (ou combine com frascos de 100 mg/2 mL)'],
            ['Dose máxima por aplicação', maxFcm + ' mg (limite de 1.000 mg e 20 mg/kg)'],
            ['Dose por aplicação', dosesCm.join('; ')],
            ['Número mínimo de aplicações', nCm + ' (1 por semana)']
        ], [
            (sobraCm ? 'Sobra de ' + sobraCm + ' mg não incluída; reavalie ao fim. ' : '') + 'Não dilua a menos de 2 mg de ferro por mL.',
            'Esquema simplificado da bula europeia/australiana (adultos de 35 kg ou mais): dose cumulativa de ' + simp + ' mg para Hb ' + (hb < 10 ? 'abaixo de 10' : hb < 14 ? 'de 10 a menos de 14' : 'de 14 ou mais') + ' g/dL e peso ' + (peso >= 70 ? 'de 70 kg ou mais' : 'de 35 a menos de 70 kg') + '. Não consta na página da bula brasileira consultada.',
            'Pode causar hipofosfatemia (osteomalácia e fraturas com doses altas repetidas e fatores de risco); considere dosar fósforo.'
        ]));
    }

    // ---- interpretação do déficit (calculadora de referência) ----
    const interp = deficit < 500 ? 'Menos de 500 mg: em geral corrigível com 1 a 2 aplicações de Ferinject ou poucas semanas de Noripurum.'
        : deficit <= 1500 ? 'De 500 a 1.500 mg: costuma exigir várias sessões ou esquemas fracionados.'
        : 'Acima de 1.500 mg: associado a anemia ferropriva grave ou comorbidades; reposição parcelada.';
    r.appendChild(el('p', 'text-sm font-semibold', 'Interpretação do déficit: ' + interp));

    const avisos = [
        'Antes de aplicar (POP SEMUS Blumenau): prescrição médica válida e deficiência de ferro confirmada; sem febre nem infecção aguda; EV só em unidade preparada para anafilaxia (adrenalina, anti-histamínico, acionamento do SAMU); acesso venoso exclusivo; proibido soro glicosado; nunca trocar as vias (EV nunca IM, IM nunca EV).',
        'Durante e depois: monitorar pressão arterial e frequência cardíaca na infusão e observar 30 minutos. Interromper se houver edema, dor ou queimação no local, hipotensão, dispneia, urticária generalizada, edema de face ou glote, taquicardia ou sinais de alergia. Na anafilaxia, a adrenalina intramuscular é a primeira medida.',
        'Contraindicações (POP): anemia não ferropriva, sobrecarga ou distúrbio de utilização do ferro, hipersensibilidade a ferro, poliartrite crônica, asma brônquica, fase aguda de infecção renal, hiperparatireoidismo não controlado, cirrose descompensada, hepatite infecciosa e deficiência de ácido fólico. Pergunte sobre betabloqueadores e antiarrítmicos (respondem mal à adrenalina). Ferro oral só pelo menos 1 semana após a última aplicação parenteral.',
        'Pediatria, IRC dialítica e gestação seguem a bula e avaliação médica; em hemodiálise, DRC não dialítica e gestação, protocolos específicos podem alterar a Hb-alvo ou a estratégia. Na inflamação crônica, a ferritina pode não refletir os estoques de ferro.'
    ];
    avisos.forEach(t => r.appendChild(el('p', 'text-xs font-medium p-3 rounded-lg bg-red-100 text-red-900 border border-red-300', t)));
}`,
  refs: [
    'SEMUS Blumenau. Procedimento Operacional Padrão de administração de reposição de ferro via EV e IM, 2026: apresentações (sacarato de hidróxido férrico EV 100 mg/5 mL e ferripolimaltose IM 100 mg/2 mL), diluição em soro fisiológico 0,9%, tempos mínimos de infusão, bolus, dose-teste IM, contraindicações e manejo de anafilaxia.',
    'Estrutura de campos e resultados inspirada na calculadora "Déficit de ferro (Ganzoni)" do Medesporte Papers (medesportepapers.com.br). Atenção: essa calculadora usa ampolas de 200 mg/10 mL e aplicações de 200 mg em 30 minutos; aqui prevalecem as ampolas de 100 mg/5 mL e os tempos do POP municipal.',
    'Ganzoni AM. Intravenous iron-dextran: therapeutic and experimental possibilities. Schweiz Med Wochenschr 1970;100:301-3 (fórmula de Ganzoni).',
    'Bula profissional do Noripurum EV (sacarato de hidróxido férrico): fórmula do déficit, hemoglobina-alvo de 15 g/dL (35 kg ou mais) e 13 g/dL (abaixo de 35 kg), reservas de 500 mg ou 15 mg/kg, limites de injeção (200 mg) e infusão (7 mg/kg, máximo de 500 mg por semana).',
    'Bula brasileira do Ferinject (carboximaltose férrica): dose única máxima de 1.000 mg por semana, advertências de hipersensibilidade e hipofosfatemia; bulas neozelandesa/australiana (Ferinject, Ferrive) para o limite de 20 mg/kg, a tabela simplificada por Hb e peso e o plano de diluição (volume máximo de soro e tempo mínimo por dose).',
    'Ganz T, Nemeth E. Science 2012;338:65-72; Camaschella C. N Engl J Med 2015;372:1832-43; Auerbach M, Macdougall IC. Hematology Am Soc Hematol Educ Program 2014:338-47 (referências da calculadora de referência sobre ferro e reposição).',
    'Esta ferramenta é apoio ao cálculo e não substitui a prescrição médica nem a bula vigente.'
  ]
});

// ======================= IPSS =======================
const IPSS_FREQ = [['Nenhuma vez', 0], ['Menos de 1 vez em cada 5', 1], ['Menos da metade das vezes', 2],
  ['Cerca da metade das vezes', 3], ['Mais da metade das vezes', 4], ['Quase sempre', 5]];
const IPSS = [
  'Esvaziamento incompleto: com que frequência teve a sensação de não esvaziar completamente a bexiga após terminar de urinar?',
  'Frequência: com que frequência teve de urinar novamente menos de 2 horas após ter urinado?',
  'Intermitência: com que frequência o jato parou e recomeçou várias vezes enquanto urinava?',
  'Urgência: com que frequência achou difícil segurar a urina (adiar a micção)?',
  'Jato fraco: com que frequência notou o jato urinário fraco?',
  'Esforço: com que frequência teve de fazer força para começar a urinar?'
];
pagina({
  arquivo: 'calculadora-ipss.html',
  titulo: 'Escore IPSS',
  sub: 'Escore Internacional de Sintomas Prostáticos: gravidade dos sintomas do trato urinário inferior em homens',
  hue: 'purple',
  corpo: [
    '        <p class="text-gray-700">Considerando o <strong>último mês</strong>, responda com o paciente:</p>',
    ...IPSS.map((t, i) => radio('q' + (i + 1), (i + 1) + '. ' + t, IPSS_FREQ)),
    radio('q7', '7. Noctúria: quantas vezes, em média, teve de se levantar à noite para urinar, desde a hora de deitar até a hora de levantar pela manhã?',
      [['Nenhuma', 0], ['1 vez', 1], ['2 vezes', 2], ['3 vezes', 3], ['4 vezes', 4], ['5 vezes ou mais', 5]]),
    radio('qv', 'Qualidade de vida: se tivesse de passar o resto da vida com os sintomas urinários que tem hoje, como se sentiria? (não entra no escore)',
      [['Encantado', 0], ['Satisfeito', 1], ['Mais satisfeito que insatisfeito', 2], ['Nem satisfeito nem insatisfeito', 3],
       ['Mais insatisfeito que satisfeito', 4], ['Infeliz', 5], ['Péssimo', 6]]),
    nota('O IPSS mede a intensidade dos sintomas e ajuda no seguimento, mas não faz diagnóstico de hiperplasia prostática benigna nem exclui outras causas (infecção urinária, câncer de próstata ou de bexiga, estenose de uretra, bexiga neurogênica, diabetes, medicamentos). Não substitui a avaliação clínica: história, exame físico com toque retal, exame de urina e, quando indicado, PSA e função renal.')
  ].join('\n'),
  script: `
function atualizar() {
    let total = 0, respondidas = 0;
    for (let i = 1; i <= 7; i++) { const v = valorRadio('q' + i); if (v !== null) { total += v; respondidas++; } }
    const qv = valorRadio('qv');
    if (respondidas === 0 && qv === null) { ocultar(); return; }
    if (respondidas < 7) { aviso(respondidas + ' de 7 perguntas de sintomas respondidas. Responda todas para ver o resultado.'); return; }
    const esvaz = [1, 3, 5, 6].reduce((s, i) => s + valorRadio('q' + i), 0);
    const armaz = [2, 4, 7].reduce((s, i) => s + valorRadio('q' + i), 0);
    let cor, faixa, conduta;
    if (total <= 7) { cor = 'verde'; faixa = 'Sintomas leves'; conduta = 'Em geral, conduta expectante com orientações: reduzir líquidos à noite, cafeína e álcool, micção programada, revisar medicamentos (diuréticos, anticolinérgicos, descongestionantes). Reavaliar periodicamente.'; }
    else if (total <= 19) { cor = 'amarelo'; faixa = 'Sintomas moderados'; conduta = 'Orientações comportamentais e, se houver incômodo, considerar tratamento medicamentoso (por exemplo, alfabloqueador; inibidor da 5-alfa-redutase se próstata aumentada), com reavaliação do escore após o início.'; }
    else { cor = 'laranja'; faixa = 'Sintomas graves'; conduta = 'Tratamento medicamentoso e seguimento próximo; considerar encaminhamento à urologia, sobretudo se houver falha do tratamento clínico ou complicações.'; }
    const linhas = [conduta,
        'Subescores: esvaziamento (perguntas 1, 3, 5 e 6) ' + esvaz + ' de 20; armazenamento (perguntas 2, 4 e 7) ' + armaz + ' de 15.' + (armaz / 15 > esvaz / 20 && armaz >= 5 ? ' Predomínio de sintomas de armazenamento: considerar também bexiga hiperativa e poliúria noturna (diário miccional).' : ''),
        'No seguimento, uma variação de cerca de 3 pontos costuma ser percebida pelo paciente.'];
    if (qv !== null) {
        const QV = ['Encantado', 'Satisfeito', 'Mais satisfeito que insatisfeito', 'Nem satisfeito nem insatisfeito', 'Mais insatisfeito que satisfeito', 'Infeliz', 'Péssimo'];
        linhas.push('Qualidade de vida: ' + qv + ' de 6 (' + QV[qv] + ').' + (qv >= 4 ? ' Incômodo importante, que pesa a favor de tratar mesmo com escore mais baixo.' : ''));
    }
    const extras = ['Sinais de alerta, em qualquer pontuação: hematúria, retenção urinária, infecções urinárias de repetição, litíase vesical, alteração da função renal, toque retal suspeito ou PSA alterado e sintomas neurológicos. Nesses casos, investigar e encaminhar.'];
    mostrar(cor, 'IPSS: ' + total + ' de 35. ' + faixa, linhas, extras);
}`,
  refs: [
    'Barry MJ et al. The American Urological Association symptom index for benign prostatic hyperplasia. J Urol 1992;148:1549-57.',
    'Validação para o português: Berger M et al. Validação estatística do Escore Internacional de Sintomas Prostáticos (I-PSS) na língua portuguesa. J Bras Urol 1999;25:225-34.',
    'Faixas: 0-7 leve, 8-19 moderado e 20-35 grave. A pergunta de qualidade de vida (0 a 6) é registrada à parte.',
    'Barry MJ et al. J Urol 1995;154:1770-4 (variação clinicamente perceptível de cerca de 3 pontos).',
    'Lerner LB et al. Management of lower urinary tract symptoms attributed to benign prostatic hyperplasia: AUA guideline part I. J Urol 2021;206:806-17.',
    'Gravas S et al. EAU Guidelines on the management of non-neurogenic male LUTS (atualização anual).'
  ]
});

// ======================= Câncer de pele: ABCDE, 7 pontos, CBC/CEC =======================
const secao = (titulo, sub) => `        <h2 class="text-xl font-bold text-fuchsia-900 border-l-4 border-fuchsia-500 pl-3 pt-2">${titulo}</h2>${sub ? `\n        <p class="text-sm text-gray-600">${sub}</p>` : ''}`;
const subres = id => `        <div id="${id}" class="hidden p-4 rounded-2xl border-2 space-y-1" aria-live="polite"></div>`;
pagina({
  arquivo: 'triagem-cancer-pele.html',
  titulo: 'Lesões de pele suspeitas: ABCDE, 7 pontos e CBC/CEC',
  sub: 'Apoio à suspeita de melanoma, carcinoma basocelular e carcinoma espinocelular na APS',
  hue: 'fuchsia',
  corpo: [
    nota('Apoio à decisão, <strong>não faz diagnóstico</strong>. Só a histologia confirma câncer de pele. Nenhuma regra abaixo tem sensibilidade de 100%: na dúvida, biópsia ou encaminhamento. Marque apenas o que se aplica à lesão avaliada.'),

    secao('1. Lesão pigmentada: regra ABCDE', 'Para pintas e lesões pigmentadas. Orienta o olhar, mas não tem ponto de corte validado para encaminhamento: para isso, use a lista de 7 pontos (seção 2).'),
    check('a', 'A, Assimetria', 'Metades diferentes em forma ou cor, em dois eixos.'),
    check('b', 'B, Bordas irregulares', 'Contorno irregular, entalhado ou mal definido.'),
    check('c', 'C, Cor variada', 'Duas ou mais cores (castanho, preto, azul, vermelho, branco). Escurecimento central simétrico não conta.'),
    check('d', 'D, Diâmetro de 6 mm ou mais', 'Melanomas iniciais podem ser menores.'),
    check('e', 'E, Evolução', 'Mudança relatada ou documentada de tamanho, forma, cor ou elevação, ou sintoma novo (sangramento, crosta, prurido).'),
    '        <p class="font-semibold text-gray-800">Sinais de alerta que independem do ABCDE</p>',
    check('patinho', 'Sinal do "patinho feio"', 'A lesão é diferente das outras pintas do próprio paciente (mais escura, maior, mais clara, isolada).'),
    check('nova40', 'Pinta nova em pessoa com 40 anos ou mais'),
    check('efg', 'Lesão Elevada, Firme e em crescimento (Growing) há mais de 1 mês (EFG)', 'Melanoma nodular e amelanótico (pode ser rosado ou da cor da pele) muitas vezes não cumpre o ABCD.'),
    subres('res-abcde'),

    secao('2. Lista de 7 pontos de Glasgow (ponderada)', 'Para lesão pigmentada suspeita. É a regra que o NICE usa para decidir o encaminhamento urgente (3 pontos ou mais).'),
    '        <p class="font-semibold text-gray-800">Critérios maiores (2 pontos cada)</p>',
    check('g1', 'Mudança de tamanho'),
    check('g2', 'Forma irregular (bordas irregulares)'),
    check('g3', 'Cor irregular (pigmentação irregular)'),
    '        <p class="font-semibold text-gray-800">Critérios menores (1 ponto cada)</p>',
    check('g4', 'Maior diâmetro de 7 mm ou mais'),
    check('g5', 'Inflamação'),
    check('g6', 'Exsudação ou crosta'),
    check('g7', 'Alteração de sensibilidade (inclui prurido)'),
    subres('res-7p'),

    secao('3. Suspeita clínica de carcinoma basocelular (CBC)', 'Características clínicas das diretrizes escocesas de encaminhamento (SRG). Mais comum em áreas fotoexpostas, crescimento lento.'),
    check('cbc1', 'Nódulo perolado ou de aspecto céreo, com bordas elevadas e brilhantes'),
    check('cbc2', 'Úlcera com borda elevada e enrolada (perolada)'),
    check('cbc3', 'Placa avermelhada, às vezes descamativa, que não melhora com tratamento tópico (CBC superficial)'),
    check('cbc4', 'Lesão semelhante a cicatriz, endurecida ou retraída, sem trauma prévio (CBC esclerodermiforme)'),
    check('cbc5', 'Vasos finos visíveis na superfície (telangiectasias) ou sangramento espontâneo, "ferida que não cicatriza"'),
    '        <p class="font-semibold text-gray-800">Se suspeita de CBC</p>',
    check('cbcrisco', 'Localização ou tamanho de risco', 'Região periocular, nariz, lábios, orelha ou conduto auditivo, ou lesão grande, ou invasão de estruturas (nervo, vaso).'),
    subres('res-cbc'),

    secao('4. Suspeita clínica de carcinoma espinocelular (CEC)', 'Características das diretrizes escocesas de encaminhamento (SRG). Maior risco em imunossuprimidos (transplantados) e em lábio e orelha.'),
    check('cec1', 'Nódulo hiperceratósico (descamativo) ou lesão endurecida'),
    check('cec2', 'Nódulo ulcerado que sangra com facilidade'),
    check('cec3', 'Lesão dolorosa ou sensível à palpação'),
    check('cec4', 'Crescimento ao longo de semanas a poucos meses'),
    check('cec5', 'Surge sobre área com ceratoses actínicas'),
    '        <details class="p-3 rounded-xl border border-gray-200"><summary class="cursor-pointer font-semibold text-gray-800">Ceratose actínica: sinais de possível transformação em CEC (IDRBEU)</summary>',
    '        <p class="text-sm text-gray-600 my-2">Critérios propostos por especialistas (Quaedvlieg 2006), <strong>sem sensibilidade e especificidade validadas</strong>. Servem como alerta para biopsiar a ceratose.</p>',
    check('ak1', 'Inflamação ou endurecimento (Induration)'),
    check('ak2', 'Diâmetro maior que 1 cm'),
    check('ak3', 'Crescimento rápido (Rapid enlargement)'),
    check('ak4', 'Sangramento (Bleeding)'),
    check('ak5', 'Eritema'),
    check('ak6', 'Ulceração'),
    '        </details>',
    subres('res-cec'),

    secao('5. Dermatoscopia (opcional)', 'Só se você usa dermatoscópio e tem treinamento. Deixe em branco se não fez dermatoscopia.'),
    '        <details class="p-3 rounded-xl border border-gray-200"><summary class="cursor-pointer font-semibold text-gray-800">TADA: lesão benigna ou maligna (melanoma, CBC e CEC)</summary>',
    '        <p class="text-sm text-gray-600 my-2">Algoritmo em 3 etapas pensado para não especialistas. Sensibilidade de 94,8% e especificidade de 72,3% (Rogers 2016, com 41% de médicos de atenção primária entre os avaliadores, após 1 dia de treinamento).</p>',
    check('t1', 'Etapa 1: é inequivocamente angioma, dermatofibroma ou ceratose seborreica', 'Se sim, o TADA para aqui e considera a lesão benigna.'),
    check('t2', 'Etapa 2: desordem arquitetural', 'Distribuição desorganizada ou assimétrica de cores e/ou estruturas.'),
    '        <p class="text-sm font-semibold text-gray-700">Etapa 3, se a lesão é organizada e simétrica:</p>',
    check('t3', 'Padrão em explosão estelar (starburst)'),
    check('t4', 'Cor azul-negra ou cinza'),
    check('t5', 'Estruturas brancas brilhantes (luz polarizada)'),
    check('t6', 'Rede negativa (pigmentar invertida)'),
    check('t7', 'Úlcera'),
    check('t8', 'Vasos (qualquer padrão vascular evidente)'),
    '        </details>',
    '        <details class="p-3 rounded-xl border border-gray-200"><summary class="cursor-pointer font-semibold text-gray-800">Método de Menzies para CBC pigmentado</summary>',
    '        <p class="text-sm text-gray-600 my-2">Exige a ausência de rede pigmentar e ao menos 1 dos 6 achados positivos. Sensibilidade de 97% e especificidade de 93% contra melanoma e 92% contra lesões pigmentadas benignas (Menzies 2000). Validado para CBC <strong>pigmentado</strong>; não avalia CBC sem pigmento.</p>',
    check('m0', 'Ausência de rede pigmentar (critério obrigatório)'),
    check('m1', 'Ninhos ovoides grandes azul-acinzentados'),
    check('m2', 'Múltiplos glóbulos azul-acinzentados'),
    check('m3', 'Áreas em folha de bordo (maple leaf)'),
    check('m4', 'Áreas em roda de carroça (spoke wheel)'),
    check('m5', 'Ulceração (sem trauma recente)'),
    check('m6', 'Telangiectasias arboriformes (vasos em galho de árvore, nítidos)'),
    '        </details>',
    subres('res-derm'),
    '        <h2 class="text-xl font-bold text-gray-800 border-l-4 border-gray-400 pl-3 pt-2">Conduta sugerida</h2>'
  ].join('\n'),
  script: `
const TONS = {
    verde: 'bg-green-50 border-green-500 text-green-800',
    amarelo: 'bg-yellow-50 border-yellow-400 text-yellow-800',
    laranja: 'bg-orange-50 border-orange-500 text-orange-800',
    vermelho: 'bg-red-50 border-red-500 text-red-800',
    cinza: 'bg-gray-50 border-gray-300 text-gray-800'
};
function caixa(id, cor, titulo, linhas) {
    const r = $(id);
    if (!titulo) { r.className = 'hidden'; r.textContent = ''; return; }
    r.className = 'p-4 rounded-2xl border-2 space-y-1 ' + TONS[cor];
    r.textContent = '';
    const h = document.createElement('p');
    h.className = 'text-lg font-black';
    h.textContent = titulo;
    r.appendChild(h);
    linhas.forEach(t => { const p = document.createElement('p'); p.className = 'text-sm font-medium'; p.textContent = t; r.appendChild(p); });
}
const marcados = ids => ids.filter(id => $(id).checked);
const algum = ids => ids.some(id => $(id).checked);
// Razões de verossimilhança por número de critérios ABCD(E) (Thomas 1998, via Ebell, AAFP 2008)
const RV_ABCDE = { 1: '1,5', 2: '2,6', 3: '3,3', 4: '8,3', 5: '107' };
const BIOPSIA_MEL = 'Biópsia de lesão suspeita de melanoma (SIGN 146): excisional, com margem de 2 mm e tecido subcutâneo. Não fazer shaving superficial. Se a excisão completa não for possível, biópsia incisional ou punch da área mais suspeita. Se a equipe não tem experiência, encaminhar sem biopsiar.';

function atualizar() {
    const abcde = marcados(['a', 'b', 'c', 'd', 'e']);
    const patinho = $('patinho').checked, nova40 = $('nova40').checked, efg = $('efg').checked;
    const alerta = patinho || nova40 || efg;

    // ---- ABCDE ----
    if (!abcde.length && !alerta) caixa('res-abcde');
    else {
        const n = abcde.length, linhas = [];
        if (n) linhas.push('Com ' + (n === 5 ? 'os 5' : n + ' ou mais') + ' critérios, a razão de verossimilhança positiva para melanoma é de cerca de ' + RV_ABCDE[n] + ' (Thomas 1998). Quanto mais critérios, mais provável o melanoma; não há número mínimo validado para encaminhar.');
        if ($('e').checked) linhas.push('Evolução é o critério isolado mais forte (razão de verossimilhança positiva de cerca de 8,4).');
        if (patinho) linhas.push('Patinho feio: sensibilidade de 85% a 100% para melanoma entre avaliadores (Scope 2008). Suspeitar de melanoma.');
        if (nova40) linhas.push('Pinta nova a partir dos 40 anos: suspeitar de melanoma (SRG Escócia).');
        if (efg) linhas.push('EFG positivo: suspeitar de melanoma nodular. Lesão elevada suspeita deve ser retirada, não acompanhada.');
        if (n && !alerta) linhas.push('Complete a lista de 7 pontos (seção 2) para decidir o encaminhamento.');
        caixa('res-abcde', alerta || n >= 4 ? 'vermelho' : n >= 2 ? 'laranja' : 'amarelo', 'ABCDE: ' + n + ' de 5 critérios' + (alerta ? ' e sinal de alerta' : ''), linhas);
    }

    // ---- 7 pontos ponderada ----
    const g = ['g1', 'g2', 'g3'].filter(id => $(id).checked).length * 2 + ['g4', 'g5', 'g6', 'g7'].filter(id => $(id).checked).length;
    const g7mexido = algum(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7']);
    if (!g7mexido) caixa('res-7p');
    else if (g >= 3) caixa('res-7p', 'vermelho', '7 pontos: ' + g + ' (3 ou mais)', ['Encaminhar por suspeita de câncer (NICE NG12).',
        'Com 3 ou mais pontos, sensibilidade de 91,7% e especificidade de 33,1% para melanoma em atenção primária (Walter 2013). A especificidade baixa é intencional: a regra é feita para não deixar passar melanoma.']);
    else caixa('res-7p', 'amarelo', '7 pontos: ' + g + ' (abaixo de 3)', ['Abaixo do ponto de corte do NICE. Isso não exclui melanoma: considere os sinais de alerta da seção 1, a dermatoscopia e uma reavaliação programada com foto (com régua) para documentar mudança.']);

    // ---- CBC ----
    const cbc = algum(['cbc1', 'cbc2', 'cbc3', 'cbc4', 'cbc5']);
    const cbcRisco = $('cbcrisco').checked;
    if (!cbc) caixa('res-cbc', 'cinza', cbcRisco ? 'Marque ao menos uma característica de CBC' : '', []);
    else caixa('res-cbc', cbcRisco ? 'laranja' : 'amarelo', cbcRisco ? 'Suspeita de CBC em localização ou tamanho de risco' : 'Suspeita de CBC', [
        cbcRisco ? 'Considerar encaminhamento com prioridade (via de suspeita de câncer), porque a demora pode aumentar a cirurgia necessária (NICE NG12, SRG).' : 'Encaminhamento eletivo (rotina) à dermatologia ou cirurgia; o CBC cresce devagar e raramente dá metástase (NICE NG12).',
        'Características clínicas não têm acurácia validada como escore: sem dermatoscopia, a sensibilidade da inspeção visual para CBC é estimada em cerca de 79% quando a especificidade é de 80% (Cochrane 2018).']);

    // ---- CEC ----
    const cec = algum(['cec1', 'cec2', 'cec3', 'cec4', 'cec5']);
    const ak = marcados(['ak1', 'ak2', 'ak3', 'ak4', 'ak5', 'ak6']).length;
    if (!cec && !ak) caixa('res-cec');
    else if (cec) caixa('res-cec', 'vermelho', 'Suspeita de CEC', ['Encaminhar por suspeita de câncer (NICE NG12 e SRG): o CEC pode dar metástase, sobretudo em lábio, orelha, lesões acima de 2 cm e imunossuprimidos.',
        'Não há escore clínico validado para CEC; a Cochrane 2018 não encontrou dados suficientes sobre a acurácia da inspeção visual ou da dermatoscopia para CEC.']);
    else caixa('res-cec', 'laranja', 'Ceratose actínica com ' + ak + ' sinal(is) IDRBEU', ['Considere biópsia para excluir CEC invasivo. São critérios de especialistas, sem acurácia validada.']);

    // ---- Dermatoscopia ----
    const tBenigno = $('t1').checked, tArq = $('t2').checked, t3 = algum(['t3', 't4', 't5', 't6', 't7', 't8']);
    const mPos = marcados(['m1', 'm2', 'm3', 'm4', 'm5', 'm6']).length, mNeg = $('m0').checked;
    const linhasD = [];
    let corD = 'cinza', titD = '';
    const tMexido = tBenigno || tArq || t3;
    if (tMexido) {
        if (tBenigno && !tArq && !t3) { titD = 'TADA: lesão benigna'; corD = 'verde'; linhasD.push('Angioma, dermatofibroma ou ceratose seborreica inequívocos: sem biópsia, salvo mudança.'); }
        else if (tBenigno) { titD = 'Revise o TADA'; linhasD.push('Se a lesão é inequivocamente benigna (etapa 1), as etapas 2 e 3 não se aplicam. Se há dúvida, desmarque a etapa 1.'); }
        else if (tArq || t3) { titD = 'TADA positivo'; corD = 'vermelho'; linhasD.push('Lesão suspeita de malignidade: biópsia ou encaminhamento. O TADA não diz qual câncer; a urgência segue a suspeita clínica (melanoma ou CEC: suspeita de câncer; CBC: rotina).'); }
    }
    if (mNeg || mPos) {
        if (mNeg && mPos) { linhasD.push('Menzies positivo para CBC pigmentado (sem rede pigmentar e ' + mPos + ' achado(s) positivo(s)).'); if (corD !== 'vermelho') corD = 'laranja'; titD = titD || 'Dermatoscopia sugere CBC'; }
        else if (!mNeg) { linhasD.push('Menzies: com rede pigmentar presente, o método não classifica a lesão como CBC (pensar em lesão melanocítica).'); titD = titD || 'Menzies negativo para CBC'; }
        else { linhasD.push('Menzies: sem nenhum dos 6 achados positivos, o método não classifica como CBC.'); titD = titD || 'Menzies negativo para CBC'; }
    }
    if (titD && !tMexido && corD === 'cinza') corD = 'amarelo';
    caixa('res-derm', corD, titD, linhasD);

    // ---- Conduta geral ----
    const melanoma = g >= 3 || alerta;
    const tadaPos = (tArq || t3) && !tBenigno;
    if (!abcde.length && !alerta && !g7mexido && !cbc && !cbcRisco && !cec && !ak && !tMexido && !mNeg && !mPos) { ocultar(); return; }
    const linhas = [], extras = [];
    let cor = 'verde', titulo = 'Sem critério de encaminhamento urgente marcado';
    if (melanoma || cec) {
        cor = 'vermelho';
        titulo = 'Encaminhar com urgência por suspeita de ' + [melanoma ? 'melanoma' : '', cec ? 'CEC' : ''].filter(Boolean).join(' e ');
        linhas.push('Prazo de referência: consulta especializada em até 2 semanas (via de suspeita de câncer do NICE NG12). No SUS, peça prioridade alta na regulação e descreva os critérios positivos no encaminhamento; a Lei 13.896/2019 garante os exames de confirmação em até 30 dias quando há suspeita de câncer.');
        if (melanoma) extras.push(BIOPSIA_MEL);
        if (cec) linhas.push('CEC: biópsia (punch, incisional ou excisional) confirma o diagnóstico, mas não deve atrasar o encaminhamento.');
    } else if (tadaPos) {
        cor = 'laranja';
        titulo = 'Biopsiar ou encaminhar (dermatoscopia suspeita)';
        linhas.push('O TADA positivo indica que a lesão não pode ser considerada benigna, mas não diz qual câncer. Se a dermatoscopia sugerir melanoma, encaminhe com urgência (NICE NG12); se sugerir CBC, encaminhamento de rotina ou biópsia na unidade.');
    } else if (cbc || ak || mNeg && mPos) {
        cor = cbcRisco ? 'laranja' : 'amarelo';
        titulo = cbcRisco ? 'Encaminhar com prioridade (CBC em local ou tamanho de risco)' : 'Encaminhar ou biopsiar de forma eletiva';
        linhas.push(cbcRisco ? 'Pedir prioridade na regulação; a lesão perto de olho, nariz, lábio ou orelha precisa de cirurgia mais complexa se crescer.' : 'Suspeita de CBC ou ceratose com sinais de alerta: encaminhamento de rotina à dermatologia ou biópsia na unidade, se houver experiência.');
    } else {
        linhas.push('Nenhum critério marcado indica encaminhamento urgente. Se a lesão ainda preocupa você ou o paciente, documente com foto (com régua) e programe reavaliação, ou discuta por teledermatologia.');
    }
    linhas.push('Oriente proteção solar, autoexame da pele e retorno imediato se a lesão mudar, sangrar ou ulcerar.');
    mostrar(cor, titulo, linhas, extras);
}
$('btn-limpar').addEventListener('click', () => setTimeout(atualizar, 0));`,
  refs: [
    'Abbasi NR et al. Early diagnosis of cutaneous melanoma: revisiting the ABCD criteria. JAMA 2004;292:2771-6 (inclusão do E, evolução).',
    'Thomas L et al. Semiological value of ABCDE criteria in the diagnosis of cutaneous pigmented tumors. Dermatology 1998;197:11-7. Razões de verossimilhança resumidas em Ebell M. Clinical diagnosis of melanoma. Am Fam Physician 2008;78:1205-8 (ABCDE sem nenhum critério: razão de verossimilhança negativa de 0,08).',
    'Grob JJ, Bonerandi JJ. The "ugly duckling" sign. Arch Dermatol 1998;134:103-4. Scope A et al. Arch Dermatol 2008;144:58-64 (sensibilidade de 0,85 a 1,0 conforme o avaliador).',
    'Walter FM et al. Using the 7-point checklist as a diagnostic aid for pigmented skin lesions in general practice: a diagnostic validation study. Br J Gen Pract 2013;63:e345-53 (1.436 lesões em 15 unidades de atenção primária; com 3 pontos ou mais, sensibilidade de 91,7% e especificidade de 33,1% para melanoma; com 4 ou mais, 91,7% e 53,4%).',
    'NICE NG12. Suspected cancer: recognition and referral. Melanoma: 7 pontos com 3 ou mais, dermatoscopia sugestiva ou suspeita de melanoma nodular, via de suspeita de câncer (2 semanas). CEC: considerar a mesma via. CBC: encaminhamento de rotina; via de suspeita de câncer só se a demora tiver impacto importante (local ou tamanho).',
    'Scottish Referral Guidelines for Suspected Cancer (SRG): características clínicas de CBC e CEC, pinta nova a partir dos 40 anos e sinal do patinho feio.',
    'SIGN 146. Cutaneous melanoma (2017): excisão com margem de 2 mm e tecido subcutâneo; shaving superficial é inadequado para lesão pigmentada suspeita.',
    'Mar VJ et al. Clinical practice guidelines for the diagnosis and management of melanoma: melanomas that lack classical clinical features. Med J Aust 2017;207:348-50 (critérios EFG).',
    'Rogers T et al. A clinical aid for detecting skin cancer: the Triage Amalgamated Dermoscopic Algorithm (TADA). J Am Board Fam Med 2016;29:694-701 (sensibilidade de 94,8% e especificidade de 72,3%; 95% para CBC e 96% para CEC; estudo com imagens selecionadas, não em consultório).',
    'Menzies SW et al. Surface microscopy of pigmented basal cell carcinoma. Arch Dermatol 2000;136:1012-6.',
    'Dinnes J et al. Visual inspection and dermoscopy, alone or in combination, for diagnosing keratinocyte skin cancers in adults. Cochrane Database Syst Rev 2018;12:CD011901 (dermatoscopia melhora o diagnóstico de CBC; dados insuficientes para CEC; sem evidência clara a favor de algoritmos formais).',
    'Quaedvlieg PJF et al. Actinic keratosis: how to differentiate the good from the bad ones? Eur J Dermatol 2006;16:335-9 (IDRBEU, critérios de especialistas).',
    'Lei nº 13.896/2019 (exames para confirmação de câncer em até 30 dias no SUS). Prazos de encaminhamento seguem o protocolo de regulação do seu município.',
    'Limitações: os estudos de acurácia vêm do Reino Unido, da Europa e dos EUA, com populações majoritariamente de pele clara. Em pele negra, o melanoma acral (palma, planta e unha) é proporcionalmente mais comum: examine essas áreas e considere estria longitudinal na unha que alarga ou atinge a pele periungueal (sinal de Hutchinson).'
  ]
});
