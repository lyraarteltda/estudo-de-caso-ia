/**
 * Feedback — Estudo de Caso IA usa o widget COMPARTILHADO da Comunidade Maestros da IA:
 *   https://gate.maestrosdaia.com/v1/feedback-widget.js
 * Este arquivo só diz quem é o app (tool) e como o widget se veste aqui (skin).
 * O comportamento, o envio ao n8n e a forma de mostrar a resposta do servidor
 * (parágrafos e links clicáveis) ficam no arquivo central: conserte lá, uma vez,
 * para todos os apps. Gerado em 04/12/2026 a partir do widget que estava no ar
 * neste app, com o mesmo visual.
 * Rede de segurança: se o arquivo central não carregar (fora do ar, ou um deploy do
 * gate sem ele), este app usa a sua cópia antiga, feedback-widget.legacy.js, e
 * funciona como antes de 04/12/2026.
 */
window.FEEDBACK_WIDGET_CONFIG = {
 "tool": "estudo-de-caso-ia",
 "skin": {
  "kind": "inline",
  "fab": {
   "cls": "",
   "attrs": {
    "aria-label": "Enviar feedback"
   },
   "html": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"></path></svg> Feedback",
   "css": "position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; align-items: center; gap: 6px; padding: 10px 18px; background: linear-gradient(135deg, rgb(167, 139, 250), rgb(244, 114, 182)); color: rgb(255, 255, 255); border-width: medium; border-style: none; border-color: currentcolor; border-image: none; border-radius: 100px; font-size: 13px; font-weight: 600; font-family: inherit; cursor: pointer; box-shadow: rgba(167, 139, 250, 0.3) 0px 4px 20px; transition: transform 0.2s, box-shadow 0.2s;",
   "hover": [
    "position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; align-items: center; gap: 6px; padding: 10px 18px; background: linear-gradient(135deg, rgb(167, 139, 250), rgb(244, 114, 182)); color: rgb(255, 255, 255); border-width: medium; border-style: none; border-color: currentcolor; border-image: none; border-radius: 100px; font-size: 13px; font-weight: 600; font-family: inherit; cursor: pointer; box-shadow: rgba(167, 139, 250, 0.3) 0px 4px 20px; transition: transform 0.2s, box-shadow 0.2s; transform: scale(1.05);",
    "position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; align-items: center; gap: 6px; padding: 10px 18px; background: linear-gradient(135deg, rgb(167, 139, 250), rgb(244, 114, 182)); color: rgb(255, 255, 255); border-width: medium; border-style: none; border-color: currentcolor; border-image: none; border-radius: 100px; font-size: 13px; font-weight: 600; font-family: inherit; cursor: pointer; box-shadow: rgba(167, 139, 250, 0.3) 0px 4px 20px; transition: transform 0.2s, box-shadow 0.2s; transform: scale(1);"
   ],
   "place": "body"
  },
  "modalCss": "position: fixed; inset: 0px; z-index: 10000; display: flex; align-items: center; justify-content: center;",
  "overlayCss": "position:absolute;inset:0;background:rgba(0,0,0,.7);backdrop-filter:blur(4px);",
  "panelCss": "position:relative;background:#13161f;border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:28px;width:90%;max-width:440px;",
  "headCss": "display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;",
  "titleCss": "font-size:18px;font-weight:700;color:#e8e8ec;",
  "titleText": "Enviar Feedback",
  "closeCss": "background:none;border:1px solid rgba(255,255,255,.08);border-radius:8px;color:#9ca3af;padding:6px 10px;cursor:pointer;font-size:16px;",
  "closeText": "×",
  "typesCss": "display:flex;gap:8px;margin-bottom:16px;",
  "bug": {
   "cls": "fb-type-btn",
   "css": "flex:1;padding:10px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.2);border-radius:10px;color:#ef4444;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;",
   "text": "🐛 Bug"
  },
  "feat": {
   "cls": "fb-type-btn active",
   "css": "flex:1;padding:10px;background:rgba(167,139,250,.12);border:1px solid rgba(167,139,250,.3);border-radius:10px;color:#a78bfa;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;",
   "text": "💡 Sugestão"
  },
  "toggle": {
   "bug": [
    "flex: 1 1 0%; padding: 10px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 10px; color: rgb(239, 68, 68); font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit;",
    "flex: 1 1 0%; padding: 10px; background: rgba(167, 139, 250, 0.05); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; color: rgb(167, 139, 250); font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit;"
   ],
   "feature": [
    "flex: 1 1 0%; padding: 10px; background: rgba(239, 68, 68, 0.05); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; color: rgb(239, 68, 68); font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit;",
    "flex: 1 1 0%; padding: 10px; background: rgba(167, 139, 250, 0.12); border: 1px solid rgba(167, 139, 250, 0.3); border-radius: 10px; color: rgb(167, 139, 250); font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit;"
   ]
  },
  "textareaCss": "width:100%;min-height:120px;padding:14px;background:#0a0a0f;border:1px solid rgba(255,255,255,.08);border-radius:12px;color:#e8e8ec;font-size:14px;font-family:inherit;resize:vertical;outline:none;",
  "placeholder": "Descreva o bug ou sua sugestão...",
  "sendCss": "width:100%;margin-top:12px;padding:14px;background:linear-gradient(135deg,#a78bfa,#f472b6);color:#fff;border:none;border-radius:12px;font-size:15px;font-weight:600;cursor:pointer;font-family:inherit;",
  "sendText": "Enviar",
  "loadingCss": "display:none;",
  "loadingText": "Enviando...",
  "statusCss": "text-align:center;font-size:13px;margin-top:10px;display:none;",
  "msg": {
   "empty": [
    "Por favor, escreva sua mensagem.",
    "rgb(239, 68, 68)"
   ],
   "ok": "rgb(16, 185, 129)",
   "okFallback": "Feedback enviado! Obrigado.",
   "err": "rgb(239, 68, 68)",
   "errFallback": "Erro ao enviar. Tente novamente.",
   "net": [
    "Erro ao enviar. Tente novamente.",
    "rgb(239, 68, 68)"
   ],
   "notJson": [
    "Erro ao enviar. Tente novamente.",
    "rgb(239, 68, 68)"
   ]
  }
 }
};
(function () {
  var root = document.head || document.documentElement;
  var s = document.createElement('script');
  s.src = 'https://gate.maestrosdaia.com/v1/feedback-widget.js';
  s.onerror = function () {
    try { console.warn('[Feedback] widget compartilhado indisponível; usando a cópia local (feedback-widget.legacy.js).'); } catch (e) {}
    var l = document.createElement('script');
    l.src = 'feedback-widget.legacy.js';
    l.onload = function () {
      // A cópia antiga espera o DOMContentLoaded; se ele já passou, inicia aqui.
      if (document.readyState !== 'loading') setTimeout(function () { if (window.FeedbackWidget && window.FeedbackWidget.init) window.FeedbackWidget.init(); }, 300);
    };
    root.appendChild(l);
  };
  root.appendChild(s);
})();
