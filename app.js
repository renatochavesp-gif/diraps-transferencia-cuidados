/* DIRAPS · Transferência de Cuidados — app local (dados no navegador) */
(() => {
'use strict';

// ---------- Listas (extraídas da planilha) ----------
const LISTS = {
  unidadeOrigem: ['UBS1 Candanga - GSAP1 Candanga','UBS1 Estrutural - GSAP1 Estrutural','UBS2 Estrutural - GSAP1 Estrutural',
    'UBS1 Guará - GSAP1 Guará','UBS2 Guará - GSAP2 Guará','UBS3 Guará - GSAP3 Guará','UBS4 Guará - GSAP4 Guará','UBS5 Guará - GSAP3 Guará',
    'UBS1 NB - GSAP1 NB','UBS2 NB - GSAP1 NB','UBS1 RF1 - GSAP1 RF1','UBS2 RF1 - GSAP2 RF1','UBS1 RF2 - GSAP1 RF2','UBS2 RF2 - GSAP2 RF2',
    'UBS3 RF2 - GSAP2 RF2','UBS4 RF2 - GSAP1 RF2','UBS5 RF2 - GSAP2 RF2','CEDICH/POLICLÍNICA'],
  unidadeReceptora: ['HRGu','UPA NB','UPA RF 2','UPA VP','HRAN','HMIB','HBDF','HRT','UPA Recanto das Emas','Informação não encontrada','Outra'],
  faixaEtaria: ['ADULTO','CRIANÇA','ADOLESCENTE','IDOSO','GESTANTE/PUÉRPERA'],
  grupo: ['CLÍNICO','PEDIÁTRICO','GINECOLÓGICO/OBSTÉTRICO','TRAUMA','CIRÚGICO','ORTOPEDIA','OUTROS'],
  hipotese: ['Causas abdominais','Causas cardiovasculares','Causas neurológicas','Causas obstétricas/ginecológicas','Causas respiratórias',
    'Causas urológicas/nefrológicas','DM descompensado com ou sem complicações(exceto pé diabético)','Hemorragias/anemia',
    'Infecções virais -dengue/HIV/hepatite viral/outras','Lesões dermatológicas infectadas/suspeita de osteomielite',
    'Suspeita de neoplasia e complicações oncológicas','Suspeita de TVP','Transtornos psiquiátricos','Outras'],
  classificacao: ['Vermelho','Laranja','Amarelo','Verde','Sem classificação'],
  transporte: ['Meios próprios','SAMU/CB','Solicitado NARP'],
  situacaoNarp: ['RESGATADO','NÃO ACIONADO','NÃO DISPONÍVEL','SEM RESPOSTA NO GRUPO','CANCELADO PELA UBS'],
  status: ['Aguardando atendimento','Atendido','Não atendido','Dados não encontrados'],
  cienciaPorta: ['SIM','NÃO','NÃO SE APLICA'],
  preenchimentoCompleto: ['SIM','NÃO','Dados não encontrados','Não se aplica'],
  registroEsus: ['SIM','NÃO','Dados não encontrados','Não se aplica'],
  manejoUbs: ['SIM','NÃO','Dados não encontrados','Não se aplica'],
  atendimentoApsPor: ['ENFERMEIRO','MÉDICO','MÉDICO E ENFERMEIRO','Não se aplica','Outra Categoria'],
};
const RISK_VAR = { 'Vermelho':'--r-vermelho','Laranja':'--r-laranja','Amarelo':'--r-amarelo','Verde':'--r-verde','Sem classificação':'--r-sem' };
const DEFAULT_METAS = { 'Vermelho':0, 'Laranja':10, 'Amarelo':60, 'Verde':120 };
const CHIP_FIELDS = ['classificacao','transporte','situacaoNarp','status','cienciaPorta','preenchimentoCompleto','registroEsus','atendimentoApsPor','manejoUbs'];

// Colunas na mesma ordem/nome da planilha (para exportação)
const COLUMNS = [
  ['n','n°'],['mes','mês'],['data','DATA'],['horaSolicitacao','HORA SOLICITAÇÃO'],['identificacao','IDENTIFICAÇÃO(CPF/SES/CNS)'],
  ['unidadeOrigem','UNIDADE DE ORIGEM'],['unidadeReceptora','UNIDADE RECEPTORA'],['faixaEtaria','FAIXA ETÁRIA'],['idade','IDADE'],['dn','DN'],
  ['grupo','GRUPO DE ATENDIMENTO'],['hipotese','HIPÓTESE DIAGNÓSTICA'],['dadosExtras','Dados extras'],['transporte','MEIO DE TRANSPORTE'],
  ['situacaoNarp','SITUAÇÃO NARP'],['status','STATUS'],['admissao','HORA ADMISSÃO'],['classificacao','CLASSIFICAÇÃO'],
  ['atendimento','HORA ATENDIMENTO MÉDICO'],['tempo','TEMPO ADMISSÃO→ATENDIMENTO (min)'],['obsAcesso','Observação de acesso'],['buscaAtiva','BUSCA ATIVA'],
  ['cienciaPorta','CIÊNCIA /ACEITE DA PORTA DE URGENCIA'],['preenchimentoCompleto','Preenchimento completo do encaminhamento com Sinais Vitais ( minímo 3 SSVVs)'],
  ['registroEsus','Há registro no ESUS do atendimento'],['atendimentoApsPor','Atendimento na APS realizado por'],
  ['manejoUbs','Foi realizado algum manejo (prescrição) na UBS'],['faltaMedico','REGISTRO DE "FALTA DE MÉDICO NA UNIDADE"'],
  ['casoGraveSemCompart','CASOS GRAVES - Ausência de compartilhamento com o médico'],['observacao','Observação'],
];

// ---------- Utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const toLocalInput = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const todayISO = () => toLocalInput(new Date()).slice(0, 10);
const parseDT = s => s ? new Date(s.length === 10 ? s + 'T00:00' : s) : null;
const fmtDate = iso => iso ? iso.slice(0,10).split('-').reverse().join('/') : '';
const fmtTime = iso => iso && iso.length >= 16 ? iso.slice(11,16) : '';
const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const uid = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function minutesBetween(a, b) {
  const da = parseDT(a), db = parseDT(b);
  if (!da || !db) return null;
  return Math.round((db - da) / 60000);
}
function fmtDur(min) {
  if (min == null || isNaN(min)) return '—';
  if (min < 0) return '⚠ ' + fmtDur(-min);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h >= 24) { const d = Math.floor(h / 24); return `${d}d ${h % 24}h`; }
  return `${h}h ${pad(m)}min`;
}
function fmtClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}
const median = a => { if (!a.length) return null; const s = [...a].sort((x,y)=>x-y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m-1]+s[m])/2); };
const mean = a => a.length ? Math.round(a.reduce((x,y)=>x+y,0) / a.length) : null;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2600);
}
function download(name, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Banco compartilhado (Supabase) ----------
const KEY_TEMA = 'diraps.tema';
let db = [];
let metas = { ...DEFAULT_METAS };
const CFG = window.DIRAPS_CONFIG || {};
const sb = window.supabase && CFG.supabaseUrl ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey) : null;

