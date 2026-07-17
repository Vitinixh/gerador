const STORAGE_KEY = 'gerador-codigos-historico';

const historicoLista = document.getElementById('historico-lista');
const historicoContagemEl = document.getElementById('historico-contagem');
const historicoVazioEl = document.getElementById('historico-vazio');
const historicoLimparBtn = document.getElementById('historico-limpar-btn');
const modalOverlay = document.getElementById('modal-confirmar');
const modalTitulo = document.getElementById('modal-titulo');
const modalMensagem = document.getElementById('modal-mensagem');
const modalCancelarBtn = document.getElementById('modal-cancelar-btn');
const modalConfirmarBtn = document.getElementById('modal-confirmar-btn');

let historico = carregarHistorico();
let expandidos = new Set();

function carregarHistorico() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const dados = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(dados)) return [];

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

function formatarDataHora(iso) {
  try {
    return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
  } catch {
    return '';
  }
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

function criarItemCodigo(codigo, { duplicado = false } = {}) {
  const li = document.createElement('li');
  li.className = 'codigo-item' + (duplicado ? ' duplicado' : '');

  const span = document.createElement('span');
  span.className = 'codigo-texto';
  span.textContent = codigo;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'copiar-item-btn';

  if (duplicado) {
    btn.textContent = 'Repetido';
    btn.disabled = true;
    btn.title = 'Este código já foi gerado antes — cópia bloqueada';
  } else {
    btn.textContent = 'Copiar';
    btn.addEventListener('click', () => copiarTexto(codigo, btn));
  }

  li.appendChild(span);
  li.appendChild(btn);
  return li;
}

function criarLoteItem(lote) {
  const expandido = expandidos.has(lote.id);

  const div = document.createElement('div');
  div.className = 'lote-item';

  const header = document.createElement('button');
  header.type = 'button';
  header.className = 'lote-header';
  header.setAttribute('aria-expanded', expandido ? 'true' : 'false');

  const info = document.createElement('span');
  info.className = 'lote-info';

  const dataSpan = document.createElement('span');
  dataSpan.className = 'lote-data';
  dataSpan.textContent = formatarDataHora(lote.dataISO);

  const badge = document.createElement('span');
  badge.className = 'lote-badge';
  badge.textContent = `${lote.codigos.length} código${lote.codigos.length === 1 ? '' : 's'}`;

  info.appendChild(dataSpan);
  info.appendChild(badge);

  const seta = document.createElement('span');
  seta.className = 'lote-seta';
  seta.textContent = expandido ? '▾ fechar' : '▸ abrir';

  header.appendChild(info);
  header.appendChild(seta);
  header.addEventListener('click', () => {
    if (expandidos.has(lote.id)) {
      expandidos.delete(lote.id);
    } else {
      expandidos.add(lote.id);
    }
    renderHistorico();
  });

  const corpo = document.createElement('ul');
  corpo.className = 'lista-codigos lote-corpo';
  corpo.hidden = !expandido;
  lote.codigos.forEach(({ codigo, duplicado }) => {
    corpo.appendChild(criarItemCodigo(codigo, { duplicado }));
  });

  div.appendChild(header);
  div.appendChild(corpo);
  return div;
}

function renderHistorico() {
  historicoContagemEl.textContent = historico.length;
  historicoVazioEl.hidden = historico.length > 0;
  historicoLimparBtn.disabled = historico.length === 0;

  historicoLista.innerHTML = '';
  historico.forEach((lote) => {
    historicoLista.appendChild(criarLoteItem(lote));
  });
}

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

historicoLimparBtn.addEventListener('click', async () => {
  if (!historico.length) return;
  const confirmado = await confirmarPersonalizado(
    'Tem certeza que deseja apagar todo o histórico de gerações salvo neste navegador?',
    'Limpar histórico'
  );
  if (!confirmado) return;
  historico = [];
  expandidos = new Set();
  salvarHistorico();
  renderHistorico();
});

renderHistorico();
