import { useEffect, useRef, useState } from "react";
import AdminDashboard from "./components/AdminDashboard.jsx";
import Modal from "./components/Modal.jsx";
import ProductArtwork from "./components/ProductArtwork.jsx";
import ProductModelViewer from "./components/ProductModelViewer.jsx";
import ProductThumbnail from "./components/ProductThumbnail.jsx";
import Storefront from "./components/Storefront.jsx";
import {
  deleteModelFile,
  deleteThumbnailFile,
  saveModelFile,
  saveThumbnailFile,
} from "./data/modelStore.js";
import {
  formatPrice,
  isValidOrientation,
  normalizeOrientation,
  readSavedState,
  STORAGE_KEY,
} from "./data/products.js";

function ProductDetails({ product, onClose }) {
  const [selectedViewIndex, setSelectedViewIndex] = useState(0);
  useEffect(() => {
    setSelectedViewIndex(0);
  }, [product]);
  const description =
    typeof product.description === "string" && product.description.trim()
      ? product.description.trim()
      : product.modelId
        ? `Explore ${product.name} as a 3D model. Part of the ${product.category} collection, it measures ${product.dimensions}.`
        : "";
  const thumbnailIds = product.thumbnailIds?.length
    ? product.thumbnailIds
    : product.thumbnailId
      ? [product.thumbnailId]
      : [];
  const imageOffset = product.modelId ? 1 : 0;
  const selectedImageIndex = selectedViewIndex - imageOffset;
  const hasMultipleViews = thumbnailIds.length > 0 && (product.modelId || thumbnailIds.length > 1);

  return (
    <Modal className="detail-dialog" labelId="product-details-title" onClose={onClose}>
      <button className="icon-button detail-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
      <div className="detail-layout">
        <div className={`detail-gallery${hasMultipleViews ? " has-views" : ""}`}>
          <div className="detail-visual-wrap">
            {product.modelId && selectedViewIndex === 0 ? (
              <ProductModelViewer
                modelId={product.modelId}
                modelName={product.modelName}
                initialOrientation={product.orientation}
                className="detail-model-preview"
              />
            ) : thumbnailIds.length > 0 ? (
              <ProductThumbnail
                thumbnailId={thumbnailIds[Math.max(0, selectedImageIndex)] || thumbnailIds[0]}
                alt={`${product.name} product photo ${Math.max(1, selectedImageIndex + 1)}`}
                className="detail-thumbnail"
              />
            ) : (
              <div className={`product-visual visual-${product.visual}`} aria-hidden="true">
                <ProductArtwork visual={product.visual} />
              </div>
            )}
          </div>
          {hasMultipleViews && (
            <div className="detail-image-strip" aria-label="Product views">
              {product.modelId && (
                <button
                  className={`detail-image-option detail-model-option${selectedViewIndex === 0 ? " active" : ""}`}
                  type="button"
                  aria-label="View 3D model"
                  aria-pressed={selectedViewIndex === 0}
                  onClick={() => setSelectedViewIndex(0)}
                >
                  <span aria-hidden="true">↻</span>
                  <small>3D</small>
                </button>
              )}
              {thumbnailIds.map((thumbnailId, index) => (
                <button
                  className={`detail-image-option${selectedViewIndex === index + imageOffset ? " active" : ""}`}
                  type="button"
                  key={thumbnailId}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={selectedViewIndex === index + imageOffset}
                  onClick={() => setSelectedViewIndex(index + imageOffset)}
                >
                  <ProductThumbnail thumbnailId={thumbnailId} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="detail-copy">
          <div className="detail-kicker">
            {product.featured && <span className="detail-pick">✳ STUDIO PICK</span>}
            <span>{product.category} · 3D PRINTED OBJECT</span>
          </div>
          <h2 id="product-details-title">{product.name}</h2>
          {description && <p>{description}</p>}
          <div className="detail-specs">
            <div><span>DIMENSIONS</span><strong>{product.dimensions}</strong></div>
            <div><span>MADE BY</span><strong>KD studio · small batches</strong></div>
          </div>
          <strong className="detail-price">{formatPrice(product.price)}</strong>
          <button className="button button-dark" type="button" onClick={onClose}>Continue shopping <span aria-hidden="true">↗</span></button>
        </div>
      </div>
    </Modal>
  );
}

function Toast({ message, isError }) {
  return (
    <div className={`toast${message ? " show" : ""}${isError ? " error" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}

export default function App() {
  const [initialState] = useState(readSavedState);
  const [products, setProducts] = useState(initialState.products);
  const [categories, setCategories] = useState(initialState.categories);
  const [isAdmin, setIsAdmin] = useState(false);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [toast, setToast] = useState({ message: "", isError: false });
  const toastTimer = useRef(null);
  const heroProductTimer = useRef(null);
  const heroScrollEndHandler = useRef(null);

  useEffect(() => {
    if (initialState.error) notify(initialState.error, true);
    return () => {
      window.clearTimeout(toastTimer.current);
      window.clearTimeout(heroProductTimer.current);
      if (heroScrollEndHandler.current) {
        document.removeEventListener("scrollend", heroScrollEndHandler.current);
      }
    };
  }, []);

  function notify(message, isError = false) {
    window.clearTimeout(toastTimer.current);
    setToast({ message, isError });
    toastTimer.current = window.setTimeout(
      () => setToast({ message: "", isError: false }),
      3300,
    );
  }

  function viewHeroProduct(product) {
    const collection = document.getElementById("collection");
    if (!collection) {
      setViewingProduct(product);
      return;
    }

    window.clearTimeout(heroProductTimer.current);
    if (heroScrollEndHandler.current) {
      document.removeEventListener("scrollend", heroScrollEndHandler.current);
      heroScrollEndHandler.current = null;
    }
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const distance = Math.abs(collection.getBoundingClientRect().top);
    const openQuickView = () => {
      window.clearTimeout(heroProductTimer.current);
      document.removeEventListener("scrollend", openQuickView);
      if (heroScrollEndHandler.current === openQuickView) {
        heroScrollEndHandler.current = null;
      }
      setViewingProduct(product);
    };

    collection.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });

    if (prefersReducedMotion || distance < 4) {
      openQuickView();
      return;
    }

    heroScrollEndHandler.current = openQuickView;
    document.addEventListener("scrollend", openQuickView, { once: true });
    heroProductTimer.current = window.setTimeout(
      openQuickView,
      Math.min(1600, Math.max(600, distance * 0.5)),
    );
  }

  function commit(nextProducts, nextCategories, successMessage) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ products: nextProducts, categories: nextCategories }),
      );
      setProducts(nextProducts);
      setCategories(nextCategories);
      notify(successMessage);
      return true;
    } catch (error) {
      notify(`Your changes couldn't be saved on this device: ${error.message}`, true);
      return false;
    }
  }

  async function saveProduct(product) {
    if (product.orientation !== undefined && !isValidOrientation(product.orientation)) {
      throw new Error("Orientation must contain four finite quaternion values.");
    }
    const existing = products.find((item) => item.id === product.id);
    let modelId = product.modelId;
    let thumbnailId = product.thumbnailId;
    if (product.modelFile) {
      modelId = await saveModelFile(product.modelFile);
    } else if (product.removeModel) {
      modelId = undefined;
    }
    let thumbnailIds = [];
    let newThumbnailIds = [];
    try {
      if (product.thumbnailFiles?.length) {
        newThumbnailIds = await Promise.all(
          product.thumbnailFiles.map((file) => saveThumbnailFile(file)),
        );
        thumbnailIds = newThumbnailIds;
      } else if (product.thumbnailFile) {
        newThumbnailIds = [await saveThumbnailFile(product.thumbnailFile)];
        thumbnailIds = newThumbnailIds;
      }
      if (!product.removeThumbnail) {
        const retainedIds = Array.isArray(product.thumbnailIds)
          ? product.thumbnailIds
          : product.thumbnailId
            ? [product.thumbnailId]
            : [];
        thumbnailIds = [...retainedIds, ...thumbnailIds];
      } else {
        thumbnailIds = [];
      }
      thumbnailId = thumbnailIds[0];
    } catch (error) {
      if (product.modelFile) await deleteModelFile(modelId);
      throw error;
    }

    const {
      modelFile,
      removeModel,
      thumbnailFile,
      thumbnailFiles,
      removeThumbnail,
      ...productData
    } = product;
    const savedProduct = {
      ...productData,
      modelId,
      orientation: product.removeModel
        ? null
        : product.orientation !== undefined
          ? normalizeOrientation(product.orientation)
          : existing?.orientation ?? null,
      modelName: product.removeModel
        ? ""
        : product.modelFile?.name || existing?.modelName || "",
      thumbnailId,
      thumbnailIds,
      thumbnailName: product.removeThumbnail
        ? ""
        : product.thumbnailFiles?.[0]?.name || product.thumbnailFile?.name || existing?.thumbnailName || "",
      thumbnailNames: product.removeThumbnail
        ? []
        : product.thumbnailNames || existing?.thumbnailNames || [],
    };
    const updatedProducts = [...products];
    const existingIndex = updatedProducts.findIndex((item) => item.id === savedProduct.id);
    if (existingIndex === -1) {
      updatedProducts.push(savedProduct);
    } else {
      updatedProducts[existingIndex] = savedProduct;
    }
    const saved = commit(
      updatedProducts,
      categories,
      existingIndex === -1 ? "Product added to your collection." : "Product updated.",
    );
    if (!saved) {
      if (product.modelFile) await deleteModelFile(modelId);
      for (const newThumbnailId of newThumbnailIds) {
        await deleteThumbnailFile(newThumbnailId);
      }
      return false;
    }
    if (existing?.modelId && existing.modelId !== modelId) {
      try {
        await deleteModelFile(existing.modelId);
      } catch (error) {
        notify(`Product saved, but the previous model could not be removed: ${error.message}`, true);
      }
    }
    const previousThumbnailIds = existing?.thumbnailIds?.length
      ? existing.thumbnailIds
      : existing?.thumbnailId
        ? [existing.thumbnailId]
        : [];
    for (const previousId of previousThumbnailIds) {
      if (!thumbnailIds.includes(previousId)) {
        try {
          await deleteThumbnailFile(previousId);
        } catch (error) {
          notify(`Product saved, but a previous thumbnail could not be removed: ${error.message}`, true);
        }
      }
    }
    return true;
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}" from your collection?`)) return;
    const saved = commit(
      products.filter((item) => item.id !== product.id),
      categories,
      "Product deleted.",
    );
    if (saved && product.modelId) {
      try {
        await deleteModelFile(product.modelId);
      } catch (error) {
        notify(`Product deleted, but its 3D model could not be removed: ${error.message}`, true);
      }
    }
    if (saved) {
      const thumbnailIds = product.thumbnailIds?.length
        ? product.thumbnailIds
        : product.thumbnailId
          ? [product.thumbnailId]
          : [];
      for (const thumbnailId of thumbnailIds) {
        try {
          await deleteThumbnailFile(thumbnailId);
        } catch (error) {
          notify(`Product deleted, but a thumbnail could not be removed: ${error.message}`, true);
        }
      }
    }
  }

  function toggleFeatured(selectedProduct) {
    const nextFeatured = !selectedProduct.featured;
    commit(
      products.map((product) => ({
        ...product,
        featured: product.id === selectedProduct.id ? nextFeatured : product.featured,
      })),
      categories,
      nextFeatured
        ? `${selectedProduct.name} added to the featured carousel.`
        : `${selectedProduct.name} removed from the featured carousel.`,
    );
  }

  function toggleBestSelling(selectedProduct) {
    const nextBestSelling = !selectedProduct.bestSelling;
    commit(
      products.map((product) => ({
        ...product,
        bestSelling: product.id === selectedProduct.id ? nextBestSelling : product.bestSelling,
      })),
      categories,
      nextBestSelling
        ? `${selectedProduct.name} marked as a best seller.`
        : `${selectedProduct.name} removed from best sellers.`,
    );
  }

  function addCategory(category) {
    return commit([...products], [...categories, category], "Category added.");
  }

  function deleteCategory(category) {
    if (
      products.some((product) => product.category === category) ||
      categories.length <= 1
    ) {
      return;
    }
    commit(
      [...products],
      categories.filter((item) => item !== category),
      "Category removed.",
    );
  }

  function returnToStorefront() {
    setIsAdmin(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      {isAdmin ? (
        <AdminDashboard
          products={products}
          categories={categories}
          onSaveProduct={saveProduct}
          onDeleteProduct={deleteProduct}
          onToggleFeatured={toggleFeatured}
          onToggleBestSelling={toggleBestSelling}
          onSaveCategory={addCategory}
          onDeleteCategory={deleteCategory}
          onBack={returnToStorefront}
        />
      ) : (
        <Storefront
          products={products}
          categories={categories}
          onAdmin={() => {
            setIsAdmin(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onView={setViewingProduct}
          onHeroView={viewHeroProduct}
        />
      )}
      {viewingProduct && (
        <ProductDetails
          product={viewingProduct}
          onClose={() => setViewingProduct(null)}
        />
      )}
      <Toast message={toast.message} isError={toast.isError} />
    </>
  );
}
