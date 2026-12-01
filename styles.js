// AI Content Spark v2 - Styles for the in-page UI (loaded into its shadow root)
// Only function declarations here: this file gets re-injected into the same page.
function acsCss() { return `
:host {
  /* ─── Brand palette (modern green) — change these to re-theme everything ─── */
  --acs-brand: #10b981;              /* primary */
  --acs-brand-rgb: 16,185,129;
  --acs-brand-deep: #059669;         /* gradient start / deeper primary */
  --acs-brand-deep-rgb: 5,150,105;
  --acs-brand-light: #34d399;        /* labels, secondary accents */
  --acs-brand-light-rgb: 52,211,153;
  --acs-brand-pale: #6ee7b7;         /* active text, highlights */
  --acs-brand-pale-rgb: 110,231,183;

  /* ─── Surfaces & text ─── */
  --acs-bg-1: #04120c;
  --acs-bg-2: #071a12;
  --acs-surface-rgb: 7,26,18;
  --acs-text: #d6f5e6;
  --acs-text-strong: #eafff4;

  /* ─── Semantic ─── */
  --acs-success: #6ee7b7;
  --acs-success-rgb: 16,185,129;
  --acs-danger-rgb: 239,68,68;
  --acs-danger-text: #fca5a5;
  --acs-danger-text-rgb: 252,165,165;
  --acs-warn-rgb: 234,179,8;
}

*, *::before, *::after { box-sizing: border-box; }

#acs-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483646;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
}

.acs-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(2, 12, 8, 0.65);
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
}

.acs-dialog {
  position: relative;
  width: 460px;
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - 40px);
  overflow-y: auto;
  background: linear-gradient(160deg, rgba(var(--acs-surface-rgb),0.98) 0%, rgba(4,18,12,0.98) 100%);
  border: 1px solid rgba(var(--acs-brand-rgb),0.2);
  border-radius: 22px;
  padding: 0;
  box-shadow:
    0 30px 70px rgba(0,0,0,0.75),
    0 0 0 1px rgba(255,255,255,0.04),
    inset 0 1px 0 rgba(255,255,255,0.06);
  opacity: 0;
  transform: translateY(16px) scale(0.96);
  transition: opacity 0.25s ease, transform 0.25s ease;
  scrollbar-width: thin;
  scrollbar-color: rgba(var(--acs-brand-deep-rgb),0.25) transparent;
}

.acs-dialog::-webkit-scrollbar { width: 3px; }
.acs-dialog::-webkit-scrollbar-thumb { background: rgba(var(--acs-brand-deep-rgb),0.3); border-radius: 2px; }

/* ─── Header ─── */
.acs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  background: rgba(255,255,255,0.02);
  border-radius: 22px 22px 0 0;
  user-select: none;
}

.acs-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--acs-text-strong);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.2px;
}

.acs-v2-badge {
  font-size: 9px;
  padding: 2px 6px;
  background: linear-gradient(135deg, rgba(var(--acs-brand-deep-rgb),0.3), rgba(var(--acs-brand-rgb),0.3));
  border: 1px solid rgba(var(--acs-brand-rgb),0.3);
  border-radius: 8px;
  color: var(--acs-brand-pale);
  font-weight: 700;
  letter-spacing: 0.5px;
}

.acs-header-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.acs-icon-btn {
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 8px;
  color: rgba(255,255,255,0.4);
  cursor: pointer;
  padding: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}
.acs-icon-btn:hover { background: rgba(var(--acs-brand-deep-rgb),0.15); color: var(--acs-brand-pale); border-color: rgba(var(--acs-brand-deep-rgb),0.25); }

/* ─── Sections ─── */
.acs-section {
  padding: 14px 18px;
  border-bottom: 1px solid rgba(255,255,255,0.04);
}
.acs-section:last-child { border-bottom: none; }

.acs-label {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: rgba(var(--acs-brand-light-rgb),0.65);
  margin-bottom: 8px;
}

.acs-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.acs-label-row .acs-label { margin-bottom: 0; }

.acs-count {
  font-size: 10.5px;
  color: rgba(255,255,255,0.25);
  font-weight: 500;
}

.acs-optional {
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255,255,255,0.22);
  font-size: 10px;
}

/* ─── Warning ─── */
.acs-warning {
  margin-bottom: 8px;
  padding: 8px 11px;
  background: rgba(var(--acs-warn-rgb),0.08);
  border: 1px solid rgba(var(--acs-warn-rgb),0.2);
  border-radius: 8px;
  font-size: 11.5px;
  color: #fde68a;
  line-height: 1.4;
}

/* ─── Selected text ─── */
.acs-selected-text {
  background: rgba(var(--acs-brand-deep-rgb),0.07);
  border: 1px solid rgba(var(--acs-brand-deep-rgb),0.15);
  border-left: 3px solid rgba(var(--acs-brand-rgb),0.6);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 12.5px;
  line-height: 1.55;
  color: rgba(255,255,255,0.7);
  max-height: 85px;
  overflow-y: auto;
  word-break: break-word;
}

/* ─── Action buttons ─── */
.acs-actions-row {
  display: flex;
  gap: 6px;
}
.acs-action-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 7px 4px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 9px;
  color: rgba(255,255,255,0.45);
  font-size: 11px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}
.acs-action-btn:hover { background: rgba(var(--acs-brand-deep-rgb),0.1); border-color: rgba(var(--acs-brand-deep-rgb),0.25); color: var(--acs-brand-pale); }
.acs-action-btn.active {
  background: linear-gradient(135deg, rgba(var(--acs-brand-deep-rgb),0.22), rgba(var(--acs-brand-rgb),0.18));
  border-color: rgba(var(--acs-brand-rgb),0.45);
  color: var(--acs-text-strong);
  box-shadow: 0 0 12px rgba(var(--acs-brand-deep-rgb),0.18);
}

/* ─── Translation language ─── */
.acs-language-row { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
.acs-language-row .acs-label { margin-bottom: 0; }
.acs-select {
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  background: var(--acs-bg-2);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 9px;
  color: var(--acs-text);
  font-size: 12px;
  font-family: inherit;
  outline: none;
}
.acs-select:focus { border-color: rgba(var(--acs-brand-rgb),0.4); }

/* ─── Tone buttons ─── */
.acs-tones-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.acs-tone-btn {
  padding: 5px 11px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  color: rgba(255,255,255,0.4);
  font-size: 11px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}
.acs-tone-btn:hover { background: rgba(var(--acs-brand-rgb),0.1); border-color: rgba(var(--acs-brand-rgb),0.25); color: var(--acs-brand-pale); }
.acs-tone-btn.active {
  background: linear-gradient(135deg, rgba(var(--acs-brand-rgb),0.22), rgba(var(--acs-brand-deep-rgb),0.18));
  border-color: rgba(var(--acs-brand-rgb),0.5);
  color: var(--acs-text-strong);
}

/* ─── Textarea ─── */
.acs-textarea {
  width: 100%;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 10px;
  padding: 9px 12px;
  color: var(--acs-text);
  font-size: 12.5px;
  font-family: inherit;
  line-height: 1.5;
  resize: vertical;
  min-height: 56px;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.acs-textarea::placeholder { color: rgba(255,255,255,0.2); }
.acs-textarea:focus { border-color: rgba(var(--acs-brand-rgb),0.4); background: rgba(var(--acs-brand-deep-rgb),0.06); box-shadow: 0 0 0 3px rgba(var(--acs-brand-deep-rgb),0.09); }

/* ─── Generate button ─── */
.acs-generate-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: calc(100% - 36px);
  margin: 0 18px 14px;
  padding: 11px;
  background: linear-gradient(135deg, var(--acs-brand-deep), var(--acs-brand), var(--acs-brand-light));
  border: none;
  border-radius: 12px;
  color: #fff;
  font-size: 13.5px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  letter-spacing: 0.2px;
  box-shadow: 0 4px 20px rgba(var(--acs-brand-deep-rgb),0.38), inset 0 1px 0 rgba(255,255,255,0.18);
  transition: all 0.2s;
}
.acs-generate-btn:hover { transform: translateY(-1px); box-shadow: 0 7px 28px rgba(var(--acs-brand-deep-rgb),0.55), inset 0 1px 0 rgba(255,255,255,0.2); }
.acs-generate-btn:active { transform: translateY(0); }
.acs-generate-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none !important; }

/* ─── Loading ─── */
.acs-loading {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px 14px;
  color: rgba(var(--acs-brand-light-rgb),0.75);
  font-size: 13px;
  justify-content: center;
}
.acs-spinner {
  width: 18px; height: 18px;
  border: 2px solid rgba(var(--acs-brand-rgb),0.2);
  border-top-color: var(--acs-brand);
  border-radius: 50%;
  animation: acsSpin 0.7s linear infinite;
}
@keyframes acsSpin { to { transform: rotate(360deg); } }

/* ─── Error ─── */
.acs-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 0 18px 14px;
  padding: 10px 13px;
  background: rgba(var(--acs-danger-rgb),0.07);
  border: 1px solid rgba(var(--acs-danger-rgb),0.18);
  border-radius: 10px;
  color: var(--acs-danger-text);
  font-size: 12px;
  line-height: 1.5;
}
.acs-retry-btn {
  flex-shrink: 0;
  padding: 4px 10px;
  background: rgba(var(--acs-danger-rgb),0.12);
  border: 1px solid rgba(var(--acs-danger-rgb),0.25);
  border-radius: 7px;
  color: var(--acs-danger-text);
  font-size: 11.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s;
}
.acs-retry-btn:hover { background: rgba(var(--acs-danger-rgb),0.2); }

/* ─── Offline ─── */
.acs-offline {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 18px 14px;
  padding: 10px 13px;
  background: rgba(var(--acs-warn-rgb),0.07);
  border: 1px solid rgba(var(--acs-warn-rgb),0.18);
  border-radius: 10px;
  color: #fde68a;
  font-size: 12px;
}

/* ─── Result ─── */
.acs-result-block {
  padding: 0 18px 18px;
  animation: acsIn 0.28s ease;
}
@keyframes acsIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }

.acs-result-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}
.acs-result-header .acs-label-row {
  flex: 0 1 auto;
  justify-content: flex-start;
  gap: 8px;
  margin-bottom: 0;
  min-width: 0;
}

.acs-result-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-left: auto;
  flex-shrink: 0;
}

.acs-token-badge {
  font-size: 10px;
  padding: 2px 7px;
  background: rgba(var(--acs-brand-deep-rgb),0.1);
  border: 1px solid rgba(var(--acs-brand-deep-rgb),0.18);
  border-radius: 10px;
  color: rgba(var(--acs-brand-light-rgb),0.6);
  font-weight: 600;
}

.acs-result-text {
  background: rgba(var(--acs-success-rgb),0.05);
  border: 1px solid rgba(var(--acs-success-rgb),0.15);
  border-left: 3px solid rgba(var(--acs-success-rgb),0.5);
  border-radius: 10px;
  padding: 11px 13px;
  font-size: 13px;
  line-height: 1.65;
  color: rgba(255,255,255,0.88);
  white-space: pre-wrap;
  word-break: break-word;
  outline: none;
  min-height: 44px;
  max-height: 60vh;
  overflow-y: auto;
  resize: vertical;      /* drag the bottom-right corner */
  cursor: text;
  transition: border-color 0.15s;
}
.acs-result-text:focus { border-color: rgba(var(--acs-success-rgb),0.4); box-shadow: 0 0 0 3px rgba(var(--acs-success-rgb),0.08); }

.acs-result-hint {
  font-size: 10.5px;
  color: rgba(255,255,255,0.18);
  margin-top: 5px;
  text-align: right;
}

.acs-copy-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 7px;
  color: rgba(255,255,255,0.38);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.acs-copy-btn:hover { background: rgba(var(--acs-brand-deep-rgb),0.12); color: var(--acs-brand-pale); border-color: rgba(var(--acs-brand-deep-rgb),0.25); }

/* ─── Follow-up ─── */
.acs-turn {
  margin-bottom: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}
.acs-turn-assistant { background: rgba(255,255,255,0.03); color: rgba(255,255,255,0.6); }
.acs-turn-user {
  margin-left: 40px;
  background: rgba(var(--acs-brand-deep-rgb),0.18);
  color: var(--acs-text-strong);
}
.acs-followup { display: flex; align-items: flex-end; gap: 7px; margin-top: 8px; }
.acs-followup .acs-textarea { flex: 1; min-height: 38px; }
.acs-followup-btn {
  height: 38px;
  padding: 0 16px;
  background: linear-gradient(135deg, var(--acs-brand-deep), var(--acs-brand));
  border: none;
  border-radius: 10px;
  color: #fff;
  font-size: 12.5px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}
.acs-followup-btn:disabled { opacity: 0.5; cursor: not-allowed; }

/* ─── History panel ─── */
.acs-history-panel {
  padding: 14px 18px 18px;
  border-top: 1px solid rgba(255,255,255,0.05);
  animation: acsIn 0.2s ease;
}

.acs-history-item {
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 10px;
  padding: 10px 12px;
  margin-bottom: 8px;
  transition: border-color 0.15s;
}
.acs-history-item:hover { border-color: rgba(var(--acs-brand-deep-rgb),0.2); }

.acs-history-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 5px;
}
.acs-history-action {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 2px 7px;
  background: rgba(var(--acs-brand-deep-rgb),0.15);
  border-radius: 8px;
  color: var(--acs-brand-light);
}
.acs-history-tone {
  font-size: 10px;
  padding: 2px 7px;
  background: rgba(var(--acs-brand-rgb),0.1);
  border-radius: 8px;
  color: rgba(var(--acs-brand-pale-rgb),0.7);
}
.acs-history-time {
  font-size: 10px;
  color: rgba(255,255,255,0.2);
  margin-left: auto;
}
.acs-history-source {
  font-size: 11px;
  color: rgba(255,255,255,0.35);
  margin-bottom: 4px;
  font-style: italic;
}
.acs-history-result {
  font-size: 12px;
  color: rgba(255,255,255,0.65);
  line-height: 1.45;
  margin-bottom: 8px;
}
.acs-history-restore {
  font-size: 11px;
  padding: 3px 9px;
  background: rgba(var(--acs-brand-deep-rgb),0.1);
  border: 1px solid rgba(var(--acs-brand-deep-rgb),0.2);
  border-radius: 7px;
  color: var(--acs-brand-light);
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}
.acs-history-restore:hover { background: rgba(var(--acs-brand-deep-rgb),0.2); }

.acs-history-empty {
  text-align: center;
  color: rgba(255,255,255,0.25);
  font-size: 12.5px;
  padding: 16px 0;
}

.acs-clear-history-btn {
  width: 100%;
  margin-top: 4px;
  padding: 7px;
  background: rgba(var(--acs-danger-rgb),0.07);
  border: 1px solid rgba(var(--acs-danger-rgb),0.15);
  border-radius: 8px;
  color: rgba(var(--acs-danger-text-rgb),0.6);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}
.acs-clear-history-btn:hover { background: rgba(var(--acs-danger-rgb),0.13); color: var(--acs-danger-text); }
`; }
