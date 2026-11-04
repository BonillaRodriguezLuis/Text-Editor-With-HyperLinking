// src/views/SourceViewerPane.tsx
import React, { useState } from "react";
import {
  AbstractMediaSource,
  VideoMediaSource,
  ImageMediaSource,
} from "../models/AbstractMediaSource";
import { AppSettings } from "./MarkdownEditorPane";
import { Icon } from "../components/Icon";

interface SourceViewerPaneProps {
  source: AbstractMediaSource;
  onClosePane?: () => void;
  settings: AppSettings;
}

/**
 * [MVC View] SourceViewerPane
 * Renders the split-screen or standalone multimedia viewer for VideoMediaSource (.mp4, .mkv, .mov)
 * and ImageMediaSource (.png, .jpg, .jpeg).
 */
export const SourceViewerPane: React.FC<SourceViewerPaneProps> = ({
  source,
  onClosePane,
  settings,
}) => {
  const isLight = settings.theme === "light";
  const iconSuffix = isLight ? "-light" : "-fill";

  const [zoom, setZoom] = useState<number>(100);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [duration, setDuration] = useState<number | null>(null);

  const mediaUrl = source.getMediaUrl();
  const isVideo = source instanceof VideoMediaSource;
  const isImage = source instanceof ImageMediaSource;

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remSecs = Math.floor(secs % 60);
    return `${mins}:${remSecs.toString().padStart(2, "0")}`;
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
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden" }}>
          <Icon
            name={isVideo ? `file-video${iconSuffix}` : `image-square${iconSuffix}`}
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
              ({formatTime(duration)})
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {isImage && (
            <>
              <button
                onClick={() => setZoom((z) => Math.max(25, z - 25))}
                style={{
                  background: isLight ? "#e1e4e8" : "#333",
                  color: "inherit",
                  border: "none",
                  borderRadius: "3px",
                  padding: "2px 8px",
                  cursor: "pointer",
                  fontSize: "11px",
                }}
                title="Zoom Out"
              >
                -
              </button>
              <span style={{ fontSize: "11px", minWidth: "40px", textAlign: "center" }}>
                {zoom}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(400, z + 25))}
                style={{
                  background: isLight ? "#e1e4e8" : "#333",
                  color: "inherit",
                  border: "none",
                  borderRadius: "3px",
                  padding: "2px 8px",
                  cursor: "pointer",
                  fontSize: "11px",
                }}
                title="Zoom In"
              >
                +
              </button>
              <button
                onClick={() => setZoom(100)}
                style={{
                  background: isLight ? "#e1e4e8" : "#333",
                  color: "inherit",
                  border: "none",
                  borderRadius: "3px",
                  padding: "2px 8px",
                  cursor: "pointer",
                  fontSize: "11px",
                }}
                title="Reset Zoom"
              >
                Reset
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

      {/* Media Rendering Body */}
      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          overflow: "auto",
          padding: "16px",
          backgroundColor: isLight ? "#fafafa" : "#141414",
        }}
      >
        {!mediaUrl ? (
          <span style={{ color: "#888", fontSize: "13px" }}>Loading media source...</span>
        ) : isVideo ? (
          <video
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
            }}
          >
            Your system webview does not support inline playback for this video container.
          </video>
        ) : isImage ? (
          <img
            key={mediaUrl}
            src={mediaUrl}
            alt={source.getTitle()}
            style={{
              width: zoom === 100 ? "auto" : `${zoom}%`,
              maxWidth: zoom === 100 ? "100%" : "none",
              maxHeight: zoom === 100 ? "100%" : "none",
              objectFit: "contain",
              borderRadius: "4px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
              transition: "width 0.1s ease",
            }}
            onLoad={(e) => {
              const w = e.currentTarget.naturalWidth;
              const h = e.currentTarget.naturalHeight;
              source.width = w;
              source.height = h;
              setDimensions({ width: w, height: h });
            }}
          />
        ) : (
          <span style={{ color: "#888" }}>Unsupported media source</span>
        )}
      </div>
    </div>
  );
};