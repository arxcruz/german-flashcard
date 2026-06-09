// --- ELEMENTOS DA PÁGINA ---
// (nenhuma mudança aqui, todas as variáveis permanecem)
const telaConfig = document.getElementById('tela-config');
const gameContainer = document.getElementById('game-container');
const langSelect = document.getElementById('lang-select');
const csvSelect = document.getElementById('csv-select');
const nivelSelect = document.getElementById('nivel-select');
const quantidadeSelect = document.getElementById('quantidade-select');
const timeoutSelect = document.getElementById('timeout-select');
const iniciarBtn = document.getElementById('iniciar-btn');
const novoJogoBtn = document.getElementById('novo-jogo-btn');
const jogarNovamenteBtn = document.getElementById('jogar-novamente-btn');
const verboDisplay = document.getElementById('verbo-display');
const feedbackDisplay = document.getElementById('feedback-display');
const opcoesContainer = document.getElementById('opcoes-container');
const acertosCount = document.getElementById('acertos-count');
const errosCount = document.getElementById('erros-count');
const verboNivelAtual = document.getElementById('verbo-nivel-atual');
const fimDeJogoContainer = document.getElementById('fim-de-jogo');
const resultadoFinal = document.getElementById('resultado-final');
const errosListaContainer = document.getElementById('erros-lista');
const secaoTreinoErros = document.getElementById('secao-treino-erros');
const contadorErrosSalvos = document.getElementById('contador-erros-salvos');
const treinarErrosBtn = document.getElementById('treinar-erros-btn');
const limparErrosBtn = document.getElementById('limpar-erros-btn');
const mainMenu = document.getElementById('main-menu');
const memoryGameConfig = document.getElementById('memory-game-config');
const openMemoryMenuBtn = document.getElementById('open-memory-menu-btn');
const backToMainMenuBtn = document.getElementById('back-to-main-menu-btn');


// --- VARIÁVEIS DE ESTADO ---
let currentLang = 'pt';
let MASTER_VERB_LIST = []; // NOVO: Lista mestra e imutável de todos os verbos carregados
let todosOsVerbos = []; // Usado para filtragem, pode ser modificado
let verbosDaPartida = [];
let palavrasErradas = [];
let verboAtual = null;
let acertos = 0;
let erros = 0;
let indiceVerboAtual = 0;
let tempoTimer = 3500;
let ultimasConfiguracoes = {};
const STORAGE_KEY = 'errosAnteriores';
let isTrainingMode = false;

// --- LÓGICA DE TRADUÇÃO ---
function t(key, replacements = {}) {
    let text = translations[currentLang]?.[key] || key;
    for (const placeholder in replacements) {
        text = text.replace(`{${placeholder}}`, replacements[placeholder]);
    }
    return text;
}

function setLanguage(lang) {
    currentLang = lang;
    document.querySelectorAll('[data-translate-key]').forEach(element => {
        const key = element.dataset.translateKey;
        if (element) element.innerText = t(key);
    });
    updateTrainSectionVisibility();
}

// --- FUNÇÕES DE INTERAÇÃO COM LOCALSTORAGE ---
function getSavedErrors() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveErrors(newErrors) {
    if (newErrors.length === 0) return;
    const savedErrors = getSavedErrors();
    const combinedErrors = [...savedErrors, ...newErrors];
    const uniqueErrorsMap = new Map(combinedErrors.map(error => [error.verbo, error]));
    const uniqueErrors = [...uniqueErrorsMap.values()];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(uniqueErrors));
}

function clearSavedErrors() {
    localStorage.removeItem(STORAGE_KEY);
    alert(t('errorListCleared'));
    updateTrainSectionVisibility();
}

// --- FUNÇÕES DO JOGO ---
function updateTrainSectionVisibility() {
    const savedErrors = getSavedErrors();
    if (savedErrors.length > 0) {
        contadorErrosSalvos.innerText = t('savedErrorsCounter', { count: savedErrors.length });
        secaoTreinoErros.classList.remove('hidden');
    } else {
        secaoTreinoErros.classList.add('hidden');
    }
}

