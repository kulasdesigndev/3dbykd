import { useEffect, useState } from "react";
import { readThumbnailFile } from "../data/modelStore.js";

export default function ProductThumbnail({
  file,
  thumbnailId,
  thumbnailUrl,
  loading = "lazy",
  alt = "",
  className = "",
}) {
  const [source, setSource] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setSource("");
    setError("");

    async function loadThumbnail() {
      try {
        if (thumbnailUrl) {
          if (active) setSource(thumbnailUrl);
          return;
        }
        const image = file || (thumbnailId ? await readThumbnailFile(thumbnailId) : null);
        if (!image) {
          throw new Error("This product thumbnail is no longer available. Upload it again.");
        }
        objectUrl = URL.createObjectURL(image);
        if (active) setSource(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      } catch (loadError) {
        if (active) setError(loadError.message || "Could not load this product thumbnail.");
      }
    }

    loadThumbnail();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file, thumbnailId, thumbnailUrl]);

  if (error) {
    return <span className={`product-thumbnail-error ${className}`.trim()} role="alert">{error}</span>;
  }
  if (!source) return null;
  return (
    <img
      className={`product-thumbnail-image ${className}`.trim()}
      src={source}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => {
        setSource("");
        setError("Could not display this product thumbnail. Upload it again.");
      }}
    />
  );
}
