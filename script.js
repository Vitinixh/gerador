const CHARSETS = {
  maiusculas: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  minusculas: 'abcdefghijklmnopqrstuvwxyz',
  numeros: '0123456789',
  especiais: '!@#$%&*-_+=?',
};

const STORAGE_KEY = 'gerador-codigos-historico';
const PRESETS_KEY = 'gerador-codigos-presets';
const PAINEL_POS_KEY = 'gerador-codigos-painel-pos';
const LOTES_MAX = 300;

const form = document.getElementById('form');
const errorMsg = document.getElementById('error-msg');
const resultadoCard = document.getElementById('resultado-card');
const resultadoLista = document.getElementById('resultado-lista');
const contagemEl = document.getElementById('contagem');
const copiarTudoBtn = document.getElementById('copiar-btn');
const baixarBtn = document.getElementById('baixar-btn');
const avisoRepetidoEl = document.getElementById('aviso-repetido');
const esconderBtn = document.getElementById('esconder-btn');
const mostrarBtn = document.getElementById('mostrar-resultado-btn');
const mostrarContagemEl = document.getElementById('mostrar-contagem');
const presetToggle = document.getElementById('preset-toggle');
const presetToggleLabel = document.getElementById('preset-toggle-label');
const presetLista = document.getElementById('preset-lista');
const presetSalvarBtn = document.getElementById('preset-salvar-btn');
const presetExcluirBtn = document.getElementById('preset-excluir-btn');
const resultadoHeader = document.getElementById('resultado-header');
const modalOverlay = document.getElementById('modal-confirmar');
const modalTitulo = document.getElementById('modal-titulo');
const modalMensagem = document.getElementById('modal-mensagem');
const modalCancelarBtn = document.getElementById('modal-cancelar-btn');
const modalConfirmarBtn = document.getElementById('modal-confirmar-btn');
const modalPrompt = document.getElementById('modal-prompt');
const modalPromptTitulo = document.getElementById('modal-prompt-titulo');
const modalPromptMensagem = document.getElementById('modal-prompt-mensagem');
const modalPromptInput = document.getElementById('modal-prompt-input');
const modalPromptCancelarBtn = document.getElementById('modal-prompt-cancelar-btn');
const modalPromptConfirmarBtn = document.getElementById('modal-prompt-confirmar-btn');

let historico = carregarHistorico();
let presets = carregarPresets();

function gerarId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function carregarHistorico() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const dados = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(dados)) return [];

    // formato antigo: lista simples de {codigo, data} — migra para um único lote legado
    if (dados.length && dados[0] && 'codigo' in dados[0] && !('codigos' in dados[0])) {
      return [
        {
          id: 'legado',
          dataISO: dados[0].data || new Date().toISOString(),
          codigos: dados.map((d) => ({ codigo: d.codigo, duplicado: false })),
        },
      ];
    }

    return dados;
  } catch {
    return [];
  }
}

function salvarHistorico() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(historico));
  } catch {
    // se o localStorage estiver indisponível/cheio, o histórico segue só em memória
  }
}

function carregarPresets() {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    const dados = raw ? JSON.parse(raw) : [];
    return Array.isArray(dados) ? dados : [];
  } catch {
    return [];
  }
}

function salvarPresets() {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // se o localStorage estiver indisponível/cheio, as predefinições seguem só em memória
  }
}

function lerConfigAtual() {
  return {
    quantidade: document.getElementById('quantidade').value,
    tamanho: document.getElementById('tamanho').value,
    prefixo: document.getElementById('prefixo-texto').value,
    posicao: document.querySelector('input[name="posicao"]:checked').value,
    tipos: {
      maiusculas: document.getElementById('tipo-maiusculas').checked,
      minusculas: document.getElementById('tipo-minusculas').checked,
      numeros: document.getElementById('tipo-numeros').checked,
      especiais: document.getElementById('tipo-especiais').checked,
    },
  };
}

