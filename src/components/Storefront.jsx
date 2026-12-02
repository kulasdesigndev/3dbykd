import { useEffect, useMemo, useRef, useState } from "react";
import ProductArtwork from "./ProductArtwork.jsx";
import ProductModelViewer from "./ProductModelViewer.jsx";
import ProductThumbnail from "./ProductThumbnail.jsx";
import { formatPrice } from "../data/products.js";
import logo from "../assets/kulas-design-logo.png";
import verticalLogo from "../assets/kulas-design-logo-vertical.png";

function Brand({ admin = false, footer = false, onAdmin }) {
  return (
    <a
      className={`brand${footer ? " footer-brand" : ""}`}
      href="#"
      aria-label={footer ? "Kulas Design Inc. home" : onAdmin ? "3D by KD home. Double-click to open Studio Admin." : "3D by KD home"}
      title={onAdmin ? "Double-click the KD logo to open Studio Admin" : undefined}
      onDoubleClick={onAdmin ? (event) => {
        event.preventDefault();
        onAdmin();
      } : undefined}
    >
      <img
        src={footer ? verticalLogo : logo}
        alt=""
        aria-hidden="true"
        className={footer ? "footer-brand-mark" : "brand-mark"}
      />
      <span className="brand-copy">
        <strong>{footer ? "Kulas Design Inc." : <>3D <span>by KD</span></>}</strong>
        <small>{footer ? "Print, apparel & 3D fabrication" : admin ? "STUDIO ADMIN" : "KULAS DESIGN"}</small>
      </span>
    </a>
  );
}

function StudioContact() {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`studio-contact${isVisible ? " is-visible" : ""}`}
      id="about"
      aria-labelledby="studio-contact-title"
    >
      <div className="studio-contact-panel">
        <div className="studio-contact-copy">
          <div className="studio-contact-kicker"><span>THE STUDIO</span></div>
          <h2 className="studio-contact-title" id="studio-contact-title">
            <span>Send the artwork.</span>
            <span className="studio-contact-title-mint">We'll quote it</span>
            <span className="studio-contact-title-warm">by tomorrow.</span>
          </h2>
          <p className="studio-contact-description">
            Press checks, colour matching and installation scheduling all happen in one conversation. Walk in or send a file — either way you talk to the person who runs the press.
          </p>
          <div className="studio-contact-actions">
            <a className="studio-contact-button studio-contact-button-primary" href="mailto:kulasdesign18@gmail.com">
              kulasdesign18@gmail.com
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
            </a>
            <a className="studio-contact-button studio-contact-button-secondary" href="tel:+639178092972">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" /></svg>
              +63 917 809 2972
            </a>
          </div>
        </div>

        <div className="studio-contact-cards" aria-label="Studio information">
          <article className="studio-contact-card">
            <svg className="studio-contact-icon studio-contact-icon-mint" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <div>
              <h3>ADDRESS</h3>
              <p>MGM Bldg, Pob. Occ., Consolacion Cebu, Philippines 6001</p>
            </div>
          </article>
          <article className="studio-contact-card">
            <svg className="studio-contact-icon studio-contact-icon-warm" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3.5 2" />
            </svg>
            <div>
              <h3>HOURS</h3>
              <p>Mon – Sat · 9:00 – 19:00</p>
              <p className="studio-contact-note">Sundays by appointment for installs only.</p>
            </div>
          </article>
          <article className="studio-contact-card">
            <svg className="studio-contact-icon studio-contact-icon-mint" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <div>
              <h3>FILES &amp; ENQUIRIES</h3>
              <p>Artwork to kulasdesign18@gmail.com</p>
              <p className="studio-contact-note">PDF, AI or 300dpi TIFF.</p>
            </div>
          </article>
        </div>
      </div>
    </section>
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
            initialOrientation={product.orientation}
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
  const [isPreviewActive, setIsPreviewActive] = useState(false);
  const [isModelReady, setIsModelReady] = useState(false);
  const modelPointerStart = useRef(null);
  const didDragModel = useRef(false);
  const hasModel = Boolean(product.modelId);

  return (
    <button
      className="hero-project-card"
      type="button"
      aria-label={`View ${product.name}`}
      onPointerDownCapture={(event) => {
        if (event.target instanceof Element && event.target.closest(".hero-project-model-preview")) {
          modelPointerStart.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
          };
          didDragModel.current = false;
        }
      }}
      onPointerMoveCapture={(event) => {
        const start = modelPointerStart.current;
        if (!start || start.pointerId !== event.pointerId) return;
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) {
          didDragModel.current = true;
        }
      }}
      onPointerCancelCapture={() => {
        modelPointerStart.current = null;
        didDragModel.current = false;
      }}
      onClick={(event) => {
        const clickedModel =
          event.target instanceof Element &&
          event.target.closest(".hero-project-model-preview");
        const draggedModel = clickedModel && didDragModel.current;
        modelPointerStart.current = null;
        didDragModel.current = false;
        if (draggedModel) {
          return;
        }
        onView(product);
      }}
    >
      <span
        className={`hero-project-visual glow-${index % 4}${isPreviewActive ? " preview-active" : ""}${isModelReady ? " model-ready" : ""}`}
        onPointerEnter={(event) => {
          if (hasModel && event.pointerType !== "touch" && !isPreviewActive) {
            setIsPreviewActive(true);
            setIsModelReady(false);
          }
        }}
        onPointerLeave={() => {
          if (hasModel) {
            setIsPreviewActive(false);
            setIsModelReady(false);
          }
        }}
      >
        {product.thumbnailId ? (
          <ProductThumbnail
            thumbnailId={product.thumbnailId}
            alt=""
            className="hero-project-thumbnail"
          />
        ) : (
          <ProductArtwork visual={product.visual} className="hero-project-art" />
        )}
        {hasModel && isPreviewActive && (
          <ProductModelViewer
            modelId={product.modelId}
            modelName={product.modelName}
            initialOrientation={product.orientation}
            className="hero-project-model-preview"
            onReady={setIsModelReady}
          />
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

export default function Storefront({ products, categories, onAdmin, onView, onHeroView = onView }) {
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
        <Brand onAdmin={onAdmin} />
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#collection">Collection</a>
          <a href="#about">Studio</a>
        </nav>
        <a className="button button-dark header-admin" href="#about">
          Message Us <span aria-hidden="true">↘</span>
        </a>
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
                <a className="button button-outline hero-secondary" href="#about">Contact the studio <span aria-hidden="true">↗</span></a>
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
                    onView={onHeroView}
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

        <section className="about-studio" aria-labelledby="about-studio-title">
          <div className="about-studio-inner">
            <div className="about-studio-copy">
              <div className="about-studio-eyebrow">ABOUT US</div>
              <h2 id="about-studio-title">Designed with care.<br /><span>Printed just for you.</span></h2>
            </div>
            <p>
              We believe the things you use every day can make you smile. Each piece begins with a simple idea, gets a little 3D-printed magic, and leaves our studio ready for its next chapter.
            </p>
          </div>
        </section>

        <StudioContact />

      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <Brand footer />
          <nav className="footer-nav" aria-label="Footer navigation">
            <a href="#collection">Work</a>
            <a href="#collection">Capabilities</a>
            <a href="#about">Process</a>
            <a href="#about">Studio</a>
            <span>Facebook</span>
            <span>Messenger</span>
            <span>WhatsApp</span>
          </nav>
          <div className="footer-meta">
            <span>© 2026 Kulas Design Inc. All rights reserved.</span>
            <span>Catalogue managed in Sanity Studio</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