// Nome no app (camelCase) ↔ coluna no banco (snake_case)
const FIELD_MAP = {
  id:'id', n:'n', data:'data', horaSolicitacao:'hora_solicitacao', identificacao:'identificacao', unidadeOrigem:'unidade_origem',
  unidadeReceptora:'unidade_receptora', faixaEtaria:'faixa_etaria', idade:'idade', dn:'dn', grupo:'grupo', hipotese:'hipotese',
  dadosExtras:'dados_extras', transporte:'transporte', situacaoNarp:'situacao_narp', status:'status', admissao:'admissao',
  classificacao:'classificacao', atendimento:'atendimento', obsAcesso:'obs_acesso', buscaAtiva:'busca_ativa', cienciaPorta:'ciencia_porta',
  preenchimentoCompleto:'preenchimento_completo', registroEsus:'registro_esus', atendimentoApsPor:'atendimento_aps_por', manejoUbs:'manejo_ubs',
  faltaMedico:'falta_medico', casoGraveSemCompart:'caso_grave_sem_compart', observacao:'observacao',
};
const BOOL_COLS = ['buscaAtiva', 'faltaMedico', 'casoGraveSemCompart'];
function fromRow(row) {
  const r = {};
  for (const [k, c] of Object.entries(FIELD_MAP)) {
    let v = row[c];
    if (BOOL_COLS.includes(k)) v = !!v;
    else if (v == null) v = '';
    else if (k === 'admissao' || k === 'atendimento') v = String(v).slice(0, 16);
    r[k] = v;
  }
  return r;
}
function toRow(r) {
  const row = {};
  for (const [k, c] of Object.entries(FIELD_MAP)) {
    if (k === 'id' || k === 'n') continue;
    const v = r[k];
    row[c] = BOOL_COLS.includes(k) ? !!v : (v === '' || v == null ? null : v);
  }
  return row;
}

function setConn(state, txt) {
  const el = $('#conn'); if (!el) return;
  el.className = 'conn conn-' + state; el.textContent = txt;
}
function fail(msg, err) { console.error(msg, err); toast(msg); setConn('off', 'Sem conexão com o banco'); }

