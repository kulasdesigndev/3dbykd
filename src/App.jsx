import { lazy, Suspense, useEffect, useRef, useState } from "react";
import LoadingScreen from "./components/LoadingScreen.jsx";
import Modal from "./components/Modal.jsx";
import CookieConsentBanner from "./components/CookieConsentBanner.jsx";
import ProductArtwork from "./components/ProductArtwork.jsx";
import ProductModelViewer from "./components/ProductModelViewer.jsx";
import ProductMessageModal from "./components/ProductMessageModal.jsx";
import ProductThumbnail from "./components/ProductThumbnail.jsx";
import Storefront from "./components/Storefront.jsx";
import { readModelFile, readThumbnailFile } from "./data/modelStore.js";
import {
  formatStartingPrice,
  hasExactPrice,
  isValidOrientation,
  normalizeOrientation,
  readSavedState,
} from "./data/products.js";
import { sanityAdminClient, sanityClient } from "./sanity/client.js";

const AdminDashboard = lazy(() => import("./components/AdminDashboard.jsx"));

function optimizeSanityImageUrl(url) {
  const imageUrl = new URL(url);
  imageUrl.searchParams.set("auto", "format");
  imageUrl.searchParams.set("fit", "max");
  imageUrl.searchParams.set("w", "1200");
  imageUrl.searchParams.set("q", "80");
  return imageUrl.toString();
}

