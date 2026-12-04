import { useEffect, useRef, useState } from "react";
import { readModelFile } from "../data/modelStore.js";
import { fetchModelAsset } from "../lib/modelAssetCache.js";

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
          const response = await fetchModelAsset(modelUrl, abortController.signal);
          if (!response.ok) throw new Error("Could not download this 3D model.");
          const buffer = await response.arrayBuffer();
          const name = modelName || modelUrl.split("/").pop() || "model";
          record = {buffer, name};
        } else if (modelId) {
          record = await readModelFile(modelId);
        }
        if (!record?.file && !record?.buffer) {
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
    modelUrl,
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
          className={`model-loading-animation${previewReady || error ? " is-hidden" : ""}`}
          role={previewReady || error ? undefined : "status"}
          aria-live={previewReady || error ? undefined : "polite"}
          aria-hidden={previewReady || Boolean(error)}
        >
          <div className="model-loading-art" aria-hidden="true">
            <span className="model-loading-orbit" />
            <span className="model-loading-cube">
              <span className="model-loading-face model-loading-face-front">3D</span>
              <span className="model-loading-face model-loading-face-back" />
              <span className="model-loading-face model-loading-face-right" />
              <span className="model-loading-face model-loading-face-left" />
              <span className="model-loading-face model-loading-face-top" />
              <span className="model-loading-face model-loading-face-bottom" />
            </span>
            <span className="model-loading-platform" />
          </div>
          <div className="model-loading-copy">
            <span className="model-loading-brand"><strong>3D</strong> by KD</span>
            <span className="model-loading-message">Preparing your model</span>
            <span className="model-loading-progress" aria-hidden="true"><i /></span>
          </div>
        </div>
        <div
          ref={containerRef}
          className="model-preview-canvas"
          role="img"
          aria-label={`Interactive 3D preview${modelName ? ` of ${modelName}` : ""}`}
        />
        {previewReady && status && <span className="model-preview-status" role="status">{status}</span>}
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
