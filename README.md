# Note taking app - Group 3 (Version with emoji icons)

## Deprecated for Universal UI enhancement

## Current Prototype Status (Iteration 1)
Our application is currently in its initial prototype stage. The following core foundational features have been implemented and are fully functional:
* **Workspace Shell**: Users can open local folders to set up their workspace.
* **File Tree Navigation**: A dedicated sidebar with a recursive, collapsible directory tree to browse workspace files.
* **Markdown (.md) Note Editing**: A fully functional Markdown editor supporting rich-text formatting, split-pane views, and automatic background saving.

## Planned Features (Not Yet Implemented)
The following features from our system scope are scheduled for upcoming development iterations and are **not yet supported** in the current build:
* **Video Timestamp Hyperlinking**: The ability to parse and jump to specific timestamps within video files (e.g., `#t=765`).
* **Image Boundary Coordinate Linking**: The ability to parse and highlight specific rectangular coordinate regions within images (e.g., `#xywh=240,18,60,60`).
* **Native File Viewer Support & Deep-Linking**: Built-in split-pane support and deep-link citation integration for the following file formats:
  * **Documents**: `.pdf`, `.txt`
  * **Video/Audio Media**: `.mp4`, `.mkv`
  * **Images**: `.png`, `.jpg`, `.jpeg`
* **UI Refinement**: Replace raw Unicode and emoji interface icons with scalable vector graphics (SVGs) to guarantee consistent cross-platform rendering across Windows, macOS, and Linux distributions.