function aplicarConfig(config) {
  document.getElementById('quantidade').value = config.quantidade;
  document.getElementById('tamanho').value = config.tamanho;
  document.getElementById('prefixo-texto').value = config.prefixo || '';
  const radioPosicao = document.querySelector(`input[name="posicao"][value="${config.posicao}"]`);
  if (radioPosicao) radioPosicao.checked = true;
  document.getElementById('tipo-maiusculas').checked = !!config.tipos.maiusculas;
  document.getElementById('tipo-minusculas').checked = !!config.tipos.minusculas;
  document.getElementById('tipo-numeros').checked = !!config.tipos.numeros;
  document.getElementById('tipo-especiais').checked = !!config.tipos.especiais;
}

let presetSelecionado = '';

function rotuloPadraoPreset() {
  return presets.length ? 'Selecione uma predefinição...' : 'Nenhuma predefinição salva';
}

function abrirListaPresets() {
  presetLista.hidden = false;
  presetToggle.setAttribute('aria-expanded', 'true');
}

function fecharListaPresets() {
  presetLista.hidden = true;
  presetToggle.setAttribute('aria-expanded', 'false');
}

function selecionarPreset(nome, aplicar = true) {
  presetSelecionado = nome || '';
  presetToggleLabel.textContent = presetSelecionado || rotuloPadraoPreset();
  presetExcluirBtn.disabled = !presetSelecionado;

  Array.from(presetLista.children).forEach((li) => {
    li.classList.toggle('selecionada', li.dataset.valor === presetSelecionado);
  });

  if (!aplicar || !presetSelecionado) return;
  const preset = presets.find((p) => p.nome === presetSelecionado);
  if (preset) aplicarConfig(preset.config);
}

function renderPresets(selecionarNome) {
  presetLista.innerHTML = '';

  const criarOpcao = (valor, texto) => {
    const li = document.createElement('li');
    li.className = 'select-custom-opcao';
    li.setAttribute('role', 'option');
    li.dataset.valor = valor;
    li.textContent = texto;
    li.addEventListener('click', () => {
      selecionarPreset(valor);
      fecharListaPresets();
    });
    return li;
  };

  presetLista.appendChild(criarOpcao('', rotuloPadraoPreset()));
  presets.forEach((p) => presetLista.appendChild(criarOpcao(p.nome, p.nome)));

  selecionarPreset(selecionarNome || '', false);
}

presetToggle.addEventListener('click', () => {
  if (presetLista.hidden) {
    abrirListaPresets();
  } else {
    fecharListaPresets();
  }
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#preset-select')) fecharListaPresets();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') fecharListaPresets();
});

function promptPersonalizado(mensagem, valorInicial = '', titulo = 'Confirmar ação') {
  return new Promise((resolve) => {
    modalPromptTitulo.textContent = titulo;
    modalPromptMensagem.textContent = mensagem;
    modalPromptInput.value = valorInicial;
    modalPrompt.hidden = false;
    modalPromptInput.focus();
    modalPromptInput.select();

    function limpar(resultado) {
      modalPrompt.hidden = true;
      modalPromptConfirmarBtn.removeEventListener('click', onConfirmar);
      modalPromptCancelarBtn.removeEventListener('click', onCancelar);
      modalPrompt.removeEventListener('click', onClicarFora);
      modalPromptInput.removeEventListener('keydown', onKeydown);
      resolve(resultado);
    }
    function onConfirmar() {
      limpar(modalPromptInput.value);
    }
    function onCancelar() {
      limpar(null);
    }
    function onClicarFora(e) {
      if (e.target === modalPrompt) limpar(null);
    }
    function onKeydown(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        onConfirmar();
      } else if (e.key === 'Escape') {
        onCancelar();
      }
    }

    modalPromptConfirmarBtn.addEventListener('click', onConfirmar);
    modalPromptCancelarBtn.addEventListener('click', onCancelar);
    modalPrompt.addEventListener('click', onClicarFora);
    modalPromptInput.addEventListener('keydown', onKeydown);
  });
}

