import React, { useEffect, useState, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { Markdown } from "tiptap-markdown";
import { NoteDocument, NoteObserver, SaveStatus } from "../models/NoteDocument";

import "@tiptap/core";

declare module "@tiptap/core" {
  interface Storage {
    markdown: {
      getMarkdown: () => string;
    };
  }
}

export interface AppSettings {
  theme: "dark" | "light" | "custom";
  customCss?: string;
  useRadialMenu: boolean;
  showActionClarifier: boolean;
}

interface MarkdownEditorPaneProps {
  note: NoteDocument;
  onConvertToMd?: () => void;
  onClosePane?: () => void;
  settings?: AppSettings;
}

const parseColor = (colorStr: string | undefined | null, defaultHex: string): { hex: string; opacity: number } => {
  if (!colorStr) return { hex: defaultHex, opacity: 100 };
  if (colorStr.startsWith("#")) {
    if (colorStr.length === 9) {
      const hex = colorStr.slice(0, 7);
      const a = Math.round((parseInt(colorStr.slice(7, 9), 16) / 255) * 100);
      return { hex, opacity: a };
    }
    return { hex: colorStr.slice(0, 7), opacity: 100 };
  }
  if (colorStr.startsWith("rgb")) {
    const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (match) {
      const r = parseInt(match[1]).toString(16).padStart(2, '0');
      const g = parseInt(match[2]).toString(16).padStart(2, '0');
      const b = parseInt(match[3]).toString(16).padStart(2, '0');
      const a = match[4] ? Math.round(parseFloat(match[4]) * 100) : 100;
      return { hex: `#${r}${g}${b}`, opacity: a };
    }
  }
  return { hex: defaultHex, opacity: 100 };
};

const defaultSettings: AppSettings = {
  theme: "dark",
  useRadialMenu: false,
  showActionClarifier: true,
};

export const MarkdownEditorPane: React.FC<MarkdownEditorPaneProps> = ({
  note,
  onConvertToMd,
  onClosePane,
  settings = defaultSettings,
}) => {
  const [content, setContent] = useState<string>(note.getContent());
  const [, setStatus] = useState<SaveStatus>(note.getStatus());
  const [activeFormatLabel, setActiveFormatLabel] = useState<string>("Paragraph");
  const [isRawView, setIsRawView] = useState<boolean>(false);
  const [isToolbarExpanded, setIsToolbarExpanded] = useState<boolean>(true);
  const [lineSpacing, setLineSpacing] = useState<string>("1.6");
  const [fontSize, setFontSize] = useState<string>("15px");

  const [activeColor, setActiveColor] = useState<string>("#ffffff");
  const [activeHighlight, setActiveHighlight] = useState<string>("#ffeb3b");
  const [highlightOpacity, setHighlightOpacity] = useState<number>(100);

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; show: boolean }>({ x: 0, y: 0, show: false });
  const [actionClarifier, setActionClarifier] = useState<string | null>(null);

  const colorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clarifierTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const isInternalUpdate = useRef<boolean>(false);

  const filePath = note.getFilePath();
  const isTxt = filePath.toLowerCase().endsWith(".txt");

  const isLight = settings.theme === "light";
  const themeVars = settings.theme === "custom" ? {} : {
    "--bg-color": isLight ? "#ffffff" : "#1e1e1e",
    "--text-color": isLight ? "#24292e" : "#d4d4d4",
    "--toolbar-bg": isLight ? "#f3f3f3" : "#252526",
    "--border-color": isLight ? "#d1d5da" : "#333333",
    "--btn-bg": isLight ? "#e1e4e8" : "#2d2d2d",
    "--btn-hover": isLight ? "#d1d5da" : "#444444",
    "--btn-active": isLight ? "#0366d6" : "#0e639c",
    "--btn-active-text": "#ffffff",
    "--btn-text": isLight ? "#24292e" : "#cccccc",
    "--editor-line-spacing": lineSpacing,
    "--editor-font-size": fontSize 
  } as React.CSSProperties;

  const runAction = (actionName: string, actionFn: () => void) => {
    actionFn();
    if (settings.showActionClarifier) {
      setActionClarifier(actionName);
      if (clarifierTimeoutRef.current) clearTimeout(clarifierTimeoutRef.current);
      clarifierTimeoutRef.current = setTimeout(() => setActionClarifier(null), 1500);
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: { openOnClick: false },
      }),
      Image,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Markdown,
    ],
    content: note.getContent(),
    editorProps: {
      handleDOMEvents: {
        contextmenu: (_view, event) => {
          event.preventDefault();
          setContextMenu({ x: event.clientX, y: event.clientY, show: true });
          return true;
        }
      }
    },
    onUpdate: ({ editor }) => {
      isInternalUpdate.current = true;
      const md = editor.storage.markdown.getMarkdown();
      note.updateContent(md);
      setContent(md);
      setTimeout(() => { isInternalUpdate.current = false; }, 50);
    },
    onSelectionUpdate: ({ editor }) => {
      if (editor.isActive("heading", { level: 1 })) setActiveFormatLabel("Heading 1");
      else if (editor.isActive("heading", { level: 2 })) setActiveFormatLabel("Heading 2");
      else if (editor.isActive("heading", { level: 3 })) setActiveFormatLabel("Heading 3");
      else if (editor.isActive("heading", { level: 4 })) setActiveFormatLabel("Heading 4");
      else if (editor.isActive("heading", { level: 5 })) setActiveFormatLabel("Heading 5");
      else if (editor.isActive("heading", { level: 6 })) setActiveFormatLabel("Heading 6");
      else if (editor.isActive("blockquote")) setActiveFormatLabel("Blockquote");
      else if (editor.isActive("bulletList")) setActiveFormatLabel("Bullet List");
      else if (editor.isActive("orderedList")) setActiveFormatLabel("Numbered List");
      else if (editor.isActive("codeBlock")) setActiveFormatLabel("Code Block");
      else setActiveFormatLabel("Paragraph");

      const parsedColor = parseColor(editor.getAttributes("textStyle").color, isLight ? "#000000" : "#ffffff");
      setActiveColor(parsedColor.hex);

      const parsedHighlight = parseColor(editor.getAttributes("highlight").color, "#ffeb3b");
      setActiveHighlight(parsedHighlight.hex);
      setHighlightOpacity(parsedHighlight.opacity);
    },
  });

  useEffect(() => {
    const handleGlobalClick = () => setContextMenu((prev) => ({ ...prev, show: false }));
    document.addEventListener("click", handleGlobalClick);
    return () => document.removeEventListener("click", handleGlobalClick);
  }, []);

  useEffect(() => {
    if (editor && editor.storage.markdown.getMarkdown() !== note.getContent()) {
      editor.commands.setContent(note.getContent());
    }

    const observer: NoteObserver = {
      onNoteUpdated: (updatedContent: string, updatedStatus: SaveStatus) => {
        setContent(updatedContent);
        setStatus(updatedStatus);
        
        if (!isInternalUpdate.current && editor && editor.storage.markdown.getMarkdown() !== updatedContent) {
          editor.commands.setContent(updatedContent);
        }
      },
    };

    note.addObserver(observer);
    return () => note.removeObserver(observer);
  }, [note, editor]);

  const handleHeadingChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (!editor) return;
    if (val === "p") {
      runAction("Paragraph", () => editor.chain().focus().setParagraph().run());
    } else {
      runAction(`Heading ${val}`, () => editor.chain().focus().toggleHeading({ level: parseInt(val, 10) as any }).run());
    }
  };

  const handleHighlightChange = (hex: string, opacity: number) => {
    setActiveHighlight(hex);
    setHighlightOpacity(opacity);
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    
    highlightTimeoutRef.current = setTimeout(() => {
      if (!editor) return;
      if (opacity === 0) {
        runAction("Cleared Highlight", () => editor.chain().focus().unsetHighlight().run());
      } else {
        const alphaHex = Math.round((opacity / 100) * 255).toString(16).padStart(2, '0');
        const finalColor = opacity === 100 ? hex : `${hex}${alphaHex}`;
        runAction("Highlight Text", () => editor.chain().focus().setHighlight({ color: finalColor }).run());
      }
    }, 250);
  };

  const handleColorChange = (hex: string) => {
    setActiveColor(hex);
    if (colorTimeoutRef.current) clearTimeout(colorTimeoutRef.current);
    colorTimeoutRef.current = setTimeout(() => {
      if (editor) runAction("Text Color", () => editor.chain().focus().setColor(hex).run());
    }, 250);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", width: "100%", minWidth: 0, overflow: "hidden", boxSizing: "border-box", ...themeVars }}>
      
      {/* Action Clarifier Toast Popup */}
      {actionClarifier && (
        <div style={{
          position: "fixed",
          bottom: "30px",
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "var(--btn-active)",
          color: "var(--btn-active-text)",
          padding: "8px 24px",
          borderRadius: "20px",
          zIndex: 10000,
          boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          fontWeight: 600,
          fontSize: "14px",
          pointerEvents: "none",
          animation: "fadeInOut 1.5s ease-in-out forwards"
        }}>
          {actionClarifier}
        </div>
      )}

      {/* Editor Context Menu Overlays */}
      {contextMenu.show && editor && (
        settings.useRadialMenu ? (
          <div style={{ position: "fixed", top: contextMenu.y, left: contextMenu.x, zIndex: 9999 }}>
            <div 
              style={{ position: "absolute", width: "16px", height: "16px", background: "var(--border-color)", borderRadius: "50%", transform: "translate(-50%, -50%)", cursor: "pointer", boxShadow: "0 2px 5px rgba(0,0,0,0.5)" }} 
              onClick={() => setContextMenu({ ...contextMenu, show: false })}
            />
            {[
              { label: "B", title: "Bold", action: () => runAction("Bold", () => editor.chain().focus().toggleBold().run()), active: editor.isActive("bold") },
              { label: "I", title: "Italic", action: () => runAction("Italic", () => editor.chain().focus().toggleItalic().run()), active: editor.isActive("italic") },
              { label: "S", title: "Strikethrough", action: () => runAction("Strikethrough", () => editor.chain().focus().toggleStrike().run()), active: editor.isActive("strike") },
              { label: "T✕", title: "Clear Format", action: () => runAction("Clear Format", () => editor.chain().focus().unsetAllMarks().run()), active: false },
            ].map((item, i) => {
              const angle = (i / 6) * 2 * Math.PI - Math.PI / 2;
              const x = Math.cos(angle) * 55;
              const y = Math.sin(angle) * 55;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); item.action(); }}
                  style={{ ...getRadialBtnStyle(item.active), position: "absolute", transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))` }}
                  title={item.title}
                >
                  <b>{item.label}</b>
                </button>
              );
            })}
            
            <div style={{ ...getRadialBtnStyle(false), position: "absolute", transform: `translate(calc(-50% + ${Math.cos((4/6)*2*Math.PI - Math.PI/2)*55}px), calc(-50% + ${Math.sin((4/6)*2*Math.PI - Math.PI/2)*55}px))` }} title="Text Color" onClick={(e) => e.stopPropagation()}>
              <input type="color" value={activeColor} onChange={(e) => handleColorChange(e.target.value)} style={{ width: "24px", height: "24px", border: "none", cursor: "pointer", background: "none", padding: 0 }} />
            </div>

            <div style={{ ...getRadialBtnStyle(false), position: "absolute", transform: `translate(calc(-50% + ${Math.cos((5/6)*2*Math.PI - Math.PI/2)*55}px), calc(-50% + ${Math.sin((5/6)*2*Math.PI - Math.PI/2)*55}px))` }} title="Highlight Color" onClick={(e) => e.stopPropagation()}>
              <input type="color" value={activeHighlight} onChange={(e) => handleHighlightChange(e.target.value, 100)} style={{ width: "24px", height: "24px", border: "none", cursor: "pointer", background: "none", padding: 0 }} />
            </div>
          </div>
        ) : (
          <div
            style={{
              position: "fixed",
              top: contextMenu.y,
              left: contextMenu.x,
              zIndex: 9999,
              backgroundColor: "var(--toolbar-bg)",
              border: "1px solid var(--border-color)",
              borderRadius: "6px",
              padding: "6px",
              display: "flex",
              gap: "4px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
              alignItems: "center"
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
              <input type="color" value={activeColor} onChange={(e) => handleColorChange(e.target.value)} style={{ width: "18px", height: "18px", border: "none", cursor: "pointer", background: "none", padding: 0 }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "2px", background: "var(--bg-color)", padding: "2px 4px", borderRadius: "3px" }} title="Highlight Color">
              <input type="color" value={activeHighlight} onChange={(e) => handleHighlightChange(e.target.value, 100)} style={{ width: "18px", height: "18px", border: "none", cursor: "pointer", background: "none", padding: 0 }} />
            </div>

            <div style={toolbarDividerStyle} />
            <button type="button" onClick={() => runAction("Clear Format", () => editor.chain().focus().unsetAllMarks().run())} style={getBtnStyle(false)} title="Clear Format">T✕</button>
          </div>
        )
      )}

      {/* Hidden File Input for Image Uploads */}
      <input
        type="file"
        accept=".png, .jpeg, .jpg"
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (file && editor) {
            const reader = new FileReader();
            reader.onload = (event: ProgressEvent<FileReader>) => {
              const target = event.target as FileReader;
              if (target?.result) {
                runAction("Image Added", () => 
                  editor.chain().focus().setImage({ src: target.result as string, alt: file.name }).run()
                );
              }
            };
            reader.readAsDataURL(file);
          }
          e.target.value = ""; 
        }}
      />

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

      {/* Top Header Bar */}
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
              onClick={() => setIsRawView(!isRawView)}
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

      {/* Formatting Toolbar */}
      {!isTxt && !isRawView && editor && (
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
          <button
            onClick={() => setIsToolbarExpanded(!isToolbarExpanded)}
            style={getBtnStyle(false)}
            title={isToolbarExpanded ? "Collapse Toolbar" : "Expand Toolbar"}
          >
            {isToolbarExpanded ? "▲" : "▼"}
          </button>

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

          {isToolbarExpanded && (
            <React.Fragment>
              <div style={toolbarDividerStyle} />

              <select
                onChange={handleHeadingChange}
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

              <select
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value)}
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
                  onChange={(e) => handleColorChange(e.target.value)}
                  style={{ width: "20px", height: "20px", border: "none", cursor: "pointer", background: "none", padding: 0 }}
                  title="Pick Text Color"
                />
                <button
                  type="button"
                  onClick={() => {
                    setActiveColor("#ffffff");
                    runAction("Cleared Color", () => editor.chain().focus().unsetColor().run());
                  }}
                  style={clearBtnStyle}
                  title="Clear Color"
                >
                  ✕
                </button>
              </div>

              {/* Highlight Color Picker & Opacity */}
              <div style={{ display: "flex", alignItems: "center", gap: "2px", background: "var(--btn-bg)", padding: "2px 4px", borderRadius: "3px", border: "1px solid var(--border-color)" }}>
                <span style={{ fontSize: "11px", color: "#888", marginRight: "2px" }}>High:</span>
                <input
                  type="color"
                  value={activeHighlight}
                  onChange={(e) => handleHighlightChange(e.target.value, highlightOpacity)}
                  style={{ width: "20px", height: "20px", border: "none", cursor: "pointer", background: "none", padding: 0 }}
                  title="Pick Highlight Color"
                />
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={highlightOpacity}
                  onChange={(e) => handleHighlightChange(activeHighlight, parseInt(e.target.value))}
                  style={{ width: "50px", height: "16px", cursor: "pointer", margin: "0 2px", padding: 0 }}
                  title={`Opacity: ${highlightOpacity}%`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setActiveHighlight("#ffeb3b");
                    setHighlightOpacity(100);
                    runAction("Cleared Highlight", () => editor.chain().focus().unsetHighlight().run());
                  }}
                  style={clearBtnStyle}
                  title="Clear Highlight"
                >
                  ✕
                </button>
              </div>

              <div style={toolbarDividerStyle} />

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

              <button type="button" onClick={() => runAction("Inline Code", () => editor.chain().focus().toggleCode().run())} style={getBtnStyle(editor.isActive("code"))} title="Inline Code">
                `code`
              </button>
              <button type="button" onClick={() => runAction("Code Block", () => editor.chain().focus().toggleCodeBlock().run())} style={getBtnStyle(editor.isActive("codeBlock"))} title="Code Block">
                &lt;/&gt;
              </button>

              <div style={toolbarDividerStyle} />

              <select
                value=""
                onChange={async (e) => {
                  const val = e.target.value;
                  if (!editor) return;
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
                  if (!editor) return;
                  if (val === "template") {
                    runAction("Image Added", () => editor.commands.setImage({ src: "image.jpg", alt: "alt text" }));
                  } else if (val === "path") {
                    fileInputRef.current?.click();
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

              <button type="button" onClick={() => runAction("Horizontal Rule", () => editor.chain().focus().setHorizontalRule().run())} style={getBtnStyle(false)} title="Horizontal Rule">
                ― HR
              </button>

              <div style={toolbarDividerStyle} />

              <select
                value={lineSpacing}
                onChange={(e) => setLineSpacing(e.target.value)}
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
      )}

      {/* Editor Surface or Raw Markdown Surface */}
      <div
        style={{
          flex: 1,
          border: "1px solid var(--border-color)",
          borderRadius: isTxt || isRawView || !isToolbarExpanded ? "4px" : "0 0 4px 4px",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        {isTxt || isRawView ? (
          <textarea
            value={content}
            onChange={(e) => {
              const val = e.target.value;
              setContent(val);
              note.updateContent(val);
              
              if (editor && !isTxt) {
                isInternalUpdate.current = true;
                editor.commands.setContent(val);
                setTimeout(() => { isInternalUpdate.current = false; }, 50);
              }
            }}
            style={{
              flex: 1,
              backgroundColor: "var(--bg-color)",
              color: "var(--text-color)",
              border: "none",
              padding: "16px 24px",
              fontFamily: "Consolas, monospace",
              fontSize: "14px",
              lineHeight: "1.6",
              resize: "none",
              outline: "none",
            }}
          />
        ) : (
          <EditorContent editor={editor} className="editor-container" />
        )}
      </div>
    </div>
  );
};

const dropdownStyle: React.CSSProperties = {
  backgroundColor: "var(--btn-bg)",
  color: "var(--btn-text)",
  border: "1px solid var(--border-color)",
  borderRadius: "3px",
  padding: "4px 6px",
  cursor: "pointer",
  fontSize: "11px",
  fontWeight: 600,
};

const getBtnStyle = (isActive: boolean): React.CSSProperties => ({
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

const getDisabledBtnStyle = (isDisabled: boolean): React.CSSProperties => ({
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

const getRadialBtnStyle = (isActive: boolean): React.CSSProperties => ({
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
  boxShadow: "0 2px 8px rgba(0,0,0,0.4)"
});

const clearBtnStyle: React.CSSProperties = {
  background: "transparent",
  color: "#888",
  border: "none",
  cursor: "pointer",
  fontSize: "12px",
  padding: "0 2px",
  marginLeft: "2px",
};

const toolbarDividerStyle: React.CSSProperties = {
  width: "1px",
  height: "16px",
  backgroundColor: "var(--border-color)",
  margin: "0 4px",
};