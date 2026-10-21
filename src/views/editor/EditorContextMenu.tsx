import React from "react";
import { Editor } from "@tiptap/react";
import { getBtnStyle, getRadialBtnStyle, toolbarDividerStyle } from "./EditorStyles";

interface EditorContextMenuProps {
  editor: Editor;
  x: number;
  y: number;
  useRadialMenu: boolean;
  activeColor: string;
  activeHighlight: string;
  onColorChange: (hex: string) => void;
  onHighlightChange: (hex: string, opacity: number) => void;
  onClose: () => void;
  runAction: (actionName: string, actionFn: () => void) => void;
}

/**
 * Renders the custom right-click context menu inside the Markdown editor.
 * Supports switching between the standard linear bar and the experimental radial menu.
 */
export const EditorContextMenu: React.FC<EditorContextMenuProps> = ({
  editor,
  x,
  y,
  useRadialMenu,
  activeColor,
  activeHighlight,
  onColorChange,
  onHighlightChange,
  onClose,
  runAction,
}) => {
  if (useRadialMenu) {
    const radialItems = [
      { label: "B", title: "Bold", action: () => runAction("Bold", () => editor.chain().focus().toggleBold().run()), active: editor.isActive("bold") },
      { label: "I", title: "Italic", action: () => runAction("Italic", () => editor.chain().focus().toggleItalic().run()), active: editor.isActive("italic") },
      { label: "S", title: "Strikethrough", action: () => runAction("Strikethrough", () => editor.chain().focus().toggleStrike().run()), active: editor.isActive("strike") },
      { label: "T✕", title: "Clear Format", action: () => runAction("Clear Format", () => editor.chain().focus().unsetAllMarks().run()), active: false },
    ];

    return (
      <div style={{ position: "fixed", top: y, left: x, zIndex: 9999 }}>
        {/* Center Close Dot */}
        <div
          style={{
            position: "absolute",
            width: "16px",
            height: "16px",
            background: "var(--border-color)",
            borderRadius: "50%",
            transform: "translate(-50%, -50%)",
            cursor: "pointer",
            boxShadow: "0 2px 5px rgba(0,0,0,0.5)",
          }}
          onClick={onClose}
        />
        {/* Radial Action Buttons */}
        {radialItems.map((item, i) => {
          const angle = (i / 6) * 2 * Math.PI - Math.PI / 2;
          const offsetX = Math.cos(angle) * 55;
          const offsetY = Math.sin(angle) * 55;
          return (
            <button
              key={item.label}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                item.action();
              }}
              style={{
                ...getRadialBtnStyle(item.active),
                position: "absolute",
                transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`,
              }}
              title={item.title}
            >
              <b>{item.label}</b>
            </button>
          );
        })}

        {/* Radial Text Color Picker */}
        <div
          style={{
            ...getRadialBtnStyle(false),
            position: "absolute",
            transform: `translate(calc(-50% + ${Math.cos((4 / 6) * 2 * Math.PI - Math.PI / 2) * 55}px), calc(-50% + ${Math.sin((4 / 6) * 2 * Math.PI - Math.PI / 2) * 55}px))`,
          }}
          title="Text Color"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="color"
            value={activeColor}
            onChange={(e) => onColorChange(e.target.value)}
            style={{ width: "24px", height: "24px", border: "none", cursor: "pointer", background: "none", padding: 0 }}
          />
        </div>

        {/* Radial Highlight Color Picker */}
        <div
          style={{
            ...getRadialBtnStyle(false),
            position: "absolute",
            transform: `translate(calc(-50% + ${Math.cos((5 / 6) * 2 * Math.PI - Math.PI / 2) * 55}px), calc(-50% + ${Math.sin((5 / 6) * 2 * Math.PI - Math.PI / 2) * 55}px))`,
          }}
          title="Highlight Color"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="color"
            value={activeHighlight}
            onChange={(e) => onHighlightChange(e.target.value, 100)}
            style={{ width: "24px", height: "24px", border: "none", cursor: "pointer", background: "none", padding: 0 }}
          />
        </div>
      </div>
    );
  }

  /* Standard Linear Context Menu */
  return (
    <div
      style={{
        position: "fixed",
        top: y,
        left: x,
        zIndex: 9999,
        backgroundColor: "var(--toolbar-bg)",
        border: "1px solid var(--border-color)",
        borderRadius: "6px",
        padding: "6px",
        display: "flex",
        gap: "4px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
        alignItems: "center",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <button type="button" onClick={() => runAction("Bold", () => editor.chain().focus().toggleBold().run())} style={getBtnStyle(editor.isActive("bold"))} title="Bold"><b>B</b></button>
      <button type="button" onClick={() => runAction("Italic", () => editor.chain().focus().toggleItalic().run())} style={getBtnStyle(editor.isActive("italic"))} title="Italic"><i>I</i></button>
      <button type="button" onClick={() => runAction("Strikethrough", () => editor.chain().focus().toggleStrike().run())} style={getBtnStyle(editor.isActive("strike"))} title="Strikethrough"><s>S</s></button>
      <div style={toolbarDividerStyle} />
      <button type="button" onClick={() => runAction("Inline Code", () => editor.chain().focus().toggleCode().run())} style={getBtnStyle(editor.isActive("code"))} title="Inline Code">`code`</button>
      <div style={toolbarDividerStyle} />

      <div style={{ display: "flex", alignItems: "center", gap: "2px", background: "var(--bg-color)", padding: "2px 4px", borderRadius: "3px" }} title="Text Color">
        <input type="color" value={activeColor} onChange={(e) => onColorChange(e.target.value)} style={{ width: "18px", height: "18px", border: "none", cursor: "pointer", background: "none", padding: 0 }} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "2px", background: "var(--bg-color)", padding: "2px 4px", borderRadius: "3px" }} title="Highlight Color">
        <input type="color" value={activeHighlight} onChange={(e) => onHighlightChange(e.target.value, 100)} style={{ width: "18px", height: "18px", border: "none", cursor: "pointer", background: "none", padding: 0 }} />
      </div>

      <div style={toolbarDividerStyle} />
      <button type="button" onClick={() => runAction("Clear Format", () => editor.chain().focus().unsetAllMarks().run())} style={getBtnStyle(false)} title="Clear Format">T✕</button>
    </div>
  );
};