presetSalvarBtn.addEventListener('click', async () => {
  const nomeSugerido = presetSelecionado || '';
  const nome = await promptPersonalizado('Dê um nome para esta predefinição:', nomeSugerido, 'Salvar predefinição');
  if (nome === null) return;
  const nomeLimpo = nome.trim();
  if (!nomeLimpo) return;

  const config = lerConfigAtual();
  const existente = presets.findIndex((p) => p.nome === nomeLimpo);
  if (existente >= 0) {
    presets[existente] = { nome: nomeLimpo, config };
  } else {
    presets.push({ nome: nomeLimpo, config });
  }
  salvarPresets();
  renderPresets(nomeLimpo);
});

function confirmarPersonalizado(mensagem, titulo = 'Confirmar ação') {
  return new Promise((resolve) => {
    modalTitulo.textContent = titulo;
    modalMensagem.textContent = mensagem;
    modalOverlay.hidden = false;

    function limpar(resultado) {
      modalOverlay.hidden = true;
      modalConfirmarBtn.removeEventListener('click', onConfirmar);
      modalCancelarBtn.removeEventListener('click', onCancelar);
      modalOverlay.removeEventListener('click', onClicarFora);
      resolve(resultado);
    }
    function onConfirmar() {
      limpar(true);
    }
    function onCancelar() {
      limpar(false);
    }
    function onClicarFora(e) {
      if (e.target === modalOverlay) limpar(false);
    }

    modalConfirmarBtn.addEventListener('click', onConfirmar);
    modalCancelarBtn.addEventListener('click', onCancelar);
    modalOverlay.addEventListener('click', onClicarFora);
  });
}

presetExcluirBtn.addEventListener('click', async () => {
  const nome = presetSelecionado;
  if (!nome) return;
  const confirmado = await confirmarPersonalizado(`Excluir a predefinição "${nome}"?`, 'Excluir predefinição');
  if (!confirmado) return;
  presets = presets.filter((p) => p.nome !== nome);
  salvarPresets();
  renderPresets('');
});

function gerarCodigo(alfabeto, tamanho) {
  let codigo = '';
  for (let i = 0; i < tamanho; i++) {
    codigo += alfabeto[Math.floor(Math.random() * alfabeto.length)];
  }
  return codigo;
}

function aplicarPosicao(codigo, texto, posicao) {
  if (!texto) return codigo;
  return posicao === 'sufixo' ? codigo + texto : texto + codigo;
}

async function copiarTexto(texto, btn) {
  let copiou = true;
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = texto;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      copiou = false;
    }
  }
  if (btn && copiou) {
    const original = btn.textContent;
    btn.textContent = 'Copiado!';
    setTimeout(() => {
      btn.textContent = original;
    }, 1200);
  }
  return copiou;
}

function criarItemCodigo(codigo) {
  const li = document.createElement('li');
  li.className = 'codigo-item';

  const span = document.createElement('span');
  span.className = 'codigo-texto';
  span.textContent = codigo;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'copiar-item-btn';
  btn.textContent = 'Copiar';
  btn.addEventListener('click', () => copiarTexto(codigo, btn));

  li.appendChild(span);
  li.appendChild(btn);
  return li;
}

function renderResultado(codigos) {
  resultadoLista.innerHTML = '';
  codigos.forEach(({ codigo }) => {
    resultadoLista.appendChild(criarItemCodigo(codigo));
  });
  ultimoLoteCopiavel = codigos.map((c) => c.codigo);
}

let ultimoLoteCopiavel = [];

