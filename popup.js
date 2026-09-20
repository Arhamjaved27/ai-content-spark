// AI Content Spark v2 - Popup Script

// ─── Tabs ─────────────────────────────────────────────────────────────────
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    if (tab.dataset.tab === 'stats') loadStats();
  });
});

// ─── API Key ──────────────────────────────────────────────────────────────
const apiKeyInput = document.getElementById('api-key');
const toggleBtn = document.getElementById('toggle-vis');

chrome.storage.sync.get('groq_api_key', (d) => {
  if (d.groq_api_key) apiKeyInput.value = d.groq_api_key;
});

toggleBtn.addEventListener('click', () => {
  const show = apiKeyInput.type === 'password';
  apiKeyInput.type = show ? 'text' : 'password';
  toggleBtn.textContent = show ? 'Hide' : 'Show';
});

document.getElementById('save-api').addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  if (!key) return showStatus('status-api', 'Please enter an API key.', 'error');
  if (!key.startsWith('gsk_')) return showStatus('status-api', 'Groq keys start with "gsk_"', 'error');
  chrome.storage.sync.set({ groq_api_key: key }, () => {
    showStatus('status-api', '✓ API key saved!', 'success');
    loadModels();
  });
});

// ─── Settings ─────────────────────────────────────────────────────────────
const modelSelect = document.getElementById('model-select');
const lengthSlider = document.getElementById('length-slider');
const systemPromptInput = document.getElementById('system-prompt');
const lengthVal = document.getElementById('length-val');

const legacyLengthWords = { short: 60, medium: 150, long: 300 };

function renderLengthVal() {
  lengthVal.textContent = `${lengthSlider.value} words`;
}
lengthSlider.addEventListener('input', renderLengthVal);

// ─── Live model list ──────────────────────────────────────────────────────
// Groq retires and renames models, so ask the API what this key can actually
// use instead of shipping a list that goes stale.
const EXCLUDE = /whisper|tts|guard|embed/i;

async function loadModels() {
  const hint = document.getElementById('model-hint');
  const { groq_api_key: key } = await chrome.storage.sync.get('groq_api_key');
  if (!key) return;

  hint.textContent = 'Loading available models…';
  try {
    const resp = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { 'Authorization': `Bearer ${key}` }
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || `HTTP ${resp.status}`);

    const ids = data.data
      .map(m => m.id)
      .filter(id => !EXCLUDE.test(id))
      .sort();
    if (!ids.length) throw new Error('no chat models returned');

    const { spark_model: saved } = await chrome.storage.sync.get('spark_model');
    modelSelect.innerHTML = '';
    for (const id of ids) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id;
      modelSelect.appendChild(opt);
    }
    modelSelect.value = ids.includes(saved) ? saved : ids[0];
    hint.textContent = `${ids.length} models available on your key.`;
  } catch (err) {
    hint.textContent = `Could not load models: ${err.message}`;
  }
}

// ─── Shortcut capture ─────────────────────────────────────────────────────
const shortcutInput = document.getElementById('shortcut-input');
const DEFAULT_SHORTCUT = { alt: true, ctrl: false, shift: false, key: 'S', code: 'KeyS' };
let shortcut = DEFAULT_SHORTCUT;

function shortcutLabel(sc) {
  return [sc.ctrl && 'Ctrl', sc.alt && 'Alt', sc.shift && 'Shift', sc.key]
    .filter(Boolean).join('+');
}

function renderShortcut() {
  shortcutInput.value = shortcutLabel(shortcut);
  const hint = document.getElementById('hint-shortcut');
  if (hint) hint.textContent = shortcutLabel(shortcut);
}

shortcutInput.addEventListener('focus', () => {
  shortcutInput.classList.add('recording');
  shortcutInput.value = 'Press a key combo…';
});
shortcutInput.addEventListener('blur', () => {
  shortcutInput.classList.remove('recording');
  renderShortcut();
});
shortcutInput.addEventListener('keydown', (e) => {
  e.preventDefault();
  if (e.key === 'Escape') return shortcutInput.blur();
  if (['Alt', 'Control', 'Shift', 'Meta'].includes(e.key)) return;
  if (!e.altKey && !e.ctrlKey) {
    return showStatus('status-settings', 'Include Alt or Ctrl in the combo.', 'error');
  }
  const label = e.code.replace(/^(Key|Digit)/, '') || e.key.toUpperCase();
  shortcut = { alt: e.altKey, ctrl: e.ctrlKey, shift: e.shiftKey, key: label, code: e.code };
  renderShortcut();
  shortcutInput.blur();
});

document.getElementById('open-chrome-shortcuts').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
});

// Load saved settings
chrome.storage.sync.get(['spark_model', 'spark_response_words', 'spark_response_length', 'spark_system_prompt', 'spark_shortcut'], (d) => {
  if (d.spark_model) modelSelect.value = d.spark_model;
  lengthSlider.value = d.spark_response_words || legacyLengthWords[d.spark_response_length] || 150;
  renderLengthVal();
  if (d.spark_system_prompt) systemPromptInput.value = d.spark_system_prompt;
  if (d.spark_shortcut) shortcut = d.spark_shortcut;
  renderShortcut();
});

document.getElementById('save-settings').addEventListener('click', () => {
  const model = modelSelect.value;
  const responseWords = parseInt(lengthSlider.value, 10);
  const systemPrompt = systemPromptInput.value.trim();

  chrome.storage.sync.set({
    spark_model: model,
    spark_response_words: responseWords,
    spark_system_prompt: systemPrompt,
    spark_shortcut: shortcut
  }, () => {
    showStatus('status-settings', '✓ Settings saved!', 'success');
  });
});

// ─── Stats ────────────────────────────────────────────────────────────────
function loadStats() {
  chrome.storage.local.get(['spark_total_tokens', 'spark_history'], (d) => {
    const tokens = d.spark_total_tokens || 0;
    document.getElementById('stat-tokens').textContent = tokens.toLocaleString();

    document.getElementById('stat-cost').textContent = 'Groq free tier — $0.00';

    const history = d.spark_history || [];
    document.getElementById('stat-history').textContent = history.length;
  });

  chrome.storage.sync.get(['spark_model', 'spark_response_words', 'spark_response_length'], (d) => {
    const el = document.getElementById('stat-model');
    el.textContent = d.spark_model || 'llama-3.3-70b-versatile';
    el.style.fontSize = '12px';
    el.style.wordBreak = 'break-all';
    const words = d.spark_response_words || legacyLengthWords[d.spark_response_length] || 150;
    document.getElementById('stat-length').textContent = `Response length: ~${words} words`;
  });
}

// Dashboard is the landing tab
loadStats();
loadModels();

document.getElementById('reset-stats').addEventListener('click', () => {
  chrome.storage.local.set({ spark_total_tokens: 0 }, loadStats);
});

// ─── Util ─────────────────────────────────────────────────────────────────
function showStatus(id, msg, type) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = `status ${type}`;
  setTimeout(() => { el.style.display = 'none'; }, 3000);
}
