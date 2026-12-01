// AI Content Spark v2 - Content Script
'use strict';

(function () {

// A page can end up with an orphaned copy of this script — after the extension
// is reloaded its listeners are dead but still attached. Re-injecting replaces
// them instead of colliding with them.
if (typeof window.__acsTeardown === 'function') {
  try { window.__acsTeardown(); } catch (e) { /* orphaned context */ }
}

// ─── State ────────────────────────────────────────────────────────────────
let floatingBtn = null;
let dialogOverlay = null;
let selectedText = '';
let lastRun = [];             // arguments of the latest request, for Retry
let conversation = [];        // chat messages behind the result on screen
let activeRequest = null;     // AbortController of the latest generation
let totalTokensUsed = 0;

const LANGUAGES = ['Urdu', 'English', 'Arabic', 'Hindi', 'Punjabi', 'Spanish', 'French',
  'German', 'Portuguese', 'Russian', 'Turkish', 'Chinese', 'Japanese'];

// ─── Isolated UI root ─────────────────────────────────────────────────────
// A closed shadow root hides the UI's content from page scripts and keeps page
// CSS off it.
const host = document.createElement('acs-root');
host.style.cssText = 'all:initial !important';
const shadow = host.attachShadow({ mode: 'closed' });
const style = document.createElement('style');
style.textContent = acsCss();
shadow.appendChild(style);

// Outside the root, our inputs look like a plain element, so stop keys here or
// the page's own shortcuts fire while the user types.
['keydown', 'keyup', 'keypress'].forEach(type => shadow.addEventListener(type, (e) => {
  e.stopPropagation();
  if (type === 'keydown' && e.key === 'Escape') closeDialog();
}));

function mount(node) {
  if (!host.isConnected) document.documentElement.appendChild(host);
  shadow.appendChild(node);
}

// ─── Message listener (from background) ──────────────────────────────────
function onMessage(msg) {
  if (msg.type === 'OPEN_SPARK' && msg.text) {
    selectedText = msg.text;
    openDialog();
  }
  if (msg.type === 'SHORTCUT_SPARK') openFromSelection();
}
chrome.runtime.onMessage.addListener(onMessage);

function openFromSelection() {
  if (dialogOverlay) return;   // don't replace an open conversation
  const sel = window.getSelection();
  const text = sel ? sel.toString().trim() : '';
  if (text.length > 1) { selectedText = text; openDialog(); }
  else { showToast('Select some text first, then press the shortcut again'); }
}

// An orphaned copy keeps its DOM listeners but loses its extension context
function contextAlive() {
  try { return !!chrome.runtime?.id; } catch (e) { return false; }
}

// ─── Floating button ─────────────────────────────────────────────────────
function createFloatingButton(x, y) {
  removeFloatingButton();
  floatingBtn = document.createElement('div');
  floatingBtn.id = 'acs-floating-btn';
  floatingBtn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2L9.5 9H2.5L8 13.5L5.5 20.5L12 16L18.5 20.5L16 13.5L21.5 9H14.5L12 2Z"/>
    </svg>
    <span>Spark</span>`;
  // x/y are viewport coordinates; keep the button on screen
  const left = Math.max(8, Math.min(x, window.innerWidth - 100));
  const top = Math.max(8, Math.min(y - 46, window.innerHeight - 40));
  floatingBtn.style.cssText = `
    position:fixed;left:${left}px;top:${top}px;z-index:2147483647;
    display:flex;align-items:center;gap:5px;padding:6px 12px 6px 9px;
    background:linear-gradient(135deg,rgba(var(--acs-brand-deep-rgb),.96),rgba(var(--acs-brand-rgb),.96));
    backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
    color:#fff;font-family:'Segoe UI',system-ui,sans-serif;font-size:12px;font-weight:700;
    letter-spacing:.3px;border-radius:20px;cursor:pointer;white-space:nowrap;user-select:none;
    box-shadow:0 4px 18px rgba(var(--acs-brand-deep-rgb),.55),0 0 0 1px rgba(255,255,255,.15);
    opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s,box-shadow .2s;`;
  mount(floatingBtn);
  requestAnimationFrame(() => { floatingBtn.style.opacity='1'; floatingBtn.style.transform='translateY(0)'; });
  floatingBtn.addEventListener('mouseenter', () => { floatingBtn.style.transform='translateY(-2px) scale(1.04)'; floatingBtn.style.boxShadow='0 6px 26px rgba(var(--acs-brand-deep-rgb),.7),0 0 0 1px rgba(255,255,255,.2)'; });
  floatingBtn.addEventListener('mouseleave', () => { floatingBtn.style.transform='translateY(0) scale(1)'; floatingBtn.style.boxShadow='0 4px 18px rgba(var(--acs-brand-deep-rgb),.55),0 0 0 1px rgba(255,255,255,.15)'; });
  floatingBtn.addEventListener('mousedown', e => e.preventDefault());
  floatingBtn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openDialog(); });
}

function removeFloatingButton() {
  if (floatingBtn) { floatingBtn.remove(); floatingBtn = null; }
}

// ─── Selection listener ───────────────────────────────────────────────────
function onMouseUp(e) {
  if (!contextAlive()) return window.__acsTeardown();
  // Events from inside our shadow root arrive here with the host as target
  if (!e.isTrusted || e.target === host) return;
  setTimeout(() => {
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? '';
    if (text.length > 3) {
      selectedText = text;
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      createFloatingButton(rect.left + rect.width / 2 - 36, rect.top);
    } else {
      removeFloatingButton();
    }
  }, 10);
}
document.addEventListener('mouseup', onMouseUp);

function onMouseDown(e) {
  if (e.target !== host) removeFloatingButton();
}
document.addEventListener('mousedown', onMouseDown);

// ─── Toast ────────────────────────────────────────────────────────────────
function showToast(msg) {
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = `position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(10px);
    z-index:2147483647;background:rgba(var(--acs-surface-rgb),.95);border:1px solid rgba(var(--acs-brand-deep-rgb),.3);
    color:var(--acs-brand-pale);font-family:'Segoe UI',sans-serif;font-size:13px;padding:9px 18px;
    border-radius:20px;opacity:0;transition:all .25s;box-shadow:0 6px 24px rgba(0,0,0,.5);`;
  mount(t);
  requestAnimationFrame(() => { t.style.opacity='1'; t.style.transform='translateX(-50%) translateY(0)'; });
  setTimeout(() => { t.style.opacity='0'; setTimeout(() => t.remove(), 250); }, 2500);
}

// ─── Dialog ───────────────────────────────────────────────────────────────
function openDialog() {
  removeFloatingButton();
  activeRequest?.abort();
  if (dialogOverlay) dialogOverlay.remove();

  dialogOverlay = document.createElement('div');
  dialogOverlay.id = 'acs-overlay';
  dialogOverlay.innerHTML = `
    <div class="acs-backdrop"></div>
    <div class="acs-dialog" id="acs-dialog">

      <!-- Header -->
      <div class="acs-header" id="acs-drag-handle">
        <div class="acs-logo">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="url(#lg1)">
            <path d="M12 2L9.5 9H2.5L8 13.5L5.5 20.5L12 16L18.5 20.5L16 13.5L21.5 9H14.5L12 2Z"/>
            <defs><linearGradient id="lg1" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop style="stop-color:var(--acs-brand-light)"/><stop offset="1" style="stop-color:var(--acs-brand-deep)"/>
            </linearGradient></defs>
          </svg>
          <span>AI Content Spark <span class="acs-v2-badge">v2</span></span>
        </div>
        <div class="acs-header-right">
          <button class="acs-icon-btn" id="acs-history-btn" title="History">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.5"/></svg>
          </button>
          <button class="acs-icon-btn" id="acs-close" title="Close (Esc)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>

      <!-- Selected text -->
      <div class="acs-section">
        <div class="acs-label-row">
          <span class="acs-label">Selected Text</span>
          <span class="acs-count" id="acs-selected-count"></span>
        </div>
        <div class="acs-warning" id="acs-warning"></div>
        <div class="acs-selected-text" id="acs-selected-text"></div>
      </div>

      <!-- Action buttons -->
      <div class="acs-section">
        <div class="acs-label">Quick Actions</div>
        <div class="acs-actions-row">
          <button class="acs-action-btn" data-action="summarize">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h10M4 18h7"/></svg>Summarize
          </button>
          <button class="acs-action-btn" data-action="explain">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>Explain
          </button>
          <button class="acs-action-btn" data-action="rewrite">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Rewrite
          </button>
          <button class="acs-action-btn" data-action="translate">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/></svg>Translate
          </button>
        </div>
        <div class="acs-language-row" id="acs-language-row" style="display:none">
          <span class="acs-label">Translate to</span>
          <select class="acs-select" id="acs-language">
            ${LANGUAGES.map(name => `<option value="${name}">${name}</option>`).join('')}
            <option value="">Other…</option>
          </select>
          <input class="acs-select" id="acs-language-other" type="text" placeholder="Type a language" style="display:none">
        </div>
      </div>

      <!-- Tone selector -->
      <div class="acs-section">
        <div class="acs-label">Tone</div>
        <div class="acs-tones-row">
          <button class="acs-tone-btn" data-tone="formal">🎩 Formal</button>
          <button class="acs-tone-btn" data-tone="casual">😊 Casual</button>
          <button class="acs-tone-btn" data-tone="professional">💼 Professional</button>
          <button class="acs-tone-btn" data-tone="creative">🎨 Creative</button>
        </div>
      </div>

      <!-- Prompt -->
      <div class="acs-section">
        <div class="acs-label-row">
          <span class="acs-label">Your Prompt <span class="acs-optional">(optional)</span></span>
        </div>
        <textarea class="acs-textarea" id="acs-prompt" placeholder="e.g. Make it shorter, translate to Urdu, add bullet points…" rows="2"></textarea>
      </div>

      <!-- Generate -->
      <button class="acs-generate-btn" id="acs-generate">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        Generate
      </button>

      <!-- Result -->
      <div class="acs-result-block" id="acs-result-block" style="display:none">
        <div id="acs-thread"></div>
        <div class="acs-result-header">
          <div class="acs-label-row">
            <span class="acs-label">Result</span>
            <span class="acs-count" id="acs-result-count"></span>
          </div>
          <div class="acs-result-actions">
            <span class="acs-token-badge" id="acs-token-badge"></span>
            <button class="acs-copy-btn" id="acs-copy">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>Copy
            </button>
          </div>
        </div>
        <div class="acs-result-text" id="acs-result-text" contenteditable="true" spellcheck="true"></div>
        <div class="acs-result-hint">✎ Click to edit · drag the corner to resize</div>
        <div class="acs-followup" id="acs-followup">
          <textarea class="acs-textarea" id="acs-followup-input" placeholder="Ask a follow-up…" rows="1"></textarea>
          <button class="acs-followup-btn" id="acs-followup-btn">Ask</button>
        </div>
      </div>

      <!-- Loading -->
      <div class="acs-loading" id="acs-loading" style="display:none">
        <div class="acs-spinner"></div><span>Generating…</span>
      </div>

      <!-- Error -->
      <div class="acs-error" id="acs-error" style="display:none">
        <span id="acs-error-msg"></span>
        <button class="acs-retry-btn" id="acs-retry">↺ Retry</button>
      </div>

      <!-- Offline -->
      <div class="acs-offline" id="acs-offline" style="display:none">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.56 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>
        You're offline. Check your internet connection.
      </div>

      <!-- History panel -->
      <div class="acs-history-panel" id="acs-history-panel" style="display:none">
        <div class="acs-label" style="margin-bottom:10px">Recent History</div>
        <div id="acs-history-list"></div>
        <button class="acs-clear-history-btn" id="acs-clear-history">Clear History</button>
      </div>

    </div>`;

  mount(dialogOverlay);
  requestAnimationFrame(() => {
    const d = dialogOverlay.querySelector('.acs-dialog');
    d.style.opacity = '1';
    d.style.transform = 'translateY(0) scale(1)';
  });

  showSelectedText();
  setupDialogEvents();
}

function showSelectedText() {
  const chars = selectedText.length;
  const words = selectedText.trim().split(/\s+/).filter(Boolean).length;
  shadow.getElementById('acs-selected-count').textContent = `${words}w · ${chars}c`;
  shadow.getElementById('acs-selected-text').textContent = selectedText;
  const warning = shadow.getElementById('acs-warning');
  warning.textContent = `⚠ Selected text is very long (${chars} chars). Consider selecting a shorter passage for better results.`;
  warning.style.display = chars > 6000 ? 'block' : 'none';
}

function setupDialogEvents() {
  const dlg = shadow.getElementById('acs-dialog');
  let activeAction = null;
  let activeTone = null;

  // Close
  shadow.getElementById('acs-close').addEventListener('click', closeDialog);
  dialogOverlay.querySelector('.acs-backdrop').addEventListener('click', closeDialog);
  document.addEventListener('keydown', escListener);

  // Action buttons
  dlg.querySelectorAll('.acs-action-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      dlg.querySelectorAll('.acs-action-btn').forEach(b => b.classList.remove('active'));
      btn.classList.toggle('active');
      activeAction = btn.classList.contains('active') ? btn.dataset.action : null;
      shadow.getElementById('acs-language-row').style.display = activeAction === 'translate' ? 'flex' : 'none';
    });
  });

  // Translation language
  const language = shadow.getElementById('acs-language');
  const otherLanguage = shadow.getElementById('acs-language-other');
  language.addEventListener('change', () => {
    otherLanguage.style.display = language.value ? 'none' : 'block';
    if (!language.value) otherLanguage.focus();
  });

  // Tone buttons
  dlg.querySelectorAll('.acs-tone-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      dlg.querySelectorAll('.acs-tone-btn').forEach(b => b.classList.remove('active'));
      btn.classList.toggle('active');
      activeTone = btn.classList.contains('active') ? btn.dataset.tone : null;
    });
  });

  // Generate
  const genBtn = shadow.getElementById('acs-generate');
  genBtn.addEventListener('click', () => {
    const target = language.value || otherLanguage.value.trim();
    if (activeAction === 'translate' && !target) return otherLanguage.focus();
    doGenerate(shadow.getElementById('acs-prompt').value.trim(), activeAction, activeTone, false, target);
  });
  otherLanguage.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); genBtn.click(); }
  });

  // Follow-up
  const followInput = shadow.getElementById('acs-followup-input');
  const followBtn = shadow.getElementById('acs-followup-btn');
  followBtn.addEventListener('click', () => {
    const question = followInput.value.trim();
    if (question) doGenerate(question, null, null, true);
  });
  followInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); followBtn.click(); }
  });

  // Retry
  shadow.getElementById('acs-retry').addEventListener('click', () => {
    doGenerate(...lastRun);
  });

  // Copy
  shadow.getElementById('acs-copy').addEventListener('click', () => {
    const text = shadow.getElementById('acs-result-text').innerText;
    navigator.clipboard.writeText(text).then(() => {
      const btn = shadow.getElementById('acs-copy');
      btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Copied!`;
      btn.style.color = 'var(--acs-success)';
      setTimeout(() => {
        btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>Copy`;
        btn.style.color = '';
      }, 2000);
    });
  });

  // Prompt Enter
  shadow.getElementById('acs-prompt').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); genBtn.click(); }
  });

  // Result count
  shadow.getElementById('acs-result-text').addEventListener('input', () => {
    updateResultCount();
    autoFitResult();
  });

  // History toggle
  shadow.getElementById('acs-history-btn').addEventListener('click', toggleHistory);
  shadow.getElementById('acs-clear-history').addEventListener('click', () => {
    chrome.storage.local.set({ spark_history: [] }, renderHistory);
  });

  // Drag
  setupDrag();
}

function escListener(e) {
  if (e.key === 'Escape') closeDialog();
}

function closeDialog() {
  activeRequest?.abort();
  document.removeEventListener('keydown', escListener);
  if (dialogOverlay) {
    const dlg = dialogOverlay.querySelector('.acs-dialog');
    if (dlg) { dlg.style.opacity='0'; dlg.style.transform='translateY(10px) scale(0.97)'; }
    setTimeout(() => { dialogOverlay?.remove(); dialogOverlay = null; }, 200);
  }
}

// ─── Drag ─────────────────────────────────────────────────────────────────
function setupDrag() {
  const handle = shadow.getElementById('acs-drag-handle');
  const dlg = shadow.getElementById('acs-dialog');
  if (!handle || !dlg) return;

  handle.style.cursor = 'grab';
  let grab = null;   // pointer offset inside the dialog while dragging

  // Pointer capture keeps every event on the handle, so the listeners are
  // discarded with the dialog and nothing is left on the page's document
  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.acs-icon-btn')) return;
    const rect = dlg.getBoundingClientRect();
    grab = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    dlg.style.position = 'fixed';
    dlg.style.margin = '0';
    dlg.style.left = rect.left + 'px';
    dlg.style.top = rect.top + 'px';
    handle.style.cursor = 'grabbing';
    handle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  handle.addEventListener('pointermove', (e) => {
    if (!grab) return;
    dlg.style.left = Math.max(0, Math.min(window.innerWidth - dlg.offsetWidth, e.clientX - grab.x)) + 'px';
    dlg.style.top = Math.max(0, Math.min(window.innerHeight - dlg.offsetHeight, e.clientY - grab.y)) + 'px';
  });

  handle.addEventListener('lostpointercapture', () => {
    grab = null;
    handle.style.cursor = 'grab';
  });
}

// ─── Generate ─────────────────────────────────────────────────────────────
async function doGenerate(userPrompt, action, tone, isFollowUp = false, language = '') {
  lastRun = [userPrompt, action, tone, isFollowUp, language];
  const loadingEl = shadow.getElementById('acs-loading');
  const resultBlock = shadow.getElementById('acs-result-block');
  const resultText = shadow.getElementById('acs-result-text');
  const errorEl = shadow.getElementById('acs-error');
  const errorMsg = shadow.getElementById('acs-error-msg');
  const offlineEl = shadow.getElementById('acs-offline');
  const genBtn = shadow.getElementById('acs-generate');
  const followInput = shadow.getElementById('acs-followup-input');
  const followBtn = shadow.getElementById('acs-followup-btn');

  // Offline check
  if (!navigator.onLine) {
    offlineEl.style.display = 'flex';
    return;
  }
  offlineEl.style.display = 'none';

  // Aborted when the dialog closes, or after 60s without a complete response
  activeRequest = new AbortController();
  const signal = AbortSignal.any([activeRequest.signal, AbortSignal.timeout(60000)]);

  // Get settings
  const stored = await new Promise(res => chrome.storage.sync.get(['groq_api_key','spark_model','spark_system_prompt','spark_response_words','spark_response_length'], res));
  const apiKey = stored.groq_api_key;
  if (!apiKey) {
    errorMsg.textContent = 'No API key set. Open the extension popup to add your free Groq key.';
    errorEl.style.display = 'flex';
    return;
  }

  const responseWords = stored.spark_response_words
    || ({ short: 60, medium: 150, long: 300 })[stored.spark_response_length]
    || 150;
  const customSystem = stored.spark_system_prompt || '';

  // Length is steered by the prompt; this cap leaves room for reasoning models,
  // whose hidden thinking counts against it
  const maxTokens = responseWords * 2 + 1024;

  // Validate length
  const estimatedTokens = Math.ceil(selectedText.length / 4);
  if (!isFollowUp && estimatedTokens > 3000) {
    errorMsg.textContent = `Selected text is too long (~${estimatedTokens} tokens). Please select a shorter passage.`;
    errorEl.style.display = 'flex';
    return;
  }

  loadingEl.style.display = 'flex';
  if (!isFollowUp) resultBlock.style.display = 'none';
  errorEl.style.display = 'none';
  genBtn.disabled = followBtn.disabled = true;
  loadingEl.scrollIntoView({ block: 'nearest' });

  // Build prompt
  const toneInstructions = {
    formal: 'Use a formal, authoritative tone.',
    casual: 'Use a casual, friendly, conversational tone.',
    professional: 'Use a professional, concise business tone.',
    creative: 'Use a creative, expressive, vivid tone.'
  };

  let systemMsg = customSystem
    ? customSystem + ' Reply only with the requested content — no preamble or explanation.'
    : 'You are a concise, helpful AI assistant. Generate clear, useful content. Reply only with the requested content — no preamble or explanation.';
  if (tone && toneInstructions[tone]) systemMsg += ' ' + toneInstructions[tone];

  systemMsg += ` Keep the response to roughly ${responseWords} words.`;

  const isQuestion = /[?]\s*$/.test(selectedText.trim()) || /^(what|who|why|how|when|where|is|are|can|does|do|did|will|should)\b/i.test(selectedText.trim());

  let finalPrompt = '';
  if (isFollowUp) {
    finalPrompt = userPrompt;
  } else if (action) {
    const actionMap = {
      summarize: `Summarize this text:\n\n"${selectedText}"`,
      explain: `Explain this clearly and simply:\n\n"${selectedText}"`,
      rewrite: `Rewrite and improve this text:\n\n"${selectedText}"`,
      translate: `Translate to ${language}:\n\n"${selectedText}"`
    };
    finalPrompt = actionMap[action];
    if (userPrompt) finalPrompt += `\n\nExtra instruction: ${userPrompt}`;
  } else if (userPrompt) {
    finalPrompt = `Text: "${selectedText}"\n\nInstruction: ${userPrompt}`;
  } else if (isQuestion) {
    finalPrompt = `Answer this concisely:\n\n${selectedText}`;
  } else {
    finalPrompt = `Generate useful short content based on:\n\n"${selectedText}"`;
  }

  let messages = [{ role: 'system', content: systemMsg }, { role: 'user', content: finalPrompt }];
  if (isFollowUp) {
    // Edits made to the last answer carry into the conversation
    const answer = { role: 'assistant', content: resultText.innerText.trim() };
    messages = [...conversation.slice(0, -1), answer, { role: 'user', content: finalPrompt }];
  }
  // Send the original request plus the latest turns, so long chats stay within limits
  const sent = messages.length > 8 ? [...messages.slice(0, 2), ...messages.slice(-6)] : messages;

  try {
    let model = stored.spark_model || (await syncGroqModel(apiKey, signal)).model;
    const complete = () => fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: sent,
        max_tokens: maxTokens,
        temperature: tone === 'creative' ? 0.9 : 0.7
      })
    });

    let resp = await complete();
    // The saved model may have been retired: switch to a live one and retry once
    if (resp.status === 400 || resp.status === 404) {
      const { model: next } = await syncGroqModel(apiKey, signal);
      if (next !== model) {
        model = next;
        resp = await complete();
      }
    }

    const data = await resp.json();

    if (!resp.ok) {
      if (resp.status === 429) {
        const retryAfter = resp.headers.get('Retry-After') || '60';
        errorMsg.textContent = `Rate limit hit. Please wait ${retryAfter}s and try again.`;
      } else if (resp.status === 401) {
        errorMsg.textContent = 'Invalid API key. Please check your key in the extension popup.';
      } else {
        errorMsg.textContent = `API error ${resp.status}: ${data.error?.message || 'Unknown error'}`;
      }
      errorEl.style.display = 'flex';
      return;
    }

    // Never show a model's thinking: it arrives in `reasoning`, or (qwen) as a
    // leading <think> block inside `content`
    const choice = data.choices?.[0] || {};
    const result = (choice.message?.content || '').replace(/^\s*<think>[\s\S]*?(<\/think>|$)/, '').trim();
    const tokensUsed = data.usage?.total_tokens || 0;

    if (!result) {
      const why = choice.finish_reason === 'length'
        ? 'the response limit was hit before any text was produced — raise Response Length in settings'
        : `the model returned nothing (finish reason: ${choice.finish_reason || 'unknown'})`;
      errorMsg.textContent = `Empty result: ${why}.`;
      errorEl.style.display = 'flex';
      return;
    }

    totalTokensUsed += tokensUsed;

    // Update token tracker
    chrome.storage.local.get('spark_total_tokens', (d) => {
      const prev = d.spark_total_tokens || 0;
      chrome.storage.local.set({ spark_total_tokens: prev + tokensUsed });
    });

    messages = [...messages, { role: 'assistant', content: result }];
    // Skip the screen update if the dialog was closed or reopened meanwhile
    if (resultText.isConnected) {
      showResult(result, messages, tokensUsed);
      if (isFollowUp) followInput.value = '';
    }

    // Save to history
    saveHistory({ text: selectedText, prompt: userPrompt, action: isFollowUp ? 'follow-up' : action, tone, result, messages, model, tokens: tokensUsed, ts: Date.now() });

  } catch (err) {
    if (err.name === 'AbortError') return;   // the dialog was closed
    if (!navigator.onLine) {
      offlineEl.style.display = 'flex';
    } else {
      errorMsg.textContent = err.name === 'TimeoutError'
        ? 'The request timed out. Please try again.'
        : `Error: ${err.message}`;
      errorEl.style.display = 'flex';
    }
  } finally {
    loadingEl.style.display = 'none';
    genBtn.disabled = followBtn.disabled = false;
  }
}

function showResult(text, messages, tokens) {
  conversation = messages;
  // Earlier turns: everything between the original request and the latest answer
  shadow.getElementById('acs-thread').replaceChildren(...messages.slice(2, -1).map(m => {
    const turn = document.createElement('div');
    turn.className = `acs-turn acs-turn-${m.role}`;
    turn.textContent = m.content;
    return turn;
  }));
  // History saved before follow-ups existed has no messages to continue from
  shadow.getElementById('acs-followup').style.display = messages.length ? 'flex' : 'none';
  shadow.getElementById('acs-token-badge').textContent = tokens ? `~${tokens} tokens` : '';
  shadow.getElementById('acs-result-text').innerText = text;
  shadow.getElementById('acs-result-block').style.display = 'block';
  resultFitHeight = null;
  updateResultCount();
  autoFitResult();
}

// Grow the box to fit the output (up to a cap, after which it scrolls).
// Clearing the inline height first discards any size the user dragged, so a
// fresh result always starts from its natural size.
let resultFitHeight = null;   // the height we set; anything else is the user's

function autoFitResult() {
  const el = shadow.getElementById('acs-result-text');
  if (!el) return;
  // Once the user has dragged the box, keep their size while they edit.
  if (resultFitHeight !== null && el.style.height !== resultFitHeight) return;
  el.style.height = 'auto';
  const cap = Math.round(window.innerHeight * 0.6);
  resultFitHeight = Math.min(el.scrollHeight + 2, cap) + 'px';
  el.style.height = resultFitHeight;
}

function updateResultCount() {
  const el = shadow.getElementById('acs-result-text');
  const countEl = shadow.getElementById('acs-result-count');
  if (!el || !countEl) return;
  const t = el.innerText.trim();
  const w = t ? t.split(/\s+/).filter(Boolean).length : 0;
  countEl.textContent = `${w}w · ${t.length}c`;
}

// ─── History ──────────────────────────────────────────────────────────────
function saveHistory(entry) {
  chrome.storage.local.get('spark_history', (d) => {
    const history = d.spark_history || [];
    history.unshift(entry);
    if (history.length > 30) history.length = 30;
    chrome.storage.local.set({ spark_history: history });
  });
}

function toggleHistory() {
  const panel = shadow.getElementById('acs-history-panel');
  const isVisible = panel.style.display !== 'none';
  panel.style.display = isVisible ? 'none' : 'block';
  if (!isVisible) renderHistory();
}

function renderHistory() {
  chrome.storage.local.get('spark_history', (d) => {
    const history = d.spark_history || [];
    const list = shadow.getElementById('acs-history-list');
    if (!list) return;
    if (history.length === 0) {
      list.innerHTML = '<div class="acs-history-empty">No history yet. Generate something first!</div>';
      return;
    }
    list.innerHTML = history.map((entry, i) => `
      <div class="acs-history-item" data-index="${i}">
        <div class="acs-history-meta">
          <span class="acs-history-action">${entry.action || 'Custom'}</span>
          ${entry.tone ? `<span class="acs-history-tone">${entry.tone}</span>` : ''}
          <span class="acs-history-time">${formatTime(entry.ts)}</span>
        </div>
        <div class="acs-history-source">"${escapeHtml(entry.text.substring(0, 60))}${entry.text.length > 60 ? '…' : ''}"</div>
        <div class="acs-history-result">${escapeHtml(entry.result.substring(0, 100))}${entry.result.length > 100 ? '…' : ''}</div>
        <button class="acs-history-restore" data-index="${i}">↩ Restore</button>
      </div>`).join('');

    list.querySelectorAll('.acs-history-restore').forEach(btn => {
      btn.addEventListener('click', () => {
        const entry = history[+btn.dataset.index];
        // A pending request belongs to what is on screen now, so drop it
        activeRequest?.abort();
        shadow.getElementById('acs-error').style.display = 'none';
        selectedText = entry.text;
        showSelectedText();
        showResult(entry.result, entry.messages || [], entry.tokens);
        shadow.getElementById('acs-history-panel').style.display = 'none';
      });
    });
  });
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── Teardown (called if this script is injected again) ──────────────────
window.__acsTeardown = function () {
  activeRequest?.abort();
  document.removeEventListener('mouseup', onMouseUp);
  document.removeEventListener('mousedown', onMouseDown);
  document.removeEventListener('keydown', escListener);
  removeFloatingButton();
  host.remove();
  dialogOverlay = null;
  try {
    chrome.runtime.onMessage.removeListener(onMessage);
  } catch (e) { /* orphaned context */ }
};

})();