function showMainMenu() {
    mainMenu.classList.remove('hidden');
    memoryGameConfig.classList.add('hidden');
}

function showMemoryGameConfig() {
    mainMenu.classList.add('hidden');
    memoryGameConfig.classList.remove('hidden');
}

async function prepararJogo(fileName) {
    if (!fileName) return;
    [nivelSelect, quantidadeSelect, timeoutSelect, iniciarBtn].forEach(el => el.disabled = true);
    nivelSelect.innerHTML = `<option>${t('loading')}</option>`;
    try {
        const response = await fetch(fileName);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.text();
        
        const parsedVerbs = data.trim().split('\n').slice(1).filter(line => line.trim() !== '').map(line => {
            const columns = line.split('|').map(field => {
                const trimmedField = field.trim();
                return (trimmedField.startsWith('"') && trimmedField.endsWith('"')) 
                    ? trimmedField.substring(1, trimmedField.length - 1) 
                    : trimmedField;
            });
            if (columns.length !== 4) return null;
            const [verbo, traducao, exemplo, nivel] = columns;
            return { verbo, traducao, exemplo, nivel };
        }).filter(Boolean);

        // ATUALIZAÇÃO: Popula a lista mestra e a lista de trabalho
        MASTER_VERB_LIST = [...parsedVerbs];
        todosOsVerbos = [...parsedVerbs];

        const niveis = [...new Set(todosOsVerbos.map(v => v.nivel))].sort();
        nivelSelect.innerHTML = `<option value="all">${t('allLevels')}</option>`;
        niveis.forEach(nivel => {
            if (nivel) {
                nivelSelect.innerHTML += `<option value="${nivel}">${nivel}</option>`;
            }
        });
        [nivelSelect, quantidadeSelect, timeoutSelect, iniciarBtn].forEach(el => el.disabled = false);
    } catch (error) {
        console.error("Erro ao carregar ou processar o arquivo CSV:", error);
        nivelSelect.innerHTML = `<option>Erro!</option>`;
        alert(t('csvError'));
    }
}

function iniciarPartida(listaCustomizada = null) {
    isTrainingMode = !!listaCustomizada; // Define o modo de treino se uma lista customizada for passada

    if (isTrainingMode) {
        verbosDaPartida = [...listaCustomizada].sort(() => 0.5 - Math.random());
    } else {
        const nivel = nivelSelect.value;
        const quantidade = quantidadeSelect.value;
        todosOsVerbos = [...MASTER_VERB_LIST]; // Garante que estamos começando com a lista fresca
        let verbosFiltrados = todosOsVerbos;
        if (nivel !== 'all') {
            verbosFiltrados = todosOsVerbos.filter(v => v.nivel === nivel);
        }
        if (verbosFiltrados.length === 0) {
            alert(t('noWordsForLevel', { level: nivel }));
            return;
        }
        verbosFiltrados.sort(() => 0.5 - Math.random());
        verbosDaPartida = (quantidade === 'all') ? verbosFiltrados : verbosFiltrados.slice(0, parseInt(quantidade));
    }

    if (verbosDaPartida.length === 0) return;

    tempoTimer = parseInt(timeoutSelect.value); 
    ultimasConfiguracoes = {
        nivel: nivelSelect.value,
        quantidade: quantidadeSelect.value,
        timeout: timeoutSelect.value,
        csvFile: csvSelect.value,
        isTraining: isTrainingMode
    };
    
    acertos = 0;
    erros = 0;
    indiceVerboAtual = 0;
    palavrasErradas = [];
    acertosCount.innerText = acertos;
    errosCount.innerText = erros;
    verboNivelAtual.innerText = '--';

    fimDeJogoContainer.classList.add('hidden');
    telaConfig.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    carregarProximoVerbo();
}

