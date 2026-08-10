/**
 * Estudo de Caso IA — app.js
 * Design direction: "Momentum Report" (light impact-report; warm ivory + growth
 * emerald + gold highlight; signature = before→after delta band + oversized
 * metric numerals + upward-arc motif + depoimento pull-quote).
 *
 * Turns a raw client/student result into a polished, downloadable CASE-STUDY
 * one-pager (prova social): headline, 3 metric highlights, Antes→Depois delta,
 * Desafio→Solução→Resultado narrative, a highlighted depoimento, and a contact
 * footer. The AI writes the copy + extracts the metric highlights; rendering is
 * deterministic → PNG export (SVG foreignObject → canvas, SYSTEM fonts inline →
 * no taint, single-quoted font stacks per COR-045) + copy text + localStorage library.
 *
 * BYOK: the user's OWN key (OpenRouter preferred, OpenAI native) — localStorage
 * only, never sent to our servers. Membership/feedback/deletion via n8n gateway.
 */
(function () {
  'use strict';

  // ================= tiny utils =================
  function $(id) { return document.getElementById(id); }
  function clean(v) { return (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim(); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function slug(s) { return (clean(s) || 'estudo-de-caso').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'estudo-de-caso'; }
  function isNil(v) { var s = clean(v).toLowerCase(); return !s || s === 'null' || s === 'undefined' || s === 'n/a' || s === 'na' || s === '-'; }
  function nn(v) { return isNil(v) ? '' : clean(v); }
  function splitList(v) { return clean(v).split(/[,;\n|]+/).map(function (x) { return clean(x); }).filter(Boolean); }
  function toast(msg, isErr) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.className = 'show' + (isErr ? ' err' : '');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.className = ''; }, isErr ? 4200 : 2600);
  }
  function normalizeHex(h) {
    h = clean(h).replace(/^#?/, '#');
    if (/^#[0-9a-fA-F]{3}$/.test(h)) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    if (!/^#[0-9a-fA-F]{6}$/.test(h)) return '';
    return h.toLowerCase();
  }
  // Mix hex `a` toward hex `b` by t (0..1). Used to derive spot tints in JS so the
  // exported SVG never depends on CSS color-mix() (rasterizer support varies).
  function hexMix(a, b, t) {
    a = normalizeHex(a) || '#0e9f6e'; b = normalizeHex(b) || '#ffffff';
    function p(h, i) { return parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); }
    var r = Math.round(p(a, 0) + (p(b, 0) - p(a, 0)) * t);
    var g = Math.round(p(a, 1) + (p(b, 1) - p(a, 1)) * t);
    var bl = Math.round(p(a, 2) + (p(b, 2) - p(a, 2)) * t);
    function h2(n) { return ('0' + n.toString(16)).slice(-2); }
    return '#' + h2(r) + h2(g) + h2(bl);
  }

  // ================= sheet CSS (single source: on-page preview + SVG export) =================
  // NOTE: the SVG foreignObject render is style-ISOLATED (no external stylesheet
  // applies), so the case-study sheet's CSS lives HERE and is (a) injected into
  // the page <head> for the live preview and (b) embedded inside the exported
  // SVG's <style> — guaranteeing the PNG looks identical to the preview.
  // Only var(--spot) is inherited (set inline on .ec-sheet); every other color
  // is a literal hex. Font families are unquoted system stacks (COR-045-safe).
  var SHEET_CSS = [
    ".ec-sheet{width:1080px;background:#fffdf8;color:#14211c;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;position:relative;overflow:hidden;box-shadow:0 20px 60px -30px rgba(20,33,28,.4)}",
    ".ec-sheet:before{content:'';position:absolute;top:0;left:0;right:0;height:10px;background:var(--spot)}",
    ".ec-inner{padding:74px 78px 66px}",
    ".ec-top{display:flex;align-items:center;justify-content:space-between;gap:16px}",
    ".ec-kicker{display:flex;align-items:center;gap:9px;font-size:16px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--spot)}",
    ".ec-kicker-dot{width:9px;height:9px;border-radius:50%;background:var(--spot);display:inline-block}",
    ".ec-tags{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}",
    ".ec-tag{font-size:15px;font-weight:700;padding:7px 15px;border-radius:999px;background:var(--spot-tag);color:var(--spot);white-space:nowrap}",
    ".ec-tag-soft{background:#eef0ea;color:#3c4a43}",
    ".ec-arc{margin:26px 0 8px;height:90px}",
    ".ec-title{font-size:58px;line-height:1.06;font-weight:800;letter-spacing:-.02em;color:#14211c;margin-top:6px}",
    ".ec-prazo{display:inline-block;font-size:26px;font-weight:700;color:#c98a2b;letter-spacing:-.01em;vertical-align:baseline}",
    ".ec-sub{font-size:24px;line-height:1.4;color:#3c4a43;margin-top:18px;max-width:820px}",
    ".ec-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin:44px 0 8px}",
    ".ec-kpi{background:#f6f3ec;border:1px solid #e6e0d1;border-radius:18px;padding:26px 22px;text-align:center}",
    ".ec-kpi b{display:block;font-size:52px;font-weight:800;letter-spacing:-.03em;color:var(--spot);line-height:1}",
    ".ec-kpi span{display:block;margin-top:12px;font-size:16px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#7c877f}",
    ".ec-delta{display:flex;align-items:stretch;gap:16px;margin:34px 0 8px}",
    ".ec-delta-cell{flex:1;border-radius:16px;padding:22px 24px;border:1px solid #e6e0d1}",
    ".ec-antes{background:#f4f1ea}",
    ".ec-depois{background:var(--spot-depois);border-color:var(--spot-depois-bd)}",
    ".ec-delta-lbl{display:block;font-size:14px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#9aa39a;margin-bottom:8px}",
    ".ec-depois .ec-delta-lbl{color:var(--spot)}",
    ".ec-delta-cell p{font-size:21px;line-height:1.4;color:#2a3630;font-weight:600}",
    ".ec-delta-arrow{display:flex;align-items:center;justify-content:center;flex:0 0 auto}",
    ".ec-beats{margin:44px 0 8px;display:flex;flex-direction:column;gap:34px}",
    ".ec-beat-h{display:flex;align-items:center;gap:16px;margin-bottom:12px}",
    ".ec-step{flex:0 0 auto;width:46px;height:46px;border-radius:12px;background:var(--spot);color:#fff;font-size:20px;font-weight:800;display:flex;align-items:center;justify-content:center;letter-spacing:-.02em}",
    ".ec-beat-h h3{font-size:28px;font-weight:800;letter-spacing:-.01em;color:#14211c}",
    ".ec-beat>p{font-size:21px;line-height:1.55;color:#3c4a43;padding-left:62px}",
    ".ec-steps{list-style:none;padding:0;margin:0 0 0 62px;display:flex;flex-direction:column;gap:12px}",
    ".ec-steps li{position:relative;padding-left:34px;font-size:21px;line-height:1.5;color:#3c4a43}",
    ".ec-steps li:before{content:'';position:absolute;left:0;top:11px;width:14px;height:14px;border-radius:4px;background:var(--spot-step);border:2px solid var(--spot)}",
    ".ec-quote{margin:44px 0 8px;position:relative;background:#14211c;color:#f3efe6;border-radius:20px;padding:40px 44px 36px}",
    ".ec-quote-mark{position:absolute;top:6px;left:30px;font-size:120px;line-height:1;color:var(--spot);font-family:Georgia,serif;opacity:.85}",
    ".ec-quote blockquote{font-size:26px;line-height:1.5;font-style:italic;font-weight:500;position:relative;z-index:1;font-family:Georgia,'Times New Roman',serif}",
    ".ec-quote figcaption{margin-top:18px;font-size:18px;font-weight:700;color:var(--spot);letter-spacing:.01em}",
    ".ec-foot{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-top:46px;padding-top:28px;border-top:2px solid #eae4d5}",
    ".ec-foot-cta{font-size:26px;font-weight:800;color:#14211c;letter-spacing:-.01em}",
    ".ec-foot-sub{font-size:17px;color:var(--spot);font-weight:700;margin-top:2px}",
    ".ec-foot-r{text-align:right;font-size:19px;line-height:1.5;color:#3c4a43;font-weight:600}",
    ".ec-brandmark{margin-top:30px;text-align:center;font-size:15px;letter-spacing:.06em;color:#a2aaa0;font-weight:600}"
  ].join('\n');

  (function injectSheetCSS() {
    try {
      if (document.getElementById('ec-sheet-css')) return;
      var st = document.createElement('style');
      st.id = 'ec-sheet-css';
      st.textContent = SHEET_CSS;
      document.head.appendChild(st);
    } catch (_) {}
  })();

  // ================= state =================
  var currentData = null, currentOpts = null;
  var wired = false;
  var LIB_KEY = 'estudocaso_library_v1';

  // ================= chip groups =================
  function chipVal(groupId) {
    var g = $(groupId); if (!g) return '';
    var a = g.querySelector('.chip.active');
    return a ? a.getAttribute('data-val') : '';
  }
  function wireChips(groupId) {
    var g = $(groupId); if (!g) return;
    function activate(chip) {
      if (g.getAttribute('data-single')) g.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
      chip.classList.toggle('active');
    }
    g.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () { activate(chip); });
      chip.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(chip); } });
    });
  }
  function setChip(groupId, val) {
    var g = $(groupId); if (!g) return;
    var found = false;
    g.querySelectorAll('.chip').forEach(function (c) {
      var m = c.getAttribute('data-val') === val;
      c.classList.toggle('active', m); if (m) found = true;
    });
    if (!found) { var first = g.querySelector('.chip'); if (first) first.classList.add('active'); }
  }

  // ================= LLM plumbing (COR-032/034/035) =================
  function activeKey() { return window.ApiKeyManager ? ApiKeyManager.getActiveKey() : null; }

  function friendlyHttp(status, body) {
    var detail = '';
    try { var j = JSON.parse(body); detail = (j.error && (j.error.message || j.error)) || j.message || ''; } catch (_) {}
    if (status === 401) return 'Chave inválida ou expirada. Verifique em Gerenciar chaves.';
    if (status === 402) return 'Créditos insuficientes na sua chave. Adicione créditos ou escolha um modelo mais barato.';
    if (status === 403) return 'Acesso negado pelo provedor. ' + (detail || 'Verifique permissões/faturamento da sua chave.');
    if (status === 429) return 'Muitas requisições ou limite atingido. Aguarde alguns segundos e tente de novo.';
    if (status >= 500) return 'O provedor de IA está instável agora. Tente novamente em instantes.';
    return 'Erro do provedor (' + status + ')' + (detail ? ': ' + detail : '') + '.';
  }

  function fetchContent(messages, active, temperature, noReasoning) {
    var model = ApiKeyManager.getModel();
    var url, headers, body;
    if (active.service === 'openrouter') {
      url = 'https://openrouter.ai/api/v1/chat/completions';
      headers = {
        'Authorization': 'Bearer ' + active.key,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://estudodecaso.maestrosdaia.com',
        'X-Title': 'Estudo de Caso IA'
      };
      body = { model: model, messages: messages, temperature: temperature, max_tokens: 4000 };
      var isDeepSeek = model.indexOf('deepseek/') === 0;
      if (!noReasoning && !isDeepSeek) body.reasoning = { effort: 'low' };
    } else {
      url = 'https://api.openai.com/v1/chat/completions';
      headers = { 'Authorization': 'Bearer ' + active.key, 'Content-Type': 'application/json' };
      var oaModel = (model.indexOf('openai/') === 0) ? model.slice(7) : 'gpt-5.5';
      body = { model: oaModel, messages: messages, temperature: temperature, max_tokens: 4000 };
    }
    return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body) })
      .then(function (res) {
        return res.text().then(function (txt) {
          if (!res.ok) { var e = new Error(friendlyHttp(res.status, txt)); e.status = res.status; throw e; }
          var data; try { data = JSON.parse(txt); } catch (_) { throw new Error('Resposta inesperada do provedor.'); }
          var choice = (data.choices && data.choices[0]) || {};
          var content = choice.message && choice.message.content;
          if (!content || !String(content).trim()) { var e2 = new Error('Resposta vazia do modelo.'); e2.emptyContent = true; throw e2; }
          return String(content);
        });
      });
  }
  function fetchResilient(messages, active, temperature) {
    return fetchContent(messages, active, temperature, false).catch(function (e) {
      if (e && e.emptyContent && active.service === 'openrouter') return fetchContent(messages, active, temperature, true);
      throw e;
    });
  }

  // ---------- JSON repair ladder ----------
  function stripToObject(s) {
    s = s.replace(/```json/gi, '').replace(/```/g, '');
    var i = s.indexOf('{'), j = s.lastIndexOf('}');
    if (i >= 0 && j > i) s = s.slice(i, j + 1);
    return s.trim();
  }
  function tryParse(s) { try { return JSON.parse(s); } catch (_) { return null; } }
  function repairJSON(raw) {
    var cand = stripToObject(raw);
    var out = tryParse(cand); if (out) return out;
    var c2 = cand.replace(/,(\s*[}\]])/g, '$1');
    out = tryParse(c2); if (out) return out;
    var c3 = c2.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[\x00-\x1f]+/g, ' ');
    out = tryParse(c3); if (out) return out;
    return null;
  }
  function generateJSON(messages, active) {
    return RateLimiter.executeWithLimit('estudocaso-generate', function () {
      return fetchResilient(messages, active, 0.75).then(function (text) {
        var obj = repairJSON(text);
        if (obj) return obj;
        var strict = messages.concat([{
          role: 'user',
          content: 'Sua resposta anterior NÃO era um JSON válido. Responda NOVAMENTE apenas com o objeto JSON pedido, com aspas retas ("), sem markdown, sem comentários e sem texto fora do JSON.'
        }]);
        return fetchResilient(strict, active, 0.4).then(function (t2) {
          var o2 = repairJSON(t2);
          if (o2) return o2;
          throw new Error('O modelo não devolveu um JSON válido. Tente gerar novamente.');
        });
      });
    });
  }

  // ================= prompt =================
  function buildMessages(opts) {
    var sys = 'Você é um estrategista e redator especialista em ESTUDOS DE CASO (prova social) para negócios brasileiros — agências, mentores, coaches, infoprodutores, freelancers e prestadores de serviço. ' +
      'Escreve em português do Brasil, com clareza e credibilidade, transformando um resultado real numa narrativa de transformação (Desafio → Solução → Resultado) que convence outros potenciais clientes. ' +
      'REGRA DE OURO: nunca invente números, marcas ou fatos que não foram informados. Use apenas os dados fornecidos; se um dado não existe, não o cite e não o estime. ' +
      'Os destaques (métricas) devem ser extraídos EXCLUSIVAMENTE do que o usuário escreveu. ' +
      'Responda SOMENTE com um objeto JSON válido (aspas retas), sem markdown nem texto fora do JSON.';

    var schema = {
      titulo: 'string — título do estudo de caso, curto e impactante (6 a 12 palavras), colocando a transformação/resultado no centro. Sem aspas.',
      subtitulo: 'string — uma linha de contexto (cliente + segmento + o núcleo do resultado).',
      destaques: 'array de EXATAMENTE 3 objetos {valor:"+487%", rotulo:"Faturamento"} — as 3 métricas mais fortes, extraídas SOMENTE dos números informados. Formate limpo (ex.: "+487%", "R$ 47 mil", "6,2", "320"). Se houver menos de 3 números reais, crie rótulos honestos a partir do que existe (ex.: {valor:"90 dias", rotulo:"Tempo"}) — nunca invente cifras.',
      antes: 'string curta (1 frase) — o estado inicial resumido (o "antes").',
      depois: 'string curta (1 frase) — o estado final resumido (o "depois").',
      desafio: 'string — 1 parágrafo (2-4 frases) descrevendo a situação inicial e a dor.',
      solucao_passos: 'array de 3 a 5 strings — os passos/ações executados, cada um começando com um verbo de ação (ex.: "Estruturamos o funil de vendas").',
      resultado: 'string — 1 parágrafo (2-4 frases) descrevendo o resultado alcançado, ancorado nos números informados.',
      depoimento: 'objeto {texto:"", autor:""} — se o usuário forneceu um depoimento, refine levemente (sem inventar) e atribua ao cliente; se NÃO forneceu, retorne {texto:"", autor:""}.'
    };

    var u = 'Gere o conteúdo do estudo de caso a partir destes dados.\n\n' +
      'CLIENTE/ALUNO: ' + (opts.cliente || '(não informado)') + '\n' +
      'TIPO DE CASO: ' + opts.tipo + '\n' +
      'SEGMENTO/NICHO: ' + (opts.segmento || '(não informado)') + '\n' +
      'SITUAÇÃO INICIAL / DESAFIO: ' + opts.desafio + '\n' +
      'O QUE FOI FEITO / SOLUÇÃO: ' + opts.acao + '\n' +
      'RESULTADO (com números): ' + opts.resultado + '\n' +
      'PRAZO/DURAÇÃO: ' + (opts.prazo || '(não informado)') + '\n' +
      'MÉTRICAS-DESTAQUE INFORMADAS: ' + (opts.metricas.join(' | ') || '(nenhuma — extraia do texto do resultado)') + '\n' +
      'DEPOIMENTO (nas palavras do cliente): ' + (opts.depoimento || '(nenhum informado)') + '\n' +
      'TOM DESEJADO: ' + opts.tom + '\n\n' +
      'Formato de saída (JSON, exatamente estas chaves):\n' + JSON.stringify(schema, null, 2);

    return [{ role: 'system', content: sys }, { role: 'user', content: u }];
  }

  // ================= normalize =================
  function normalizeData(raw, opts) {
    var d = raw || {};
    var out = {};
    out.titulo = nn(d.titulo) || (opts.cliente ? ('Como ' + opts.cliente + ' transformou seus resultados') : 'Um estudo de caso de resultado real');
    out.subtitulo = nn(d.subtitulo);

    var dest = Array.isArray(d.destaques) ? d.destaques : [];
    out.destaques = dest.map(function (n) { return { valor: nn(n && n.valor), rotulo: nn(n && n.rotulo) }; })
      .filter(function (n) { return n.valor && n.rotulo; }).slice(0, 3);
    if (out.destaques.length < 3 && opts.metricas.length) {
      opts.metricas.forEach(function (s) {
        if (out.destaques.length >= 3) return;
        var parts = s.split(/[:=]/);
        if (parts.length >= 2) out.destaques.push({ valor: clean(parts.slice(1).join(':')), rotulo: clean(parts[0]) });
        else out.destaques.push({ valor: clean(s), rotulo: 'Resultado' });
      });
    }
    if (out.destaques.length < 3 && opts.prazo) out.destaques.push({ valor: clean(opts.prazo), rotulo: 'Prazo' });

    out.antes = nn(d.antes);
    out.depois = nn(d.depois);
    out.desafio = nn(d.desafio) || clean(opts.desafio);

    var passos = Array.isArray(d.solucao_passos) ? d.solucao_passos.map(nn).filter(Boolean) : [];
    if (!passos.length) passos = splitList(opts.acao).slice(0, 5);
    if (!passos.length && opts.acao) passos = [clean(opts.acao)];
    out.solucao_passos = passos.slice(0, 5);

    out.resultado = nn(d.resultado) || clean(opts.resultado);

    var dep = d.depoimento || {};
    var depTexto = nn(dep.texto) || nn(opts.depoimento);
    out.depoimento = depTexto ? { texto: depTexto, autor: nn(dep.autor) || clean(opts.cliente) } : null;

    out.cliente = clean(opts.cliente) || 'Cliente';
    out.tipo = opts.tipo;
    out.segmento = clean(opts.segmento);
    out.prazo = clean(opts.prazo);
    out.autor = clean(opts.autor);
    out.cta = clean(opts.cta);
    out.cor = opts.cor;
    return out;
  }

  // ================= RENDER (deterministic Momentum Report sheet) =================
  function buildSheet(data) {
    var spot = normalizeHex(data.cor) || '#0e9f6e';
    var spotTag = hexMix(spot, '#fffdf8', 0.86);      // light pill bg
    var spotDepois = hexMix(spot, '#fffdf8', 0.91);   // depois cell bg
    var spotDepoisBd = hexMix(spot, '#e6e0d1', 0.66); // depois cell border
    var spotStep = hexMix(spot, '#ffffff', 0.78);     // step marker fill
    var spotVars = '--spot:' + spot + ';--spot-tag:' + spotTag + ';--spot-depois:' + spotDepois +
      ';--spot-depois-bd:' + spotDepoisBd + ';--spot-step:' + spotStep;

    var tag = data.segmento ? '<span class="ec-tag">' + esc(data.segmento) + '</span>' : '';
    var tipoTag = '<span class="ec-tag ec-tag-soft">' + esc(data.tipo || 'Cliente') + '</span>';

    var kpis = data.destaques.length ? '<div class="ec-kpis">' + data.destaques.map(function (n) {
      return '<div class="ec-kpi"><b>' + esc(n.valor) + '</b><span>' + esc(n.rotulo) + '</span></div>';
    }).join('') + '</div>' : '';

    var delta = (data.antes || data.depois) ? '<div class="ec-delta">' +
      '<div class="ec-delta-cell ec-antes"><span class="ec-delta-lbl">Antes</span><p>' + esc(data.antes || '—') + '</p></div>' +
      '<div class="ec-delta-arrow" aria-hidden="true"><svg viewBox="0 0 40 24" width="40" height="24" fill="none"><path d="M4 12 H30 M23 5 L31 12 L23 19" stroke="' + esc(spot) + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
      '<div class="ec-delta-cell ec-depois"><span class="ec-delta-lbl">Depois</span><p>' + esc(data.depois || '—') + '</p></div>' +
      '</div>' : '';

    function beat(step, title, inner) {
      return '<div class="ec-beat"><div class="ec-beat-h"><span class="ec-step">' + step + '</span><h3>' + esc(title) + '</h3></div>' + inner + '</div>';
    }
    var desafioBeat = data.desafio ? beat('01', 'Desafio', '<p>' + esc(data.desafio) + '</p>') : '';
    var solucaoInner = data.solucao_passos.length
      ? '<ul class="ec-steps">' + data.solucao_passos.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>'
      : '';
    var solucaoBeat = solucaoInner ? beat('02', 'Solução', solucaoInner) : '';
    var resultadoBeat = data.resultado ? beat('03', 'Resultado', '<p>' + esc(data.resultado) + '</p>') : '';

    var quote = data.depoimento ? '<figure class="ec-quote"><span class="ec-quote-mark" aria-hidden="true">&ldquo;</span>' +
      '<blockquote>' + esc(data.depoimento.texto) + '</blockquote>' +
      (data.depoimento.autor ? '<figcaption>— ' + esc(data.depoimento.autor) + '</figcaption>' : '') + '</figure>' : '';

    var footBits = [];
    if (data.autor) footBits.push('<b>' + esc(data.autor) + '</b>');
    if (data.cta) footBits.push(esc(data.cta));
    var foot = '<div class="ec-foot"><div class="ec-foot-l"><p class="ec-foot-cta">Quer um resultado assim?</p>' +
      '<p class="ec-foot-sub">Vamos conversar</p></div>' +
      '<div class="ec-foot-r">' + (footBits.join('<br>') || 'Entre em contato') + '</div></div>';

    // Only append the prazo chip if the AI title doesn't already mention it (avoids "em 90 dias em 90 dias").
    var titleHasPrazo = data.prazo && data.titulo.toLowerCase().indexOf(data.prazo.toLowerCase()) !== -1;
    var prazoChip = (data.prazo && !titleHasPrazo) ? '<span class="ec-prazo">em ' + esc(data.prazo) + '</span>' : '';

    var html =
      '<div class="ec-sheet" style="' + spotVars + '"><div class="ec-inner">' +
        '<div class="ec-top">' +
          '<p class="ec-kicker"><span class="ec-kicker-dot"></span>Estudo de Caso ' + new Date().getFullYear() + '</p>' +
          '<div class="ec-tags">' + tipoTag + tag + '</div>' +
        '</div>' +
        '<div class="ec-arc" aria-hidden="true"><svg viewBox="0 0 520 90" preserveAspectRatio="none" width="100%" height="90" fill="none"><path d="M0 82 L150 62 L250 70 L400 30 L520 8" stroke="' + esc(spot) + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/><circle cx="520" cy="8" r="6" fill="' + esc(spot) + '"/></svg></div>' +
        '<h1 class="ec-title">' + esc(data.titulo) + ' ' + prazoChip + '</h1>' +
        (data.subtitulo ? '<p class="ec-sub">' + esc(data.subtitulo) + '</p>' : '') +
        kpis +
        delta +
        '<div class="ec-beats">' + desafioBeat + solucaoBeat + resultadoBeat + '</div>' +
        quote +
        foot +
        '<p class="ec-brandmark">Gerado com Estudo de Caso IA · Maestros da IA</p>' +
      '</div></div>';
    return html;
  }

  // ================= preview + fit =================
  function renderPreview(data) {
    var body = $('stage-body');
    body.innerHTML = buildSheet(data);
    requestAnimationFrame(fitPreview);
  }
  var _fitTimer;
  function fitPreview() {
    var frame = document.querySelector('.stage-frame');
    var scaleBox = $('preview-scale');
    var sheet = scaleBox && scaleBox.querySelector('.ec-sheet');
    if (!frame || !scaleBox || !sheet) return;
    var avail = frame.clientWidth - 36;
    var natural = 1080;
    var scale = Math.min(1, avail / natural);
    scaleBox.style.transform = 'scale(' + scale + ')';
    scaleBox.style.height = (sheet.getBoundingClientRect().height) + 'px';
    frame.style.minHeight = (sheet.offsetHeight * scale + 36) + 'px';
  }
  window.addEventListener('resize', function () { clearTimeout(_fitTimer); _fitTimer = setTimeout(fitPreview, 150); });

  // ================= export (SVG foreignObject → canvas) =================
  function renderToCanvas(sheetNode, scale) {
    return new Promise(function (resolve, reject) {
      try {
        var W = 1080;
        var clone = sheetNode.cloneNode(true);
        clone.style.transform = 'none';
        var holder = document.createElement('div');
        holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;';
        holder.appendChild(clone);
        document.body.appendChild(holder);
        var h = Math.ceil(clone.getBoundingClientRect().height);
        document.body.removeChild(holder);
        if (!h) h = 1400;

        var xhtml = new XMLSerializer().serializeToString(clone);
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + h + '">' +
          '<foreignObject width="100%" height="100%">' +
          '<div xmlns="http://www.w3.org/1999/xhtml">' +
          '<style>' + SHEET_CSS + '</style>' + xhtml +
          '</div>' +
          '</foreignObject></svg>';
        var svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        var img = new Image();
        img.onload = function () {
          var canvas = document.createElement('canvas');
          canvas.width = W * scale; canvas.height = h * scale;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#f5f1e8'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.setTransform(scale, 0, 0, scale, 0, 0);
          ctx.drawImage(img, 0, 0);
          resolve(canvas);
        };
        img.onerror = function () { reject(new Error('img')); };
        img.src = svgUrl;
      } catch (e) { reject(e); }
    });
  }
  function sheetNode() {
    var el = $('stage-body') && $('stage-body').querySelector('.ec-sheet');
    return el || null;
  }
  function exportPNG() {
    var node = sheetNode();
    if (!node) { toast('Gere um estudo de caso primeiro.', true); return; }
    toast('Renderizando PNG...');
    renderToCanvas(node, 2).then(function (canvas) {
      canvas.toBlob(function (blob) {
        if (!blob) { toast('Não foi possível exportar. Tente copiar o texto.', true); return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'estudo-de-caso-' + slug(currentData && currentData.cliente) + '.png';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        toast('Estudo de caso baixado em PNG.');
      }, 'image/png');
    }).catch(function () { toast('Não foi possível gerar a imagem. Tente copiar o texto.', true); });
  }
  function makeThumb() {
    var node = sheetNode();
    if (!node) return Promise.resolve('');
    return renderToCanvas(node, 0.32).then(function (canvas) {
      try { return canvas.toDataURL('image/jpeg', 0.7); } catch (_) { return ''; }
    }).catch(function () { return ''; });
  }

  // ================= copy text =================
  function dataToText(d) {
    var L = [];
    L.push('ESTUDO DE CASO — ' + (d.cliente || 'Cliente'));
    if (d.segmento) L.push(d.segmento + (d.prazo ? ' · ' + d.prazo : ''));
    L.push('');
    L.push(d.titulo);
    if (d.subtitulo) L.push(d.subtitulo);
    L.push('');
    if (d.destaques.length) { L.push('DESTAQUES'); d.destaques.forEach(function (n) { L.push('- ' + n.valor + ' ' + n.rotulo); }); L.push(''); }
    if (d.antes || d.depois) { L.push('ANTES: ' + (d.antes || '—')); L.push('DEPOIS: ' + (d.depois || '—')); L.push(''); }
    if (d.desafio) { L.push('DESAFIO'); L.push(d.desafio); L.push(''); }
    if (d.solucao_passos.length) { L.push('SOLUÇÃO'); d.solucao_passos.forEach(function (p) { L.push('- ' + p); }); L.push(''); }
    if (d.resultado) { L.push('RESULTADO'); L.push(d.resultado); L.push(''); }
    if (d.depoimento) { L.push('DEPOIMENTO'); L.push('“' + d.depoimento.texto + '”' + (d.depoimento.autor ? ' — ' + d.depoimento.autor : '')); L.push(''); }
    if (d.autor || d.cta) { L.push('CONTATO'); if (d.autor) L.push(d.autor); if (d.cta) L.push(d.cta); }
    return L.join('\n');
  }
  function copyText() {
    if (!currentData) { toast('Gere um estudo de caso primeiro.', true); return; }
    var txt = dataToText(currentData);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('Texto copiado.'); }, function () { fallbackCopy(txt); });
    } else { fallbackCopy(txt); }
  }
  function fallbackCopy(txt) {
    var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Texto copiado.'); } catch (_) { toast('Não foi possível copiar.', true); }
    document.body.removeChild(ta);
  }

  // ================= library =================
  function loadLib() { try { return JSON.parse(localStorage.getItem(LIB_KEY)) || []; } catch (_) { return []; } }
  function saveLib(list) { try { localStorage.setItem(LIB_KEY, JSON.stringify(list)); } catch (_) {} }
  function saveCurrent() {
    if (!currentData) { toast('Gere um estudo de caso primeiro.', true); return; }
    toast('Salvando...');
    makeThumb().then(function (thumb) {
      var list = loadLib();
      list.unshift({ id: 'ec_' + Date.now(), data: currentData, opts: currentOpts, thumb: thumb, nome: currentData.cliente });
      if (list.length > 12) list = list.slice(0, 12);
      saveLib(list); renderLibrary(); toast('Salvo nos seus casos.');
    });
  }
  function renderLibrary() {
    var grid = $('library-grid'); if (!grid) return;
    var list = loadLib();
    var count = $('lib-count');
    if (count) count.textContent = list.length ? (list.length + ' salvo' + (list.length > 1 ? 's' : '')) : '';
    if (!list.length) { grid.innerHTML = '<p class="lib-empty">Nenhum estudo de caso salvo ainda. Gere um e clique em “Salvar”.</p>'; return; }
    grid.innerHTML = '';
    list.forEach(function (item, i) {
      var card = document.createElement('div'); card.className = 'lib-card';
      var num = ('00' + (list.length - i)).slice(-3);
      card.innerHTML =
        '<div class="lib-thumb">' + (item.thumb ? '<img alt="" src="' + item.thumb + '">' : '') + '</div>' +
        '<div class="lib-meta"><span class="lib-num">Nº' + num + '</span>' +
        '<span class="lib-title">' + esc(item.nome || 'Estudo de caso') + '</span>' +
        '<button class="lib-del" data-id="' + item.id + '">Excluir</button></div>';
      card.querySelector('.lib-thumb').addEventListener('click', function () { reopen(item); });
      card.querySelector('.lib-title').addEventListener('click', function () { reopen(item); });
      card.querySelector('.lib-del').addEventListener('click', function (e) { e.stopPropagation(); delItem(item.id); });
      grid.appendChild(card);
    });
  }
  function reopen(item) {
    currentData = item.data; currentOpts = item.opts;
    applyOptsToControls(item.opts);
    renderPreview(currentData);
    $('stage-actions').style.display = 'flex';
    $('run-stamp').textContent = 'Reaberto';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function delItem(id) {
    saveLib(loadLib().filter(function (x) { return x.id !== id; })); renderLibrary(); toast('Removido.');
  }
  function applyOptsToControls(o) {
    if (!o) return;
    var map = { cliente: 'in-cliente', segmento: 'in-segmento', desafio: 'in-desafio', acao: 'in-acao', resultado: 'in-resultado', prazo: 'in-prazo', depoimento: 'in-depoimento', autor: 'in-autor', cta: 'in-cta' };
    Object.keys(map).forEach(function (k) { if ($(map[k]) && o[k] != null) $(map[k]).value = o[k]; });
    if (o.metricas && $('in-metricas')) $('in-metricas').value = o.metricas.join('; ');
    setChip('chips-tipo', o.tipo); setChip('chips-tom', o.tom);
    if (o.cor && $('in-cor')) { $('in-cor').value = o.cor; if ($('cor-hex')) $('cor-hex').textContent = o.cor.toUpperCase(); }
  }

  // ================= generate =================
  function setBusy(b) {
    var g = $('btn-generate'); if (g) { g.disabled = b; g.textContent = b ? 'Gerando...' : 'Gerar estudo de caso'; }
    var r = $('btn-regenerate'); if (r) r.disabled = b;
  }
  function collectOpts() {
    return {
      cliente: clean($('in-cliente') ? $('in-cliente').value : ''),
      tipo: chipVal('chips-tipo') || 'Cliente',
      segmento: clean($('in-segmento') ? $('in-segmento').value : ''),
      desafio: clean($('in-desafio') ? $('in-desafio').value : ''),
      acao: clean($('in-acao') ? $('in-acao').value : ''),
      resultado: clean($('in-resultado') ? $('in-resultado').value : ''),
      prazo: clean($('in-prazo') ? $('in-prazo').value : ''),
      metricas: splitList($('in-metricas') ? $('in-metricas').value : ''),
      depoimento: clean($('in-depoimento') ? $('in-depoimento').value : ''),
      autor: clean($('in-autor') ? $('in-autor').value : ''),
      cta: clean($('in-cta') ? $('in-cta').value : ''),
      tom: chipVal('chips-tom') || 'Profissional e confiável',
      cor: normalizeHex($('in-cor') ? $('in-cor').value : '') || '#0e9f6e'
    };
  }
  function generate() {
    var opts = collectOpts();
    if (!opts.desafio || opts.desafio.length < 10) { toast('Descreva a situação inicial (o desafio).', true); if ($('in-desafio')) $('in-desafio').focus(); return; }
    if (!opts.acao || opts.acao.length < 10) { toast('Descreva o que foi feito (a solução).', true); if ($('in-acao')) $('in-acao').focus(); return; }
    if (!opts.resultado || opts.resultado.length < 8) { toast('Descreva o resultado — de preferência com números.', true); if ($('in-resultado')) $('in-resultado').focus(); return; }
    var active = activeKey();
    if (!active) { toast('Configure sua chave de IA primeiro.', true); if (window.MembershipGate) MembershipGate.showScreen('key-screen'); return; }

    setBusy(true);
    $('stage-body').innerHTML =
      '<div class="stage-loading"><div class="arc-anim"><span></span><span></span><span></span><span></span></div>' +
      '<p>Montando a narrativa do seu caso...</p></div>';
    $('stage-actions').style.display = 'none';
    $('run-stamp').textContent = 'Gerando...';

    generateJSON(buildMessages(opts), active).then(function (raw) {
      var data = normalizeData(raw, opts);
      currentData = data; currentOpts = opts;
      renderPreview(data);
      $('stage-actions').style.display = 'flex';
      $('run-stamp').textContent = 'Pronto';
      toast('Estudo de caso gerado!');
    }).catch(function (err) {
      $('stage-body').innerHTML = '<div class="stage-empty"><h3>Não deu certo</h3><p>' + esc(err && err.message ? err.message : 'Erro ao gerar. Tente novamente.') + '</p></div>';
      $('run-stamp').textContent = 'Prancheta · pronta';
      toast(err && err.message ? err.message : 'Erro ao gerar.', true);
    }).then(function () { setBusy(false); });
  }

  // ================= wire (idempotent) =================
  function wire() {
    if (wired) return;
    if (!$('app-screen') || !$('app-screen').classList.contains('active')) return;
    wired = true;

    wireChips('chips-tipo'); wireChips('chips-tom');

    var cor = $('in-cor');
    if (cor) cor.addEventListener('input', function () { if ($('cor-hex')) $('cor-hex').textContent = normalizeHex(cor.value).toUpperCase(); });
    var presets = $('cor-presets');
    if (presets) presets.querySelectorAll('i').forEach(function (i) {
      i.addEventListener('click', function () {
        var c = i.getAttribute('data-c'); if (cor) cor.value = c; if ($('cor-hex')) $('cor-hex').textContent = c.toUpperCase();
      });
    });

    var g = $('btn-generate'); if (g) g.addEventListener('click', generate);
    var rg = $('btn-regenerate'); if (rg) rg.addEventListener('click', generate);
    var ex = $('btn-export'); if (ex) ex.addEventListener('click', exportPNG);
    var cp = $('btn-copy'); if (cp) cp.addEventListener('click', copyText);
    var sv = $('btn-save'); if (sv) sv.addEventListener('click', saveCurrent);

    renderLibrary();
  }

  // 3 idempotent init triggers (COR-008 + COR-044)
  function go() { wire(); }
  document.addEventListener('maestria:app-ready', go);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(go, 60); });
  } else { setTimeout(go, 60); }
  (function () {
    var app = document.getElementById('app-screen');
    if (!app || !window.MutationObserver) return;
    var mo = new MutationObserver(function () { if (app.classList.contains('active')) go(); });
    mo.observe(app, { attributes: true, attributeFilter: ['class'] });
  })();

})();
