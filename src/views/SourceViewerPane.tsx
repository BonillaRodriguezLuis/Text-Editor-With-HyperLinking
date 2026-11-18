// src/views/SourceViewerPane.tsx
import React, { useEffect, useRef, useState } from "react";
import {
  AbstractMediaSource,
  VideoMediaSource,
  ImageMediaSource,
  TextDocumentSource,
  PdfDocumentSource,
  Rectangle,
} from "../models/AbstractMediaSource";
import { AppSettings } from "./MarkdownEditorPane";
import { Icon } from "../components/Icon";

interface SourceViewerPaneProps {
  source: AbstractMediaSource;
  relativePath: string;
  seekVersion?: number;
  onClosePane?: () => void;
  onCopiedCitation?: (markdownLink: string) => void;
  settings: AppSettings;
}

/**
 * [MVC View] SourceViewerPane
 * Renders the split-screen viewer, delegating to specialized components (video player,
 * zoomable image region selector, PDF viewer, and line-numbered text reader) based on the active source.
 */
export const SourceViewerPane: React.FC<SourceViewerPaneProps> = ({
  source,
  relativePath,
  seekVersion = 0,
  onClosePane,
  onCopiedCitation,
  settings,
}) => {
  const isLight = settings.theme === "light";
  const iconSuffix = isLight ? "-light" : "-fill";

  const [zoom, setZoom] = useState<number>(100);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(
    source instanceof PdfDocumentSource ? source.activePage : 1
  );

  // Image #xywh= bounding box drag state
  const [selectedRegion, setSelectedRegion] = useState<Rectangle | null>(
    source instanceof ImageMediaSource ? source.activeRegion : null
  );
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  // Text #L line context menu state
  const [lineMenu, setLineMenu] = useState<{ x: number; y: number; lineNum: number } | null>(null);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(
    source instanceof TextDocumentSource ? source.activeLine : null
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const lineRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const mediaUrl = source.getMediaUrl();
  const isVideo = source instanceof VideoMediaSource;
  const isImage = source instanceof ImageMediaSource;
  const isText = source instanceof TextDocumentSource;
  const isPdf = source instanceof PdfDocumentSource;

  const formatHMS = (totalSeconds: number): string => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = Math.floor(totalSeconds % 60);
    return [
      hrs.toString().padStart(2, "0"),
      mins.toString().padStart(2, "0"),
      secs.toString().padStart(2, "0"),
    ].join(":");
  };

  // Close right-click line menu on global click
  useEffect(() => {
    const closeMenu = () => setLineMenu(null);
    document.addEventListener("click", closeMenu);
    return () => document.removeEventListener("click", closeMenu);
  }, []);

  // Synchronize deep-link seek offsets whenever source or seekVersion updates
  useEffect(() => {
    if (source instanceof VideoMediaSource && source.activeTimestamp !== null && videoRef.current) {
      videoRef.current.currentTime = source.activeTimestamp;
    }
    if (source instanceof ImageMediaSource) {
      setSelectedRegion(source.activeRegion);
    }
    if (source instanceof PdfDocumentSource) {
      setCurrentPage(source.activePage);
    }
    if (source instanceof TextDocumentSource) {
      setHighlightedLine(source.activeLine);
      if (source.activeLine && lineRefs.current[source.activeLine]) {
        lineRefs.current[source.activeLine]?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }
  }, [source, seekVersion]);

  const copyCitation = async (markdownLink: string) => {
    await navigator.clipboard.writeText(markdownLink);
    if (onCopiedCitation) onCopiedCitation(markdownLink);
  };

  // Copy active video timestamp: [00:12:45](media/lecture.mp4#t=765)
  const handleCopyVideoTimestamp = () => {
    if (!videoRef.current) return;
    const secs = Math.floor(videoRef.current.currentTime);
    const formatted = formatHMS(secs);
    copyCitation(`[${formatted}](${relativePath}#t=${secs})`);
  };

  // Copy active image region: [Image](images/picture.png#xywh=240,18,60,60)
  const handleCopyImageRegion = () => {
    if (selectedRegion && selectedRegion.width > 0 && selectedRegion.height > 0) {
      const { x, y, width, height } = selectedRegion;
      copyCitation(`[${source.getTitle()}](${relativePath}#xywh=${x},${y},${width},${height})`);
    } else {
      copyCitation(`[${source.getTitle()}](${relativePath})`);
    }
  };

  // Copy active PDF page: [Page 14](docs/presentation.pdf#page=14)
  const handleCopyPdfPage = () => {
    copyCitation(`[Page ${currentPage}](${relativePath}#page=${currentPage})`);
  };

  // Copy specific text line: [Line 84](readings/lecture_transcript.txt#L84)
  const handleCopyTextLine = (lineNum: number) => {
    setHighlightedLine(lineNum);
    copyCitation(`[Line ${lineNum}](${relativePath}#L${lineNum})`);
    setLineMenu(null);
  };

  // Mouse handlers for drawing #xywh= coordinate bounding boxes on images
  const getNaturalCoords = (e: React.MouseEvent<HTMLImageElement>) => {
    const img = imgRef.current;
    if (!img) return { x: 0, y: 0 };
    const rect = img.getBoundingClientRect();
    const scaleX = (img.naturalWidth || rect.width) / rect.width;
    const scaleY = (img.naturalHeight || rect.height) / rect.height;
    const x = Math.max(0, Math.round((e.clientX - rect.left) * scaleX));
    const y = Math.max(0, Math.round((e.clientY - rect.top) * scaleY));
    return { x, y };
  };

  const handleImageMouseDown = (e: React.MouseEvent<HTMLImageElement>) => {
    e.preventDefault();
    const coords = getNaturalCoords(e);
    setDragStart(coords);
    setSelectedRegion({ x: coords.x, y: coords.y, width: 0, height: 0 });
  };

  const handleImageMouseMove = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!dragStart) return;
    const curr = getNaturalCoords(e);
    const x = Math.min(dragStart.x, curr.x);
    const y = Math.min(dragStart.y, curr.y);
    const width = Math.abs(curr.x - dragStart.x);
    const height = Math.abs(curr.y - dragStart.y);
    setSelectedRegion({ x, y, width, height });
  };

  const handleImageMouseUp = () => {
    if (dragStart) {
      setDragStart(null);
      if (source instanceof ImageMediaSource) {
        source.activeRegion = selectedRegion;
      }
    }
  };

  const actionBtnStyle: React.CSSProperties = {
    background: "#0e639c",
    color: "#ffffff",
    border: "none",
    borderRadius: "3px",
    padding: "4px 10px",
    cursor: "pointer",
    fontSize: "11px",
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    gap: "4px",
  };

  const smallBtnStyle: React.CSSProperties = {
    background: isLight ? "#e1e4e8" : "#333",
    color: "inherit",
    border: "none",
    borderRadius: "3px",
    padding: "2px 8px",
    cursor: "pointer",
    fontSize: "11px",
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        backgroundColor: isLight ? "#ffffff" : "#1e1e1e",
        color: isLight ? "#24292e" : "#d4d4d4",
        border: `1px solid ${isLight ? "#d1d5da" : "#333333"}`,
        borderRadius: "4px",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* Top Header Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "8px 12px",
          backgroundColor: isLight ? "#f3f3f3" : "#252526",
          borderBottom: `1px solid ${isLight ? "#d1d5da" : "#333333"}`,
          fontSize: "12px",
          flexShrink: 0,
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden" }}>
          <Icon
            name={
              isVideo
                ? `file-video${iconSuffix}`
                : isImage
                ? `image-square${iconSuffix}`
                : isPdf
                ? `file-pdf${iconSuffix}`
                : `file-txt${iconSuffix}`
            }
            size="16px"
          />
          <span
            style={{
              fontWeight: 600,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
            title={source.getFilePath()}
          >
            {source.getTitle()}
          </span>
          {isImage && dimensions && (
            <span style={{ color: "#888", fontSize: "11px" }}>
              ({dimensions.width} × {dimensions.height}px)
            </span>
          )}
          {isVideo && duration !== null && (
            <span style={{ color: "#888", fontSize: "11px" }}>
              ({formatHMS(duration)})
            </span>
          )}
          {isText && source instanceof TextDocumentSource && (
            <span style={{ color: "#888", fontSize: "11px" }}>
              ({source.lineCount} lines — right-click any line to copy #L link)
            </span>
          )}
        </div>

        {/* Deep-Link Offset Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {isVideo && (
            <button onClick={handleCopyVideoTimestamp} style={actionBtnStyle} title="Copy current video timestamp link (#t=)">
              <Icon name={`link${iconSuffix}`} size="12px" /> Copy Timestamp (#t=)
            </button>
          )}

          {isImage && (
            <>
              <button onClick={handleCopyImageRegion} style={actionBtnStyle} title="Drag a box on the image and copy #xywh= coordinate link">
                <Icon name={`link${iconSuffix}`} size="12px" />
                {selectedRegion && selectedRegion.width > 0 ? "Copy Region (#xywh=)" : "Copy Image Link"}
              </button>
              {selectedRegion && selectedRegion.width > 0 && (
                <button
                  onClick={() => {
                    setSelectedRegion(null);
                    if (source instanceof ImageMediaSource) source.activeRegion = null;
                  }}
                  style={smallBtnStyle}
                  title="Clear selected bounding box"
                >
                  Clear Box
                </button>
              )}
              <button onClick={() => setZoom((z) => Math.max(25, z - 25))} style={smallBtnStyle}>
                -
              </button>
              <span style={{ fontSize: "11px", minWidth: "38px", textAlign: "center" }}>{zoom}%</span>
              <button onClick={() => setZoom((z) => Math.min(400, z + 25))} style={smallBtnStyle}>
                +
              </button>
              <button onClick={() => setZoom(100)} style={smallBtnStyle}>
                Reset
              </button>
            </>
          )}

          {isPdf && (
            <>
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={smallBtnStyle}
                title="Previous Page"
              >
                ◀
              </button>
              <span style={{ fontSize: "11px" }}>
                Page{" "}
                <input
                  type="number"
                  min={1}
                  value={currentPage}
                  onChange={(e) => setCurrentPage(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  style={{
                    width: "44px",
                    padding: "2px 4px",
                    fontSize: "11px",
                    borderRadius: "3px",
                    border: `1px solid ${isLight ? "#ccc" : "#555"}`,
                    backgroundColor: isLight ? "#fff" : "#2d2d2d",
                    color: "inherit",
                  }}
                />
              </span>
              <button
                onClick={() => setCurrentPage((p) => p + 1)}
                style={smallBtnStyle}
                title="Next Page"
              >
                ▶
              </button>
              <button onClick={handleCopyPdfPage} style={actionBtnStyle} title="Copy deep link to current PDF page (#page=)">
                <Icon name={`link${iconSuffix}`} size="12px" /> Copy Page (#page={currentPage})
              </button>
            </>
          )}

          {onClosePane && (
            <button
              onClick={onClosePane}
              style={{
                background: "transparent",
                color: "inherit",
                border: "none",
                cursor: "pointer",
                padding: "4px",
                display: "flex",
                alignItems: "center",
              }}
              title="Close Viewer Pane"
            >
              <Icon name="minus-fill" size="14px" />
            </button>
          )}
        </div>
      </div>

      {/* Viewer Body */}
      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: isText || isPdf ? "flex-start" : "center",
          alignItems: isText || isPdf ? "stretch" : "center",
          overflow: "auto",
          padding: isText || isPdf ? "0" : "16px",
          backgroundColor: isLight ? "#fafafa" : "#141414",
          position: "relative",
        }}
      >
        {/* 1. LINE-NUMBERED PLAIN TEXT VIEWER (#L) */}
        {isText && source instanceof TextDocumentSource ? (
          <div
            style={{
              width: "100%",
              height: "100%",
              overflowY: "auto",
              fontFamily: "Consolas, monospace",
              fontSize: "13px",
              lineHeight: "1.6",
              backgroundColor: isLight ? "#ffffff" : "#1e1e1e",
              padding: "8px 0",
            }}
          >
            {source.lines.map((lineText, idx) => {
              const lineNum = idx + 1;
              const isHighlighted = highlightedLine === lineNum;
              return (
                <div
                  key={lineNum}
                  ref={(el) => {
                    lineRefs.current[lineNum] = el;
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setLineMenu({ x: e.clientX, y: e.clientY, lineNum });
                  }}
                  onClick={() => setHighlightedLine(lineNum)}
                  style={{
                    display: "flex",
                    padding: "1px 12px",
                    cursor: "context-menu",
                    backgroundColor: isHighlighted
                      ? isLight
                        ? "rgba(255, 235, 59, 0.45)"
                        : "rgba(14, 99, 156, 0.35)"
                      : "transparent",
                    borderLeft: isHighlighted ? "3px solid #0e639c" : "3px solid transparent",
                  }}
                >
                  <span
                    style={{
                      width: "48px",
                      flexShrink: 0,
                      color: isLight ? "#6e7781" : "#6e7681",
                      userSelect: "none",
                      textAlign: "right",
                      paddingRight: "16px",
                    }}
                  >
                    {lineNum}
                  </span>
                  <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", flex: 1 }}>
                    {lineText || " "}
                  </span>
                </div>
              );
            })}

            {lineMenu && (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: "fixed",
                  top: lineMenu.y,
                  left: lineMenu.x,
                  zIndex: 9999,
                  backgroundColor: isLight ? "#f3f3f3" : "#252526",
                  border: `1px solid ${isLight ? "#d1d5da" : "#454545"}`,
                  borderRadius: "6px",
                  padding: "4px 0",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
                }}
              >
                <button
                  onClick={() => handleCopyTextLine(lineMenu.lineNum)}
                  style={{
                    background: "none",
                    border: "none",
                    color: isLight ? "#24292e" : "#d4d4d4",
                    padding: "6px 14px",
                    cursor: "pointer",
                    fontSize: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    width: "100%",
                  }}
                >
                  <Icon name={`link${iconSuffix}`} size="13px" /> Copy reference link (Line {lineMenu.lineNum})
                </button>
              </div>
            )}
          </div>
        ) : !mediaUrl ? (
          <span style={{ color: "#888", fontSize: "13px" }}>Loading media source...</span>
        ) : isVideo && source instanceof VideoMediaSource ? (
          /* 2. NATIVE VIDEO PLAYER (#t=) */
          <video
            ref={videoRef}
            key={mediaUrl}
            src={mediaUrl}
            controls
            style={{
              maxWidth: "100%",
              maxHeight: "100%",
              borderRadius: "4px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
              backgroundColor: "#000",
            }}
            onLoadedMetadata={(e) => {
              const dur = Math.round(e.currentTarget.duration);
              source.durationSeconds = dur;
              setDuration(dur);
              if (source.activeTimestamp !== null) {
                e.currentTarget.currentTime = source.activeTimestamp;
              }
            }}
          >
            Your system webview does not support inline playback for this video container.
          </video>
        ) : isImage && source instanceof ImageMediaSource ? (
          /* 3. IMAGE VIEWER WITH REGION SELECTION & HIGHLIGHT OVERLAY (#xywh=) */
          <div
            style={{
              position: "relative",
              display: "inline-block",
              width: zoom === 100 ? "auto" : `${zoom}%`,
              maxWidth: zoom === 100 ? "100%" : "none",
              maxHeight: zoom === 100 ? "100%" : "none",
              userSelect: "none",
            }}
          >
            <img
              ref={imgRef}
              key={mediaUrl}
              src={mediaUrl}
              alt={source.getTitle()}
              onMouseDown={handleImageMouseDown}
              onMouseMove={handleImageMouseMove}
              onMouseUp={handleImageMouseUp}
              draggable={false}
              style={{
                display: "block",
                width: "100%",
                height: "auto",
                borderRadius: "4px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
                cursor: "crosshair",
              }}
              onLoad={(e) => {
                const w = e.currentTarget.naturalWidth;
                const h = e.currentTarget.naturalHeight;
                source.width = w;
                source.height = h;
                setDimensions({ width: w, height: h });
              }}
            />

            {/* Coordinate Bounding Box Overlay (#xywh=) */}
            {selectedRegion &&
              dimensions &&
              selectedRegion.width > 0 &&
              selectedRegion.height > 0 && (
                <div
                  style={{
                    position: "absolute",
                    left: `${(selectedRegion.x / dimensions.width) * 100}%`,
                    top: `${(selectedRegion.y / dimensions.height) * 100}%`,
                    width: `${(selectedRegion.width / dimensions.width) * 100}%`,
                    height: `${(selectedRegion.height / dimensions.height) * 100}%`,
                    border: "2px solid #ffeb3b",
                    backgroundColor: "rgba(255, 235, 59, 0.25)",
                    boxShadow: "0 0 0 1px rgba(0,0,0,0.6)",
                    pointerEvents: "none",
                    boxSizing: "border-box",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "-20px",
                      left: 0,
                      backgroundColor: "#1e1e1e",
                      color: "#ffeb3b",
                      fontSize: "10px",
                      padding: "1px 5px",
                      borderRadius: "3px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    #xywh={selectedRegion.x},{selectedRegion.y},{selectedRegion.width},{selectedRegion.height}
                  </span>
                </div>
              )}
          </div>
        ) : isPdf ? (
          /* 4. EMBEDDED PDF VIEWER (#page=) */
          <iframe
            key={`${mediaUrl}#page=${currentPage}`}
            src={`${mediaUrl}#page=${currentPage}`}
            title={source.getTitle()}
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              backgroundColor: "#fff",
            }}
          />
        ) : (
          <span style={{ color: "#888" }}>Unsupported media source</span>
        )}
      </div>
    </div>
  );
};