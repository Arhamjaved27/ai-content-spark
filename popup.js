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

async function saveApiKey() {
  const key = apiKeyInput.value.trim();
  if (!key) return showStatus('status-api', 'Please enter an API key.', 'error');
  if (!key.startsWith('gsk_')) return showStatus('status-api', 'Groq keys start with "gsk_"', 'error');
  await chrome.storage.sync.set({ groq_api_key: key });
  const loaded = await loadModels();
  const detail = document.getElementById('model-hint').textContent;
  showStatus('status-api', `✓ API key saved! ${detail}`.trim(), loaded ? 'success' : 'error');
}

document.getElementById('save-api').addEventListener('click', saveApiKey);
// Pasting a key saves it and loads its models right away
apiKeyInput.addEventListener('input', (e) => {
  if (e.inputType === 'insertFromPaste') saveApiKey();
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
async function loadModels() {
  const hint = document.getElementById('model-hint');
  const { groq_api_key: key } = await chrome.storage.sync.get('groq_api_key');
  if (!key) return;

  hint.textContent = 'Loading available models…';
  try {
    const { ids, model } = await syncGroqModel(key);
    modelSelect.replaceChildren(...ids.map(id => new Option(id)));
    modelSelect.value = model;
    hint.textContent = `${ids.length} models available on your key.`;
    loadStats();
    return true;
  } catch (err) {
    hint.textContent = `Could not load models: ${err.message}`;
  }
}

// ─── Shortcut (owned by the browser) ──────────────────────────────────────
chrome.commands.getAll().then((commands) => {
  const key = commands.find(c => c.name === 'open-spark')?.shortcut || 'Not set';
  document.querySelectorAll('.shortcut-key').forEach(el => { el.textContent = key; });
});

document.getElementById('open-chrome-shortcuts').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
});

// Load saved settings
chrome.storage.sync.get(['spark_response_words', 'spark_response_length', 'spark_system_prompt'], (d) => {
  lengthSlider.value = d.spark_response_words || legacyLengthWords[d.spark_response_length] || 150;
  renderLengthVal();
  if (d.spark_system_prompt) systemPromptInput.value = d.spark_system_prompt;
});

document.getElementById('save-settings').addEventListener('click', () => {
  const model = modelSelect.value;
  const responseWords = parseInt(lengthSlider.value, 10);
  const systemPrompt = systemPromptInput.value.trim();

  chrome.storage.sync.set({
    ...(model && { spark_model: model }),   // empty until the list has loaded
    spark_response_words: responseWords,
    spark_system_prompt: systemPrompt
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
    el.textContent = d.spark_model || 'Not selected';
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
  clearTimeout(el.hideTimer);
  el.hideTimer = setTimeout(() => { el.className = 'status'; }, 3000);
}
