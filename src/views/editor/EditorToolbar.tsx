import React from "react";
import { Editor } from "@tiptap/react";
import {
  dropdownStyle,
  getBtnStyle,
  getDisabledBtnStyle,
  clearBtnStyle,
  toolbarDividerStyle,
} from "./EditorStyles";

interface EditorToolbarProps {
  editor: Editor;
  isToolbarExpanded: boolean;
  onToggleExpand: () => void;
  activeFormatLabel: string;
  fontSize: string;
  onFontSizeChange: (size: string) => void;
  lineSpacing: string;
  onLineSpacingChange: (spacing: string) => void;
  activeColor: string;
  onColorChange: (hex: string) => void;
  onResetColor: () => void;
  activeHighlight: string;
  highlightOpacity: number;
  onHighlightChange: (hex: string, opacity: number) => void;
  onResetHighlight: () => void;
  onHeadingChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onTriggerImageUpload: () => void;
  runAction: (actionName: string, actionFn: () => void) => void;
}

/**
 * Renders the collapsible formatting toolbar above the TipTap Markdown editor.
 * Provides controls for history (undo/redo), headings, typography, colors, lists, code, and media links.
 */
export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  editor,
  isToolbarExpanded,
  onToggleExpand,
  activeFormatLabel,
  fontSize,
  onFontSizeChange,
  lineSpacing,
  onLineSpacingChange,
  activeColor,
  onColorChange,
  onResetColor,
  activeHighlight,
  highlightOpacity,
  onHighlightChange,
  onResetHighlight,
  onHeadingChange,
  onTriggerImageUpload,
  runAction,
}) => {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "4px",
        padding: "6px 8px",
        backgroundColor: "var(--toolbar-bg)",
        border: "1px solid var(--border-color)",
        borderRadius: "4px 4px 0 0",
        borderBottom: "none",
        flexWrap: "wrap",
        flexShrink: 0,
      }}
    >
      {/* Collapse/Expand Toolbar Toggle */}
      <button
        onClick={onToggleExpand}
        style={getBtnStyle(false)}
        title={isToolbarExpanded ? "Collapse Toolbar" : "Expand Toolbar"}
      >
        {isToolbarExpanded ? "▲" : "▼"}
      </button>

      {/* Undo / Redo History Controls */}
      <button
        type="button"
        onClick={() => runAction("Undo", () => editor.chain().focus().undo().run())}
        disabled={!editor.can().undo()}
        style={getDisabledBtnStyle(!editor.can().undo())}
        title="Undo (Ctrl+Z)"
      >
        ↩
      </button>
      <button
        type="button"
        onClick={() => runAction("Redo", () => editor.chain().focus().redo().run())}
        disabled={!editor.can().redo()}
        style={getDisabledBtnStyle(!editor.can().redo())}
        title="Redo (Ctrl+Y)"
      >
        ↪
      </button>

      {/* Collapsible Formatting Controls */}
      {isToolbarExpanded && (
        <React.Fragment>
          <div style={toolbarDividerStyle} />

          {/* Block Format / Heading Level Selector */}
          <select
            onChange={onHeadingChange}
            value={
              editor.isActive("heading", { level: 1 }) ? "1" :
              editor.isActive("heading", { level: 2 }) ? "2" :
              editor.isActive("heading", { level: 3 }) ? "3" :
              editor.isActive("heading", { level: 4 }) ? "4" :
              editor.isActive("heading", { level: 5 }) ? "5" :
              editor.isActive("heading", { level: 6 }) ? "6" : "p"
            }
            style={dropdownStyle}
            title="Current Element Format"
          >
            <option value="p">Paragraph</option>
            <option value="1">Heading 1</option>
            <option value="2">Heading 2</option>
            <option value="3">Heading 3</option>
            <option value="4">Heading 4</option>
            <option value="5">Heading 5</option>
            <option value="6">Heading 6</option>
          </select>

          <span style={{ fontSize: "11px", color: "#888", marginLeft: "4px", marginRight: "4px", minWidth: "80px" }}>
            ({activeFormatLabel})
          </span>

          <div style={toolbarDividerStyle} />

          {/* Editor Font Size Selector */}
          <select
            value={fontSize}
            onChange={(e) => onFontSizeChange(e.target.value)}
            style={dropdownStyle}
            title="Editor Font Size"
          >
            <option value="12px">Font: 12</option>
            <option value="14px">Font: 14</option>
            <option value="15px">Font: 15</option>
            <option value="16px">Font: 16</option>
            <option value="18px">Font: 18</option>
            <option value="20px">Font: 20</option>
          </select>

          <div style={toolbarDividerStyle} />

          {/* Text Color Picker */}
          <div style={{ display: "flex", alignItems: "center", gap: "2px", background: "var(--btn-bg)", padding: "2px 4px", borderRadius: "3px", border: "1px solid var(--border-color)" }}>
            <span style={{ fontSize: "11px", color: "#888", marginRight: "2px" }}>Color:</span>
            <input
              type="color"
              value={activeColor}
              onChange={(e) => onColorChange(e.target.value)}
              style={{ width: "20px", height: "20px", border: "none", cursor: "pointer", background: "none", padding: 0 }}
              title="Pick Text Color"
            />
            <button
              type="button"
              onClick={onResetColor}
              style={clearBtnStyle}
              title="Clear Color"
            >
              ✕
            </button>
          </div>

          {/* Highlight Color Picker & Opacity Slider */}
          <div style={{ display: "flex", alignItems: "center", gap: "2px", background: "var(--btn-bg)", padding: "2px 4px", borderRadius: "3px", border: "1px solid var(--border-color)" }}>
            <span style={{ fontSize: "11px", color: "#888", marginRight: "2px" }}>High:</span>
            <input
              type="color"
              value={activeHighlight}
              onChange={(e) => onHighlightChange(e.target.value, highlightOpacity)}
              style={{ width: "20px", height: "20px", border: "none", cursor: "pointer", background: "none", padding: 0 }}
              title="Pick Highlight Color"
            />
            <input
              type="range"
              min="0"
              max="100"
              value={highlightOpacity}
              onChange={(e) => onHighlightChange(activeHighlight, parseInt(e.target.value, 10))}
              style={{ width: "50px", height: "16px", cursor: "pointer", margin: "0 2px", padding: 0 }}
              title={`Opacity: ${highlightOpacity}%`}
            />
            <button
              type="button"
              onClick={onResetHighlight}
              style={clearBtnStyle}
              title="Clear Highlight"
            >
              ✕
            </button>
          </div>

          <div style={toolbarDividerStyle} />

          {/* Inline Typography Marks */}
          <button type="button" onClick={() => runAction("Bold", () => editor.chain().focus().toggleBold().run())} style={getBtnStyle(editor.isActive("bold"))} title="Bold">
            <b>B</b>
          </button>
          <button type="button" onClick={() => runAction("Italic", () => editor.chain().focus().toggleItalic().run())} style={getBtnStyle(editor.isActive("italic"))} title="Italic">
            <i>I</i>
          </button>
          <button type="button" onClick={() => runAction("Strikethrough", () => editor.chain().focus().toggleStrike().run())} style={getBtnStyle(editor.isActive("strike"))} title="Strikethrough">
            <s>S</s>
          </button>
          <button type="button" onClick={() => runAction("Clear Format", () => editor.chain().focus().unsetAllMarks().run())} style={getBtnStyle(false)} title="Clear Format">
            T✕
          </button>

          <div style={toolbarDividerStyle} />

          {/* Blockquote & Lists */}
          <button type="button" onClick={() => runAction("Blockquote", () => editor.chain().focus().toggleBlockquote().run())} style={getBtnStyle(editor.isActive("blockquote"))} title="Blockquote">
            “ Quote
          </button>
          <button type="button" onClick={() => runAction("Bullet List", () => editor.chain().focus().toggleBulletList().run())} style={getBtnStyle(editor.isActive("bulletList"))} title="Bullet List">
            • Bullet
          </button>
          <button type="button" onClick={() => runAction("Numbered List", () => editor.chain().focus().toggleOrderedList().run())} style={getBtnStyle(editor.isActive("orderedList"))} title="Numbered List">
            1. Num
          </button>

          <div style={toolbarDividerStyle} />

          {/* Code Formatting */}
          <button type="button" onClick={() => runAction("Inline Code", () => editor.chain().focus().toggleCode().run())} style={getBtnStyle(editor.isActive("code"))} title="Inline Code">
            `code`
          </button>
          <button type="button" onClick={() => runAction("Code Block", () => editor.chain().focus().toggleCodeBlock().run())} style={getBtnStyle(editor.isActive("codeBlock"))} title="Code Block">
            &lt;/&gt;
          </button>

          <div style={toolbarDividerStyle} />

          {/* Link & Media Insertion */}
          <select
            value=""
            onChange={async (e) => {
              const val = e.target.value;
              if (val === "template") {
                runAction("Link Added", () => editor.commands.insertContent('<a href="https://">link text</a>'));
              } else if (val === "clipboard") {
                try {
                  const text = await navigator.clipboard.readText();
                  if (text) runAction("Link Added", () => editor.chain().focus().extendMarkRange("link").setLink({ href: text }).run());
                } catch (err) {
                  console.error("Clipboard error:", err);
                }
              }
            }}
            style={dropdownStyle}
            title="URL Link"
          >
            <option value="" disabled>🔗 URL Link</option>
            <option value="template">Template</option>
            <option value="clipboard">Link from clipboard</option>
          </select>

          <select
            value=""
            onChange={(e) => {
              const val = e.target.value;
              if (val === "template") {
                runAction("Image Added", () => editor.commands.setImage({ src: "image.jpg", alt: "alt text" }));
              } else if (val === "path") {
                onTriggerImageUpload();
              }
            }}
            style={dropdownStyle}
            title="Insert Image"
          >
            <option value="" disabled>🖼️ Image</option>
            <option value="template">Template</option>
            <option value="path">From Path</option>
          </select>

          <div style={toolbarDividerStyle} />

          {/* Horizontal Rule & Line Spacing */}
          <button type="button" onClick={() => runAction("Horizontal Rule", () => editor.chain().focus().setHorizontalRule().run())} style={getBtnStyle(false)} title="Horizontal Rule">
            ― HR
          </button>

          <div style={toolbarDividerStyle} />

          <select
            value={lineSpacing}
            onChange={(e) => onLineSpacingChange(e.target.value)}
            style={dropdownStyle}
            title="Line Spacing"
          >
            <option value="1.2">Spacing (1.2)</option>
            <option value="1.6">Spacing (1.6)</option>
            <option value="2.0">Spacing (2.0)</option>
            <option value="2.5">Spacing (2.5)</option>
          </select>
        </React.Fragment>
      )}
    </div>
  );
};