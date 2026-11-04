# Note Taking App - Group 3

## Current Implementation Status (Iteration 2 / Early Iteration 3)
Our application follows the **Model-View-Controller (MVC)**, **Observer**, and **Façade** design patterns. The following features are currently implemented and functional:

* **Workspace Shell & File Tree Navigation**: Users can open any local folder as a workspace, navigate subdirectories, zoom into subfolders as the root, or traverse up to parent directories.
* **Markdown (`.md`) & Plain Text (`.txt`) Editing**: A rich-text and raw-source Markdown editor powered by TipTap, featuring automatic background saving, external disk conflict detection (side-by-side diff modal), custom themes, and a toggleable circular (radial) right-click formatting menu.
* **Built-In Multimedia Viewing (`SourceViewerPane`)**:
  * **Video Playback**: Native in-app viewing for `.mp4`, `.mkv`, and `.mov` video files with duration metadata and playback controls (`VideoMediaSource`).
  * **Image Viewing**: Native in-app viewing for `.png`, `.jpg`, and `.jpeg` images with natural resolution display and interactive zoom controls (`ImageMediaSource`).
* **Configurable Media Referencing (Split Viewer vs. Inline Embed)**:
  * **Open Separately (Split Viewer)**: Right-clicking a media file and selecting *Reference File* copies a relative Markdown link (`[file.mp4](./path/file.mp4)`) and opens the media in the right-hand split `SourceViewerPane`. Clicking media links inside a note also opens them in the split viewer (`NavigationController`).
  * **Embed Inside Editor**: Switching *Media Reference Mode* to *Embed Inside Editor* in Settings embeds `<video>` players and `<img>` tags directly inline within the Markdown editor.
* **Cross-Platform Vector UI & Custom App Icon**: Replaced Unicode/emoji icons with scalable vector graphics (SVGs) resolved from the root bundle and generated custom multi-platform desktop icons via the Tauri CLI.

## Planned Features (Not Yet Implemented)
The following features from our system scope are scheduled for upcoming development milestones and are **not yet supported** in the current build:
* **Video Timestamp Deep-Linking**: Parsing `#t=<seconds>` fragment anchors (e.g., `[00:12:45](media/lecture.mp4#t=765)`) to automatically seek the video player to a specific timestamp.
* **Image Boundary Coordinate Deep-Linking**: Selecting rectangular regions on images and parsing `#xywh=x,y,w,h` anchors (e.g., `[Diagram](images/pic.png#xywh=240,18,60,60)`) to pan, zoom, and highlight regions.
* **Text Line Number Reader & Deep-Linking**: Line-numbered plain-text reference viewer supporting `#L=<number>` jump and highlight citations.
* **Embedded PDF Viewer & Page Deep-Linking**: Built-in `.pdf` document viewer supporting `#page=<number>` navigation (`PdfDocumentSource`).
* **Defensive File Header Validation**: Inspecting MIME magic bytes (`FileTypeValidator`) and rendering `UnsupportedFilePane` for corrupted or unsupported binary files.