async function load() {
  if (!sb) { fail('Configuração do banco ausente'); return; }
  setConn('wait', 'Conectando…');
  const [{ data: rows, error }, { data: cfg }] = await Promise.all([
    sb.from('registros').select('*').order('n'),
    sb.from('config').select('valor').eq('chave', 'metas').maybeSingle(),
  ]);
  if (error) { fail('Não foi possível carregar os dados', error); return; }
  db = rows.map(fromRow);
  if (cfg && cfg.valor) metas = { ...DEFAULT_METAS, ...cfg.valor };
  setConn('on', 'Online · dados compartilhados');
}
function subscribe() {
  if (!sb) return;
  sb.channel('diraps')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'registros' }, p => {
      if (p.eventType === 'DELETE') db = db.filter(r => r.id !== p.old.id);
      else { const r = fromRow(p.new); const i = db.findIndex(x => x.id === r.id); if (i >= 0) db[i] = r; else db.push(r); }
      render();
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'config' }, p => {
      if (p.new.chave === 'metas') { metas = { ...DEFAULT_METAS, ...p.new.valor }; if (!$('#metasEditor').contains(document.activeElement)) renderMetasEditor(); render(); }
    })
    .subscribe(status => {
      if (status === 'SUBSCRIBED') setConn('on', 'Online · tempo real');
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setConn('wait', 'Online · sem tempo real');
    });
}
async function dbInsert(r) {
  const { data, error } = await sb.from('registros').insert(toRow(r)).select().single();
  if (error) { fail('Erro ao salvar', error); return null; }
  const rec = fromRow(data); if (!db.some(x => x.id === rec.id)) db.push(rec); return rec;
}
async function dbUpdate(id, r) {
  const { data, error } = await sb.from('registros').update(toRow(r)).eq('id', id).select().single();
  if (error) { fail('Erro ao salvar', error); return null; }
  const rec = fromRow(data); const i = db.findIndex(x => x.id === id); if (i >= 0) db[i] = rec; return rec;
}
async function dbDelete(id) {
  const { error } = await sb.from('registros').delete().eq('id', id);
  if (error) { fail('Erro ao excluir', error); return false; }
  db = db.filter(x => x.id !== id); return true;
}
let metasTimer;
function saveMetas() {
  clearTimeout(metasTimer);
  metasTimer = setTimeout(async () => {
    const { error } = await sb.from('config').update({ valor: metas }).eq('chave', 'metas');
    if (error) fail('Erro ao salvar tempos-alvo', error); else toast('Tempos-alvo atualizados para todos');
  }, 700);
}

// ---------- Regras de negócio ----------
function statusOf(r) {
  if (r.status) return r.status;
  if (r.admissao && !r.atendimento) return 'Aguardando atendimento';
  return '';
}
const tempoAtend = r => minutesBetween(r.admissao, r.atendimento);
const tempoSolicAdm = r => (r.data && r.horaSolicitacao && r.admissao) ? minutesBetween(`${r.data}T${r.horaSolicitacao}`, r.admissao) : null;
const refDate = r => r.data || (r.admissao || '').slice(0, 10);
const isWaiting = r => r.admissao && !r.atendimento && !['Não atendido','Dados não encontrados','Atendido'].includes(statusOf(r));
function metaState(classif, min) {
  const meta = metas[classif];
  if (meta == null || meta === '' || min == null) return null;
  if (min <= meta) return { cls: 'ok', txt: `No prazo · meta ${meta} min` };
  const over = min - meta;
  return { cls: over > Math.max(meta, 15) ? 'crit' : 'warn', txt: `+${fmtDur(over)} acima da meta (${meta} min)` };
}
const riskStyle = c => c && RISK_VAR[c] ? `--rc: var(${RISK_VAR[c]})` : '';

// ---------- Navegação ----------
let currentView = 'andamento';
function show(view) {
  currentView = view;
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  render();
}
function render() {
  renderBadge();
  if (currentView === 'andamento') renderAndamento();
  if (currentView === 'registros') renderRegistros();
  if (currentView === 'indicadores') renderIndicadores();
}
function renderBadge() { $('#badgeAndamento').textContent = db.filter(isWaiting).length; }

// ---------- Em andamento ----------
function renderAndamento() {
  const list = db.filter(isWaiting).sort((a, b) => a.admissao.localeCompare(b.admissao));
  $('#emptyAndamento').hidden = list.length > 0;
  $('#listaAndamento').innerHTML = list.map(r => `
    <article class="card wait-card" style="${riskStyle(r.classificacao)}" data-id="${esc(r.id)}">
      <div class="wait-top">
        <div>
          <div class="wait-id">${esc(r.identificacao || 'Sem identificação')} <span class="muted small">· nº ${esc(r.n)}</span></div>
          <div class="wait-sub">${esc(r.unidadeOrigem || '—')} → <strong>${esc(r.unidadeReceptora || '—')}</strong></div>
          <div class="wait-sub">${esc([r.grupo, r.hipotese].filter(Boolean).join(' · ') || '')}</div>
        </div>
        ${r.classificacao ? `<span class="risk" style="${riskStyle(r.classificacao)}">${esc(r.classificacao)}</span>` : ''}
      </div>
      <div>
        <div class="muted small">Aguardando desde ${fmtTime(r.admissao)} · ${fmtDate(r.admissao)}</div>
        <div class="wait-clock" data-clock>--:--:--</div>
      </div>
      <div class="wait-meta"><span data-meta></span></div>
      <div class="wait-actions">
        <button class="btn btn-primary btn-sm" data-act="atender">✓ Registrar atendimento</button>
        <button class="btn btn-ghost btn-sm" data-act="abrir">Abrir ficha</button>
      </div>
    </article>`).join('');
  tickClocks();
}
function tickClocks() {
  $$('#listaAndamento .wait-card').forEach(card => {
    const r = db.find(x => x.id === card.dataset.id); if (!r) return;
    const ms = Date.now() - parseDT(r.admissao);
    $('[data-clock]', card).textContent = fmtClock(ms);
    const st = metaState(r.classificacao, Math.floor(ms / 60000));
    $('[data-meta]', card).innerHTML = st ? `<span class="state state-${st.cls}">${st.cls === 'ok' ? '●' : '▲'} ${esc(st.txt)}</span>` : '<span class="muted">Sem meta para esta classificação</span>';
  });
  updateFormTimer();
}

