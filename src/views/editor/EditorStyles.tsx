import React from "react";

/**
 * Shared style object for toolbar select dropdowns.
 */
export const dropdownStyle: React.CSSProperties = {
  backgroundColor: "var(--btn-bg)",
  color: "var(--btn-text)",
  border: "1px solid var(--border-color)",
  borderRadius: "3px",
  padding: "4px 6px",
  cursor: "pointer",
  fontSize: "11px",
  fontWeight: 600,
};

/**
 * Generates style for standard toolbar and linear context-menu buttons.
 * @param isActive Whether the formatting mark/node is currently active in TipTap.
 */
export const getBtnStyle = (isActive: boolean): React.CSSProperties => ({
  background: isActive ? "var(--btn-active)" : "var(--btn-bg)",
  color: isActive ? "var(--btn-active-text)" : "var(--btn-text)",
  border: "1px solid var(--border-color)",
  borderRadius: "3px",
  padding: "4px 8px",
  cursor: "pointer",
  fontSize: "12px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 600,
});

/**
 * Generates style for undo/redo buttons that can be disabled when history is empty.
 */
export const getDisabledBtnStyle = (isDisabled: boolean): React.CSSProperties => ({
  background: "var(--btn-bg)",
  color: isDisabled ? "#888" : "var(--btn-text)",
  border: "1px solid var(--border-color)",
  borderRadius: "3px",
  padding: "4px 8px",
  cursor: isDisabled ? "default" : "pointer",
  fontSize: "12px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 600,
  opacity: isDisabled ? 0.5 : 1,
});

/**
 * Generates circular button positioning styles for the experimental radial right-click menu.
 */
export const getRadialBtnStyle = (isActive: boolean): React.CSSProperties => ({
  background: isActive ? "var(--btn-active)" : "var(--toolbar-bg)",
  color: isActive ? "var(--btn-active-text)" : "var(--btn-text)",
  border: "1px solid var(--border-color)",
  borderRadius: "50%",
  width: "36px",
  height: "36px",
  cursor: "pointer",
  fontSize: "14px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 600,
  boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
});

/**
 * Style for small inline '✕' reset buttons inside color pickers.
 */
export const clearBtnStyle: React.CSSProperties = {
  background: "transparent",
  color: "#888",
  border: "none",
  cursor: "pointer",
  fontSize: "12px",
  padding: "0 2px",
  marginLeft: "2px",
};

/**
 * Vertical divider bar separating logical groups in the formatting toolbar.
 */
export const toolbarDividerStyle: React.CSSProperties = {
  width: "1px",
  height: "16px",
  backgroundColor: "var(--border-color)",
  margin: "0 4px",
};

/**
 * Injects scoped CSS rules for the TipTap ProseMirror surface and toast animations.
 * Enforces left text alignment and border-box sizing so global styles cannot distort the editor.
 */
export const EditorStyles: React.FC = () => (
  <style>{`
    @keyframes fadeInOut {
      0% { opacity: 0; bottom: 20px; }
      15% { opacity: 1; bottom: 30px; }
      85% { opacity: 1; bottom: 30px; }
      100% { opacity: 0; bottom: 40px; }
    }
    .editor-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background-color: var(--bg-color);
      min-width: 0;
      height: 100%;
    }
    .ProseMirror {
      flex: 1;
      padding: 24px 32px;
      outline: none;
      color: var(--text-color);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: var(--editor-font-size);
      line-height: var(--editor-line-spacing);
      overflow-y: auto;
      text-align: left;
      box-sizing: border-box;
    }
    .ProseMirror p {
      margin-bottom: calc(var(--editor-line-spacing) * 0.5em);
      text-align: left;
    }
    .ProseMirror p.is-editor-empty:first-child::before {
      content: "Start typing or drop HTML elements...";
      color: #888;
      pointer-events: none;
      float: left;
      height: 0;
    }
    .ProseMirror h1, .ProseMirror h2, .ProseMirror h3, .ProseMirror h4, .ProseMirror h5, .ProseMirror h6 {
      color: var(--text-color);
      font-weight: 600;
      margin-top: 1.5em;
      margin-bottom: 0.5em;
      position: relative;
      text-align: left;
    }
    .ProseMirror h1 { font-size: 2.2em; border-bottom: 1px solid var(--border-color); padding-bottom: 0.2em; }
    .ProseMirror h2 { font-size: 1.7em; }
    .ProseMirror h3 { font-size: 1.4em; }

    .ProseMirror h1:focus::before { content: "# "; color: #888; font-weight: normal; }
    .ProseMirror h2:focus::before { content: "## "; color: #888; font-weight: normal; }
    .ProseMirror h3:focus::before { content: "### "; color: #888; font-weight: normal; }

    .ProseMirror blockquote {
      border-left: 3px solid var(--btn-active);
      margin-left: 0;
      padding-left: 1em;
      color: #888;
      font-style: italic;
      background-color: var(--toolbar-bg);
      padding-top: 4px;
      padding-bottom: 4px;
      border-radius: 0 4px 4px 0;
    }
    .ProseMirror blockquote:focus::before {
      content: "> ";
      color: var(--btn-active);
      font-style: normal;
    }

    .ProseMirror code {
      background-color: var(--toolbar-bg);
      padding: 0.2em 0.4em;
      border-radius: 3px;
      font-family: Consolas, monospace;
      font-size: 0.9em;
    }
    .ProseMirror pre {
      background: var(--bg-color);
      color: var(--text-color);
      padding: 1rem;
      border-radius: 4px;
      overflow-x: auto;
      font-family: Consolas, monospace;
      border: 1px solid var(--border-color);
    }
    .ProseMirror a { color: var(--btn-active); text-decoration: none; cursor: pointer; }
    .ProseMirror a:hover { text-decoration: underline; }
    .ProseMirror img { max-width: 100%; border-radius: 4px; }
    .ProseMirror ul, .ProseMirror ol { padding-left: 1.5rem; }
    .ProseMirror hr { border: none; border-top: 1px solid var(--border-color); margin: 2rem 0; }
    .ProseMirror mark { padding: 0 2px; border-radius: 2px; }
  `}</style>
);