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

// A tab only has a live listener if it loaded AFTER the last extension reload,
// so guarantee a receiver first: content.js is idempotent (it tears down any
// orphaned copy of itself), which makes injecting on every invocation safe.
async function sendToTab(tabId, msg) {
  try {
    await chrome.scripting.insertCSS({ target: { tabId }, files: ['content.css'] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ['models.js', 'content.js'] });
  } catch (err) {
    // chrome://, the Web Store and the PDF viewer never allow injection
    console.warn('AI Content Spark: cannot run on this page.', err.message);
    return;
  }
  try {
    await chrome.tabs.sendMessage(tabId, msg);
  } catch (err) {
    console.warn('AI Content Spark: tab did not respond.', err.message);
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
