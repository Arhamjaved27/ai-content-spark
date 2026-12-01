// AI Content Spark - Groq model sync (shared by popup and content script)
// Only function declarations here: this file gets re-injected into the same page.

// Groq retires and renames models, so ask the API what this key can use, keep the
// saved choice while it exists, and otherwise save a working replacement.
async function syncGroqModel(apiKey, signal = AbortSignal.timeout(15000)) {
  const resp = await fetch('https://api.groq.com/openai/v1/models', {
    headers: { 'Authorization': `Bearer ${apiKey}` },
    signal
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error?.message || `HTTP ${resp.status}`);

  // Drop audio, safety and embedding models — they can't generate text replies
  const ids = data.data
    .filter(m => m.active !== false && !/whisper|tts|orpheus|guard|embed/i.test(m.id))
    .map(m => m.id)
    .sort();
  if (!ids.length) throw new Error('no chat models returned');

  const { spark_model: saved } = await chrome.storage.sync.get('spark_model');
  // Preferences only apply if the API still lists them
  const model = [saved, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'].find(id => ids.includes(id)) || ids[0];
  if (model !== saved) await chrome.storage.sync.set({ spark_model: model });
  return { ids, model };
}
