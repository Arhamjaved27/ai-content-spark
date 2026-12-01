// AI Content Spark - Background Service Worker v2

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'spark-ai',
      title: '✦ Spark AI',
      contexts: ['selection']
    });
  });
});

// A tab only has a live listener if it loaded AFTER the last extension reload.
// Inject only when nobody answers: re-injecting would close an open dialog.
async function sendToTab(tabId, msg) {
  try {
    return await chrome.tabs.sendMessage(tabId, msg);
  } catch (e) { /* no live content script yet */ }
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['models.js', 'styles.js', 'content.js'] });
    await chrome.tabs.sendMessage(tabId, msg);
  } catch (err) {
    // chrome://, the Web Store and the PDF viewer never allow injection
    console.warn('AI Content Spark: cannot run on this page.', err.message);
  }
}

// Context menu click → send to content script
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'spark-ai' && info.selectionText && tab?.id) {
    sendToTab(tab.id, { type: 'OPEN_SPARK', text: info.selectionText });
  }
});

// Keyboard shortcut → relay to content script
chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'open-spark') return;
  let tabId = tab?.id;
  if (!tabId) {
    const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
    tabId = active?.id;
  }
  if (tabId) sendToTab(tabId, { type: 'SHORTCUT_SPARK' });
});
