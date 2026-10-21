import React from "react";

interface EditorHeaderProps {
  filePath: string;
  isTxt: boolean;
  isRawView: boolean;
  onToggleRawView: () => void;
  onConvertToMd?: () => void;
  onClosePane?: () => void;
}

/**
 * Renders the top bar of the MarkdownEditorPane containing:
 * - The close pane button ('✕')
 * - The active file path (truncated with ellipsis on narrow split panes)
 * - Either the 'Convert to .md' action (for .txt files) or the Raw/Preview toggle (for .md files)
 */
export const EditorHeader: React.FC<EditorHeaderProps> = ({
  filePath,
  isTxt,
  isRawView,
  onToggleRawView,
  onConvertToMd,
  onClosePane,
}) => {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "8px",
        paddingBottom: "8px",
        borderBottom: "1px solid var(--border-color)",
        marginBottom: "6px",
        fontSize: "12px",
        minWidth: 0,
        flexShrink: 0,
      }}
    >
      {/* Left section: Close button and single-line truncated file path */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: 0 }}>
        {onClosePane && (
          <button
            onClick={onClosePane}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--text-color)",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "bold",
              padding: "0 4px",
              flexShrink: 0,
            }}
            title="Close Pane"
          >
            ✕
          </button>
        )}
        <span
          style={{
            fontFamily: "monospace",
            color: "#888",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            flex: 1,
            minWidth: 0,
          }}
          title={filePath}
        >
          {filePath}
        </span>
      </div>

      {/* Right section: Mode toggle or file conversion button */}
      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
        {isTxt && onConvertToMd && (
          <button
            onClick={onConvertToMd}
            style={{
              backgroundColor: "#238636",
              color: "#fff",
              border: "none",
              borderRadius: "3px",
              padding: "3px 8px",
              cursor: "pointer",
              fontSize: "11px",
              fontWeight: 600,
              flexShrink: 0,
            }}
            title="Convert this text file into an editable Markdown note"
          >
            Convert to .md
          </button>
        )}

        {!isTxt && (
          <button
            onClick={onToggleRawView}
            style={{
              backgroundColor: isRawView ? "var(--btn-active)" : "var(--btn-bg)",
              color: isRawView ? "var(--btn-active-text)" : "var(--btn-text)",
              border: "1px solid var(--border-color)",
              borderRadius: "3px",
              padding: "4px 10px",
              cursor: "pointer",
              fontSize: "11px",
              fontWeight: 600,
              flexShrink: 0,
            }}
            title="Toggle Raw Markdown Source View"
          >
            {isRawView ? "👁️ Preview Mode" : "📝 Raw Markdown"}
          </button>
        )}
      </div>
    </div>
  );
};