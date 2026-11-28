import { useState } from "react";
import Modal from "./Modal.jsx";
import ProductArtwork from "./ProductArtwork.jsx";
import ProductModelViewer from "./ProductModelViewer.jsx";
import { formatPrice } from "../data/products.js";
import logo from "../assets/kd-logo.png";

const MAX_MODEL_FILE_SIZE = 100 * 1024 * 1024;
const SUPPORTED_MODEL_EXTENSIONS = /\.(stl|3mf)$/i;

function ProductEditor({ product, categories, onSave, onClose, initialModelFile }) {
  const [error, setError] = useState("");
  const [modelFile, setModelFile] = useState(initialModelFile || null);
  const [modelView, setModelView] = useState(product?.modelView);
  const [removeModel, setRemoveModel] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submitProduct(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") || "").trim();
    const category = String(values.get("category") || "");
    const dimensions = String(values.get("dimensions") || "").trim();
    const rawPrice = String(values.get("price") || "");
    const price = Number(rawPrice);

    if (
      !name ||
      !categories.includes(category) ||
      !dimensions ||
      rawPrice === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError("Add a product name, category, valid price, and dimensions before saving.");
      return;
    }

    if (modelFile && modelFile.size > MAX_MODEL_FILE_SIZE) {
      setError("3D model files must be smaller than 100 MB.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const saved = await onSave({
        id: product?.id || createProductId(),
        name,
        category,
        dimensions,
        price,
        description: String(values.get("description") || "").trim(),
        visual: product?.visual || "buddy",
        featured: values.has("featured"),
        bestSelling: values.has("bestSelling"),
        modelView,
        modelRotationDirection: String(values.get("modelRotationDirection") || "right"),
        modelId: removeModel ? undefined : product?.modelId,
        modelName: removeModel ? "" : modelFile?.name || product?.modelName || "",
        modelFile: modelFile || undefined,
        removeModel,
      });
      if (saved) onClose();
      else setError("Your changes could not be saved. Check browser storage and try again.");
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

  const hasModel = !removeModel && (modelFile || product?.modelId);
  const modelName = modelFile?.name || product?.modelName || "";

  return (
    <Modal
      className="product-dialog"
      labelId="product-dialog-title"
      onClose={onClose}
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
          <label className="field">
            Category
            <select name="category" required defaultValue={product?.category || categories[0]}>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="field">
            Price <span className="field-hint">PHP</span>
            <div className="input-prefix">
              <span>₱</span>
              <input name="price" type="number" min="0" step="0.01" required placeholder="450" defaultValue={product?.price ?? ""} />
            </div>
          </label>
          <label className="field field-wide">
            Dimensions <span className="field-hint">Width × depth × height</span>
            <input name="dimensions" required maxLength={45} placeholder="8 × 8 × 12 cm" defaultValue={product?.dimensions || ""} />
          </label>
          <label className="field field-wide">
            Short description
            <textarea name="description" rows="3" maxLength={180} placeholder="A little something to make every day better." defaultValue={product?.description || ""} />
          </label>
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
                <label className="field model-rotation-direction">
                  Hover rotation direction
                  <select
                    name="modelRotationDirection"
                    defaultValue={product?.modelRotationDirection || "right"}
                  >
                    <option value="right">Clockwise</option>
                    <option value="left">Counterclockwise</option>
                  </select>
                </label>
                <ProductModelViewer
                  file={modelFile || undefined}
                  modelId={modelFile ? undefined : product?.modelId}
                  modelName={modelName}
                  className="editor-model-preview"
                  interactionMode="editor"
                  initialViewPosition={modelView}
                  rotationDirection={product?.modelRotationDirection || "right"}
                  onViewPositionChange={setModelView}
                />
                <p className="model-view-help">
                  Drag the model to set its starting view. {modelView ? "Starting view updated; save the product to keep it." : "Save the product after adjusting the view."}
                </p>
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

  function submitCategory(event) {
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
    onAdd(name);
    form.reset();
    setError("");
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
        <button className="button button-dark" type="submit">Add <span>＋</span></button>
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
            <ProductArtwork visual={product.visual} />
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
          <span className="admin-live"><i /> Changes save on this device</span>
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
              <p>Manage your objects and shape what customers see.</p>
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
          <p className="admin-footnote"><span>✳</span> Featured objects rotate in the storefront spotlight. Best sellers can also join the carousel.</p>
        </section>
      </div>

      {editingProduct !== undefined && (
        <ProductEditor
          key={editingProduct?.id || "new"}
          product={editingProduct}
          categories={categories}
          initialModelFile={initialModelFile}
          onSave={saveProduct}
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
