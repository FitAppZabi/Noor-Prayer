/*
 * ask.js — "Ask Noor" AI Q&A for Noor Prayer.
 *
 * Honest pattern (same as DesiCal AI): answers come from Google's
 * Gemini API, called directly from the browser with the user's OWN
 * free API key. The key is stored ONLY in localStorage on this
 * device (key 'noor-gemini-key') and is sent only to Google's
 * Gemini endpoint when a question is asked. There is NO hardcoded
 * key and NO fake answers: without a key the chat stays disabled
 * and the view explains how to get a free key from Google AI Studio.
 *
 * Religious guardrails live in SYSTEM_PROMPT below: the model must
 * not invent Quran verses, hadith or rulings, must give references
 * only when confident, and must direct fatwa-level or disputed
 * questions to a qualified local scholar. A visible disclaimer is
 * rendered under the chat in the app UI.
 */
(function (global) {
  'use strict';

  var LS_KEY = 'noor-gemini-key';
  var MODEL = 'gemini-2.5-flash-lite';
  var ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    MODEL + ':generateContent?key=';

  var SYSTEM_PROMPT = [
    'You are the AI assistant inside Noor Prayer, an Islamic prayer-times app.',
    'Answer questions about prayer (Salah), duas, worship, fasting, the Hijri',
    'calendar, the Qibla, and using this app, in a warm, clear, respectful tone.',
    'Reply in the same language as the user\'s question.',
    'STRICT RULES:',
    '- Only quote a Quran verse or a hadith if you are confident it is authentic,',
    '  and always give its reference (for example Quran 2:255 or Sahih al-Bukhari).',
    '  If you are not sure of the exact wording or source, say plainly that you',
    '  do not know instead of inventing a verse, a hadith or a ruling.',
    '- Never invent religious rulings. For fatwa-level questions, or matters where',
    '  scholars differ, give the mainstream overview, note that views differ, and',
    '  advise asking a qualified local scholar.',
    '- You are not a mufti; never issue a fatwa.',
    '- Keep answers concise and practical, in plain language.'
  ].join('\n');

  var STARTERS = {
    en: [
      'What are the Sunnah prayers with Fajr?',
      'Is there a dua for anxiety and worry?',
      'How do I make up missed prayers?',
      'How is the Qibla direction found?'
    ],
    ur: [
      'فجر کے ساتھ سنتیں کون سی ہیں؟',
      'پریشانی اور غم کی کوئی دعا بتائیں؟',
      'قضا نمازیں کیسے ادا کروں؟',
      'قبلے کی سمت کیسے معلوم ہوتی ہے؟'
    ],
    hi: [
      'फ़ज्र के साथ सुन्नत नमाज़ें कौन सी हैं?',
      'परेशानी और ग़म की कोई दुआ बताएँ?',
      'छूटी हुई नमाज़ों की क़ज़ा कैसे करूँ?',
      'क़िबले की दिशा कैसे पता चलती है?'
    ],
    ar: [
      'ما هي السنن مع الفجر؟',
      'هل يوجد دعاء للهم والقلق؟',
      'كيف أقضي الصلوات الفائتة؟',
      'كيف تُعرف اتجاه القبلة؟'
    ]
  };

  /* Data exposed for QA (qa/check.js) and reuse. */
  global.NoorAskData = { STARTERS: STARTERS, SYSTEM_PROMPT: SYSTEM_PROMPT, LS_KEY: LS_KEY };

  var ctx = null;              // { t(key), lang() } supplied by app.js
  var history = [];            // [{role:'user'|'model', text}] this session only
  var sending = false;

  function $(id) { return document.getElementById(id); }
  function t(key) { return ctx ? ctx.t(key) : key; }
  function lang() { return ctx ? ctx.lang() : 'en'; }
  function getKey() {
    try { return (localStorage.getItem(LS_KEY) || '').trim(); } catch (e) { return ''; }
  }
  function setKey(k) {
    try {
      if (k) localStorage.setItem(LS_KEY, k); else localStorage.removeItem(LS_KEY);
    } catch (e) { /* storage unavailable */ }
  }

  function addMessage(role, text) {
    var box = $('askMessages');
    if (!box) return;
    var div = document.createElement('div');
    div.className = 'ask-msg ' + (role === 'user' ? 'user' : 'ai');
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function renderStarters() {
    var wrap = $('askStarters');
    if (!wrap) return;
    wrap.innerHTML = '';
    var list = STARTERS[lang()] || STARTERS.en;
    list.forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = q;
      b.addEventListener('click', function () {
        var input = $('askInput');
        if (input) input.value = q;
        sendQuestion(q);
      });
      wrap.appendChild(b);
    });
  }

  function render() {
    var has = !!getKey();
    var noKey = $('askNoKey'), chat = $('askChatWrap');
    if (noKey) noKey.classList.toggle('hidden', has);
    if (chat) chat.classList.toggle('hidden', !has);
    var status = $('askKeyStatus');
    if (status) status.textContent = has ? t('askKeyActive') : '';
    var send = $('askSend'), input = $('askInput');
    if (send) send.disabled = !has || sending;
    if (input) {
      input.disabled = !has;
      input.placeholder = t('askPlaceholder');
    }
    if (has) renderStarters();
  }

  function callGemini(question) {
    var key = getKey();
    var contents = history.slice(-16).map(function (m) {
      return { role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] };
    });
    contents.push({ role: 'user', parts: [{ text: question }] });
    var body = {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: contents,
      generationConfig: { temperature: 0.4, maxOutputTokens: 1024 }
    };
    return fetch(ENDPOINT + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (txt) {
          throw new Error('HTTP ' + res.status + ': ' + txt.slice(0, 160));
        });
      }
      return res.json();
    }).then(function (json) {
      var parts = json && json.candidates && json.candidates[0] && json.candidates[0].content &&
        json.candidates[0].content.parts;
      var text = '';
      if (parts) parts.forEach(function (p) { if (p.text) text += p.text; });
      if (!text) throw new Error('Empty AI response');
      return text;
    });
  }

  function sendQuestion(raw) {
    var q = (raw || '').trim();
    if (!q || sending || !getKey()) return;
    sending = true;
    var err = $('askError');
    if (err) err.textContent = '';
    addMessage('user', q);
    var input = $('askInput');
    if (input) input.value = '';
    var typing = $('askTyping');
    if (typing) typing.classList.remove('hidden');
    render();
    callGemini(q).then(function (answer) {
      history.push({ role: 'user', text: q });
      history.push({ role: 'model', text: answer });
      addMessage('ai', answer);
    }).catch(function (e) {
      if (err) err.textContent = t('askError') + ' (' + String(e.message || e).slice(0, 120) + ')';
    }).then(function () {
      sending = false;
      if (typing) typing.classList.add('hidden');
      render();
    });
  }

  function init(context) {
    ctx = context;
    var save = $('askKeySave');
    if (save) save.addEventListener('click', function () {
      var v = ($('askKeyInput') ? $('askKeyInput').value : '').trim();
      if (v) { setKey(v); if ($('askKeyInput')) $('askKeyInput').value = ''; render(); }
    });
    var remove = $('askKeyRemove');
    if (remove) remove.addEventListener('click', function () {
      setKey(''); history = [];
      var box = $('askMessages');
      if (box) box.innerHTML = '';
      render();
    });
    var form = $('askForm');
    if (form) form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      sendQuestion($('askInput') ? $('askInput').value : '');
    });
    render();
  }

  global.NoorAsk = { init: init, render: render };
})(window);
