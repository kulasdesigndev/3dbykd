import { useEffect, useRef, useState } from "react";
import { readModelFile } from "../data/modelStore.js";

const VIEW_PRESETS = [
  ["Front", "front"],
  ["Back", "back"],
  ["Left", "left"],
  ["Right", "right"],
  ["Top", "top"],
  ["Bottom", "bottom"],
  ["Isometric", "isometric"],
];

export default function ProductModelViewer({
  file,
  modelId,
  modelUrl,
  modelName = "",
  className = "",
  editable = false,
  initialOrientation = null,
  onOrientationChange,
  onReady,
  onModelInfo,
  showControls = false,
}) {
  const containerRef = useRef(null);
  const previewRef = useRef(null);
  const previewControllerRef = useRef(null);
  const [status, setStatus] = useState("Loading 3D model…");
  const [error, setError] = useState("");
  const [previewReady, setPreviewReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function updateFullscreenState() {
      setIsFullscreen(document.fullscreenElement === previewRef.current);
    }
    document.addEventListener("fullscreenchange", updateFullscreenState);
    return () => document.removeEventListener("fullscreenchange", updateFullscreenState);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let active = true;
    let disposePreview;
    const abortController = new AbortController();
    previewControllerRef.current = null;
    setPreviewReady(false);
    setError("");
    setStatus("Loading 3D model…");

    async function loadPreview() {
      try {
        let record = null;
        if (file) {
          record = {file, name: file.name || modelName};
        } else if (modelUrl) {
          const response = await fetch(modelUrl, {signal: abortController.signal});
          if (!response.ok) throw new Error("Could not download this 3D model.");
          const blob = await response.blob();
          const name = modelName || modelUrl.split("/").pop() || "model";
          record = {file: new File([blob], name, {type: blob.type}), name};
        } else if (modelId) {
          record = await readModelFile(modelId);
        }
        if (!record?.file) {
          throw new Error("This model file is no longer available. Import it again to preview it.");
        }

        const { mountModelPreview } = await import("../lib/modelViewerEngine.js");
        if (!active) return;
        const dispose = await mountModelPreview(
          container,
          record,
          (message) => {
            if (!active) return;
            setStatus(message);
            setPreviewReady(true);
            onReady?.(true);
          },
          abortController.signal,
          {
            editable,
            initialOrientation,
            onOrientationChange,
            onModelInfo,
          },
        );
        if (!active) {
          dispose();
          return;
        }
        disposePreview = dispose;
        previewControllerRef.current = dispose;
      } catch (loadError) {
        if (active) {
          setError(loadError.message || "Could not load this 3D model.");
          setStatus("");
        }
      }
    }

    loadPreview();
    return () => {
      active = false;
      abortController.abort();
      disposePreview?.();
      previewControllerRef.current = null;
      container.replaceChildren();
    };
  }, [
    file,
    modelId,
    modelName,
    editable,
    initialOrientation,
    onOrientationChange,
    onModelInfo,
    onReady,
  ]);

  async function toggleFullscreen() {
    const preview = previewRef.current;
    if (!preview) return;
    try {
      if (document.fullscreenElement === preview) {
        await document.exitFullscreen();
      } else if (preview.requestFullscreen) {
        await preview.requestFullscreen();
      } else {
        throw new Error("Fullscreen is not supported by this browser.");
      }
    } catch (fullscreenError) {
      setError(fullscreenError.message || "Could not open fullscreen preview.");
    }
  }

  return (
    <>
      <div ref={previewRef} className={`model-preview ${className}${isFullscreen ? " is-fullscreen" : ""}`.trim()}>
        <div
          ref={containerRef}
          className="model-preview-canvas"
          role="img"
          aria-label={`Interactive 3D preview${modelName ? ` of ${modelName}` : ""}`}
        />
        {status && <span className="model-preview-status" role="status">{status}</span>}
        {error && <span className="model-preview-error" role="alert">{error}</span>}
        {showControls && previewReady && (
          <div className="model-preview-controls" aria-label="3D model controls">
            <div className="model-camera-controls" role="group" aria-label="Camera controls">
              <button type="button" aria-label="Zoom out" onClick={() => previewControllerRef.current?.zoomOut?.()}>−</button>
              <button type="button" onClick={() => previewControllerRef.current?.resetView?.()}>Reset view</button>
              <button type="button" aria-label="Zoom in" onClick={() => previewControllerRef.current?.zoomIn?.()}>+</button>
              <button type="button" aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"} onClick={toggleFullscreen}>
                {isFullscreen ? "Exit" : "Fullscreen"}
              </button>
            </div>
          </div>
        )}
      </div>
      {editable && previewReady && (
        <div className="model-orientation-presets" aria-label="Orientation presets">
          {VIEW_PRESETS.map(([label, preset]) => (
            <button
              key={preset}
              className="row-action"
              type="button"
              onClick={() => previewControllerRef.current?.setOrientationPreset?.(preset)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