function carregarProximoVerbo() {
    feedbackDisplay.innerText = '';
    opcoesContainer.innerHTML = '';
    if (indiceVerboAtual >= verbosDaPartida.length) {
        mostrarFimDeJogo();
        return;
    }
    verboAtual = verbosDaPartida[indiceVerboAtual];
    verboDisplay.innerText = verboAtual.verbo;
    verboNivelAtual.innerText = verboAtual.nivel;
    
    // CORREÇÃO: Usa sempre a MASTER_VERB_LIST para gerar opções, garantindo consistência
    const traducoesErradas = MASTER_VERB_LIST
        .filter(v => v.traducao !== verboAtual.traducao)
        .sort(() => 0.5 - Math.random())
        .slice(0, 3)
        .map(v => v.traducao);

    const opcoes = [verboAtual.traducao, ...traducoesErradas];
    
    // Garante que sempre haja 4 opções (se possível)
    while (opcoes.length < 4 && opcoes.length < MASTER_VERB_LIST.length) {
        const randomVerb = MASTER_VERB_LIST[Math.floor(Math.random() * MASTER_VERB_LIST.length)];
        if (!opcoes.includes(randomVerb.traducao)) {
            opcoes.push(randomVerb.traducao);
        }
    }

    opcoes.sort(() => 0.5 - Math.random()).forEach(opcao => {
        const button = document.createElement('button');
        button.innerText = opcao;
        button.addEventListener('click', () => verificarResposta(opcao, button));
        opcoesContainer.appendChild(button);
    });
}

function verificarResposta(opcaoSelecionada, botaoClicado) {
    const botoes = opcoesContainer.querySelectorAll('button');
    botoes.forEach(b => b.disabled = true);

    if (opcaoSelecionada === verboAtual.traducao) {
        acertos++;
        acertosCount.innerText = acertos;
        botaoClicado.classList.add('correto');
        feedbackDisplay.innerText = `${t('correctFeedback')} ${verboAtual.exemplo}`;

        // MELHORIA: Salva progresso do treino em tempo real
        if (isTrainingMode) {
            const savedErrors = getSavedErrors();
            const updatedErrors = savedErrors.filter(error => error.verbo !== verboAtual.verbo);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedErrors));
            updateTrainSectionVisibility(); // Atualiza o contador na tela de config em tempo real
        }

    } else {
        erros++;
        errosCount.innerText = erros;
        botaoClicado.classList.add('errado');
        feedbackDisplay.innerText = `${t('incorrectFeedback')} "${verboAtual.traducao}"`;
        palavrasErradas.push(verboAtual);
        botoes.forEach(b => {
            if (b.innerText === verboAtual.traducao) b.classList.add('correto');
        });
    }

    setTimeout(() => {
        indiceVerboAtual++;
        carregarProximoVerbo();
    }, tempoTimer);
}