async function fetchSanityCatalog(client = sanityClient) {
  const [documents, categoryDocuments] = await Promise.all([
    client.fetch(`
      *[_type == "product"] | order(_createdAt asc) {
        _id,
        _createdAt,
        name,
        slug,
        category->{title},
        price,
        dimensions,
        description,
        "thumbnailAssets": images[].asset->{_id, url, originalFilename},
        "modelAsset": model.asset->{_id, url, originalFilename},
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
    `),
    client.fetch('*[_type == "category"] | order(title asc) {_id, title}'),
  ]);

  const products = documents.map((document) => {
    const thumbnailAssets = (document.thumbnailAssets || [])
      .filter((asset) => asset && typeof asset._id === "string" && typeof asset.url === "string")
      .map((asset) => ({
        ...asset,
        url: optimizeSanityImageUrl(asset.url),
      }));
    const thumbnailIds = thumbnailAssets.map((asset) => asset._id);
    const modelAsset = document.modelAsset?._id ? document.modelAsset : null;
    return {
      id: document.slug?.current || document._id,
      sanityId: document._id,
      sanitySlug: document.slug?.current || "",
      name: document.name || "",
      category: document.category?.title || "Uncategorized",
      price: Number.isFinite(document.price) ? document.price : null,
      dimensions: document.dimensions || "",
      description: document.description || "",
      visual: "buddy",
      featured: document.featured === true,
      bestSelling: document.bestSelling === true,
      orientation: Array.isArray(document.orientation) && document.orientation.length === 4
        ? normalizeOrientation(document.orientation)
        : null,
      modelId: modelAsset ? `sanity-${document._id}` : undefined,
      modelAssetId: modelAsset?._id,
      modelUrl: modelAsset?.url || "",
      modelName: modelAsset?.originalFilename || "",
      thumbnailId: thumbnailIds[0],
      thumbnailIds,
      thumbnailAssets,
      thumbnailNames: thumbnailAssets.map((asset) => asset.originalFilename || ""),
      thumbnailUrls: thumbnailAssets.map((asset) => asset.url),
      thumbnailUrl: thumbnailAssets[0]?.url || "",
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

  return {
    products,
    categories: categoryDocuments
      .map((category) => category.title)
      .filter((title) => typeof title === "string" && title.trim()),
  };
}

function getSanityAdminError(error) {
  const statusCode = error?.statusCode || error?.response?.statusCode;
  if (statusCode === 401) {
    return new Error("Sign in to your Sanity account in this browser, then try again.");
  }
  if (statusCode === 403) {
    return new Error("Your Sanity account does not have permission to edit this project.");
  }
  return new Error(error?.message || "The change could not be saved to Sanity.");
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
                    <ProductThumbnail
                      thumbnailId={thumbnailId}
                      thumbnailUrl={product.thumbnailUrls?.[index]}
                      alt=""
                    />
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
              <strong className="detail-price">{formatStartingPrice(product.price)}</strong>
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
        const catalog = await fetchSanityCatalog();
        if (!active || (!catalog.products.length && !catalog.categories.length)) return;
        setProducts(catalog.products);
        setCategories(
          catalog.categories.length
            ? catalog.categories
            : [...new Set(catalog.products.map((product) => product.category).filter(Boolean))],
        );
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

  async function refreshSanityCatalog() {
    const catalog = await fetchSanityCatalog(sanityAdminClient);
    setProducts(catalog.products);
    setCategories(
      catalog.categories.length
        ? catalog.categories
        : [...new Set(catalog.products.map((product) => product.category).filter(Boolean))],
    );
  }

  async function refreshAfterSanityWrite(successMessage) {
    try {
      await refreshSanityCatalog();
      notify(successMessage);
    } catch (error) {
      notify(
        `${successMessage} The admin view could not refresh: ${getSanityAdminError(error).message}`,
        true,
      );
    }
  }

  async function uploadSanityAsset(type, file, filename = file.name) {
    const asset = await sanityAdminClient.assets.upload(type, file, { filename });
    return asset;
  }

  async function saveProduct(product) {
    if (product.orientation !== undefined && !isValidOrientation(product.orientation)) {
      throw new Error("Orientation must contain four finite quaternion values.");
    }

    const existing = products.find((item) =>
      product.sanityId
        ? item.sanityId === product.sanityId
        : item.id === product.id,
    );
    const documentId = product.sanityId || existing?.sanityId;

    try {
      const categoryId = await sanityAdminClient.fetch(
        '*[_type == "category" && title == $title][0]._id',
        { title: product.category },
      );
      if (!categoryId) throw new Error(`The Sanity category "${product.category}" was not found.`);

      const imageAssets = [];
      if (!product.removeThumbnail) {
        const selectedThumbnailIds = product.thumbnailIds?.length
          ? product.thumbnailIds
          : product.thumbnailId
            ? [product.thumbnailId]
            : [];
        for (const [index, thumbnailId] of selectedThumbnailIds.entries()) {
          let asset = existing?.thumbnailAssets?.find((item) => item._id === thumbnailId);
          if (!asset && thumbnailId.startsWith("image-")) {
            asset = await sanityAdminClient.fetch(
              '*[_id == $id && _type == "sanity.imageAsset"][0]{_id, url, originalFilename}',
              { id: thumbnailId },
            );
          }
          if (!asset) {
            const file = await readThumbnailFile(thumbnailId);
            if (!file) {
              throw new Error(`Product image ${index + 1} is no longer available. Upload it again.`);
            }
            asset = await uploadSanityAsset(
              "image",
              file,
              file.name || existing?.thumbnailNames?.[index] || "product-image",
            );
          }
          imageAssets.push(asset);
        }

        const newThumbnailFiles = product.thumbnailFiles?.length
          ? product.thumbnailFiles
          : product.thumbnailFile
            ? [product.thumbnailFile]
            : [];
        for (const file of newThumbnailFiles) {
          imageAssets.push(await uploadSanityAsset("image", file));
        }
      }

      let modelAssetId = product.removeModel
        ? undefined
        : product.modelAssetId || existing?.modelAssetId;
      if (!product.removeModel && product.modelFile) {
        const modelAsset = await uploadSanityAsset("file", product.modelFile);
        modelAssetId = modelAsset._id;
      } else if (
        !product.removeModel &&
        !modelAssetId &&
        product.modelId &&
        !product.modelId.startsWith("sanity-")
      ) {
        const storedModel = await readModelFile(product.modelId);
        if (!storedModel?.file) {
          throw new Error("The saved 3D model is no longer available. Upload it again.");
        }
        const modelAsset = await uploadSanityAsset(
          "file",
          storedModel.file,
          storedModel.name || "product-model.stl",
        );
        modelAssetId = modelAsset._id;
      }

      const slugBase = product.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "product";
      const slug = existing?.sanitySlug || product.sanitySlug ||
        `${slugBase}-${String(product.id).slice(-6)}`;
      const fields = {
        name: product.name,
        slug: { _type: "slug", current: slug },
        category: { _type: "reference", _ref: categoryId },
        dimensions: product.dimensions,
        description: product.description || "",
        images: imageAssets.map((asset, index) => ({
          _key: window.crypto?.randomUUID?.() || `image-${Date.now()}-${index}`,
          _type: "image",
          asset: { _type: "reference", _ref: asset._id },
        })),
        featured: product.featured === true,
        bestSelling: product.bestSelling === true,
        projectType: product.projectType || "",
        software: product.software || "",
        releaseYear: product.releaseYear || "",
        triangleCount: product.triangleCount || "",
        textureResolution: product.textureResolution || "",
        materialCount: product.materialCount || "",
        fileFormats: product.fileFormats || "",
        designInspiration: product.designInspiration || "",
        creativeDirection: product.creativeDirection || "",
        productionProcess: product.productionProcess || "",
        challenges: product.challenges || "",
        contribution: product.contribution || "",
      };
      if (hasExactPrice(product.price)) {
        fields.price = Number(product.price);
      }
      if (modelAssetId) {
        fields.model = {
          _type: "file",
          asset: { _type: "reference", _ref: modelAssetId },
        };
      }

      const orientation = product.removeModel
        ? null
        : product.orientation !== undefined
          ? normalizeOrientation(product.orientation)
          : existing?.orientation ?? null;
      if (orientation) fields.orientation = orientation;

      if (documentId) {
        let mutation = sanityAdminClient.patch(documentId).set(fields);
        const fieldsToUnset = [
          ...(!hasExactPrice(product.price) ? ["price"] : []),
          ...(!modelAssetId ? ["model"] : []),
          ...(!orientation ? ["orientation"] : []),
        ];
        if (fieldsToUnset.length > 0) {
          mutation = mutation.unset(fieldsToUnset);
        }
        await mutation.commit();
      } else {
        await sanityAdminClient.create({
          _type: "product",
          ...fields,
        });
      }

      await refreshAfterSanityWrite(
        documentId ? "Product updated in Sanity." : "Product added to Sanity.",
      );
      return true;
    } catch (error) {
      throw getSanityAdminError(error);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}" from your collection?`)) return;
    try {
      if (!product.sanityId) throw new Error("This product is not connected to a Sanity document.");
      await sanityAdminClient.delete(product.sanityId);
      setProducts((current) => current.filter((item) => item.sanityId !== product.sanityId));
      await refreshAfterSanityWrite("Product deleted from Sanity.");
    } catch (error) {
      notify(getSanityAdminError(error).message, true);
    }
  }

  async function updateProductFlag(product, field, value, successMessage) {
    try {
      if (!product.sanityId) throw new Error("This product is not connected to a Sanity document.");
      await sanityAdminClient.patch(product.sanityId).set({ [field]: value }).commit();
      setProducts((current) =>
        current.map((item) =>
          item.sanityId === product.sanityId ? { ...item, [field]: value } : item,
        ),
      );
      await refreshAfterSanityWrite(successMessage);
    } catch (error) {
      notify(getSanityAdminError(error).message, true);
    }
  }

  function toggleFeatured(product) {
    const featured = !product.featured;
    return updateProductFlag(
      product,
      "featured",
      featured,
      featured
        ? `${product.name} added to the featured carousel.`
        : `${product.name} removed from the featured carousel.`,
    );
  }

  function toggleBestSelling(product) {
    const bestSelling = !product.bestSelling;
    return updateProductFlag(
      product,
      "bestSelling",
      bestSelling,
      bestSelling
        ? `${product.name} marked as a best seller.`
        : `${product.name} removed from best sellers.`,
    );
  }

  async function addCategory(category) {
    try {
      const existingTitles = await sanityAdminClient.fetch(
        '*[_type == "category"].title',
      );
      if (existingTitles.some(
        (title) => title.toLocaleLowerCase() === category.toLocaleLowerCase(),
      )) return false;
      await sanityAdminClient.create({ _type: "category", title: category });
      setCategories((current) => [...current, category]);
      await refreshAfterSanityWrite("Category added to Sanity.");
      return true;
    } catch (error) {
      throw getSanityAdminError(error);
    }
  }

  async function deleteCategory(category) {
    if (
      products.some((product) => product.category === category) ||
      categories.length <= 1
    ) {
      return;
    }
    try {
      const categoryId = await sanityAdminClient.fetch(
        '*[_type == "category" && title == $title][0]._id',
        { title: category },
      );
      if (!categoryId) throw new Error(`The Sanity category "${category}" was not found.`);
      await sanityAdminClient.delete(categoryId);
      setCategories((current) => current.filter((item) => item !== category));
      await refreshAfterSanityWrite("Category removed from Sanity.");
    } catch (error) {
      notify(getSanityAdminError(error).message, true);
    }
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
