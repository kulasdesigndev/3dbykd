import { lazy, Suspense, useEffect, useRef, useState } from "react";
import LoadingScreen from "./components/LoadingScreen.jsx";
import Modal from "./components/Modal.jsx";
import CookieConsentBanner from "./components/CookieConsentBanner.jsx";
import ProductArtwork from "./components/ProductArtwork.jsx";
import ProductModelViewer from "./components/ProductModelViewer.jsx";
import ProductMessageModal from "./components/ProductMessageModal.jsx";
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
import { sanityClient } from "./sanity/client.js";

const AdminDashboard = lazy(() => import("./components/AdminDashboard.jsx"));

function optimizeSanityImageUrl(url) {
  const imageUrl = new URL(url);
  imageUrl.searchParams.set("auto", "format");
  imageUrl.searchParams.set("fit", "max");
  imageUrl.searchParams.set("w", "1200");
  imageUrl.searchParams.set("q", "80");
  return imageUrl.toString();
}

function ProjectDetailsSkeleton({ product, onClose }) {
  return (
    <Modal
      className="detail-dialog project-detail-dialog project-skeleton-dialog"
      labelId="project-loading-title"
      onClose={onClose}
    >
      <button className="icon-button detail-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
      <div className="project-detail-page" role="status" aria-busy="true">
        <h2 id="project-loading-title" className="visually-hidden">Loading {product.name} project</h2>
        <nav className="project-breadcrumbs" aria-hidden="true">
          <span className="project-skeleton-block project-skeleton-breadcrumb" />
          <span className="project-skeleton-block project-skeleton-breadcrumb-short" />
        </nav>
        <header className="project-detail-heading" aria-hidden="true">
          <div className="project-detail-kicker">
            <span className="project-skeleton-block project-skeleton-kicker" />
          </div>
          <div className="project-skeleton-block project-skeleton-title" />
          <div className="project-skeleton-copy">
            <span className="project-skeleton-block" />
            <span className="project-skeleton-block" />
            <span className="project-skeleton-block project-skeleton-copy-short" />
          </div>
        </header>
        <div className="project-detail-main" aria-hidden="true">
          <section className="project-detail-gallery">
            <div className="detail-visual-wrap project-detail-visual project-skeleton-visual">
              <span className="project-skeleton-product" />
            </div>
          </section>
          <aside className="project-detail-information">
            <div className="project-info-heading">
              <span className="project-skeleton-block project-skeleton-info-title" />
            </div>
            <div className="project-skeleton-specs">
              {[0, 1, 2].map((row) => (
                <div className="project-skeleton-spec-row" key={row}>
                  <span className="project-skeleton-block" />
                  <span className="project-skeleton-block" />
                </div>
              ))}
            </div>
            <div className="project-skeleton-actions">
              <span className="project-skeleton-block project-skeleton-price" />
              <span className="project-skeleton-block project-skeleton-button" />
              <span className="project-skeleton-block project-skeleton-button" />
            </div>
          </aside>
        </div>
      </div>
    </Modal>
  );
}

