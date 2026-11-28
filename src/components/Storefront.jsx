import { useEffect, useMemo, useState } from "react";
import ProductArtwork from "./ProductArtwork.jsx";
import ProductModelViewer from "./ProductModelViewer.jsx";
import ProductThumbnail from "./ProductThumbnail.jsx";
import { formatPrice } from "../data/products.js";
import logo from "../assets/kd-logo.png";

function Brand({ admin = false, footer = false }) {
  return (
    <a className={`brand${footer ? " footer-brand" : ""}`} href="#" aria-label="3D by KD home">
      <img src={logo} alt="" className="brand-mark" />
      <span className="brand-copy">
        <strong>3D <span>by KD</span></strong>
        <small>{admin ? "STUDIO ADMIN" : "KULAS DESIGN"}</small>
      </span>
    </a>
  );
}

function ProductCard({ product, onView }) {
  const [isPreviewActive, setIsPreviewActive] = useState(false);
  const [isModelReady, setIsModelReady] = useState(false);
  const hasModel = Boolean(product.modelId);
  const showModel = hasModel && (!product.thumbnailId || isPreviewActive);

  return (
    <article className="product-card">
      <div
        className={`product-visual visual-${product.visual}${isPreviewActive ? " preview-active" : ""}${isModelReady ? " model-ready" : ""}`}
        aria-hidden={product.modelId ? undefined : true}
        onPointerEnter={() => {
          if (hasModel && product.thumbnailId && !isPreviewActive) {
            setIsPreviewActive(true);
            setIsModelReady(false);
          }
        }}
        onPointerLeave={() => {
          if (hasModel && product.thumbnailId) {
            setIsPreviewActive(false);
            setIsModelReady(false);
          }
        }}
      >
        {product.thumbnailId && (
          <ProductThumbnail
            thumbnailId={product.thumbnailId}
            alt=""
            className="product-card-thumbnail"
          />
        )}
        {showModel ? (
          <ProductModelViewer
            modelId={product.modelId}
            modelName={product.modelName}
            initialViewPosition={product.modelView}
            initialModelRotation={product.modelRotation}
            rotationDirection={product.modelRotationDirection}
            className={`product-card-model-preview${product.thumbnailId ? " is-hover-reveal" : ""}`}
            onReady={setIsModelReady}
          />
        ) : !product.thumbnailId && !hasModel ? (
          <ProductArtwork visual={product.visual} />
        ) : null}
        <div className="product-badges">
          {product.featured && <span className="product-badge featured">✳ STUDIO PICK</span>}
          {product.bestSelling && <span className="product-badge best-selling">BEST SELLER</span>}
          {product.modelId && <span className="product-badge model-available">↻ 3D PREVIEW</span>}
        </div>
        <button
          className="product-open"
          type="button"
          aria-label={`View ${product.name}`}
          onClick={() => onView(product)}
        >
          <span>Quick view</span><b aria-hidden="true">↗</b>
        </button>
      </div>
      <div className="product-info">
        <div>
          <p className="product-category">{product.category}</p>
          <h3>{product.name}</h3>
          <p className="product-dimensions">{product.dimensions}</p>
        </div>
        <span className="product-price">{formatPrice(product.price)}</span>
      </div>
    </article>
  );
}

function HeroProjectCard({ product, index, onView }) {
  return (
    <button
      className="hero-project-card"
      type="button"
      aria-label={`View ${product.name}`}
      onClick={() => onView(product)}
    >
      <span className={`hero-project-visual glow-${index % 4}`}>
        {product.thumbnailId ? (
          <ProductThumbnail
            thumbnailId={product.thumbnailId}
            alt=""
            className="hero-project-thumbnail"
          />
        ) : (
          <ProductArtwork visual={product.visual} className="hero-project-art" />
        )}
        <span className="hero-project-category">{product.category}</span>
        {product.modelId && <span className="hero-project-model">3D</span>}
      </span>
      <span className="hero-project-info">
        <strong>{product.name}</strong>
        <span>{formatPrice(product.price)} <b aria-hidden="true">↗</b></span>
      </span>
    </button>
  );
}