function renderMetasEditor() {
  $('#metasEditor').innerHTML = Object.keys(DEFAULT_METAS).map(k =>
    `<label><span class="risk" style="${riskStyle(k)}">${k}</span><input type="number" min="0" class="input" data-meta-k="${k}" value="${metas[k] ?? ''}"> min</label>`).join('');
}

// ---------- Registros ----------
function sortDesc(a, b) {
  const ka = (refDate(a) || '') + (a.horaSolicitacao || fmtTime(a.admissao) || ''), kb = (refDate(b) || '') + (b.horaSolicitacao || fmtTime(b.admissao) || '');
  return kb.localeCompare(ka) || (b.n - a.n);
}
function filteredRegistros() {
  const q = $('#busca').value.trim().toLowerCase(), de = $('#regDe').value, ate = $('#regAte').value, st = $('#regStatus').value;
  return db.filter(r => {
    const d = refDate(r);
    if (de && d < de) return false;
    if (ate && d > ate) return false;
    if (st && statusOf(r) !== st) return false;
    if (q && ![r.identificacao, r.unidadeOrigem, r.unidadeReceptora, r.hipotese, r.dadosExtras, r.grupo, r.observacao].join(' ').toLowerCase().includes(q)) return false;
    return true;
  }).sort(sortDesc);
}
function statusTag(s) {
  const cls = s === 'Atendido' ? 'tag-ok' : s === 'Não atendido' ? 'tag-crit' : s === 'Aguardando atendimento' ? 'tag-wait' : '';
  return s ? `<span class="tag ${cls}">${esc(s)}</span>` : '<span class="muted">—</span>';
}
function renderRegistros() {
  const rows = filteredRegistros();
  $('#contRegistros').textContent = rows.length;
  $('#emptyTabela').hidden = rows.length > 0;
  $('#tabela tbody').innerHTML = rows.map(r => {
    const t = tempoAtend(r), st = metaState(r.classificacao, t);
    return `<tr data-id="${esc(r.id)}">
      <td class="muted">${esc(r.n)}</td>
      <td>${fmtDate(refDate(r))}<span class="td-sub">${esc(r.horaSolicitacao || '')}</span></td>
      <td>${esc(r.identificacao)}<span class="td-sub">${esc([r.faixaEtaria, r.idade].filter(Boolean).join(' · '))}</span></td>
      <td>${esc(r.unidadeOrigem || '—')}<span class="td-sub">→ ${esc(r.unidadeReceptora || '—')}</span></td>
      <td>${esc(r.grupo || '—')}<span class="td-sub">${esc(r.hipotese || '')}</span></td>
      <td>${r.classificacao ? `<span class="risk" style="${riskStyle(r.classificacao)}">${esc(r.classificacao)}</span>` : '<span class="muted">—</span>'}</td>
      <td>${statusTag(statusOf(r))}</td>
      <td class="num">${isWaiting(r) ? '<span class="tag tag-wait">em espera</span>' : `<strong>${fmtDur(t)}</strong>`}
        ${st ? `<span class="td-sub" style="color:var(--${st.cls === 'ok' ? 'ok' : st.cls === 'warn' ? 'warn' : 'crit'})">${st.cls === 'ok' ? 'no prazo' : 'acima da meta'}</span>` : ''}</td>
    </tr>`;
  }).join('');
}

// ---------- Exportação CSV ----------
function cellValue(r, k) {
  switch (k) {
    case 'mes': return refDate(r) ? Number(refDate(r).slice(5, 7)) : '';
    case 'data': return fmtDate(r.data);
    case 'dn': return fmtDate(r.dn);
    case 'admissao': case 'atendimento': return r[k] ? `${fmtDate(r[k])} ${fmtTime(r[k])}` : '';
    case 'tempo': { const t = tempoAtend(r); return t == null ? '' : t; }
    case 'status': return statusOf(r);
    case 'buscaAtiva': case 'faltaMedico': case 'casoGraveSemCompart': return r[k] ? 1 : 0;
    default: return r[k] ?? '';
  }
}
function exportCSV(rows, name) {
  const q = v => { const s = String(v ?? ''); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = [COLUMNS.map(c => q(c[1])).join(';'), ...rows.map(r => COLUMNS.map(c => q(cellValue(r, c[0]))).join(';'))];
  download(name, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  toast(`${rows.length} registros exportados`);
}

// ---------- Indicadores ----------
const charts = {};
function applyPreset(p) {
  $$('#presets button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  const t = new Date(); const iso = d => toLocalInput(d).slice(0, 10);
  if (p === 'tudo') { $('#fDe').value = ''; $('#fAte').value = ''; }
  else if (p === 'mes') { $('#fDe').value = iso(new Date(t.getFullYear(), t.getMonth(), 1)); $('#fAte').value = iso(t); }
  else { const d = new Date(t); d.setDate(d.getDate() - (Number(p) - 1)); $('#fDe').value = iso(d); $('#fAte').value = iso(t); }
}
function filteredInd() {
  const de = $('#fDe').value, ate = $('#fAte').value, o = $('#fOrigem').value, rc = $('#fReceptora').value, g = $('#fGrupo').value;
  return db.filter(r => {
    const d = refDate(r);
    if (de && d < de) return false; if (ate && d > ate) return false;
    if (o && r.unidadeOrigem !== o) return false; if (rc && r.unidadeReceptora !== rc) return false; if (g && r.grupo !== g) return false;
    return true;
  });
}
function countBy(rows, key, order) {
  const m = new Map();
  rows.forEach(r => { const v = (typeof key === 'function' ? key(r) : r[key]) || 'Não informado'; m.set(v, (m.get(v) || 0) + 1); });
  const entries = [...m.entries()];
  if (order) entries.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])); else entries.sort((a, b) => b[1] - a[1]);
  return entries;
}