form.addEventListener('submit', (e) => {
  e.preventDefault();
  errorMsg.textContent = '';

  const quantidade = parseInt(document.getElementById('quantidade').value, 10);
  const tamanho = parseInt(document.getElementById('tamanho').value, 10);
  const textoAfixo = document.getElementById('prefixo-texto').value.trim();
  const posicao = document.querySelector('input[name="posicao"]:checked').value;

  const tiposAtivos = {
    maiusculas: document.getElementById('tipo-maiusculas').checked,
    minusculas: document.getElementById('tipo-minusculas').checked,
    numeros: document.getElementById('tipo-numeros').checked,
    especiais: document.getElementById('tipo-especiais').checked,
  };

  const alfabeto = Object.keys(tiposAtivos)
    .filter((tipo) => tiposAtivos[tipo])
    .map((tipo) => CHARSETS[tipo])
    .join('');

  if (!alfabeto) {
    errorMsg.textContent = 'Selecione ao menos um tipo de caractere.';
    return;
  }

  if (!quantidade || quantidade < 1) {
    errorMsg.textContent = 'Informe uma quantidade válida de códigos.';
    return;
  }

  if (!tamanho || tamanho < 1) {
    errorMsg.textContent = 'Informe um tamanho válido para o código.';
    return;
  }

  const maxPossiveis = Math.pow(alfabeto.length, tamanho);
  if (quantidade > maxPossiveis) {
    errorMsg.textContent = `Não é possível gerar ${quantidade} códigos únicos com esse tamanho/alfabeto (máximo possível: ${maxPossiveis}).`;
    return;
  }

  const existentes = new Set();
  historico.forEach((lote) => lote.codigos.forEach((c) => existentes.add(c.codigo)));

  const vistosBatch = new Set();
  const codigos = [];
  let repetidosDescartados = 0;
  let tentativas = 0;
  const limiteTentativas = quantidade * 50 + 1000;

  while (codigos.length < quantidade && tentativas < limiteTentativas) {
    tentativas++;
    const codigoBase = gerarCodigo(alfabeto, tamanho);
    if (vistosBatch.has(codigoBase)) {
      continue;
    }
    vistosBatch.add(codigoBase);

    const codigoFinal = aplicarPosicao(codigoBase, textoAfixo, posicao);
    if (existentes.has(codigoFinal)) {
      repetidosDescartados++;
      continue;
    }

    existentes.add(codigoFinal);
    codigos.push({ codigo: codigoFinal });
  }

  contagemEl.textContent = codigos.length;
  mostrarContagemEl.textContent = codigos.length;
  resultadoCard.hidden = false;
  mostrarBtn.hidden = true;
  renderResultado(codigos);
  posicionarPainelFlutuante();

  if (repetidosDescartados > 0 || codigos.length < quantidade) {
    const partes = [];
    if (repetidosDescartados > 0) {
      partes.push(
        `⚠ ${repetidosDescartados} código${repetidosDescartados === 1 ? '' : 's'} repetido${repetidosDescartados === 1 ? '' : 's'} apareceu${repetidosDescartados === 1 ? '' : 'ram'} durante a geração e foi${repetidosDescartados === 1 ? '' : 'ram'} descartado${repetidosDescartados === 1 ? '' : 's'} — a lista abaixo já vem sem repetições.`
      );
    }
    if (codigos.length < quantidade) {
      partes.push(`Só foi possível gerar ${codigos.length} de ${quantidade} código(s) sem repetir (combinações possíveis esgotadas).`);
    }
    avisoRepetidoEl.textContent = partes.join(' ');
    avisoRepetidoEl.hidden = false;
  } else {
    avisoRepetidoEl.hidden = true;
  }

  const novoLote = {
    id: gerarId(),
    dataISO: new Date().toISOString(),
    codigos,
  };
  historico = [novoLote, ...historico].slice(0, LOTES_MAX);
  salvarHistorico();
});

copiarTudoBtn.addEventListener('click', async () => {
  if (!ultimoLoteCopiavel.length) {
    const original = copiarTudoBtn.textContent;
    copiarTudoBtn.textContent = 'Nada para copiar';
    setTimeout(() => (copiarTudoBtn.textContent = original), 1200);
    return;
  }
  await copiarTexto(ultimoLoteCopiavel.join('\n'), copiarTudoBtn);
});