function ProductDetails({ product, onClose, onMessageProduct }) {
  const [selectedViewIndex, setSelectedViewIndex] = useState(0);
  const [modelInfo, setModelInfo] = useState(null);
  useEffect(() => {
    setSelectedViewIndex(0);
    setModelInfo(null);
  }, [product.id]);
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
  const createdYear = product.createdAt && Number.isFinite(Date.parse(product.createdAt))
    ? String(new Date(product.createdAt).getFullYear())
    : "";
  const releaseYear = product.releaseYear || createdYear;
  const previewFormat = product.modelName?.match(/\.([^.]+)$/)?.[1]?.toUpperCase();
  const triangleCount = product.triangleCount || (
    modelInfo?.triangles
    ? new Intl.NumberFormat().format(modelInfo.triangles)
    : ""
  );
  const materialCount = product.materialCount || (
    modelInfo?.materials ? String(modelInfo.materials) : ""
  );
  const technicalSpecs = [
    ["Category", product.category],
    ["Dimensions", product.dimensions],
    ["Release year", releaseYear],
    ["Software", product.software],
    ["Triangles / polygons", triangleCount],
    ["Texture resolution", product.textureResolution],
    ["Materials", materialCount],
    ["File formats", product.fileFormats || previewFormat],
  ].filter(([, value]) => typeof value === "string" && value.trim());
  const projectSections = [
    ["Design inspiration", product.designInspiration],
    ["Creative direction", product.creativeDirection],
    ["Production process", product.productionProcess],
    ["Challenges and solutions", product.challenges],
    ["Personal contribution", product.contribution],
  ].filter(([, value]) => typeof value === "string" && value.trim());

  return (
    <Modal className="detail-dialog project-detail-dialog" labelId="product-details-title" onClose={onClose}>
      <button className="icon-button detail-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
      <div className="project-detail-page">
        <nav className="project-breadcrumbs" aria-label="Breadcrumb">
          <button type="button" onClick={onClose}>3D Gallery</button>
          <span aria-hidden="true">/</span>
          <span>{product.category}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>
        <header className="project-detail-heading">
          <div className="project-detail-kicker">
            {product.featured && <span className="detail-pick">✳ FEATURED PROJECT</span>}
            <span>{product.projectType || "3D printed object"}</span>
            {releaseYear && <span>{releaseYear}</span>}
          </div>
          <h2 id="product-details-title">{product.name}</h2>
          {description && <p>{description}</p>}
        </header>
        <div className="project-detail-main">
          <section className={`detail-gallery project-detail-gallery${hasMultipleViews ? " has-views" : ""}`} aria-label={`${product.name} project preview`}>
            <div className="detail-visual-wrap project-detail-visual">
              {product.modelId && selectedViewIndex === 0 ? (
                <ProductModelViewer
                  modelId={product.modelId}
                  modelUrl={product.modelUrl}
                  modelName={product.modelName}
                  initialOrientation={product.orientation}
                  className="detail-model-preview"
                  showControls
                  onModelInfo={setModelInfo}
                />
              ) : thumbnailIds.length > 0 ? (
                <ProductThumbnail
                  thumbnailId={thumbnailIds[Math.max(0, selectedImageIndex)] || thumbnailIds[0]}
                  thumbnailUrl={product.thumbnailUrls?.[Math.max(0, selectedImageIndex)] || product.thumbnailUrl}
                  alt={`${product.name} product view ${Math.max(1, selectedImageIndex + 1)}`}
                  className="detail-thumbnail"
                />
              ) : (
                <div className={`product-visual visual-${product.visual}`} aria-hidden="true">
                  <ProductArtwork visual={product.visual} />
                </div>
              )}
            </div>
            {hasMultipleViews && (
              <div className="detail-image-strip" aria-label="Project preview images">
                {product.modelId && (
                  <button
                    className={`detail-image-option detail-model-option${selectedViewIndex === 0 ? " active" : ""}`}
                    type="button"
                    aria-label="View interactive 3D model"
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
                    aria-label={`View project image ${index + 1}`}
                    aria-pressed={selectedViewIndex === index + imageOffset}
                    onClick={() => setSelectedViewIndex(index + imageOffset)}
                  >
                    <ProductThumbnail thumbnailId={thumbnailId} alt="" />
                  </button>
                ))}
              </div>
            )}
          </section>
          <aside className="project-detail-information">
            <div className="project-info-heading">
              <span>PROJECT INFORMATION</span>
              {product.bestSelling && <span className="product-badge best-selling">BEST SELLER</span>}
            </div>
            <dl className="project-spec-list">
              {technicalSpecs.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="project-contact-actions">
              <strong className="detail-price">From {formatPrice(product.price)}</strong>
              <button
                className="button button-dark"
                type="button"
                onClick={() => onMessageProduct(product)}
              >
                Message to order <span aria-hidden="true">↗</span>
              </button>
              <button className="button button-outline" type="button" onClick={onClose}>
                Back to gallery <span aria-hidden="true">↖</span>
              </button>
            </div>
          </aside>
        </div>
        {projectSections.length > 0 && (
          <section className="project-story" aria-label="Project process">
            {projectSections.map(([title, copy]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </section>
        )}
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
  const [messagingProduct, setMessagingProduct] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(() => {
    const projectId = new URLSearchParams(window.location.search).get("project");
    return initialState.products.find((product) => product.id === projectId) || null;
  });
  const [toast, setToast] = useState({ message: "", isError: false });
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const toastTimer = useRef(null);
  const heroProductTimer = useRef(null);
  const heroScrollEndHandler = useRef(null);
  const projectSkeletonTimer = useRef(null);
  const [isProjectSkeletonVisible, setIsProjectSkeletonVisible] = useState(false);

  useEffect(() => {
    let active = true;
    const loadingTimeout = window.setTimeout(() => {
      if (active) setIsCatalogLoading(false);
    }, 4500);

    async function loadSanityCatalog() {
      try {
        const documents = await sanityClient.fetch(`
          *[_type == "product"] | order(_createdAt asc) {
            _id,
            name,
            slug,
            category->{title},
            price,
            dimensions,
            description,
            "thumbnailUrls": images[].asset->url,
            "modelUrl": model.asset->url,
            "modelName": model.asset->originalFilename,
            featured,
            bestSelling,
            orientation,
            projectType,
            software,
            releaseYear,
            triangleCount,
            textureResolution,
            materialCount,
            fileFormats,
            designInspiration,
            creativeDirection,
            productionProcess,
            challenges,
            contribution
          }
        `);
        if (!active || !documents.length) return;

        const mapped = documents.map((document) => {
          const thumbnailUrls = (document.thumbnailUrls || [])
            .filter((url) => typeof url === "string")
            .map(optimizeSanityImageUrl);
          return {
            id: document.slug?.current || document._id,
            name: document.name || "",
            category: document.category?.title || "Uncategorized",
            price: Number(document.price) || 0,
            dimensions: document.dimensions || "",
            description: document.description || "",
            visual: "buddy",
            featured: document.featured === true,
            bestSelling: document.bestSelling === true,
            orientation: Array.isArray(document.orientation) && document.orientation.length === 4
              ? normalizeOrientation(document.orientation)
              : null,
            thumbnailId: undefined,
            thumbnailIds: [],
            thumbnailUrls,
            thumbnailUrl: thumbnailUrls[0] || "",
            modelId: document.modelUrl ? `sanity-${document._id}` : undefined,
            modelUrl: document.modelUrl || "",
            modelName: document.modelName || "",
            projectType: document.projectType || "",
            software: document.software || "",
            releaseYear: document.releaseYear || "",
            triangleCount: document.triangleCount || "",
            textureResolution: document.textureResolution || "",
            materialCount: document.materialCount || "",
            fileFormats: document.fileFormats || "",
            designInspiration: document.designInspiration || "",
            creativeDirection: document.creativeDirection || "",
            productionProcess: document.productionProcess || "",
            challenges: document.challenges || "",
            contribution: document.contribution || "",
            createdAt: document._createdAt,
          };
        });

        setProducts(mapped);
        setCategories([...new Set(mapped.map((product) => product.category).filter(Boolean))]);
      } catch (error) {
        if (active) {
          notify(`Sanity catalog could not be loaded: ${error.message}`, true);
        }
      } finally {
        window.clearTimeout(loadingTimeout);
        if (active) setIsCatalogLoading(false);
      }
    }

    loadSanityCatalog();
    return () => {
      active = false;
      window.clearTimeout(loadingTimeout);
    };
  }, []);

  useEffect(() => {
    if (initialState.error) notify(initialState.error, true);
    return () => {
      window.clearTimeout(toastTimer.current);
      window.clearTimeout(heroProductTimer.current);
      window.clearTimeout(projectSkeletonTimer.current);
      if (heroScrollEndHandler.current) {
        document.removeEventListener("scrollend", heroScrollEndHandler.current);
      }
    };
  }, []);

  useEffect(() => {
    function syncProjectFromLocation() {
      const projectId = new URLSearchParams(window.location.search).get("project");
      window.clearTimeout(projectSkeletonTimer.current);
      setIsProjectSkeletonVisible(false);
      setViewingProduct(products.find((product) => product.id === projectId) || null);
    }
    window.addEventListener("popstate", syncProjectFromLocation);
    return () => window.removeEventListener("popstate", syncProjectFromLocation);
  }, [products]);

  function openProduct(product) {
    const url = new URL(window.location.href);
    if (url.searchParams.get("project") !== product.id) {
      url.searchParams.set("project", product.id);
      window.history.pushState(
        { ...(window.history.state || {}), projectOverlayId: product.id },
        "",
        url,
      );
    }
    setViewingProduct(product);
    setIsProjectSkeletonVisible(true);
    window.clearTimeout(projectSkeletonTimer.current);
    projectSkeletonTimer.current = window.setTimeout(() => {
      setIsProjectSkeletonVisible(false);
      projectSkeletonTimer.current = null;
    }, 420);
  }

  function closeProduct() {
    window.clearTimeout(projectSkeletonTimer.current);
    projectSkeletonTimer.current = null;
    if (viewingProduct && window.history.state?.projectOverlayId === viewingProduct.id) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("project");
    window.history.replaceState(window.history.state, "", url);
    setIsProjectSkeletonVisible(false);
    setViewingProduct(null);
  }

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
      openProduct(product);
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
      openProduct(product);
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
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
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
        <Suspense fallback={<LoadingScreen />}>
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
        </Suspense>
      ) : (
        <Storefront
          products={products}
          categories={categories}
          onAdmin={() => {
            setIsAdmin(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onView={openProduct}
          onHeroView={viewHeroProduct}
          onMessageProduct={setMessagingProduct}
        />
      )}
      {!isAdmin && <LoadingScreen visible={isCatalogLoading} />}
      {!isCatalogLoading && <CookieConsentBanner />}
      {viewingProduct && isProjectSkeletonVisible && (
        <ProjectDetailsSkeleton product={viewingProduct} onClose={closeProduct} />
      )}
      {viewingProduct && !isProjectSkeletonVisible && (
        <ProductDetails
          product={viewingProduct}
          onClose={closeProduct}
          onMessageProduct={setMessagingProduct}
        />
      )}
      {messagingProduct && (
        <ProductMessageModal
          product={messagingProduct}
          onClose={() => setMessagingProduct(null)}
        />
      )}
      <Toast message={toast.message} isError={toast.isError} />
    </>
  );
}