// Plugins: fundo sólido (para PNG) e rótulos de valor na ponta das barras
const bgPlugin = { id: 'bg', beforeDraw(c) { const x = c.ctx; x.save(); x.fillStyle = cssVar('--surface'); x.fillRect(0, 0, c.width, c.height); x.restore(); } };
const valuePlugin = {
  id: 'valueLabels',
  afterDatasetsDraw(c, _a, opts) {
    if (!opts || !opts.enabled) return;
    const x = c.ctx; x.save(); x.font = '500 12px ' + cssVar('--font'); x.fillStyle = cssVar('--text-2');
    const horiz = c.options.indexAxis === 'y';
    c.data.datasets.forEach((ds, di) => {
      c.getDatasetMeta(di).data.forEach((bar, i) => {
        const v = ds.data[i]; if (v == null || v === 0) return;
        const txt = opts.format ? opts.format(v, i) : String(v);
        if (horiz) { x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(txt, bar.x + 6, bar.y); }
        else { x.textAlign = 'center'; x.textBaseline = 'bottom'; x.fillText(txt, bar.x, bar.y - 4); }
      });
    });
    x.restore();
  }
};

function baseOpts(horizontal) {
  const grid = cssVar('--grid'), tick = cssVar('--text-2');
  const valueAxis = { beginAtZero: true, grid: { color: grid, drawTicks: false }, border: { display: false }, ticks: { color: cssVar('--text-3'), precision: 0, padding: 6 } };
  const catAxis = { grid: { display: false }, border: { color: cssVar('--border') }, ticks: { color: tick, autoSkip: !horizontal, padding: 4,
    callback(v) { const l = String(this.getLabelForValue(v)); return horizontal && l.length > 42 ? l.slice(0, 40) + '…' : l; } } };
  return {
    responsive: true, maintainAspectRatio: false, indexAxis: horizontal ? 'y' : 'x', animation: { duration: 250 },
    layout: { padding: { right: horizontal ? 56 : 4, top: horizontal ? 0 : 18 } },
    scales: horizontal ? { x: valueAxis, y: catAxis } : { x: catAxis, y: valueAxis },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: cssVar('--text'), titleColor: cssVar('--surface'), bodyColor: cssVar('--surface'), padding: 10, cornerRadius: 8, displayColors: false },
      valueLabels: { enabled: true },
    },
  };
}
function drawChart(id, config) {
  if (charts[id]) charts[id].destroy();
  config.plugins = [bgPlugin, valuePlugin];
  charts[id] = new Chart(document.getElementById(id), config);
  return charts[id];
}
function barDataset(data, colors) {
  return { data, backgroundColor: colors || cssVar('--series'), borderRadius: 4, borderSkipped: 'start', maxBarThickness: 26, categoryPercentage: .8, barPercentage: .9 };
}
function simpleBar(id, entries) {
  drawChart(id, { type: 'bar', data: { labels: entries.map(e => e[0]), datasets: [barDataset(entries.map(e => e[1]))] }, options: baseOpts(true) });
}