function mostrarFimDeJogo() {
    opcoesContainer.innerHTML = '';
    verboDisplay.innerText = t('endGameTitle');
    feedbackDisplay.innerText = '';
    resultadoFinal.innerText = t('finalScore', { acertos: acertos, erros: erros });
    verboNivelAtual.innerText = '--';
    
    if (isTrainingMode) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(palavrasErradas));
    } else {
        saveErrors(palavrasErradas);
    }
    
    updateTrainSectionVisibility();
    
    if (palavrasErradas.length > 0) {
        const listaUl = errosListaContainer.querySelector('ul');
        listaUl.innerHTML = '';
        palavrasErradas.forEach(palavra => {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${palavra.verbo}:</strong> ${palavra.traducao}`;
            listaUl.appendChild(li);
        });
        errosListaContainer.querySelector('h3').style.display = 'block';
    } else {
        errosListaContainer.querySelector('h3').style.display = 'none';
        errosListaContainer.querySelector('ul').innerHTML = `<li>${t('noErrors')}</li>`;
    }
    fimDeJogoContainer.classList.remove('hidden');
}


// --- EVENT LISTENERS ---
langSelect.addEventListener('change', (e) => setLanguage(e.target.value));
csvSelect.addEventListener('change', (e) => prepararJogo(e.target.value));

document.addEventListener('DOMContentLoaded', () => {
    setLanguage(langSelect.value);
    updateTrainSectionVisibility();
    showMainMenu();
});

iniciarBtn.addEventListener('click', () => iniciarPartida());

treinarErrosBtn.addEventListener('click', () => {
    const savedErrors = getSavedErrors();
    if (savedErrors.length === 0) {
        alert(t('noSavedErrors'));
        return;
    }
    iniciarPartida(savedErrors);
});

limparErrosBtn.addEventListener('click', clearSavedErrors);
openMemoryMenuBtn.addEventListener('click', showMemoryGameConfig);
backToMainMenuBtn.addEventListener('click', showMainMenu);

jogarNovamenteBtn.addEventListener('click', () => {
    if (ultimasConfiguracoes.isTraining) {
        iniciarPartida(getSavedErrors());
    } else {
        csvSelect.value = ultimasConfiguracoes.csvFile;
        prepararJogo(ultimasConfiguracoes.csvFile).then(() => {
            nivelSelect.value = ultimasConfiguracoes.nivel;
            quantidadeSelect.value = ultimasConfiguracoes.quantidade;
            timeoutSelect.value = ultimasConfiguracoes.timeout;
            iniciarPartida();
        });
    }
});

novoJogoBtn.addEventListener('click', () => {
    gameContainer.classList.add('hidden');
    fimDeJogoContainer.classList.add('hidden');
    telaConfig.classList.remove('hidden');
    showMainMenu();
});


// --- EXERCÍCIO DE DECLINAÇÃO DE ADJETIVOS ---

const DECLENSION_TABLE = {
    def:   { nom: {m:'e',  f:'e',  n:'e',  pl:'en'}, acc: {m:'en', f:'e',  n:'e',  pl:'en'}, dat: {m:'en', f:'en', n:'en', pl:'en'}, gen: {m:'en', f:'en', n:'en', pl:'en'} },
    indef: { nom: {m:'er', f:'e',  n:'es', pl:'en'}, acc: {m:'en', f:'e',  n:'es', pl:'en'}, dat: {m:'en', f:'en', n:'en', pl:'en'}, gen: {m:'en', f:'en', n:'en', pl:'en'} },
    none:  { nom: {m:'er', f:'e',  n:'es', pl:'e'},  acc: {m:'en', f:'e',  n:'es', pl:'e'},  dat: {m:'em', f:'er', n:'em', pl:'en'}, gen: {m:'en', f:'er', n:'en', pl:'er'} }
};

const ADJ_ENDINGS = ['e', 'en', 'em', 'er', 'es'];

const ADJ_HINT_LABELS = {
    type: { def: 'def. Artikel', indef: 'indef. Artikel', none: 'kein Artikel' },
    c:    { nom: 'Nom.', acc: 'Akk.', dat: 'Dat.', gen: 'Gen.' },
    g:    { m: 'Mask.', f: 'Fem.', n: 'Neut.', pl: 'Pl.' }
};

const ADJECTIVE_EXERCISES = [
    // Definite article — weak declension
    { pre:'Der alt',        suf:' Mann ist nett.',              type:'def',   g:'m',  c:'nom', tr:{en:'The old man is kind.',              pt:'O homem velho é simpático.',              ru:'Старый мужчина добрый.',                  it:'Il vecchio uomo è gentile.'} },
    { pre:'Ich sehe den alt', suf:' Mann.',                     type:'def',   g:'m',  c:'acc', tr:{en:'I see the old man.',                pt:'Eu vejo o homem velho.',                  ru:'Я вижу старого мужчину.',                 it:'Vedo il vecchio uomo.'} },
    { pre:'Ich helfe dem alt', suf:' Mann.',                    type:'def',   g:'m',  c:'dat', tr:{en:'I help the old man.',               pt:'Eu ajudo o homem velho.',                 ru:'Я помогаю старому мужчине.',              it:'Aiuto il vecchio uomo.'} },
    { pre:'Die jung',       suf:' Frau arbeitet.',              type:'def',   g:'f',  c:'nom', tr:{en:'The young woman works.',            pt:'A mulher jovem trabalha.',                ru:'Молодая женщина работает.',               it:'La giovane donna lavora.'} },
    { pre:'Ich kenne die jung', suf:' Frau.',                   type:'def',   g:'f',  c:'acc', tr:{en:'I know the young woman.',           pt:'Eu conheço a mulher jovem.',              ru:'Я знаю молодую женщину.',                it:'Conosco la giovane donna.'} },
    { pre:'Ich helfe der jung', suf:' Frau.',                   type:'def',   g:'f',  c:'dat', tr:{en:'I help the young woman.',           pt:'Eu ajudo a mulher jovem.',                ru:'Я помогаю молодой женщине.',              it:'Aiuto la giovane donna.'} },
    { pre:'Das klein',      suf:' Kind spielt.',                type:'def',   g:'n',  c:'nom', tr:{en:'The small child plays.',            pt:'A criança pequena brinca.',               ru:'Маленький ребёнок играет.',               it:'Il piccolo bambino gioca.'} },
    { pre:'Ich sehe das klein', suf:' Kind.',                   type:'def',   g:'n',  c:'acc', tr:{en:'I see the small child.',            pt:'Eu vejo a criança pequena.',              ru:'Я вижу маленького ребёнка.',              it:'Vedo il piccolo bambino.'} },
    { pre:'Ich helfe dem klein', suf:' Kind.',                  type:'def',   g:'n',  c:'dat', tr:{en:'I help the small child.',           pt:'Eu ajudo a criança pequena.',             ru:'Я помогаю маленькому ребёнку.',           it:'Aiuto il piccolo bambino.'} },
    { pre:'Die alt',        suf:' Bücher sind interessant.',    type:'def',   g:'pl', c:'nom', tr:{en:'The old books are interesting.',    pt:'Os livros velhos são interessantes.',     ru:'Старые книги интересные.',                it:'I vecchi libri sono interessanti.'} },
    { pre:'Ich lese die alt', suf:' Bücher.',                   type:'def',   g:'pl', c:'acc', tr:{en:'I read the old books.',             pt:'Eu leio os livros velhos.',               ru:'Я читаю старые книги.',                  it:'Leggo i vecchi libri.'} },
    { pre:'Ich helfe den alt', suf:' Männern.',                 type:'def',   g:'pl', c:'dat', tr:{en:'I help the old men.',               pt:'Eu ajudo os homens velhos.',              ru:'Я помогаю старым мужчинам.',              it:'Aiuto i vecchi uomini.'} },
    // Indefinite article — mixed declension
    { pre:'Ein jung',       suf:' Mann steht dort.',            type:'indef', g:'m',  c:'nom', tr:{en:'A young man stands there.',         pt:'Um homem jovem está lá.',                 ru:'Молодой мужчина стоит там.',              it:'Un giovane uomo sta lì.'} },
    { pre:'Ich sehe einen jung', suf:' Mann.',                  type:'indef', g:'m',  c:'acc', tr:{en:'I see a young man.',                pt:'Eu vejo um homem jovem.',                 ru:'Я вижу молодого мужчину.',                it:'Vedo un giovane uomo.'} },
    { pre:'Ich helfe einem jung', suf:' Mann.',                 type:'indef', g:'m',  c:'dat', tr:{en:'I help a young man.',               pt:'Eu ajudo um homem jovem.',                ru:'Я помогаю молодому мужчине.',             it:'Aiuto un giovane uomo.'} },
    { pre:'Eine schön',     suf:' Frau singt.',                 type:'indef', g:'f',  c:'nom', tr:{en:'A beautiful woman sings.',          pt:'Uma mulher bonita canta.',                ru:'Красивая женщина поёт.',                  it:'Una bella donna canta.'} },
    { pre:'Ich kenne eine schön', suf:' Frau.',                 type:'indef', g:'f',  c:'acc', tr:{en:'I know a beautiful woman.',         pt:'Eu conheço uma mulher bonita.',           ru:'Я знаю красивую женщину.',               it:'Conosco una bella donna.'} },
    { pre:'Ich helfe einer schön', suf:' Frau.',                type:'indef', g:'f',  c:'dat', tr:{en:'I help a beautiful woman.',         pt:'Eu ajudo uma mulher bonita.',             ru:'Я помогаю красивой женщине.',             it:'Aiuto una bella donna.'} },
    { pre:'Ein klein',      suf:' Kind lacht.',                 type:'indef', g:'n',  c:'nom', tr:{en:'A small child laughs.',             pt:'Uma criança pequena ri.',                 ru:'Маленький ребёнок смеётся.',              it:'Un piccolo bambino ride.'} },
    { pre:'Ich sehe ein klein', suf:' Kind.',                   type:'indef', g:'n',  c:'acc', tr:{en:'I see a small child.',              pt:'Eu vejo uma criança pequena.',            ru:'Я вижу маленького ребёнка.',              it:'Vedo un piccolo bambino.'} },
    { pre:'Ich helfe einem klein', suf:' Kind.',                type:'indef', g:'n',  c:'dat', tr:{en:'I help a small child.',             pt:'Eu ajudo uma criança pequena.',           ru:'Я помогаю маленькому ребёнку.',           it:'Aiuto un piccolo bambino.'} },
    { pre:'Keine kalt',     suf:' Getränke sind gut.',          type:'indef', g:'pl', c:'nom', tr:{en:'No cold drinks are good.',          pt:'Nenhuma bebida gelada é boa.',            ru:'Никакие холодные напитки не хороши.',     it:'Nessuna bevanda fredda è buona.'} },
    { pre:'Ich sehe keine kalt', suf:' Getränke.',              type:'indef', g:'pl', c:'acc', tr:{en:'I see no cold drinks.',             pt:'Eu não vejo bebidas geladas.',            ru:'Я не вижу холодных напитков.',            it:'Non vedo bevande fredde.'} },
    { pre:'Mit keinen kalt', suf:' Getränken feiern wir.',      type:'indef', g:'pl', c:'dat', tr:{en:'With no cold drinks we celebrate.', pt:'Sem bebidas geladas celebramos.',         ru:'Без холодных напитков мы празднуем.',     it:'Senza bevande fredde festeggiamo.'} },
    // No article — strong declension
    { pre:'Kalt',           suf:' Kaffee schmeckt nicht.',      type:'none',  g:'m',  c:'nom', tr:{en:'Cold coffee does not taste good.',  pt:'Café frio não tem bom gosto.',            ru:'Холодный кофе невкусный.',                it:'Il caffè freddo non è buono.'} },
    { pre:'Ich trinke kalt', suf:' Kaffee.',                    type:'none',  g:'m',  c:'acc', tr:{en:'I drink cold coffee.',              pt:'Eu bebo café frio.',                      ru:'Я пью холодный кофе.',                    it:'Bevo caffè freddo.'} },
    { pre:'Mit kalt',       suf:' Kaffee bin ich unzufrieden.', type:'none',  g:'m',  c:'dat', tr:{en:'With cold coffee I am unhappy.',    pt:'Com café frio estou insatisfeito.',       ru:'С холодным кофе я недоволен.',            it:'Con il caffè freddo sono insoddisfatto.'} },
    { pre:'Frisch',         suf:' Luft ist gesund.',            type:'none',  g:'f',  c:'nom', tr:{en:'Fresh air is healthy.',             pt:'Ar fresco é saudável.',                   ru:'Свежий воздух полезен.',                  it:'L\'aria fresca è salutare.'} },
    { pre:'Ich brauche frisch', suf:' Luft.',                   type:'none',  g:'f',  c:'acc', tr:{en:'I need fresh air.',                 pt:'Eu preciso de ar fresco.',                ru:'Мне нужен свежий воздух.',                it:'Ho bisogno di aria fresca.'} },
    { pre:'Mit frisch',     suf:' Luft fühle ich mich besser.', type:'none',  g:'f',  c:'dat', tr:{en:'With fresh air I feel better.',     pt:'Com ar fresco me sinto melhor.',          ru:'На свежем воздухе мне лучше.',            it:'Con l\'aria fresca mi sento meglio.'} },
    { pre:'Frisch',         suf:' Brot riecht gut.',            type:'none',  g:'n',  c:'nom', tr:{en:'Fresh bread smells good.',          pt:'Pão fresco cheira bem.',                  ru:'Свежий хлеб хорошо пахнет.',              it:'Il pane fresco profuma.'} },
    { pre:'Ich esse frisch', suf:' Brot.',                      type:'none',  g:'n',  c:'acc', tr:{en:'I eat fresh bread.',                pt:'Eu como pão fresco.',                     ru:'Я ем свежий хлеб.',                       it:'Mangio pane fresco.'} },
    { pre:'Mit frisch',     suf:' Brot mache ich ein Sandwich.',type:'none',  g:'n',  c:'dat', tr:{en:'With fresh bread I make a sandwich.',pt:'Com pão fresco faço um sanduíche.',       ru:'Из свежего хлеба я делаю бутерброд.',     it:'Con il pane fresco faccio un panino.'} },
    { pre:'Kalt',           suf:' Getränke sind erfrischend.',  type:'none',  g:'pl', c:'nom', tr:{en:'Cold drinks are refreshing.',       pt:'Bebidas geladas são refrescantes.',       ru:'Холодные напитки освежают.',               it:'Le bevande fredde sono rinfrescanti.'} },
    { pre:'Ich trinke kalt', suf:' Getränke.',                  type:'none',  g:'pl', c:'acc', tr:{en:'I drink cold drinks.',              pt:'Eu bebo bebidas geladas.',                ru:'Я пью холодные напитки.',                 it:'Bevo bevande fredde.'} },
    { pre:'Mit kalt',       suf:' Getränken feiern wir.',       type:'none',  g:'pl', c:'dat', tr:{en:'With cold drinks we celebrate.',    pt:'Com bebidas geladas celebramos.',         ru:'С холодными напитками мы празднуем.',     it:'Con le bevande fredde festeggiamo.'} },
];

// --- State ---
let adjExercises = [];
let adjCurrentIndex = 0;
let adjAcertos = 0;
let adjErros = 0;
let adjAnswered = false;

// --- Elements ---
const adjectiveContainer   = document.getElementById('adjective-container');
const adjAcertosEl         = document.getElementById('adj-acertos');
const adjErrosEl           = document.getElementById('adj-erros');
const adjProgressEl        = document.getElementById('adj-progress');
const adjSentenceDisplay   = document.getElementById('adj-sentence-display');
const adjHintDisplay       = document.getElementById('adj-hint-display');
const adjFeedbackDisplay   = document.getElementById('adj-feedback-display');
const adjTranslationDisplay = document.getElementById('adj-translation-display');
const adjCard              = document.getElementById('adj-card');
const adjOpcoesContainer   = document.getElementById('adj-opcoes-container');
const adjFimContainer      = document.getElementById('adj-fim');
const adjResultado         = document.getElementById('adj-resultado');
const adjBackBtn           = document.getElementById('adj-back-btn');
const adjJogarNovamenteBtn = document.getElementById('adj-jogar-novamente-btn');
const adjMenuBtn           = document.getElementById('adj-menu-btn');
const adjRulesBtn          = document.getElementById('adj-rules-btn');
const adjCloseRulesBtn     = document.getElementById('adj-close-rules-btn');
const adjRulesPanel        = document.getElementById('adj-rules-panel');
const iniciarAdjetivosBtn  = document.getElementById('iniciar-adjetivos-btn');
const adjNextBtn           = document.getElementById('adj-next-btn');
const adjQuantidadeSelect  = document.getElementById('adj-quantidade-select');

function setAdjRulesVisibility(showRules) {
    adjRulesPanel.classList.toggle('hidden', !showRules);
    adjCard.classList.toggle('hidden', showRules);
    adjOpcoesContainer.classList.toggle('hidden', showRules);
    if (showRules) {
        adjFimContainer.classList.add('hidden');
        return;
    }
    if (adjCurrentIndex >= adjExercises.length) {
        adjFimContainer.classList.remove('hidden');
    }
}

function iniciarAdjetivos() {
    const quantidadeSelecionada = adjQuantidadeSelect.value;
    const exerciciosEmbaralhados = [...ADJECTIVE_EXERCISES].sort(() => 0.5 - Math.random());
    adjExercises = quantidadeSelecionada === 'all'
        ? exerciciosEmbaralhados
        : exerciciosEmbaralhados.slice(0, parseInt(quantidadeSelecionada, 10));
    adjCurrentIndex = 0;
    adjAcertos = 0;
    adjErros = 0;
    adjAcertosEl.innerText = 0;
    adjErrosEl.innerText = 0;
    setAdjRulesVisibility(false);
    adjFimContainer.classList.add('hidden');
    telaConfig.classList.add('hidden');
    adjectiveContainer.classList.remove('hidden');
    carregarProximoAdjetivo();
}

function carregarProximoAdjetivo() {
    adjAnswered = false;
    adjFeedbackDisplay.innerText = '';
    adjFeedbackDisplay.style.color = '';
    adjTranslationDisplay.innerText = '';
    adjOpcoesContainer.innerHTML = '';
    adjNextBtn.classList.add('hidden');

    if (adjCurrentIndex >= adjExercises.length) {
        mostrarFimAdjetivos();
        return;
    }

    const ex = adjExercises[adjCurrentIndex];
    adjProgressEl.innerText = `${adjCurrentIndex + 1}/${adjExercises.length}`;
    adjSentenceDisplay.innerHTML =
        `${ex.pre}<span class="adj-blank">___</span>${ex.suf}`;
    adjHintDisplay.innerText =
        `${ADJ_HINT_LABELS.type[ex.type]} • ${ADJ_HINT_LABELS.c[ex.c]} • ${ADJ_HINT_LABELS.g[ex.g]}`;

    ADJ_ENDINGS.forEach(ending => {
        const btn = document.createElement('button');
        btn.innerText = `-${ending}`;
        btn.dataset.ending = ending;
        btn.addEventListener('click', () => verificarDeclinacao(ending, btn));
        adjOpcoesContainer.appendChild(btn);
    });
}

function verificarDeclinacao(chosen, btn) {
    if (adjAnswered) return;
    adjAnswered = true;

    const ex = adjExercises[adjCurrentIndex];
    const correct = DECLENSION_TABLE[ex.type][ex.c][ex.g];

    adjOpcoesContainer.querySelectorAll('button').forEach(b => {
        b.disabled = true;
        if (b.dataset.ending === correct) b.classList.add('correto');
    });

    adjSentenceDisplay.innerHTML =
        `${ex.pre}<span class="adj-answer">${correct}</span>${ex.suf}`;

    adjTranslationDisplay.innerText = ex.tr[currentLang] ?? ex.tr.en;

    if (chosen === correct) {
        adjAcertos++;
        adjAcertosEl.innerText = adjAcertos;
        adjFeedbackDisplay.innerText = t('adjCorrect');
        adjFeedbackDisplay.style.color = '#28a745';
    } else {
        adjErros++;
        adjErrosEl.innerText = adjErros;
        btn.classList.add('errado');
        adjFeedbackDisplay.innerText = `${t('adjIncorrect')} -${correct}`;
        adjFeedbackDisplay.style.color = '#dc3545';
    }

    adjNextBtn.classList.remove('hidden');
}

function mostrarFimAdjetivos() {
    adjCard.classList.add('hidden');
    adjOpcoesContainer.classList.add('hidden');
    adjSentenceDisplay.innerText = '';
    adjHintDisplay.innerText = '';
    adjFeedbackDisplay.innerText = '';
    adjTranslationDisplay.innerText = '';
    adjResultado.innerText = t('adjEndScore', { correct: adjAcertos, total: adjExercises.length });
    adjFimContainer.classList.remove('hidden');
}

adjNextBtn.addEventListener('click', () => {
    adjCurrentIndex++;
    carregarProximoAdjetivo();
});

adjBackBtn.addEventListener('click', () => {
    adjectiveContainer.classList.add('hidden');
    telaConfig.classList.remove('hidden');
    showMainMenu();
});

adjJogarNovamenteBtn.addEventListener('click', iniciarAdjetivos);

adjMenuBtn.addEventListener('click', () => {
    adjectiveContainer.classList.add('hidden');
    telaConfig.classList.remove('hidden');
    showMainMenu();
});

adjRulesBtn.addEventListener('click', () => setAdjRulesVisibility(true));
adjCloseRulesBtn.addEventListener('click', () => setAdjRulesVisibility(false));

iniciarAdjetivosBtn.addEventListener('click', iniciarAdjetivos);
