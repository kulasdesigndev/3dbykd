import { useEffect, useMemo, useState } from "react";
import ProductArtwork from "./ProductArtwork.jsx";
import ProductModelViewer from "./ProductModelViewer.jsx";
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
  return (
    <article className="product-card">
      <div
        className={`product-visual visual-${product.visual}`}
        aria-hidden={product.modelId ? undefined : true}
      >
        {product.modelId ? (
          <ProductModelViewer
            modelId={product.modelId}
            modelName={product.modelName}
            initialViewPosition={product.modelView}
            rotationDirection={product.modelRotationDirection}
            className="product-card-model-preview"
          />
        ) : (
          <ProductArtwork visual={product.visual} />
        )}
        {product.featured && <span className="product-badge featured">✳ STUDIO PICK</span>}
        {product.bestSelling && <span className="product-badge best-selling">BEST SELLER</span>}
        <button
          className="product-open"
          type="button"
          aria-label={`View ${product.name}`}
          onClick={() => onView(product)}
        >
          ↗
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

export default function Storefront({ products, categories, onAdmin, onView }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const showcaseProducts = useMemo(
    () => products.filter((product) => product.featured || product.bestSelling),
    [products],
  );
  const featured = showcaseProducts[activeSlideIndex % Math.max(showcaseProducts.length, 1)];
  const year = new Date().getFullYear();

  useEffect(() => {
    setActiveSlideIndex((index) => index % Math.max(showcaseProducts.length, 1));
  }, [showcaseProducts.length]);

  useEffect(() => {
    if (showcaseProducts.length < 2 || isCarouselPaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((index) => (index + 1) % showcaseProducts.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [showcaseProducts.length, isCarouselPaused]);

  function showPreviousSlide() {
    setActiveSlideIndex((index) => (index - 1 + showcaseProducts.length) % showcaseProducts.length);
  }

  function showNextSlide() {
    setActiveSlideIndex((index) => (index + 1) % showcaseProducts.length);
  }

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      const searchable =
        `${product.name} ${product.category} ${product.description}`.toLocaleLowerCase();
      return matchesCategory && searchable.includes(query);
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
          <div className="hero-copy">
            <div className="eyebrow"><span className="status-dot" /> SMALL BATCH · MADE WITH INTENTION</div>
            <h1 id="hero-title">A little more<br /><span>made for you.</span></h1>
            <p>Everyday objects, with a little extra character. Thoughtfully designed and 3D printed by KD — Kulas Design.</p>
            <div className="hero-actions">
              <a className="button button-dark" href="#collection">Explore the collection <span aria-hidden="true">↘</span></a>
              <span className="hero-note">Your daily printing partner.</span>
            </div>
            <div className="hero-foot"><span>01 — OBJECTS FOR EVERY DAY</span><span>DESIGNED & PRINTED BY KD</span></div>
          </div>
          <div
            className="hero-art"
            role="region"
            aria-roledescription="carousel"
            aria-label="Featured and best-selling products"
            onPointerEnter={() => setIsCarouselPaused(true)}
            onPointerLeave={() => setIsCarouselPaused(false)}
          >
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-stamp"><span>MADE<br />TO KEEP</span><span className="stamp-star">✳</span></div>
            <div className="hero-model-frame" key={featured?.id} aria-hidden="true">
              {featured?.modelId ? (
                <ProductModelViewer
                  modelId={featured.modelId}
                  modelName={featured.modelName}
                  initialViewPosition={featured.modelView}
                  rotationDirection={featured.modelRotationDirection}
                  className="hero-model-viewer"
                />
              ) : featured ? (
                <ProductArtwork visual={featured.visual} className="hero-product-art" />
              ) : null}
            </div>
            <button
              className="hero-caption"
              type="button"
              aria-label={featured ? `View ${featured.name}` : "Choose a featured product in the studio admin"}
              onClick={() => featured ? onView(featured) : onAdmin()}
            >
              <span>{featured?.bestSelling ? "BEST SELLER" : "STUDIO PICK"}</span>
              <strong>{featured ? featured.name.toLocaleUpperCase() : "CHOOSE A STUDIO PICK"}</strong>
              <span>{featured ? formatPrice(featured.price) : "—"}</span>
              <span aria-hidden="true">↗</span>
            </button>
            {showcaseProducts.length > 1 && (
              <div className="hero-carousel-controls" aria-label="Featured product slides">
                <button type="button" aria-label="Previous featured product" onClick={showPreviousSlide}>←</button>
                <div className="hero-carousel-dots">
                  {showcaseProducts.map((product, index) => (
                    <button
                      key={product.id}
                      type="button"
                      aria-label={`Show ${product.name}`}
                      aria-pressed={index === activeSlideIndex}
                      onClick={() => setActiveSlideIndex(index)}
                    />
                  ))}
                </div>
                <button type="button" aria-label="Next featured product" onClick={showNextSlide}>→</button>
              </div>
            )}
            <div className="hero-side-note">A GOOD THING<br />TAKES SHAPE.</div>
          </div>
          <div className="hero-index">KD / 3D PRINT STUDIO <span>{year}</span></div>
        </section>

        <section className="ticker" aria-label="Studio promise">
          <div className="ticker-track">
            <span>MADE WITH CARE</span><i>✳</i><span>PRINTED FOR REAL LIFE</span><i>✳</i><span>DESIGNED BY KD</span><i>✳</i>
            <span>MADE WITH CARE</span><i>✳</i><span>PRINTED FOR REAL LIFE</span><i>✳</i><span>DESIGNED BY KD</span><i>✳</i>
          </div>
        </section>

        <section className="collection section-wrap" id="collection" aria-labelledby="collection-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow library-eyebrow"><span className="library-spark">✳</span> THE OBJECT LIBRARY <span className="heading-rule" /> 01 / 04</div>
              <h2 id="collection-title">Little things.<br /><span>Better days.</span></h2>
            </div>
            <p>Useful, playful, and made to earn their spot in your space. Find the piece that feels like yours.</p>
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
              <span className="search-label">SEARCH THE LIBRARY</span>
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.7" /><path d="m13 13 4 4" /></svg>
              <input
                id="product-search"
                type="search"
                aria-label="Search products"
                placeholder="Name, category, or keyword"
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
          <div className="collection-foot">
            <span>SHOWING {filteredProducts.length} OF {products.length} OBJECT{products.length === 1 ? "" : "S"}</span>
            <span>MADE SLOWLY. USED DAILY. <b>↗</b></span>
          </div>
        </section>

        <section className="feature-band" id="about">
          <div className="feature-art" aria-hidden="true">
            <span className="feature-ring" /><span className="feature-orb orb-red" />
            <span className="feature-orb orb-blue" /><span className="feature-orb orb-purple" />
            <span className="feature-cross">✳</span>
          </div>
          <div className="feature-copy">
            <div className="eyebrow">A SMALL STUDIO WITH BIG IDEAS <span className="heading-rule" /> 02 / 04</div>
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
          <div className="eyebrow">GOOD DESIGN, CLOSE TO HOME <span className="heading-rule" /> 03 / 04</div>
          <div className="closing-content">
            <h2>Made for today.<br /><span>Ready for every day.</span></h2>
            <a className="button button-dark" href="#collection">Meet the collection <span aria-hidden="true">↗</span></a>
          </div>
          <p>3D by KD <span>·</span> Kulas Design <span>·</span> Your daily printing partner.</p>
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
