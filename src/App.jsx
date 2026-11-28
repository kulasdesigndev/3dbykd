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
  readSavedState,
  STORAGE_KEY,
} from "./data/products.js";

function ProductDetails({ product, onClose }) {
  return (
    <Modal className="detail-dialog" labelId="product-details-title" onClose={onClose}>
      <button className="icon-button detail-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
      <div className="detail-layout">
        <div className="detail-visual-wrap">
          {product.modelId ? (
            <ProductModelViewer
              modelId={product.modelId}
              modelName={product.modelName}
              initialViewPosition={product.modelView}
              initialModelRotation={product.modelRotation}
              rotationDirection={product.modelRotationDirection}
              className="detail-model-preview"
            />
          ) : product.thumbnailId ? (
            <ProductThumbnail
              thumbnailId={product.thumbnailId}
              alt={`${product.name} product photo`}
              className="detail-thumbnail"
            />
          ) : (
            <div className={`product-visual visual-${product.visual}`} aria-hidden="true">
              <ProductArtwork visual={product.visual} />
            </div>
          )}
          {product.modelId && <span className="detail-preview-label">INTERACTIVE 3D PREVIEW · DRAG TO ORBIT</span>}
        </div>
        <div className="detail-copy">
          <div className="detail-kicker">
            {product.featured && <span className="detail-pick">✳ STUDIO PICK</span>}
            <span>{product.category} · 3D PRINTED OBJECT</span>
          </div>
          <h2 id="product-details-title">{product.name}</h2>
          {product.description && <p>{product.description}</p>}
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

  useEffect(() => {
    if (initialState.error) notify(initialState.error, true);
    return () => window.clearTimeout(toastTimer.current);
  }, []);

  function notify(message, isError = false) {
    window.clearTimeout(toastTimer.current);
    setToast({ message, isError });
    toastTimer.current = window.setTimeout(
      () => setToast({ message: "", isError: false }),
      3300,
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
    const existing = products.find((item) => item.id === product.id);
    let modelId = product.modelId;
    let thumbnailId = product.thumbnailId;
    if (product.modelFile) {
      modelId = await saveModelFile(product.modelFile);
    } else if (product.removeModel) {
      modelId = undefined;
    }
    try {
      if (product.thumbnailFile) {
        thumbnailId = await saveThumbnailFile(product.thumbnailFile);
      } else if (product.removeThumbnail) {
        thumbnailId = undefined;
      }
    } catch (error) {
      if (product.modelFile) await deleteModelFile(modelId);
      throw error;
    }

    const {
      modelFile,
      removeModel,
      thumbnailFile,
      removeThumbnail,
      ...productData
    } = product;
    const savedProduct = {
      ...productData,
      modelId,
      modelName: product.removeModel
        ? ""
        : product.modelFile?.name || existing?.modelName || "",
      thumbnailId,
      thumbnailName: product.removeThumbnail
        ? ""
        : product.thumbnailFile?.name || existing?.thumbnailName || "",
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
      if (product.thumbnailFile) await deleteThumbnailFile(thumbnailId);
      return false;
    }
    if (existing?.modelId && existing.modelId !== modelId) {
      try {
        await deleteModelFile(existing.modelId);
      } catch (error) {
        notify(`Product saved, but the previous model could not be removed: ${error.message}`, true);
      }
    }
    if (existing?.thumbnailId && existing.thumbnailId !== thumbnailId) {
      try {
        await deleteThumbnailFile(existing.thumbnailId);
      } catch (error) {
        notify(`Product saved, but its previous thumbnail could not be removed: ${error.message}`, true);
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
    if (saved && product.thumbnailId) {
      try {
        await deleteThumbnailFile(product.thumbnailId);
      } catch (error) {
        notify(`Product deleted, but its thumbnail could not be removed: ${error.message}`, true);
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