export default function Storefront({ products, categories, onAdmin, onView }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const galleryProducts = useMemo(
    () => products
      .filter((product) => product.featured || product.bestSelling)
      .sort((first, second) => {
        const firstPriority = Number(first.featured) * 2 + Number(first.bestSelling);
        const secondPriority = Number(second.featured) * 2 + Number(second.bestSelling);
        return secondPriority - firstPriority;
      }),
    [products],
  );
  const visibleGalleryProducts = useMemo(() => {
    if (!galleryProducts.length) return [];
    return Array.from(
      { length: Math.min(4, galleryProducts.length) },
      (_, offset) => galleryProducts[(activeSlideIndex + offset) % galleryProducts.length],
    );
  }, [galleryProducts, activeSlideIndex]);
  const year = new Date().getFullYear();

  useEffect(() => {
    setActiveSlideIndex((index) => index % Math.max(galleryProducts.length, 1));
  }, [galleryProducts.length]);

  useEffect(() => {
    if (galleryProducts.length < 2 || isCarouselPaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((index) => (index + 1) % galleryProducts.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [galleryProducts.length, isCarouselPaused]);

  function showPreviousSlide() {
    setActiveSlideIndex((index) => (index - 1 + galleryProducts.length) % galleryProducts.length);
  }

  function showNextSlide() {
    setActiveSlideIndex((index) => (index + 1) % galleryProducts.length);
  }

  const filteredProducts = useMemo(() => {
    const queryTerms = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      const searchable = [
        product.name,
        product.category,
        product.description,
        product.dimensions,
        product.modelName,
        product.modelId,
        product.visual,
        formatPrice(product.price),
        product.price,
        product.featured ? "featured studio pick" : "",
        product.bestSelling ? "best seller top pick" : "",
        "3d printed 3d printing 3d model product",
      ].filter(Boolean).join(" ").toLocaleLowerCase();
      return matchesCategory && queryTerms.every((term) => searchable.includes(term));
    });
  }, [products, activeCategory, search]);

  return (
    <div className="storefront">
      <header className="site-header">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#collection">Collection</a>
          <a href="#about">Our approach</a>
        </nav>
        <button className="button button-dark header-admin" type="button" onClick={onAdmin}>
          Studio admin <span aria-hidden="true">↗</span>
        </button>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow"><span className="status-dot" /> SMALL-BATCH 3D PRINT STUDIO</div>
              <h1 id="hero-title">Objects with<br /><span>extra character.</span></h1>
              <p>Distinctive everyday pieces, designed by KD and made layer by layer. Find something useful, playful, and unmistakably yours.</p>
              <form
                className="hero-search"
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.7" /><path d="m13 13 4 4" /></svg>
                <input
                  id="hero-product-search"
                  type="search"
                  aria-label="Search the object collection"
                  placeholder="Search objects, categories, or keywords"
                  autoComplete="off"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <button type="submit" aria-label="Show search results"><span aria-hidden="true">↗</span></button>
              </form>
              <div className="hero-actions">
                <a className="button button-dark hero-primary" href="#collection">Explore the collection <span aria-hidden="true">↘</span></a>
                <a className="button button-outline hero-secondary" href="#about">Our approach <span aria-hidden="true">↗</span></a>
              </div>
            </div>
            <div
              className="hero-gallery"
              role="region"
              aria-roledescription="carousel"
              aria-label="Selected studio objects"
              onPointerEnter={() => setIsCarouselPaused(true)}
              onPointerLeave={() => setIsCarouselPaused(false)}
            >
              <div className="hero-gallery-heading">
                <strong>Made to be part of your everyday.</strong>
              </div>
              <div className="hero-project-grid">
                {visibleGalleryProducts.map((product, index) => (
                  <HeroProjectCard
                    key={product.id}
                    product={product}
                    index={index}
                    onView={onView}
                  />
                ))}
                {!galleryProducts.length && (
                  <button className="hero-gallery-empty" type="button" onClick={onAdmin}>
                    <span>✳</span>
                    <strong>Choose your hero products.</strong>
                    <span>Mark products featured or best-selling in the studio admin ↗</span>
                  </button>
                )}
              </div>
              {galleryProducts.length > 1 && (
                <div className="hero-carousel-controls" aria-label="Project gallery controls">
                  <div className="hero-carousel-dots">
                    {galleryProducts.map((product, index) => (
                      <button
                        key={product.id}
                        type="button"
                        aria-label={`Show ${product.name} in the gallery`}
                        aria-pressed={index === activeSlideIndex}
                        onClick={() => setActiveSlideIndex(index)}
                      />
                    ))}
                  </div>
                  <div className="hero-gallery-arrows">
                    <button type="button" aria-label="Previous gallery products" onClick={showPreviousSlide}>←</button>
                    <button type="button" aria-label="Next gallery products" onClick={showNextSlide}>→</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="shop-highlights" aria-label="What makes these objects special">
          <div className="shop-highlights-inner">
            <div className="shop-highlight">
              <div><strong>Original designs</strong><small>Created in the KD studio</small></div>
            </div>
            <div className="shop-highlight">
              <div><strong>Made in small batches</strong><small>Printed layer by layer</small></div>
            </div>
            <div className="shop-highlight">
              <div><strong>Objects for everyday</strong><small>Useful pieces with personality</small></div>
            </div>
          </div>
        </section>

        <section className="collection section-wrap" id="collection" aria-labelledby="collection-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow library-eyebrow"><span className="library-spark">✳</span> THE OBJECT SHOP</div>
              <h2 id="collection-title">Find your next<br /><span>favorite object.</span></h2>
            </div>
            <p>Explore small-batch 3D printed pieces for your desk, home, and everyday routines. Pick the one that feels like yours.</p>
          </div>
          <div className="collection-toolbar">
            <div className="category-list" aria-label="Filter products by category">
              {["All", ...categories].map((category) => (
                <button
                  className={`filter-chip${activeCategory === category ? " active" : ""}`}
                  key={category}
                  type="button"
                  aria-pressed={activeCategory === category}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
            <label className="search-box">
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.7" /><path d="m13 13 4 4" /></svg>
              <input
                id="product-search"
                type="search"
                aria-label="Search products"
                placeholder="Try a name, category, size, or keyword"
                autoComplete="off"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && <button className="search-clear" type="button" onClick={() => setSearch("")} aria-label="Clear search">×</button>}
            </label>
          </div>
          <div className="product-grid" aria-live="polite">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onView={onView} />
            ))}
          </div>
          {filteredProducts.length === 0 && (
            <div className="empty-state"><span>✳</span><h3>No objects found — yet.</h3><p>Try a different search or category.</p></div>
          )}
        </section>

        <section className="feature-band" id="about">
          <div className="feature-art" aria-hidden="true">
            <span className="feature-ring" /><span className="feature-orb orb-red" />
            <span className="feature-orb orb-blue" /><span className="feature-orb orb-purple" />
            <span className="feature-cross">✳</span>
          </div>
          <div className="feature-copy">
            <div className="eyebrow">A SMALL STUDIO WITH BIG IDEAS <span className="heading-rule" /></div>
            <h2>Designed with care.<br /><span>Printed just for you.</span></h2>
            <p>We believe the things you use every day can make you smile. Each piece begins with a simple idea, gets a little 3D-printed magic, and leaves our studio ready for its next chapter.</p>
            <div className="approach-cta">
              <div>
                <span>READY TO FIND YOURS?</span>
                <strong>Make a little room for something thoughtful.</strong>
              </div>
              <a className="button button-dark" href="#collection">Explore the object library <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </section>

        <section className="closing section-wrap">
          <div className="eyebrow">GOOD DESIGN, CLOSE TO HOME <span className="heading-rule" /></div>
          <div className="closing-content">
            <h2>Made for today.<br /><span>Ready for every day.</span></h2>
            <a className="button button-dark" href="#collection">Meet the collection <span aria-hidden="true">↗</span></a>
          </div>
          <p>3D by KD <span>·</span> Kulas Design <span>·</span> Your daily printing partner.</p>
        </section>

        <section className="shop-cta section-wrap" aria-labelledby="shop-cta-title">
          <div className="shop-cta-copy">
            <div className="eyebrow">YOUR NEXT FAVORITE OBJECT</div>
            <h2 id="shop-cta-title">Make room for<br /><span>something different.</span></h2>
            <p>Find a thoughtful little upgrade for your desk, your home, or someone you love.</p>
          </div>
          <a className="button button-dark" href="#collection">Browse the object shop <span aria-hidden="true">↗</span></a>
          <div className="shop-cta-orbit" aria-hidden="true"><span>✳</span></div>
        </section>
      </main>

      <footer className="site-footer">
        <Brand footer />
        <span>MADE WITH INTENTION, ONE LAYER AT A TIME.</span>
        <span>© {year} 3D BY KD</span>
      </footer>
    </div>
  );
}
