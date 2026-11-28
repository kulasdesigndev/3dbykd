export const STORAGE_KEY = "3d-by-kd-studio-v1";

export const DEFAULT_CATEGORIES = [
  "Desk companions",
  "Home & living",
  "Everyday utility",
  "Just for fun",
];

export const DEFAULT_PRODUCTS = [
  {
    id: "kd-vase-01",
    name: "The Everyday Vase",
    category: "Home & living",
    price: 520,
    dimensions: "9 × 9 × 16 cm",
    description:
      "A little color for the corner that needs it. Designed to make a few favorite stems feel right at home.",
    visual: "vase",
    featured: true,
  },
  {
    id: "kd-buddy-02",
    name: "Pebble Desk Buddy",
    category: "Desk companions",
    price: 350,
    dimensions: "7 × 6 × 8 cm",
    description:
      "A cheerful desk-side friend with a soft silhouette and a very good job of holding your gaze between tasks.",
    visual: "buddy",
    featured: false,
  },
  {
    id: "kd-planter-03",
    name: "Sunday Planter",
    category: "Home & living",
    price: 460,
    dimensions: "11 × 11 × 10 cm",
    description:
      "A softly sculpted little home for the plant that brightens up every room.",
    visual: "planter",
    featured: false,
  },
  {
    id: "kd-catchall-04",
    name: "Pocket Catchall",
    category: "Everyday utility",
    price: 280,
    dimensions: "12 × 10 × 3 cm",
    description:
      "A landing spot for keys, rings, and all the small things that deserve a place of their own.",
    visual: "catchall",
    featured: false,
  },
  {
    id: "kd-lamp-05",
    name: "Little Glow Lamp",
    category: "Home & living",
    price: 780,
    dimensions: "12 × 12 × 19 cm",
    description:
      "A warm, gentle glow for slower evenings and favorite corners. Light fixture not included.",
    visual: "lamp",
    featured: false,
  },
  {
    id: "kd-twist-06",
    name: "Twist Bud Vase",
    category: "Home & living",
    price: 390,
    dimensions: "7 × 7 × 14 cm",
    description:
      "A twist on a tiny classic. Made for one stem, a small shelf, and the good things in between.",
    visual: "twist",
    featured: false,
  },
];

export function readSavedState() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return {
        categories: [...DEFAULT_CATEGORIES],
        products: DEFAULT_PRODUCTS.map((product) => ({ ...product })),
      };
    }

    const parsed = JSON.parse(saved);
    if (
      !parsed ||
      !Array.isArray(parsed.categories) ||
      parsed.categories.length === 0 ||
      !Array.isArray(parsed.products) ||
      !parsed.categories.every(
        (category) => typeof category === "string" && category.trim(),
      ) ||
      !parsed.products.every(
        (product) =>
          product &&
          typeof product.id === "string" &&
          typeof product.name === "string" &&
          typeof product.category === "string" &&
          Number.isFinite(Number(product.price)) &&
          typeof product.dimensions === "string" &&
          (product.modelId === undefined || typeof product.modelId === "string") &&
          (product.modelName === undefined || typeof product.modelName === "string") &&
          (product.thumbnailId === undefined || typeof product.thumbnailId === "string") &&
          (product.thumbnailName === undefined || typeof product.thumbnailName === "string"),
      )
    ) {
      throw new Error("Saved studio data has an unexpected format.");
    }

    const categories = [...new Set(parsed.categories.map((item) => item.trim()))];
    const categorySet = new Set(categories);
    const products = parsed.products
      .filter(
        (product) =>
          product.name.trim() && categorySet.has(product.category),
      )
      .map((product) => {
        return {
          ...product,
          price: Number(product.price),
          description:
            typeof product.description === "string" ? product.description : "",
          visual: VISUALS.includes(product.visual) ? product.visual : "vase",
          modelId:
            typeof product.modelId === "string" ? product.modelId : undefined,
          modelName:
            typeof product.modelName === "string" ? product.modelName : "",
          thumbnailId:
            typeof product.thumbnailId === "string" ? product.thumbnailId : undefined,
          thumbnailName:
            typeof product.thumbnailName === "string" ? product.thumbnailName : "",
          modelView:
            product.modelView &&
            Number.isFinite(product.modelView.azimuth) &&
            Number.isFinite(product.modelView.polar)
              ? {
                  azimuth: product.modelView.azimuth,
                  polar: product.modelView.polar,
                }
              : undefined,
          modelRotation:
            product.modelRotation &&
            Number.isFinite(product.modelRotation.x) &&
            Number.isFinite(product.modelRotation.y) &&
            Number.isFinite(product.modelRotation.z)
              ? {
                  x: product.modelRotation.x,
                  y: product.modelRotation.y,
                  z: product.modelRotation.z,
                }
              : undefined,
          modelRotationDirection:
            product.modelRotationDirection === "left" ? "left" : "right",
          featured: product.featured === true,
          bestSelling: product.bestSelling === true,
        };
      });

    return { categories, products };
  } catch (error) {
    return {
      categories: [...DEFAULT_CATEGORIES],
      products: DEFAULT_PRODUCTS.map((product) => ({ ...product })),
      error: `Couldn't read saved studio data: ${error.message}`,
    };
  }
}

export const VISUALS = [
  "vase",
  "buddy",
  "planter",
  "catchall",
  "lamp",
  "twist",
];

export function formatPrice(price) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(price);
}