baixarBtn.addEventListener('click', () => {
  const linhas = Array.from(resultadoLista.querySelectorAll('.codigo-texto')).map((el) => el.textContent);
  const blob = new Blob([linhas.join('\n')], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'codigos-gerados.txt';
  a.click();
  URL.revokeObjectURL(url);
});

esconderBtn.addEventListener('click', () => {
  resultadoCard.hidden = true;
  mostrarBtn.hidden = false;
});

mostrarBtn.addEventListener('click', () => {
  resultadoCard.hidden = false;
  mostrarBtn.hidden = true;
});

function carregarPosicaoPainel() {
  try {
    const raw = localStorage.getItem(PAINEL_POS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function salvarPosicaoPainel() {
  try {
    const rect = resultadoCard.getBoundingClientRect();
    localStorage.setItem(
      PAINEL_POS_KEY,
      JSON.stringify({ left: rect.left, top: rect.top, width: rect.width, height: rect.height })
    );
  } catch {
    // se o localStorage estiver indisponível/cheio, a posição não será lembrada
  }
}

function posicionarPainelFlutuante() {
  if (resultadoCard.dataset.posicionado === 'true') return;
  const margem = 24;
  const salvo = carregarPosicaoPainel();

  if (salvo) {
    const largura = Math.min(salvo.width, window.innerWidth - margem * 2);
    const altura = Math.min(salvo.height, window.innerHeight - margem * 2);
    const left = Math.min(Math.max(margem, salvo.left), window.innerWidth - largura - margem);
    const top = Math.min(Math.max(margem, salvo.top), window.innerHeight - altura - margem);
    resultadoCard.style.width = `${largura}px`;
    resultadoCard.style.height = `${altura}px`;
    resultadoCard.style.left = `${left}px`;
    resultadoCard.style.top = `${top}px`;
  } else {
    const rect = resultadoCard.getBoundingClientRect();
    const left = Math.max(margem, window.innerWidth - rect.width - margem);
    const top = Math.max(margem, window.innerHeight - rect.height - margem);
    resultadoCard.style.left = `${left}px`;
    resultadoCard.style.top = `${top}px`;
  }

  resultadoCard.style.right = 'auto';
  resultadoCard.style.bottom = 'auto';
  resultadoCard.dataset.posicionado = 'true';
}

let arrastando = false;
let arrasteOffsetX = 0;
let arrasteOffsetY = 0;

resultadoHeader.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.acoes')) return;
  const rect = resultadoCard.getBoundingClientRect();
  arrasteOffsetX = e.clientX - rect.left;
  arrasteOffsetY = e.clientY - rect.top;
  resultadoCard.style.left = `${rect.left}px`;
  resultadoCard.style.top = `${rect.top}px`;
  resultadoCard.style.right = 'auto';
  resultadoCard.style.bottom = 'auto';
  resultadoCard.dataset.posicionado = 'true';
  arrastando = true;
  resultadoCard.classList.add('arrastando');
  resultadoHeader.setPointerCapture(e.pointerId);
});

resultadoHeader.addEventListener('pointermove', (e) => {
  if (!arrastando) return;
  const largura = resultadoCard.offsetWidth;
  const altura = resultadoCard.offsetHeight;
  const margem = 4;
  let novoLeft = e.clientX - arrasteOffsetX;
  let novoTop = e.clientY - arrasteOffsetY;
  novoLeft = Math.max(margem, Math.min(window.innerWidth - largura - margem, novoLeft));
  novoTop = Math.max(margem, Math.min(window.innerHeight - altura - margem, novoTop));
  resultadoCard.style.left = `${novoLeft}px`;
  resultadoCard.style.top = `${novoTop}px`;
});

function pararArraste() {
  if (arrastando) salvarPosicaoPainel();
  arrastando = false;
  resultadoCard.classList.remove('arrastando');
}

resultadoHeader.addEventListener('pointerup', pararArraste);
resultadoHeader.addEventListener('pointercancel', pararArraste);

if (window.ResizeObserver) {
  const resizeObserver = new ResizeObserver(() => {
    if (resultadoCard.hidden || resultadoCard.dataset.posicionado !== 'true' || arrastando) return;
    salvarPosicaoPainel();
  });
  resizeObserver.observe(resultadoCard);
}

renderPresets();
