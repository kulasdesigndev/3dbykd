import { useState } from "react";
import Modal from "./Modal.jsx";
import ProductArtwork from "./ProductArtwork.jsx";
import ProductModelViewer from "./ProductModelViewer.jsx";
import ProductThumbnail from "./ProductThumbnail.jsx";
import { formatPrice } from "../data/products.js";
import logo from "../assets/kulas-design-logo.png";

const MAX_MODEL_FILE_SIZE = 100 * 1024 * 1024;
const SUPPORTED_MODEL_EXTENSIONS = /\.(stl|3mf)$/i;
const MAX_THUMBNAIL_FILE_SIZE = 10 * 1024 * 1024;
const SUPPORTED_THUMBNAIL_EXTENSIONS = /\.(png|jpe?g|webp|gif)$/i;
const SUPPORTED_THUMBNAIL_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

function ProductEditor({
  product,
  categories,
  onSave,
  onSaveCategory,
  onClose,
  initialModelFile,
}) {
  const [error, setError] = useState("");
  const [modelFile, setModelFile] = useState(initialModelFile || null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailFiles, setThumbnailFiles] = useState([]);
  const [thumbnailIds, setThumbnailIds] = useState(
    product?.thumbnailIds?.length
      ? product.thumbnailIds
      : product?.thumbnailId
        ? [product.thumbnailId]
        : [],
  );
  const [thumbnailNames, setThumbnailNames] = useState(
    product?.thumbnailNames?.length
      ? product.thumbnailNames
      : product?.thumbnailName
        ? [product.thumbnailName]
        : [],
  );
  const [orientation, setOrientation] = useState(product?.orientation ?? null);
  const [initialOrientation, setInitialOrientation] = useState(product?.orientation ?? null);
  const [viewerKey, setViewerKey] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState(product?.category || categories[0] || "");
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [removeModel, setRemoveModel] = useState(false);
  const [removeThumbnail, setRemoveThumbnail] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submitProduct(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") || "").trim();
    const category = String(values.get("category") || "");
    const dimensions = String(values.get("dimensions") || "").trim();
    const rawPrice = String(values.get("price") || "");
    const price = rawPrice.trim() === "" ? null : Number(rawPrice);

    if (
      !name ||
      !categories.includes(category) ||
      !dimensions ||
      (price !== null && (!Number.isFinite(price) || price < 0))
    ) {
      setError("Add a product name, category, and dimensions, then enter a valid price or leave it blank for a quote.");
      return;
    }

    if (modelFile && modelFile.size > MAX_MODEL_FILE_SIZE) {
      setError("3D model files must be smaller than 100 MB.");
      return;
    }
    if (thumbnailFile && thumbnailFile.size > MAX_THUMBNAIL_FILE_SIZE) {
      setError("Product thumbnails must be smaller than 10 MB.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const saved = await onSave({
        id: product?.id || createProductId(),
        sanityId: product?.sanityId,
        sanitySlug: product?.sanitySlug,
        modelAssetId: product?.modelAssetId,
        name,
        category,
        dimensions,
        price,
        description: String(values.get("description") || "").trim(),
        projectType: String(values.get("projectType") || "").trim(),
        software: String(values.get("software") || "").trim(),
        releaseYear: String(values.get("releaseYear") || "").trim(),
        designInspiration: String(values.get("designInspiration") || "").trim(),
        creativeDirection: String(values.get("creativeDirection") || "").trim(),
        productionProcess: String(values.get("productionProcess") || "").trim(),
        challenges: String(values.get("challenges") || "").trim(),
        contribution: String(values.get("contribution") || "").trim(),
        triangleCount: String(values.get("triangleCount") || "").trim(),
        textureResolution: String(values.get("textureResolution") || "").trim(),
        materialCount: String(values.get("materialCount") || "").trim(),
        fileFormats: String(values.get("fileFormats") || "").trim(),
        visual: product?.visual || "buddy",
        featured: values.has("featured"),
        bestSelling: values.has("bestSelling"),
        orientation,
        modelId: removeModel ? undefined : product?.modelId,
        modelName: removeModel ? "" : modelFile?.name || product?.modelName || "",
        modelFile: modelFile || undefined,
        removeModel,
        thumbnailId: removeThumbnail ? undefined : product?.thumbnailId,
        thumbnailName: removeThumbnail
          ? ""
          : thumbnailFile?.name || product?.thumbnailName || "",
        thumbnailFile: thumbnailFile || undefined,
        thumbnailFiles: thumbnailFiles.length ? thumbnailFiles : undefined,
        thumbnailIds: removeThumbnail ? [] : thumbnailIds,
        thumbnailNames: removeThumbnail
          ? []
          : [
              ...thumbnailNames,
              ...thumbnailFiles.map((file) => file.name),
            ],
        removeThumbnail,
      });
      if (saved) onClose();
      else setError("Your changes could not be saved to Sanity. Check your account access and try again.");
    } catch (saveError) {
      setError(saveError.message || "Could not save this product.");
    } finally {
      setSaving(false);
    }
  }

  function chooseModel(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!SUPPORTED_MODEL_EXTENSIONS.test(file.name)) {
      setError("Choose a supported .stl or .3mf model file.");
      return;
    }
    if (file.size > MAX_MODEL_FILE_SIZE) {
      setError("3D model files must be smaller than 100 MB.");
      return;
    }
    setModelFile(file);
    setRemoveModel(false);
    setError("");
  }

  function chooseThumbnail(event) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (!files.length) return;
    const invalidFile = files.find((file) =>
      !SUPPORTED_THUMBNAIL_EXTENSIONS.test(file.name) ||
      (file.type && !SUPPORTED_THUMBNAIL_TYPES.has(file.type))
    );
    if (invalidFile) {
      setError("Choose PNG, JPG, WebP, or GIF images.");
      return;
    }
    const oversizedFile = files.find((file) => file.size > MAX_THUMBNAIL_FILE_SIZE);
    if (oversizedFile) {
      setError("Product thumbnails must be smaller than 10 MB.");
      return;
    }
    setThumbnailFiles((current) => [...current, ...files]);
    setThumbnailFile(files[0]);
    setRemoveThumbnail(false);
    setError("");
  }

  async function addProductCategory() {
    const name = newCategory.trim();
    if (!name) {
      setError("Enter a category name.");
      return;
    }
    if (categories.some((category) => category.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      setError("That category already exists.");
      return;
    }
    try {
      if (!await onSaveCategory(name)) {
        setError("The category could not be saved to Sanity.");
        return;
      }
      setSelectedCategory(name);
      setNewCategory("");
      setShowNewCategory(false);
      setError("");
    } catch (saveError) {
      setError(saveError.message || "The category could not be saved to Sanity.");
    }
  }

  const hasModel = !removeModel && (modelFile || product?.modelId);
  const modelName = modelFile?.name || product?.modelName || "";
  const hasThumbnail =
    !removeThumbnail &&
    (thumbnailFiles.length > 0 || thumbnailIds.length > 0 || thumbnailFile || product?.thumbnailId);
  const thumbnailName =
    thumbnailFiles[0]?.name ||
    thumbnailNames[0] ||
    thumbnailFile?.name ||
    product?.thumbnailName ||
    "";

  return (
    <Modal
      className="product-dialog"
      labelId="product-dialog-title"
      onClose={onClose}
      closeOnBackdrop={false}
      closeOnCancel={false}
    >
      <form onSubmit={submitProduct}>
        <div className="dialog-top">
          <div>
            <div className="eyebrow">YOUR OBJECT LIBRARY</div>
            <h2 id="product-dialog-title">{product ? "Edit product" : "Add a product"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        <div className="form-grid">
          <label className="field field-wide">
            Product name
            <input
              name="name"
              required
              maxLength={70}
              placeholder="e.g. Pebble Desk Buddy"
              defaultValue={product?.name || initialModelFile?.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") || ""}
            />
          </label>
          <div className="field">
            Category
            <select
              name="category"
              required
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.currentTarget.value)}
            >
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
            {showNewCategory ? (
              <div className="inline-category-create">
                <input
                  aria-label="New category name"
                  maxLength={30}
                  placeholder="New category name"
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.currentTarget.value)}
                />
                <button className="button button-outline" type="button" onClick={addProductCategory}>Add</button>
                <button className="row-action" type="button" onClick={() => { setShowNewCategory(false); setNewCategory(""); }}>Cancel</button>
              </div>
            ) : (
              <button
                className="inline-category-trigger"
                type="button"
                onClick={() => setShowNewCategory(true)}
              >
                ＋ Create a new category
              </button>
            )}
          </div>
          <label className="field">
            Price <span className="field-hint">PHP · optional</span>
            <div className="input-prefix">
              <span>₱</span>
              <input name="price" type="number" min="0" step="0.01" placeholder="450" defaultValue={product?.price ?? ""} />
            </div>
            <span className="field-hint">Leave blank to show “Quote on request”.</span>
          </label>
          <label className="field field-wide">
            Dimensions <span className="field-hint">Width × depth × height</span>
            <input name="dimensions" required maxLength={45} placeholder="8 × 8 × 12 cm" defaultValue={product?.dimensions || ""} />
          </label>
          <label className="field field-wide">
            Short description
            <textarea name="description" rows="3" maxLength={180} placeholder="A little something to make every day better." defaultValue={product?.description || ""} />
          </label>
          <details className="project-metadata-editor field-wide">
            <summary>Project story and technical details <span>Optional</span></summary>
            <p>Add only information you can verify. Empty fields stay hidden from the project page.</p>
            <div className="project-metadata-grid">
              <label className="field">
                Project type
                <input name="projectType" maxLength={60} placeholder="e.g. Character, prop, product" defaultValue={product?.projectType || ""} />
              </label>
              <label className="field">
                Software and tools
                <input name="software" maxLength={120} placeholder="e.g. Blender, ZBrush" defaultValue={product?.software || ""} />
              </label>
              <label className="field">
                Release year
                <input name="releaseYear" type="number" min="1900" max={new Date().getFullYear() + 5} placeholder="2026" defaultValue={product?.releaseYear || ""} />
              </label>
              <label className="field">
                File formats
                <input name="fileFormats" maxLength={100} placeholder="e.g. STL, OBJ, BLEND" defaultValue={product?.fileFormats || ""} />
              </label>
              <label className="field">
                Triangle / polygon count
                <input name="triangleCount" maxLength={40} placeholder="e.g. 24,500 triangles" defaultValue={product?.triangleCount || ""} />
              </label>
              <label className="field">
                Texture resolution
                <input name="textureResolution" maxLength={40} placeholder="e.g. 2K" defaultValue={product?.textureResolution || ""} />
              </label>
              <label className="field">
                Number of materials
                <input name="materialCount" maxLength={30} placeholder="e.g. 4" defaultValue={product?.materialCount || ""} />
              </label>
              <label className="field field-wide">
                Design inspiration
                <textarea name="designInspiration" rows="2" maxLength={400} placeholder="What inspired this project?" defaultValue={product?.designInspiration || ""} />
              </label>
              <label className="field field-wide">
                Creative direction
                <textarea name="creativeDirection" rows="2" maxLength={400} placeholder="Describe the visual goals or design choices." defaultValue={product?.creativeDirection || ""} />
              </label>
              <label className="field field-wide">
                Production process
                <textarea name="productionProcess" rows="2" maxLength={500} placeholder="Outline the modeling, prototyping, or finishing process." defaultValue={product?.productionProcess || ""} />
              </label>
              <label className="field field-wide">
                Challenges and solutions
                <textarea name="challenges" rows="2" maxLength={400} placeholder="What was challenging, and how was it resolved?" defaultValue={product?.challenges || ""} />
              </label>
              <label className="field field-wide">
                Personal contribution
                <textarea name="contribution" rows="2" maxLength={300} placeholder="Describe your role in the project." defaultValue={product?.contribution || ""} />
              </label>
            </div>
          </details>
          <div className="model-upload field-wide">
            <div className="model-upload-heading">
              <span className="field">Product images <span className="field-hint">PNG, JPG, WebP, GIF · max 10 MB each</span></span>
              <label className="button button-outline model-file-button">
                {hasThumbnail ? "Add images" : "Choose images"}
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
                  onChange={chooseThumbnail}
                />
              </label>
            </div>
            <p className="model-upload-help">The first image appears on the storefront card. All images appear in the quick view gallery.</p>
            {hasThumbnail && (
              <>
                <p className="model-file-name">↗ {thumbnailIds.length + thumbnailFiles.length} image{thumbnailIds.length + thumbnailFiles.length === 1 ? "" : "s"} selected</p>
                <div className="editor-thumbnail-grid">
                  {thumbnailIds.map((thumbnailId, index) => (
                    <div className="editor-thumbnail-item" key={thumbnailId}>
                      <ProductThumbnail
                        thumbnailId={thumbnailId}
                        thumbnailUrl={product?.thumbnailAssets?.find((asset) => asset._id === thumbnailId)?.url}
                        alt={thumbnailNames[index] || `Product image ${index + 1}`}
                        className="editor-thumbnail-preview"
                      />
                      <button
                        className="row-action delete"
                        type="button"
                        onClick={() => {
                          setThumbnailIds((current) => current.filter((id) => id !== thumbnailId));
                          setThumbnailNames((current) => current.filter((_, nameIndex) => nameIndex !== index));
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {thumbnailFiles.map((file, index) => (
                    <div className="editor-thumbnail-item" key={`${file.name}-${file.lastModified}-${index}`}>
                      <ProductThumbnail
                        file={file}
                        alt={file.name}
                        className="editor-thumbnail-preview"
                      />
                      <button
                        className="row-action delete"
                        type="button"
                        onClick={() => {
                          setThumbnailFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
                          setThumbnailFile(null);
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  className="row-action delete model-remove-button"
                  type="button"
                  onClick={() => {
                    setThumbnailFile(null);
                    setThumbnailFiles([]);
                    setThumbnailIds([]);
                    setThumbnailNames([]);
                    setRemoveThumbnail(true);
                  }}
                >
                  Remove all images
                </button>
              </>
            )}
          </div>
          <div className="model-upload field-wide">
            <div className="model-upload-heading">
              <span className="field">3D model <span className="field-hint">STL or 3MF</span></span>
              <label className="button button-outline model-file-button">
                {hasModel ? "Replace model" : "Choose model"}
                <input
                  type="file"
                  accept=".stl,.3mf,model/stl,application/vnd.ms-package.3dmanufacturing-3dmodel+xml"
                  onChange={chooseModel}
                />
              </label>
            </div>
            <p className="model-upload-help">Import a printable 3D model and preview it in your storefront. Maximum file size: 100 MB.</p>
            {hasModel && (
              <>
                <p className="model-file-name">↗ {modelName}</p>
                <ProductModelViewer
                  file={modelFile || undefined}
                  modelId={modelFile ? undefined : product?.modelId}
                  modelUrl={product?.modelUrl}
                  modelName={modelName}
                  className="editor-model-preview"
                  editable
                  key={viewerKey}
                  initialOrientation={initialOrientation}
                  onOrientationChange={setOrientation}
                />
                <p className="model-view-help">
                  Drag to set the starting view · Save to keep your changes
                </p>
                <button
                  className="row-action model-remove-button"
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setOrientation(null);
                    setInitialOrientation(null);
                    setViewerKey((key) => key + 1);
                    setError("");
                  }}
                >
                  Reset orientation
                </button>
                <button
                  className="row-action delete model-remove-button"
                  type="button"
                  onClick={() => {
                    setModelFile(null);
                    setRemoveModel(true);
                  }}
                >
                  Remove model
                </button>
              </>
            )}
          </div>
          <label className="featured-checkbox field-wide">
            <input type="checkbox" name="featured" defaultChecked={product?.featured || false} />
            <span className="checkmark" />
            <span><b>Add to featured carousel</b><small>Featured products rotate in the storefront spotlight.</small></span>
          </label>
          <label className="featured-checkbox field-wide">
            <input type="checkbox" name="bestSelling" defaultChecked={product?.bestSelling || false} />
            <span className="checkmark" />
            <span><b>Mark as a best seller</b><small>Show this product as one of your top picks.</small></span>
          </label>
        </div>
        <p className="form-error" role="alert">{error}</p>
        <div className="dialog-actions">
          <button className="button button-outline" type="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="button button-dark" type="submit" disabled={saving}>{saving ? "Saving…" : "Save product"} <span>↗</span></button>
        </div>
      </form>
    </Modal>
  );
}

function createProductId() {
  return window.crypto?.randomUUID?.() || `kd-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function CategoryManager({ categories, products, onAdd, onRemove, onClose }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitCategory(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("category") || "").trim();
    if (!name) {
      setError("Enter a category name.");
      return;
    }
    if (categories.some((category) => category.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      setError("That category already exists.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (!await onAdd(name)) {
        setError("The category could not be saved to Sanity.");
        return;
      }
      form.reset();
    } catch (saveError) {
      setError(saveError.message || "The category could not be saved to Sanity.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      className="categories-dialog"
      labelId="categories-dialog-title"
      onClose={onClose}
    >
      <div className="dialog-top">
        <div>
          <div className="eyebrow">KEEP THINGS ORGANIZED</div>
          <h2 id="categories-dialog-title">Your categories</h2>
        </div>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog">×</button>
      </div>
      <form className="category-add-form" onSubmit={submitCategory}>
        <label className="visually-hidden" htmlFor="new-category">New category name</label>
        <input id="new-category" name="category" required maxLength={30} placeholder="e.g. Tiny upgrades" />
        <button className="button button-dark" type="submit" disabled={saving}>{saving ? "Saving…" : "Add"} <span>＋</span></button>
      </form>
      <p className="category-help">Products in a category must be moved before that category can be removed.</p>
      <div className="category-manage-list">
        {categories.map((category) => {
          const count = products.filter((product) => product.category === category).length;
          return (
            <div className="category-manage-row" key={category}>
              <span>{category}</span>
              <small>{count} product{count === 1 ? "" : "s"}</small>
              <button
                className="category-remove"
                type="button"
                disabled={count > 0 || categories.length <= 1}
                title={count > 0 ? "Move or remove products in this category first" : "Remove category"}
                onClick={() => onRemove(category)}
              >
                Remove
              </button>
            </div>
          );
        })}
      </div>
      <p className="form-error" role="alert">{error}</p>
    </Modal>
  );
}

function ProductRow({ product, onEdit, onDelete, onToggleFeatured, onToggleBestSelling }) {
  return (
    <tr>
      <td>
        <div className="table-product">
          <span className={`table-thumb visual-${product.visual}`} aria-hidden="true">
            {product.thumbnailId ? (
              <ProductThumbnail thumbnailId={product.thumbnailId} thumbnailUrl={product.thumbnailUrl} alt="" />
            ) : (
              <ProductArtwork visual={product.visual} />
            )}
          </span>
          <b>{product.name}</b>
        </div>
      </td>
      <td><span className="table-category">{product.category}</span></td>
      <td className="table-price">{formatPrice(product.price)}</td>
      <td>{product.dimensions}</td>
      <td>
        <button
          className="featured-toggle"
          type="button"
          aria-pressed={product.featured}
          aria-label={`${product.featured ? "Remove" : "Set"} ${product.name} ${product.featured ? "from" : "as"} featured product`}
          onClick={() => onToggleFeatured(product)}
        />
        <span className="featured-label">{product.featured ? "On" : "Off"}</span>
      </td>
      <td>
        <button
          className="featured-toggle"
          type="button"
          aria-pressed={product.bestSelling}
          aria-label={`${product.bestSelling ? "Remove" : "Mark"} ${product.name} ${product.bestSelling ? "from" : "as"} best seller`}
          onClick={() => onToggleBestSelling(product)}
        />
        <span className="featured-label">{product.bestSelling ? "On" : "Off"}</span>
      </td>
      <td>
        <div className="row-actions">
          <button className="row-action" type="button" onClick={() => onEdit(product)}>Edit</button>
          <button className="row-action delete" type="button" onClick={() => onDelete(product)}>Delete</button>
        </div>
      </td>
    </tr>
  );
}

export default function AdminDashboard({
  products,
  categories,
  onSaveProduct,
  onDeleteProduct,
  onToggleFeatured,
  onToggleBestSelling,
  onSaveCategory,
  onDeleteCategory,
  onBack,
}) {
  const [editingProduct, setEditingProduct] = useState(undefined);
  const [initialModelFile, setInitialModelFile] = useState(null);
  const [importError, setImportError] = useState("");
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  function startModelImport(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!SUPPORTED_MODEL_EXTENSIONS.test(file.name)) {
      setImportError("Choose a supported .stl or .3mf model file.");
      return;
    }
    if (file.size > MAX_MODEL_FILE_SIZE) {
      setImportError("3D model files must be smaller than 100 MB.");
      return;
    }
    setImportError("");
    setInitialModelFile(file);
    setEditingProduct(null);
  }

  async function saveProduct(product) {
    const saved = await onSaveProduct(product);
    if (saved) {
      setInitialModelFile(null);
      setEditingProduct(undefined);
    }
  }

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); onBack(); }} aria-label="3D by KD studio admin">
          <img src={logo} alt="" className="brand-mark" />
          <span className="brand-copy"><strong>3D <span>by KD</span></strong><small>STUDIO ADMIN</small></span>
        </a>
        <div className="admin-top-actions">
          <span className="admin-live"><i /> Changes save to Sanity</span>
          <button className="button button-outline" type="button" onClick={onBack}><span aria-hidden="true">←</span> View storefront</button>
        </div>
      </header>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="sidebar-kicker">WORKSPACE</div>
          <button className="sidebar-link active" type="button"><span>▦</span> Overview <span className="sidebar-arrow">↗</span></button>
          <button className="sidebar-link" type="button" onClick={() => setShowCategoryManager(true)}><span>◷</span> Categories</button>
          <div className="sidebar-bottom">
            <span className="sidebar-avatar">KD</span>
            <span><b>Kulas Design</b><small>Studio owner</small></span>
          </div>
        </aside>
        <section className="admin-content">
          <div className="admin-heading">
            <div>
              <div className="eyebrow">YOUR STUDIO, AT A GLANCE</div>
              <h1>Good morning, KD<span>✳</span></h1>
              <p>Manage your objects here. Use your Sanity account to save changes.</p>
            </div>
            <div className="admin-heading-actions">
              <label className="button button-outline import-model-button">Import 3D model <span>↥</span>
                <input
                  type="file"
                  accept=".stl,.3mf,model/stl,application/vnd.ms-package.3dmanufacturing-3dmodel+xml"
                  onChange={startModelImport}
                />
              </label>
              <button className="button button-dark" type="button" onClick={() => { setInitialModelFile(null); setEditingProduct(null); }}><span>＋</span> Add a product</button>
            </div>
          </div>
          {importError && <p className="form-error import-error" role="alert">{importError}</p>}
          <div className="stats-grid">
            <article className="stat-card stat-blue"><span>IN YOUR COLLECTION</span><strong>{String(products.length).padStart(2, "0")}</strong><small>Every object, all in one place</small><span className="stat-glyph">▦</span></article>
            <article className="stat-card stat-red"><span>FEATURED RIGHT NOW</span><strong>{String(products.filter((product) => product.featured).length).padStart(2, "0")}</strong><small>Products in the carousel</small><span className="stat-glyph">✳</span></article>
            <article className="stat-card stat-purple"><span>PRODUCT CATEGORIES</span><strong>{String(categories.length).padStart(2, "0")}</strong><small>Ways to find the perfect thing</small><span className="stat-glyph">◈</span></article>
          </div>
          <section className="admin-products">
            <div className="admin-table-heading">
              <div><span className="eyebrow">THE OBJECT LIBRARY</span><h2>Your products <span>({products.length})</span></h2></div>
              <button className="button button-outline category-manage" type="button" onClick={() => setShowCategoryManager(true)}>Manage categories <span>↗</span></button>
            </div>
            {products.length === 0 ? (
              <div className="admin-empty">
                <span>✳</span><h3>Your next great idea starts here.</h3>
                <p>Add your first product and it will appear in the storefront.</p>
                <button className="button button-dark" type="button" onClick={() => { setInitialModelFile(null); setEditingProduct(null); }}>Add a product <span>＋</span></button>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>DIMENSIONS</th><th>FEATURED</th><th>BEST SELLER</th><th aria-label="Actions" /></tr></thead>
                  <tbody>
                    {products.map((product) => (
                      <ProductRow
                        key={product.id}
                        product={product}
                        onEdit={setEditingProduct}
                        onDelete={onDeleteProduct}
                        onToggleFeatured={onToggleFeatured}
                        onToggleBestSelling={onToggleBestSelling}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <p className="admin-footnote"><span>✳</span> Your Sanity account controls who can save changes. Keep editing here in your Studio Admin.</p>
        </section>
      </div>

      {editingProduct !== undefined && (
        <ProductEditor
          key={editingProduct?.id || "new"}
          product={editingProduct}
          categories={categories}
          initialModelFile={initialModelFile}
          onSave={saveProduct}
          onSaveCategory={onSaveCategory}
          onClose={() => {
            setEditingProduct(undefined);
            setInitialModelFile(null);
          }}
        />
      )}
      {showCategoryManager && (
        <CategoryManager
          categories={categories}
          products={products}
          onAdd={onSaveCategory}
          onRemove={onDeleteCategory}
          onClose={() => setShowCategoryManager(false)}
        />
      )}
    </main>
  );
}