function renderIndicadores() {
  const rows = filteredInd();
  const de = $('#fDe').value, ate = $('#fAte').value;
  $('#periodoLabel').textContent = (de || ate) ? `Período: ${de ? fmtDate(de) : 'início'} a ${ate ? fmtDate(ate) : 'hoje'} · ${rows.length} registros` : `Todo o período · ${rows.length} registros`;

  // KPIs
  const tempos = rows.map(tempoAtend).filter(t => t != null && t >= 0);
  const solAdm = rows.map(tempoSolicAdm).filter(t => t != null && t >= 0);
  const atendidos = rows.filter(r => statusOf(r) === 'Atendido').length;
  const comMeta = rows.filter(r => metas[r.classificacao] != null && tempoAtend(r) != null && tempoAtend(r) >= 0);
  const noPrazo = comMeta.filter(r => tempoAtend(r) <= metas[r.classificacao]).length;
  const pct = (a, b) => b ? Math.round(a / b * 100) : null;
  const kpi = (lbl, val, unit, foot) => `<div class="card kpi"><div class="kpi-lbl">${lbl}</div><div class="kpi-val">${val ?? '—'}${val != null && unit ? `<small>${unit}</small>` : ''}</div><div class="kpi-foot">${foot}</div></div>`;
  $('#kpis').innerHTML = [
    kpi('Solicitações', rows.length, '', `${rows.filter(isWaiting).length} aguardando agora`),
    kpi('Atendidos', pct(atendidos, rows.length), '%', `${atendidos} de ${rows.length}`),
    kpi('Mediana admissão → atendimento', tempos.length ? fmtDur(median(tempos)) : null, '', `média ${fmtDur(mean(tempos))} · ${tempos.length} casos`),
    kpi('Dentro do tempo-alvo', pct(noPrazo, comMeta.length), '%', `${noPrazo} de ${comMeta.length} com classificação`),
    kpi('Mediana solicitação → admissão', solAdm.length ? fmtDur(median(solAdm)) : null, '', `${solAdm.length} casos com as duas horas`),
  ].join('');
  if (typeof Chart !== 'undefined') { Chart.defaults.font.family = cssVar('--font'); Chart.defaults.font.size = 12; }
  if (typeof Chart === 'undefined') {
    $('.charts').innerHTML = '<div class="card empty">Não foi possível carregar a biblioteca de gráficos. Verifique a conexão com a internet e recarregue a página.</div>';
    return;
  }

  // Por dia (dias sem registro aparecem como zero)
  const byDay = new Map();
  rows.forEach(r => { const d = refDate(r); if (d) byDay.set(d, (byDay.get(d) || 0) + 1); });
  const days = [...byDay.keys()].sort();
  const labels = [], vals = [];
  if (days.length) {
    const start = parseDT(de || days[0]), end = parseDT(ate || days[days.length - 1]);
    for (let d = new Date(start); d <= end && labels.length < 400; d.setDate(d.getDate() + 1)) {
      const k = toLocalInput(d).slice(0, 10); labels.push(fmtDate(k).slice(0, 5)); vals.push(byDay.get(k) || 0);
    }
  }
  const oDia = baseOpts(false);
  oDia.plugins.tooltip.callbacks = { label: c => `${c.raw} solicitação(ões)` };
  oDia.plugins.valueLabels.enabled = labels.length <= 35;
  drawChart('cDia', { type: 'bar', data: { labels, datasets: [barDataset(vals)] }, options: oDia });

  // Tempo por classificação (mediana)
  const cls = LISTS.classificacao.map(c => {
    const t = rows.filter(r => (r.classificacao || 'Sem classificação') === c).map(tempoAtend).filter(x => x != null && x >= 0);
    return { c, med: median(t), avg: mean(t), n: t.length };
  }).filter(x => x.n);
  const oCls = baseOpts(true);
  oCls.plugins.tooltip.callbacks = { label: c => { const x = cls[c.dataIndex]; return [`Mediana: ${fmtDur(x.med)}`, `Média: ${fmtDur(x.avg)}`, `Casos: ${x.n}`].concat(metas[x.c] != null ? [`Meta: ${metas[x.c]} min`] : []); } };
  oCls.plugins.valueLabels = { enabled: true, format: v => fmtDur(v) };
  drawChart('cClass', { type: 'bar', data: { labels: cls.map(x => x.c), datasets: [barDataset(cls.map(x => x.med), cls.map(x => cssVar(RISK_VAR[x.c])))] }, options: oCls });

  simpleBar('cStatus', countBy(rows, statusOf, LISTS.status.concat(['Não informado'])));
  simpleBar('cReceptora', countBy(rows, 'unidadeReceptora'));
  simpleBar('cGrupo', countBy(rows, 'grupo'));
  simpleBar('cOrigem', countBy(rows, 'unidadeOrigem'));
  simpleBar('cHipotese', countBy(rows, 'hipotese'));

  // Qualidade: barras 100% empilhadas
  const qs = [['cienciaPorta','Ciência/aceite da porta'],['preenchimentoCompleto','Encaminhamento completo (SSVV)'],['registroEsus','Registro no e-SUS'],['manejoUbs','Manejo/prescrição na UBS']];
  const bucket = v => v === 'SIM' ? 'Sim' : v === 'NÃO' ? 'Não' : 'Não se aplica / sem dados';
  const cats = ['Sim', 'Não', 'Não se aplica / sem dados'];
  const colors = [cssVar('--series'), cssVar('--r-laranja'), cssVar('--r-sem')];
  const totals = qs.map(([k]) => rows.filter(r => r[k]).length);
  const datasets = cats.map((cat, ci) => ({
    label: cat, backgroundColor: colors[ci], borderColor: cssVar('--surface'), borderWidth: { left: ci ? 2 : 0 }, borderSkipped: false, borderRadius: 4, maxBarThickness: 26,
    data: qs.map(([k], qi) => totals[qi] ? Math.round(rows.filter(r => r[k] && bucket(r[k]) === cat).length / totals[qi] * 100) : 0),
  }));
  const oQ = baseOpts(true);
  oQ.scales.x.stacked = true; oQ.scales.y.stacked = true; oQ.scales.x.max = 100; oQ.scales.x.ticks.callback = v => v + '%';
  oQ.layout.padding.right = 8;
  oQ.plugins.legend = { display: true, position: 'top', align: 'start', labels: { color: cssVar('--text-2'), boxWidth: 12, boxHeight: 12, useBorderRadius: true, borderRadius: 3 } };
  oQ.plugins.valueLabels.enabled = false;
  oQ.plugins.tooltip.displayColors = true;
  oQ.plugins.tooltip.callbacks = { label: c => `${c.dataset.label}: ${c.raw}% (de ${totals[c.dataIndex]})` };
  drawChart('cQualidade', { type: 'bar', data: { labels: qs.map(q => q[1]), datasets }, options: oQ });
}

function exportPNG(id) {
  const c = charts[id]; if (!c) return;
  const title = $(`#${id}`).closest('.chart-card').querySelector('h3').childNodes[0].textContent.trim();
  const a = document.createElement('a'); a.href = c.toBase64Image('image/png', 1);
  a.download = `${title.replace(/[^\wÀ-ú]+/g, '_')}.png`; document.body.appendChild(a); a.click(); a.remove();
}

