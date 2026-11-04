import React, { useState } from "react";
import { Icon } from "../../components/Icon";

interface DocsModalProps {
  isLight: boolean;
  onClose: () => void;
}

/**
 * [MVC View Subcomponent] DocsModal
 * Displays the "Note Taker Documentation" modal with two main navigation links beneath the title:
 * 1. User Documentation (Current & Future Capabilities, Markdown/HTML syntax, Workspace & Editor features)
 * 2. Developer File Reference (Detailed breakdown of every .tsx and .ts file for groupmates)
 */
export const DocsModal: React.FC<DocsModalProps> = ({ isLight, onClose }) => {
  const [activeSection, setActiveSection] = useState<"user" | "files">("user");
  const iconSuffix = isLight ? "-light" : "-fill";

  const cardBg = isLight ? "#f8f9fa" : "#1e1e1e";
  const borderCol = isLight ? "#d1d5da" : "#3a3d41";
  const codeBg = isLight ? "#eaeef2" : "#2d2d2d";
  const accentColor = isLight ? "#0366d6" : "#4daafc";
  const subTextColor = isLight ? "#586069" : "#999999";

  const codeBadgeStyle: React.CSSProperties = {
    backgroundColor: codeBg,
    padding: "2px 6px",
    borderRadius: "4px",
    fontFamily: "Consolas, monospace",
    fontSize: "12px",
    border: `1px solid ${borderCol}`,
  };

  const sectionCardStyle: React.CSSProperties = {
    backgroundColor: cardBg,
    border: `1px solid ${borderCol}`,
    borderRadius: "6px",
    padding: "14px 18px",
    marginBottom: "16px",
  };

  const tableStyle: React.CSSProperties = {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "13px",
    marginTop: "8px",
  };

  const thTdStyle: React.CSSProperties = {
    border: `1px solid ${borderCol}`,
    padding: "8px 10px",
    textAlign: "left",
    verticalAlign: "top",
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "850px",
          maxWidth: "92vw",
          height: "85vh",
          backgroundColor: isLight ? "#ffffff" : "#252526",
          border: `1px solid ${borderCol}`,
          borderRadius: "8px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          color: isLight ? "#24292e" : "#d4d4d4",
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Title Bar & Navigation Links */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            padding: "14px 20px",
            backgroundColor: isLight ? "#f1f1f1" : "#2d2d2d",
            borderBottom: `1px solid ${borderCol}`,
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: isLight ? "#24292e" : "#ffffff",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Icon name={`book-open${iconSuffix}`} size="18px" /> Note Taker Documentation
            </span>
            <button
              onClick={onClose}
              style={{
                background: "transparent",
                color: subTextColor,
                border: "none",
                cursor: "pointer",
                fontSize: "16px",
                fontWeight: "bold",
                display: "flex",
                alignItems: "center",
              }}
              title="Close Documentation"
            >
              ✕
            </button>
          </div>

          {/* Two Primary Navigation Links Below Title */}
          <div style={{ display: "flex", gap: "16px", alignItems: "center", fontSize: "13px" }}>
            <a
              href="#user-docs"
              onClick={(e) => {
                e.preventDefault();
                setActiveSection("user");
              }}
              style={{
                color: activeSection === "user" ? "#ffffff" : accentColor,
                backgroundColor: activeSection === "user" ? "#0e639c" : "transparent",
                padding: "5px 12px",
                borderRadius: "4px",
                textDecoration: "none",
                fontWeight: 600,
                border: `1px solid ${activeSection === "user" ? "#0e639c" : borderCol}`,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Icon name={`file-md${iconSuffix}`} size="14px" /> 1. User Documentation (Current & Future Capabilities)
            </a>

            <a
              href="#file-architecture"
              onClick={(e) => {
                e.preventDefault();
                setActiveSection("files");
              }}
              style={{
                color: activeSection === "files" ? "#ffffff" : accentColor,
                backgroundColor: activeSection === "files" ? "#0e639c" : "transparent",
                padding: "5px 12px",
                borderRadius: "4px",
                textDecoration: "none",
                fontWeight: 600,
                border: `1px solid ${activeSection === "files" ? "#0e639c" : borderCol}`,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Icon name={`folder-open${iconSuffix}`} size="14px" /> 2. Groupmate Codebase Guide (.tsx & .ts File Reference)
            </a>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div
          style={{
            flex: 1,
            padding: "20px 24px",
            overflowY: "auto",
            lineHeight: "1.6",
            fontSize: "13.5px",
          }}
        >
          {activeSection === "user" ? (
            /* ============================================================================
             * SECTION 1: USER DOCUMENTATION (CURRENT & FUTURE CAPABILITIES)
             * ============================================================================ */
            <div>
              <h2 style={{ color: accentColor, marginTop: 0, marginBottom: "8px" }}>
                User Guide: Current & Future Capabilities
              </h2>
              <p style={{ color: subTextColor, marginTop: 0 }}>
                A fast, local-first Markdown environment built for organizing coursework through workspace directories,
                viewing multimedia side-by-side or inline, and deep-linking directly to reference sources.
              </p>

              {/* 1. Compatible Markdown Syntax */}
              <div style={sectionCardStyle}>
                <h3 style={{ marginTop: 0, color: accentColor }}>1. Compatible Markdown Syntax</h3>
                <p style={{ margin: "4px 0 10px 0" }}>
                  You can type standard Markdown directly in <strong>Preview Mode</strong> (live WYSIWYG rendering) or
                  switch to <strong>Raw Markdown</strong> mode to edit the underlying UTF-8 source text:
                </p>
                <table style={tableStyle}>
                  <thead>
                    <tr style={{ backgroundColor: codeBg }}>
                      <th style={thTdStyle}>Element</th>
                      <th style={thTdStyle}>Markdown Syntax</th>
                      <th style={thTdStyle}>Toolbar / Shortcut</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={thTdStyle}><strong>Headings (H1–H6)</strong></td>
                      <td style={thTdStyle}><span style={codeBadgeStyle}># H1</span> through <span style={codeBadgeStyle}>###### H6</span></td>
                      <td style={thTdStyle}>Heading Dropdown (shows <span style={codeBadgeStyle}>#</span> indicator on focus)</td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Bold / Italic / Strike</strong></td>
                      <td style={thTdStyle}><span style={codeBadgeStyle}>**bold**</span>, <span style={codeBadgeStyle}>*italic*</span>, <span style={codeBadgeStyle}>~~strike~~</span></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", gap: "6px", alignItems: "center" }}>
                          <Icon name={`text-b${iconSuffix}`} size="14px" />, <Icon name={`text-italic${iconSuffix}`} size="14px" />, <Icon name={`text-strikethrough${iconSuffix}`} size="14px" /> buttons or Right-Click Menu
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Blockquote</strong></td>
                      <td style={thTdStyle}><span style={codeBadgeStyle}>&gt; Quoted text</span></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", gap: "4px", alignItems: "center" }}>
                          <Icon name={`quotes${iconSuffix}`} size="14px" /> Quote button
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Lists</strong></td>
                      <td style={thTdStyle}><span style={codeBadgeStyle}>- Bullet item</span> or <span style={codeBadgeStyle}>1. Numbered item</span></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", gap: "4px", alignItems: "center" }}>
                          <Icon name={`list-bullets${iconSuffix}`} size="14px" /> Bullet / <Icon name={`list-numbers${iconSuffix}`} size="14px" /> Num buttons
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Code (Inline & Block)</strong></td>
                      <td style={thTdStyle}><span style={codeBadgeStyle}>`inline code`</span> or fenced <span style={codeBadgeStyle}>```code block```</span></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", gap: "4px", alignItems: "center" }}>
                          <Icon name={`code${iconSuffix}`} size="14px" /> code &amp; Block buttons
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Horizontal Rule</strong></td>
                      <td style={thTdStyle}><span style={codeBadgeStyle}>---</span> or <span style={codeBadgeStyle}>***</span></td>
                      <td style={thTdStyle}>HR button</td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Links &amp; Media</strong></td>
                      <td style={thTdStyle}><span style={codeBadgeStyle}>[Title](./file.mp4)</span> &amp; <span style={codeBadgeStyle}>![Alt](path.png)</span></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", gap: "4px", alignItems: "center" }}>
                          <Icon name={`link${iconSuffix}`} size="14px" /> URL Link, <Icon name={`image-square${iconSuffix}`} size="14px" /> Image dropdown, or Right-Click Tree Node → <em>Reference File</em>
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 2. Compatible HTML in Raw Markdown */}
              <div style={sectionCardStyle}>
                <h3 style={{ marginTop: 0, color: accentColor }}>2. Compatible HTML Code in Raw Markdown</h3>
                <p style={{ margin: "4px 0 10px 0" }}>
                  Because the editor is powered by TipTap/ProseMirror with HTML-aware Markdown serialization, you can
                  write inline HTML tags inside <strong>Raw Markdown</strong> mode and they will render seamlessly in
                  <strong> Preview Mode</strong>:
                </p>
                <ul style={{ margin: 0, paddingLeft: "20px" }}>
                  <li>
                    <strong>Custom Text Color:</strong>{" "}
                    <span style={codeBadgeStyle}>&lt;span style="color: #ff5555"&gt;Colored Text&lt;/span&gt;</span>
                  </li>
                  <li>
                    <strong>Multi-Color &amp; Opacity Highlights:</strong>{" "}
                    <span style={codeBadgeStyle}>&lt;mark data-color="#ffeb3b80" style="background-color: #ffeb3b80"&gt;Highlighted&lt;/mark&gt;</span>
                  </li>
                  <li>
                    <strong>Embedded Videos &amp; Images:</strong>{" "}
                    <span style={codeBadgeStyle}>&lt;video src="..." title="clip.mp4" controls&gt;&lt;/video&gt;</span> and{" "}
                    <span style={codeBadgeStyle}>&lt;img src="image.png" alt="diagram" /&gt;</span>
                  </li>
                  <li>
                    <strong>Hyperlinks:</strong>{" "}
                    <span style={codeBadgeStyle}>&lt;a href="./lecture.mp4"&gt;Lecture Video&lt;/a&gt;</span>
                  </li>
                  <li>
                    <strong>Semantic Formatting Tags:</strong>{" "}
                    <span style={codeBadgeStyle}>&lt;b&gt;</span>, <span style={codeBadgeStyle}>&lt;strong&gt;</span>,{" "}
                    <span style={codeBadgeStyle}>&lt;i&gt;</span>, <span style={codeBadgeStyle}>&lt;em&gt;</span>,{" "}
                    <span style={codeBadgeStyle}>&lt;s&gt;</span>, <span style={codeBadgeStyle}>&lt;code&gt;</span>,{" "}
                    <span style={codeBadgeStyle}>&lt;pre&gt;</span>, <span style={codeBadgeStyle}>&lt;blockquote&gt;</span>,{" "}
                    <span style={codeBadgeStyle}>&lt;hr&gt;</span>, <span style={codeBadgeStyle}>&lt;ul&gt;/&lt;ol&gt;/&lt;li&gt;</span>, and{" "}
                    <span style={codeBadgeStyle}>&lt;h1&gt;–&lt;h6&gt;</span>.
                  </li>
                </ul>
              </div>

              {/* 3. Current & Future Compatible Files & Deep-Linking */}
              <div style={sectionCardStyle}>
                <h3 style={{ marginTop: 0, color: accentColor }}>3. Current &amp; Future Compatible Files &amp; Deep-Link Citations</h3>
                <table style={tableStyle}>
                  <thead>
                    <tr style={{ backgroundColor: codeBg }}>
                      <th style={thTdStyle}>File Format</th>
                      <th style={thTdStyle}>Status</th>
                      <th style={thTdStyle}>Capabilities &amp; Deep-Link Citation Syntax</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={thTdStyle}><strong>Markdown (<span style={codeBadgeStyle}>.md</span>)</strong></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <Icon name={`check-fat${iconSuffix}`} size="14px" /> <strong>Current</strong>
                        </span>
                      </td>
                      <td style={thTdStyle}>
                        Full WYSIWYG &amp; Raw Markdown editing, split-pane viewing, auto-saving, and file referencing.
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Plain Text (<span style={codeBadgeStyle}>.txt</span>)</strong></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <Icon name={`check-fat${iconSuffix}`} size="14px" /> <strong>Current</strong> + <Icon name={`arrow-fat-line-right${iconSuffix}`} size="14px" /> <strong>Future</strong>
                        </span>
                      </td>
                      <td style={thTdStyle}>
                        <strong>Current:</strong> Dedicated plain-text editor view with 1-click <strong>Convert to .md</strong> button.<br />
                        <strong>Future:</strong> Line-numbered reference viewer supporting deep links via{" "}
                        <span style={codeBadgeStyle}>[Line 84](readings/lecture.txt#L84)</span> or <span style={codeBadgeStyle}>#L=84</span>.
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Images (<span style={codeBadgeStyle}>.png, .jpg, .jpeg</span>)</strong></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <Icon name={`check-fat${iconSuffix}`} size="14px" /> <strong>Current</strong> + <Icon name={`arrow-fat-line-right${iconSuffix}`} size="14px" /> <strong>Future</strong>
                        </span>
                      </td>
                      <td style={thTdStyle}>
                        <strong>Current:</strong> In-app viewing via <span style={codeBadgeStyle}>SourceViewerPane</span> with zoom controls (25%–400%) and resolution display, plus inline editor embedding.<br />
                        <strong>Future:</strong> Region selection and coordinate bounding-box highlights via{" "}
                        <span style={codeBadgeStyle}>[Diagram](images/pic.png#xywh=240,18,60,60)</span>.
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Video (<span style={codeBadgeStyle}>.mp4, .mkv, .mov</span>)</strong></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <Icon name={`check-fat${iconSuffix}`} size="14px" /> <strong>Current</strong> + <Icon name={`arrow-fat-line-right${iconSuffix}`} size="14px" /> <strong>Future</strong>
                        </span>
                      </td>
                      <td style={thTdStyle}>
                        <strong>Current:</strong> Built-in video player in <span style={codeBadgeStyle}>SourceViewerPane</span> and optional inline <span style={codeBadgeStyle}>&lt;video&gt;</span> embedding inside the editor.<br />
                        <strong>Future:</strong> Timestamp capture and automatic playback seeking via{" "}
                        <span style={codeBadgeStyle}>[00:12:45](media/lecture.mp4#t=765)</span>.
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>PDF Documents (<span style={codeBadgeStyle}>.pdf</span>)</strong></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <Icon name={`arrow-fat-line-right${iconSuffix}`} size="14px" /> <strong>Future (Iteration 3)</strong>
                        </span>
                      </td>
                      <td style={thTdStyle}>
                        Embedded split-pane PDF reader with 1-click page jumping via{" "}
                        <span style={codeBadgeStyle}>[Page 14](docs/slides.pdf#page=14)</span>.
                      </td>
                    </tr>
                    <tr>
                      <td style={thTdStyle}><strong>Unsupported / Corrupt Files</strong></td>
                      <td style={thTdStyle}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <Icon name={`arrow-fat-line-right${iconSuffix}`} size="14px" /> <strong>Future (Iteration 4)</strong>
                        </span>
                      </td>
                      <td style={thTdStyle}>
                        Defensive MIME header &amp; extension sniffing (<span style={codeBadgeStyle}>FileTypeValidator</span>) that prevents crashes and displays an <em>"Open in System Default Application"</em> fallback card.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 4. Editor & Workspace Features */}
              <div style={sectionCardStyle}>
                <h3 style={{ marginTop: 0, color: accentColor }}>4. Workspace, Protection &amp; Interface Features</h3>
                <ul style={{ margin: 0, paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <li>
                    <strong>Configurable Media Reference Mode (Split Viewer vs. Embed):</strong> In <strong>Settings</strong>, you can set <strong>Media Reference Mode</strong> to either <em>Open Separately (Split Viewer)</em>—which copies a relative Markdown link and opens the video or image in the side-by-side <span style={codeBadgeStyle}>SourceViewerPane</span>—or <em>Embed Inside Editor</em>, which injects an interactive video player or image directly into your active note.
                  </li>
                  <li>
                    <strong>External File Conflict Protection:</strong> While you are writing in the Note Taker, the{" "}
                    <span style={codeBadgeStyle}>NoteDocument</span> model tracks the last known disk state. If an external program
                    modifies the file on disk before auto-save flushes, a <strong>Side-by-Side Diff Conflict Modal</strong>{" "}
                    automatically pops up showing the <em>Disk Version</em> vs. <em>Your Current Editor Changes</em> so you can
                    safely choose to discard or overwrite without losing work.
                  </li>
                  <li>
                    <strong>Auto-Save &amp; Save Status Symbol:</strong> Edits are automatically flushed to disk after
                    inactivity. The sidebar displays a live status indicator in both expanded and collapsed modes:{" "}
                    <span style={{ color: "#4ec9b0", fontWeight: 600 }}>● Green (Saved)</span>,{" "}
                    <span style={{ color: "#dcdcaa", fontWeight: 600 }}>● Yellow (Saving...)</span>, and{" "}
                    <span style={{ color: "#f48771", fontWeight: 600 }}>● Red (Unsaved changes)</span>.
                  </li>
                  <li>
                    <strong>Circular (Radial) vs. Linear Quick Format Menu:</strong> Right-clicking anywhere in the
                    editor opens a quick-formatting menu at your cursor. In <strong>Settings</strong>, you can enable the{" "}
                    <strong>Experimental Circle Right-Click Menu</strong> to arrange Bold, Italic, Strikethrough, Clear Format, Text Color, and Highlight pickers in a 360° radial wheel.
                  </li>
                  <li>
                    <strong>Collapsible Formatting Bar:</strong> Click the collapse/expand button on the far left of the editor toolbar to collapse the formatting
                    controls into a minimal bar (keeping Undo/Redo accessible) when you want distraction-free writing.
                  </li>
                  <li>
                    <strong>Themes &amp; Custom CSS Variables:</strong> Switch between <strong>Dark Theme</strong>,{" "}
                    <strong>Light Theme</strong>, or <strong>Custom CSS Theme</strong> in Settings, which provides a live CSS editor to override <span style={codeBadgeStyle}>--bg-color</span>, <span style={codeBadgeStyle}>--text-color</span>, <span style={codeBadgeStyle}>--toolbar-bg</span>, and <span style={codeBadgeStyle}>--border-color</span>.
                  </li>
                  <li>
                    <strong>Parent Folder &amp; Subfolder Root Zoom:</strong>{" "}
                    Click parent folder in the sidebar to move your workspace root up one directory level, or hover over any subfolder in the tree and click the green button to focus that subfolder as your active workspace root.
                  </li>
                  <li>
                    <strong>Resizable Split-Screen &amp; Dockable Sidebar:</strong> Right-click any file in the tree and choose{" "}
                    <strong>Open in Split View</strong> to view notes or multimedia side-by-side with a draggable divider. You can also dock the sidebar to the left or right or collapse it into a compact 42px icon rail.
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            /* ============================================================================
             * SECTION 2: GROUPMATE CODEBASE GUIDE (.TSX & .TS FILE REFERENCE)
             * ============================================================================ */
            <div>
              <h2 style={{ color: accentColor, marginTop: 0, marginBottom: "8px" }}>
                Groupmate Codebase Guide: .tsx &amp; .ts File Architecture
              </h2>
              <p style={{ color: subTextColor, marginTop: 0 }}>
                This project strictly follows the <strong>Model-View-Controller (MVC)</strong> architecture paired with
                the <strong>Observer Pattern</strong> (auto-save &amp; UI synchronization) and the <strong>Façade Pattern</strong>{" "}
                (unified filesystem access). Use this guide to locate where each feature lives.
              </p>

              {/* Root Entry Files */}
              <div style={sectionCardStyle}>
                <h3 style={{ marginTop: 0, color: accentColor }}>1. Root Application Entry (<span style={codeBadgeStyle}>src/</span>)</h3>
                <ul style={{ margin: 0, paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <li>
                    <span style={codeBadgeStyle}>src/App.tsx</span> — <strong>Root MVC Coordinator &amp; Layout Shell.</strong>{" "}
                    Instantiates <span style={codeBadgeStyle}>WorkspaceDirectory</span> (Model),{" "}
                    <span style={codeBadgeStyle}>WorkspaceController</span>, and{" "}
                    <span style={codeBadgeStyle}>NavigationController</span> (Controllers), manages global settings in{" "}
                    <span style={codeBadgeStyle}>localStorage</span>, handles mouse drag listeners for sidebar and split-pane resizing, and coordinates <span style={codeBadgeStyle}>SidebarPane</span>, split <span style={codeBadgeStyle}>MarkdownEditorPane</span> instances, <span style={codeBadgeStyle}>SourceViewerPane</span>, and modals.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/App.css</span> — <strong>Global Viewport Reset.</strong>{" "}
                    Enforces <span style={codeBadgeStyle}>box-sizing: border-box</span> and removes default browser margins on{" "}
                    <span style={codeBadgeStyle}>html, body, #root</span> so the 100vw × 100vh IDE layout never overflows.
                  </li>
                </ul>
              </div>

              {/* Models Layer */}
              <div style={sectionCardStyle}>
                <h3 style={{ marginTop: 0, color: accentColor }}>2. Model Layer (<span style={codeBadgeStyle}>src/models/</span>)</h3>
                <p style={{ margin: "0 0 8px 0", color: subTextColor }}>
                  Encapsulates application data, state, and business rules completely independent of React UI components.
                </p>
                <ul style={{ margin: 0, paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <li>
                    <span style={codeBadgeStyle}>src/models/WorkspaceDirectory.ts</span> — <strong>Workspace Tree Model.</strong>{" "}
                    Defines the <span style={codeBadgeStyle}>FileNode</span> interface (<span style={codeBadgeStyle}>name</span>,{" "}
                    <span style={codeBadgeStyle}>path</span>, <span style={codeBadgeStyle}>isDirectory</span>,{" "}
                    <span style={codeBadgeStyle}>children</span>) and stores the active workspace root path and scanned directory tree in memory.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/models/NoteDocument.ts</span> — <strong>Active Note Model &amp; Observer Subject.</strong>{" "}
                    Holds a note's file path, active text buffer, and <span style={codeBadgeStyle}>SaveStatus</span> (<span style={codeBadgeStyle}>"saved" | "saving" | "unsaved"</span>). Implements the <strong>Observer Pattern</strong> (<span style={codeBadgeStyle}>addObserver</span>, <span style={codeBadgeStyle}>removeObserver</span>, <span style={codeBadgeStyle}>notifyObservers</span>) to broadcast changes to views, runs the debounced auto-save timer, and checks disk content before writing to detect external file conflicts.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/models/AbstractMediaSource.ts</span> — <strong>Polymorphic Media Class Hierarchy.</strong>{" "}
                    Declares the abstract <span style={codeBadgeStyle}>AbstractMediaSource</span> superclass (<span style={codeBadgeStyle}>load()</span>,{" "}
                    <span style={codeBadgeStyle}>validate()</span>, <span style={codeBadgeStyle}>seekOffset(anchor)</span>, <span style={codeBadgeStyle}>dispose()</span>) and concrete specializations:{" "}
                    <span style={codeBadgeStyle}>TextDocumentSource</span> (<span style={codeBadgeStyle}>.txt, .md</span>),{" "}
                    <span style={codeBadgeStyle}>VideoMediaSource</span> (<span style={codeBadgeStyle}>.mp4, .mkv, .mov</span>), and{" "}
                    <span style={codeBadgeStyle}>ImageMediaSource</span> (<span style={codeBadgeStyle}>.png, .jpg, .jpeg</span>), along with the <span style={codeBadgeStyle}>createMediaSource</span> factory. <em>(Groupmates implementing Iteration 3 deep-linking can fill in <span style={codeBadgeStyle}>seekOffset</span> for <span style={codeBadgeStyle}>#t=</span> and <span style={codeBadgeStyle}>#xywh=</span> and add <span style={codeBadgeStyle}>PdfDocumentSource</span> here).</em>
                  </li>
                </ul>
              </div>

              {/* Controllers & Services Layer */}
              <div style={sectionCardStyle}>
                <h3 style={{ marginTop: 0, color: accentColor }}>
                  3. Controller &amp; Service Façade Layers (<span style={codeBadgeStyle}>src/controllers/</span> &amp; <span style={codeBadgeStyle}>src/services/</span>)
                </h3>
                <ul style={{ margin: 0, paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <li>
                    <span style={codeBadgeStyle}>src/controllers/WorkspaceController.ts</span> — <strong>Workspace MVC Controller.</strong>{" "}
                    Handles workspace folder selection, refreshing the file tree, navigating to the parent directory (<span style={codeBadgeStyle}>openParentFolder</span>), opening text/markdown notes (while flushing unsaved edits first), creating new <span style={codeBadgeStyle}>.md</span> notes, and converting <span style={codeBadgeStyle}>.txt</span> files into <span style={codeBadgeStyle}>.md</span> notes.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/controllers/NavigationController.ts</span> — <strong>Media &amp; Link Navigation MVC Controller.</strong>{" "}
                    Manages the active <span style={codeBadgeStyle}>AbstractMediaSource</span> instance, loads binary media files for viewing in <span style={codeBadgeStyle}>SourceViewerPane</span>, intercepts Markdown link clicks (<span style={codeBadgeStyle}>handleLinkNavigation</span>), resolves relative paths, and cleans up Blob URLs when closed.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/services/WorkspaceManager.ts</span> — <strong>Filesystem Façade Service.</strong>{" "}
                    Wraps Tauri v2's <span style={codeBadgeStyle}>@tauri-apps/plugin-dialog</span> and{" "}
                    <span style={codeBadgeStyle}>@tauri-apps/plugin-fs</span> behind static methods (<span style={codeBadgeStyle}>pickWorkspaceFolder</span>, <span style={codeBadgeStyle}>scanDirectory</span>, <span style={codeBadgeStyle}>readFile</span>, <span style={codeBadgeStyle}>writeFile</span>, <span style={codeBadgeStyle}>readBinaryFileAsUrl</span>, <span style={codeBadgeStyle}>getRelativePath</span>, <span style={codeBadgeStyle}>resolveRelativePath</span>) and normalizes Windows (<span style={codeBadgeStyle}>\</span>) and POSIX (<span style={codeBadgeStyle}>/</span>) paths.
                  </li>
                </ul>
              </div>

              {/* Views Layer */}
              <div style={sectionCardStyle}>
                <h3 style={{ marginTop: 0, color: accentColor }}>
                  4. View Layer &amp; Modular Subcomponents (<span style={codeBadgeStyle}>src/views/</span>)
                </h3>
                <p style={{ margin: "0 0 8px 0", color: subTextColor }}>
                  All large UI views are split into focused, single-responsibility <span style={codeBadgeStyle}>.tsx</span> files:
                </p>
                <ul style={{ margin: 0, paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <li>
                    <span style={codeBadgeStyle}>src/views/SidebarPane.tsx</span> — <strong>Workspace Sidebar View.</strong>{" "}
                    Renders the left/right dockable and collapsible sidebar, workspace action buttons, the scrollable tree container, and the bottom auto-save status bar.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/WorkspaceTreePane.tsx</span> — <strong>Directory Tree List Container.</strong>{" "}
                    Applies tree theme CSS variables and renders the top-level list of <span style={codeBadgeStyle}>FileTreeNode</span> items.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/FileTreeNode.tsx</span> — <strong>Recursive File/Folder Node View.</strong>{" "}
                    Renders an individual folder or file item with format-specific SVG icons (<span style={codeBadgeStyle}>.md, .txt, .pdf, .png/.jpg/.jpeg, .mp4/.mkv/.mov</span>) and its right-click context menu (<em>Open in Split View</em>, <em>Reference File</em>, <em>Rename</em>, <em>Delete</em>).
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/SourceViewerPane.tsx</span> — <strong>Multimedia Split-Screen Viewer.</strong>{" "}
                    Renders <span style={codeBadgeStyle}>VideoMediaSource</span> files in an HTML5 video player (with duration display) and <span style={codeBadgeStyle}>ImageMediaSource</span> files in an interactive zoomable canvas (with natural pixel dimensions).
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/MarkdownEditorPane.tsx</span> — <strong>Editor Orchestrator View.</strong>{" "}
                    Configures the TipTap editor instance (including the custom <span style={codeBadgeStyle}>VideoExtension</span> node and link click interception), subscribes to <span style={codeBadgeStyle}>NoteDocument</span> via{" "}
                    <span style={codeBadgeStyle}>NoteObserver</span>, and coordinates editor subcomponents.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/editor/EditorHeader.tsx</span> — <strong>Editor Top Bar.</strong>{" "}
                    Displays the pane close button, ellipsis-truncated file path, convert button, and view toggles.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/editor/EditorToolbar.tsx</span> — <strong>Collapsible Formatting Toolbar.</strong>{" "}
                    Contains formatting controls, pickers, lists, code blocks, and insertion dropdowns.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/editor/EditorContextMenu.tsx</span> — <strong>Right-Click Formatting Menu.</strong>{" "}
                    Renders either the Radial Menu or the Standard Linear Menu on right-click inside the editor.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/editor/EditorStyles.tsx</span> — <strong>Scoped ProseMirror Styles.</strong>{" "}
                    Holds shared toolbar button style helpers and scoped CSS rules.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/SettingsMenu.tsx</span> — <strong>Settings Modal View.</strong>{" "}
                    Lets users switch themes, toggle the radial menu and toast clarifiers, and configure <strong>Media Reference Mode</strong> (split viewer vs. inline editor embedding).
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/modals/ConflictModal.tsx</span> — <strong>External Disk Conflict Diff Modal.</strong>{" "}
                    Displays side-by-side comparison when a note is modified outside the app.
                  </li>
                  <li>
                    <span style={codeBadgeStyle}>src/views/modals/DocsModal.tsx</span> — <strong>Documentation Modal View.</strong>{" "}
                    Renders this interactive User &amp; Developer documentation dialog.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};