// ---------- Formulário ----------
let editing = null; const chipVals = {};
function fillSelects() {
  $$('[data-list]').forEach(sel => {
    sel.innerHTML = '<option value="">Selecione…</option>' + LISTS[sel.dataset.list].map(v => `<option>${esc(v)}</option>`).join('');
  });
  $$('[data-chips]').forEach(box => {
    const f = box.dataset.chips;
    box.innerHTML = LISTS[f].map(v => `<button type="button" class="chip" data-v="${esc(v)}" ${f === 'classificacao' ? `style="${riskStyle(v)}"` : ''}>${f === 'classificacao' ? '<span class="dot"></span>' : ''}${esc(v)}</button>`).join('');
  });
  const opt = (sel, list) => { $(sel).insertAdjacentHTML('beforeend', list.map(v => `<option>${esc(v)}</option>`).join('')); };
  opt('#fOrigem', LISTS.unidadeOrigem); opt('#fReceptora', LISTS.unidadeReceptora); opt('#fGrupo', LISTS.grupo); opt('#regStatus', LISTS.status);
}
function setChip(f, v) {
  chipVals[f] = v || '';
  $$(`[data-chips="${f}"] .chip`).forEach(c => c.classList.toggle('on', c.dataset.v === chipVals[f]));
}
function openForm(r) {
  editing = r ? r.id : null;
  const f = $('#form'); f.reset(); $$('.input.invalid', f).forEach(i => i.classList.remove('invalid'));
  const data = r || { data: todayISO(), horaSolicitacao: toLocalInput(new Date()).slice(11) };
  $$('input[name], select[name], textarea[name]', f).forEach(el => {
    if (el.type === 'checkbox') el.checked = !!data[el.name];
    else {
      el.value = data[el.name] ?? '';
      // valor fora da lista (ex.: dado antigo) continua visível
      if (el.tagName === 'SELECT' && data[el.name] && el.value !== data[el.name]) { el.insertAdjacentHTML('beforeend', `<option>${esc(data[el.name])}</option>`); el.value = data[el.name]; }
    }
  });
  CHIP_FIELDS.forEach(k => setChip(k, k === 'status' && r ? statusOf(r) : data[k]));
  $('#formTitulo').textContent = r ? `Registro nº ${r.n}` : 'Novo registro';
  $('#formSub').textContent = r ? (r.identificacao || '') : 'Preencha com as informações do grupo de WhatsApp.';
  $('#btnExcluir').hidden = !r;
  $('#drawerBg').hidden = false; $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false');
  $('.drawer-body').scrollTop = 0;
  updateFormTimer();
  setTimeout(() => (r ? $('#btnFechar') : f.elements.identificacao).focus(), 60);
}
function closeForm() {
  $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#drawerBg').hidden = true; editing = null;
}
function updateFormTimer() {
  if (!$('#drawer').classList.contains('open')) return;
  const f = $('#form'), adm = f.elements.admissao.value, at = f.elements.atendimento.value;
  const panel = $('#timerPanel'); panel.classList.remove('running', 'late');
  let val = '—', hint = 'Registre a admissão para iniciar a contagem';
  if (adm && at) {
    const m = minutesBetween(adm, at); val = fmtDur(m);
    const st = metaState(chipVals.classificacao, m);
    hint = m < 0 ? 'Atendimento anterior à admissão — verifique' : st ? st.txt : 'Tempo total registrado';
    if (m < 0 || (st && st.cls !== 'ok')) panel.classList.add('late');
  } else if (adm) {
    const ms = Date.now() - parseDT(adm); val = fmtClock(ms); panel.classList.add('running');
    const st = metaState(chipVals.classificacao, Math.floor(ms / 60000));
    hint = st ? 'Em espera · ' + st.txt : 'Em espera · contando automaticamente';
    if (st && st.cls !== 'ok') panel.classList.add('late');
  }
  $('#timerVal').textContent = val; $('#timerHint').textContent = hint;
}
let saving = false;
async function saveForm(e) {
  e.preventDefault();
  if (saving) return;
  const f = $('#form');
  const req = ['data', 'identificacao'].filter(k => !f.elements[k].value.trim());
  $$('.input', f).forEach(i => i.classList.remove('invalid'));
  if (req.length) { req.forEach(k => f.elements[k].classList.add('invalid')); f.elements[req[0]].focus(); toast('Preencha data e identificação'); return; }
  const isNew = !editing;
  const rec = {};
  $$('input[name], select[name], textarea[name]', f).forEach(el => { rec[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
  CHIP_FIELDS.forEach(k => rec[k] = chipVals[k] || '');
  if (rec.atendimento && (!rec.status || rec.status === 'Aguardando atendimento')) rec.status = 'Atendido';
  if (!rec.atendimento && rec.admissao && !rec.status) rec.status = 'Aguardando atendimento';
  saving = true; const btn = $('#form button[type=submit]'); btn.disabled = true; btn.textContent = 'Salvando…';
  const ok = isNew ? await dbInsert(rec) : await dbUpdate(editing, rec);
  saving = false; btn.disabled = false; btn.textContent = 'Salvar';
  if (!ok) return;
  closeForm(); render();
  toast(isNew ? `Registro nº ${ok.n} salvo` : 'Registro atualizado');
}
async function registrarAtendimento(id) {
  const r = db.find(x => x.id === id); if (!r) return;
  const upd = { ...r, atendimento: toLocalInput(new Date()) };
  if (!upd.status || upd.status === 'Aguardando atendimento') upd.status = 'Atendido';
  const ok = await dbUpdate(id, upd); if (!ok) return;
  render();
  toast(`Atendimento registrado · ${fmtDur(tempoAtend(ok))} desde a admissão`);
}

// ---------- Tema ----------
function applyTheme(t) {
  document.documentElement.dataset.theme = t; localStorage.setItem(KEY_TEMA, t);
  if (currentView === 'indicadores') renderIndicadores();
}

// ---------- Eventos ----------
function bind() {
  $$('.nav-item').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
  $('#btnNovo').addEventListener('click', () => openForm(null));
  $('#btnFechar').addEventListener('click', closeForm);
  $('#btnCancelar').addEventListener('click', closeForm);
  $('#drawerBg').addEventListener('click', closeForm);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#drawer').classList.contains('open')) closeForm(); });
  $('#form').addEventListener('submit', saveForm);
  $('#form').addEventListener('input', updateFormTimer);
  $$('[data-chips]').forEach(box => box.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    const f = box.dataset.chips; setChip(f, chipVals[f] === c.dataset.v ? '' : c.dataset.v); updateFormTimer();
  }));
  $$('[data-agora]').forEach(b => b.addEventListener('click', () => {
    const f = $('#form'); f.elements[b.dataset.agora].value = toLocalInput(new Date());
    if (b.dataset.agora === 'atendimento' && (!chipVals.status || chipVals.status === 'Aguardando atendimento')) setChip('status', 'Atendido');
    if (b.dataset.agora === 'admissao' && !f.elements.atendimento.value && !chipVals.status) setChip('status', 'Aguardando atendimento');
    updateFormTimer();
  }));
  $('#btnExcluir').addEventListener('click', async () => {
    const r = db.find(x => x.id === editing); if (!r) return;
    if (!confirm(`Excluir o registro nº ${r.n} (${r.identificacao})? Ele será apagado para todos os usuários e não pode ser recuperado.`)) return;
    if (await dbDelete(r.id)) { closeForm(); render(); toast('Registro excluído'); }
  });

  $('#listaAndamento').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.closest('.wait-card').dataset.id;
    if (b.dataset.act === 'atender') registrarAtendimento(id); else openForm(db.find(r => r.id === id));
  });
  $('#metasEditor').addEventListener('input', e => {
    const k = e.target.dataset.metaK; if (!k) return;
    metas[k] = e.target.value === '' ? null : Number(e.target.value);
    saveMetas(); tickClocks();
  });

  $('#tabela tbody').addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) openForm(db.find(r => r.id === tr.dataset.id)); });
  ['#busca', '#regDe', '#regAte', '#regStatus'].forEach(s => $(s).addEventListener('input', renderRegistros));
  $('#btnCsvRegistros').addEventListener('click', () => exportCSV(filteredRegistros(), `registros_${todayISO()}.csv`));

  $$('#presets button').forEach(b => b.addEventListener('click', () => { applyPreset(b.dataset.p); renderIndicadores(); }));
  ['#fDe', '#fAte'].forEach(s => $(s).addEventListener('input', () => { $$('#presets button').forEach(b => b.classList.remove('on')); renderIndicadores(); }));
  ['#fOrigem', '#fReceptora', '#fGrupo'].forEach(s => $(s).addEventListener('input', renderIndicadores));
  $('#fLimpar').addEventListener('click', () => { ['#fOrigem', '#fReceptora', '#fGrupo'].forEach(s => $(s).value = ''); applyPreset('tudo'); renderIndicadores(); });
  $$('[data-png]').forEach(b => b.addEventListener('click', () => exportPNG(b.dataset.png)));
  $('#btnCsvInd').addEventListener('click', () => exportCSV(filteredInd().sort(sortDesc), `indicadores_${todayISO()}.csv`));
  $('#btnPdf').addEventListener('click', () => window.print());
  window.addEventListener('beforeprint', () => Object.values(charts).forEach(c => c.resize()));
  window.addEventListener('afterprint', () => Object.values(charts).forEach(c => c.resize()));

  $('#btnTema').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  $('#btnBackup').addEventListener('click', () => download(`backup_transferencia_${todayISO()}.json`, JSON.stringify({ versao: 1, registros: db, metas }, null, 1), 'application/json'));
  $('#btnRecarregar').addEventListener('click', async () => { await load(); renderMetasEditor(); render(); toast('Dados atualizados'); });
  document.addEventListener('click', e => { const m = $('.menu'); if (m.open && !m.contains(e.target)) m.open = false; });
}

// ---------- Início ----------
document.documentElement.dataset.theme = localStorage.getItem(KEY_TEMA) || 'light';
fillSelects(); renderMetasEditor(); bind(); applyPreset('tudo'); render();
load().then(() => { renderMetasEditor(); render(); subscribe(); });
setInterval(tickClocks, 1000);
// Ao voltar para a aba, sincroniza de novo (caso o tempo real tenha caído)
document.addEventListener('visibilitychange', () => { if (!document.hidden && sb) load().then(render); });
})();
