import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import "./styles.css";

type Currency = "XOF" | "USD";
type AuthMode = "login" | "register" | "forgot" | "reset";
type Contact = { email: string; phones: string[]; whatsapp: string | null };
/** Shown until the details set in the back office are loaded. */
const defaultContact: Contact = {
  email: "quoreichgroup@gmail.com",
  phones: ["+226 78 70 43 13", "+226 64 97 09 92"],
  whatsapp: null,
};
type User = { id: number; email: string; role: "SUPER_ADMIN" | "ADMIN" | "CLIENT" };
type Product = {
  id: number;
  name: string;
  category?: string | null;
  description?: string | null;
  price: string | number;
  priceXof: number | null;
  stock: number;
  createdAt?: string;
  images: { id: number; url: string; alt?: string | null }[];
};
type Order = {
  id: number;
  total: string | number;
  currency: Currency;
  status: string;
  paymentMethod: string;
  createdAt: string;
  shippingName?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  items: { id: number; quantity: number; price: string | number; product: Product }[];
};
type CartLine = { product: Product; quantity: number };

const api = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  headers: { "X-Requested-With": "XMLHttpRequest" },
});
const getError = (error: unknown, language: "en" | "fr") => {
  const generic =
    language === "fr"
      ? "Une erreur est survenue. Veuillez réessayer."
      : "Something went wrong. Please try again.";
  if (!axios.isAxiosError(error)) return generic;
  const message = error.response?.data?.message;
  if (Array.isArray(message))
    return message.map((entry) => localizeApiMessage(String(entry), language)).join(", ");
  return typeof message === "string" ? localizeApiMessage(message, language) : generic;
};
const localizeApiMessage = (message: string, language: "en" | "fr") => {
  if (language === "en") return message;
  const translations: Record<string, string> = {
    "Invalid credentials": "Adresse e-mail ou mot de passe incorrect.",
    "An account with this email already exists": "Un compte existe déjà avec cette adresse e-mail.",
    "Account is unavailable": "Ce compte n’est pas disponible.",
    "Too many login attempts": "Trop de tentatives. Réessayez dans quelques minutes.",
    "ThrottlerException: Too Many Requests":
      "Trop de tentatives. Patientez une minute avant de réessayer.",
    "Too many pending orders":
      "Vous avez déjà plusieurs commandes en attente. Attendez leur traitement avant d’en passer une autre.",
    "Order quantity limit exceeded": "La quantité est limitée à 20 unités par article.",
    "Order total is too large": "Le montant de la commande est trop élevé.",
    "Order not found": "Commande introuvable.",
    "Product not found": "Produit introuvable.",
    "You are not authorized": "Vous n’êtes pas autorisé à effectuer cette action.",
    "Invalid or expired reset link":
      "Ce lien n’est plus valable. Demandez-en un nouveau avec « Mot de passe oublié ».",
    Unauthorized: "Veuillez vous connecter à nouveau.",
  };
  if (translations[message]) return translations[message];
  if (/Insufficient stock for (.+)/.test(message)) {
    return `Stock insuffisant pour ${message.match(/Insufficient stock for (.+)/)?.[1]}.`;
  }
  if (/^No (XOF|USD) price for /.test(message)) {
    return "Un produit de votre panier n’a pas de prix dans cette monnaie.";
  }
  if (message.startsWith("Product ") && message.endsWith(" not found")) {
    return "Un produit de votre panier n’est plus disponible.";
  }
  const validations: Record<string, string> = {
    "must be an email": "L’adresse e-mail n’est pas valide.",
    "must be longer than or equal to 10 characters":
      "Le mot de passe doit contenir au moins 10 caractères.",
    "quantity must not be greater than 20": "La quantité est limitée à 20 unités par article.",
    "should not be empty": "Ce champ est obligatoire.",
    "must be a string": "La valeur saisie n’est pas valide.",
    "must be a number conforming to the specified constraints": "Le nombre saisi n’est pas valide.",
    "must be an integer number": "Le nombre saisi doit être un entier.",
  };
  for (const [source, translated] of Object.entries(validations)) {
    if (message.includes(source)) return translated;
  }
  return "La demande n’a pas abouti. Vérifiez vos informations et réessayez.";
};
const formatMoney = (amount: number | string, currency: Currency, language: "en" | "fr") =>
  new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US", {
    style: "currency",
    currency,
  }).format(Number(amount));
/** Null when no price is set; baskets saved before CFA prices lack the field. */
const priceIn = (product: Product, currency: Currency): number | null =>
  currency === "USD" ? Number(product.price) : (product.priceXof ?? null);

const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();

function App() {
  const [language, setLanguage] = useState<"en" | "fr">(() =>
    localStorage.getItem("marketplace-language") === "en" ? "en" : "fr",
  );
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    localStorage.getItem("marketplace-theme") === "dark" ? "dark" : "light",
  );
  const [currency, setCurrency] = useState<Currency>(() =>
    localStorage.getItem("marketplace-currency") === "USD" ? "USD" : "XOF",
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [apiError, setApiError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sortOrder, setSortOrder] = useState<"featured" | "price-low" | "price-high">("featured");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartLine[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("marketplace-cart") || "[]") as CartLine[];
    } catch {
      return [];
    }
  });
  const [view, setView] = useState<"shop" | "orders">("shop");
  const [authOpen, setAuthOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [resetToken, setResetToken] = useState("");
  const [contact, setContact] = useState<Contact>(defaultContact);
  const [notice, setNotice] = useState("");
  const [authError, setAuthError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);

  const t = (en: string, fr: string) => (language === "en" ? en : fr);
  const cartCount = cart.reduce((total, line) => total + line.quantity, 0);
  const cartTotal = cart.reduce(
    (total, line) => total + (priceIn(line.product, currency) ?? 0) * line.quantity,
    0,
  );
  const cartHasUnpricedItem = cart.some((line) => priceIn(line.product, currency) === null);
  const priceLabel = (product: Product, quantity = 1) => {
    const price = priceIn(product, currency);
    return price === null
      ? t("Price on request", "Prix sur demande")
      : formatMoney(price * quantity, currency, language);
  };
  const canOrder = (product: Product) => product.stock > 0 && priceIn(product, currency) !== null;
  const normalizeCategory = (category?: string | null) => category?.trim() || "";
  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((product) => product.category?.trim())
            .filter((category): category is string => Boolean(category)),
        ),
      ).sort((left, right) => left.localeCompare(right, language)),
    [language, products],
  );
  const filteredProducts = useMemo(() => {
    const query = normalizeText(search.trim());
    const matching = products.filter((product) => {
      const matchesSearch = normalizeText(
        `${product.name} ${product.description || ""} ${product.category || ""}`,
      ).includes(query);
      const matchesCategory =
        !selectedCategory || normalizeCategory(product.category) === selectedCategory;
      return matchesSearch && matchesCategory;
    });
    if (sortOrder === "featured") return matching;
    const direction = sortOrder === "price-low" ? 1 : -1;
    return matching.sort((left, right) => {
      const leftPrice = priceIn(left, currency);
      const rightPrice = priceIn(right, currency);
      // Unpriced products always come last.
      if (leftPrice === null || rightPrice === null) {
        return Number(leftPrice === null) - Number(rightPrice === null);
      }
      return direction * (leftPrice - rightPrice);
    });
  }, [currency, products, search, selectedCategory, sortOrder]);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const { data } = await api.get<Product[]>("/products");
      setProducts(data);
      // The basket is saved in the browser: refresh its prices and stock.
      setCart((current) =>
        current.map((line) => ({
          ...line,
          product: data.find((product) => product.id === line.product.id) ?? line.product,
        })),
      );
      setApiError("");
      const productId = Number(new URLSearchParams(window.location.search).get("product"));
      if (Number.isSafeInteger(productId) && productId > 0) {
        setSelectedProduct(data.find((product) => product.id === productId) || null);
      }
    } catch (error) {
      setApiError(getError(error, language));
    } finally {
      setLoadingProducts(false);
    }
  }, [language]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get<Order[]>("/orders");
      setOrders(data);
    } catch (error) {
      setNotice(getError(error, language));
    }
  }, [language, user]);

  function closeProductDetails() {
    setSelectedProduct(null);
    const productUrl = new URL(window.location.href);
    productUrl.searchParams.delete("product");
    window.history.replaceState(
      {},
      "",
      `${productUrl.pathname}${productUrl.search}${productUrl.hash}`,
    );
  }

  function openProductDetails(product: Product) {
    const productUrl = new URL(window.location.href);
    productUrl.searchParams.set("product", String(product.id));
    window.history.pushState(
      {},
      "",
      `${productUrl.pathname}${productUrl.search}${productUrl.hash}`,
    );
    setSelectedProduct(product);
  }

  async function shareProduct(product: Product) {
    const productUrl = new URL(`/api/v1/products/${product.id}/share`, window.location.origin);
    productUrl.searchParams.set("lang", language);
    const shareData = {
      title: `${product.name} | Quoreich`,
      text:
        product.description ||
        (language === "fr"
          ? "Découvrez cette sélection Quoreich."
          : "Discover this thoughtful Quoreich find."),
      url: productUrl.toString(),
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareData.url);
        setNotice(t("Product link copied.", "Lien du produit copié."));
      } else {
        setNotice(
          t(
            "Sharing is not available in this browser.",
            "Le partage n’est pas disponible dans ce navigateur.",
          ),
        );
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice(getError(error, language));
    }
  }

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    localStorage.removeItem("marketplace-token");
    localStorage.removeItem("marketplace-user");
    api
      .get<User>("/auth/me")
      .then(({ data }) => setUser(data))
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status !== 401) {
          setNotice(getError(error, language));
        }
      });
  }, [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("marketplace-language", language);
    document.title =
      language === "fr"
        ? "Quoreich — De belles choses pour le quotidien"
        : "Quoreich — Thoughtful finds for everyday living";
    const description =
      language === "fr"
        ? "Découvrez des objets choisis avec soin par Quoreich pour embellir le quotidien."
        : "Discover thoughtful everyday essentials, chosen with care by Quoreich.";
    document
      .querySelector<HTMLMetaElement>('meta[name="description"]')
      ?.setAttribute("content", description);
    document
      .querySelector<HTMLMetaElement>('meta[property="og:description"]')
      ?.setAttribute("content", description);
    document
      .querySelector<HTMLMetaElement>('meta[property="og:title"]')
      ?.setAttribute("content", document.title);
  }, [language]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("marketplace-theme", theme);
    document
      .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0b1220" : "#0062db");
  }, [theme]);

  useEffect(() => {
    const productUrl = new URL(window.location.href);
    if (!selectedProduct && loadingProducts && productUrl.searchParams.has("product")) {
      return;
    }
    if (selectedProduct) {
      productUrl.searchParams.set("product", String(selectedProduct.id));
      document.title = `${selectedProduct.name} | Quoreich`;
      const description =
        selectedProduct.description?.trim() ||
        (language === "fr"
          ? `${selectedProduct.name} — sélectionné avec soin par Quoreich.`
          : `${selectedProduct.name} — thoughtfully selected by Quoreich.`);
      document.querySelector('meta[name="description"]')?.setAttribute("content", description);
      document.querySelector('meta[property="og:title"]')?.setAttribute("content", document.title);
      document
        .querySelector('meta[property="og:description"]')
        ?.setAttribute("content", description);
      document
        .querySelector('meta[property="og:url"]')
        ?.setAttribute("content", productUrl.toString());
      document.querySelector('meta[property="og:type"]')?.setAttribute("content", "product");
      const imageUrl = selectedProduct.images[0]?.url;
      if (imageUrl) {
        document.querySelector('meta[property="og:image"]')?.setAttribute("content", imageUrl);
      } else {
        document.querySelector('meta[property="og:image"]')?.removeAttribute("content");
      }
    } else {
      productUrl.searchParams.delete("product");
      document.title =
        language === "fr"
          ? "Quoreich — De belles trouvailles pour le quotidien"
          : "Quoreich — Thoughtful finds for everyday living";
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute(
          "content",
          language === "fr"
            ? "Découvrez des essentiels du quotidien choisis avec soin par Quoreich."
            : "Discover thoughtful everyday essentials, chosen with care by Quoreich.",
        );
      document.querySelector('meta[property="og:title"]')?.setAttribute("content", document.title);
      document
        .querySelector('meta[property="og:description"]')
        ?.setAttribute(
          "content",
          language === "fr"
            ? "Découvrez des essentiels du quotidien choisis avec soin par Quoreich."
            : "Discover thoughtful everyday essentials, chosen with care by Quoreich.",
        );
      document
        .querySelector('meta[property="og:url"]')
        ?.setAttribute("content", productUrl.toString());
      document.querySelector('meta[property="og:type"]')?.setAttribute("content", "website");
      document.querySelector('meta[property="og:image"]')?.removeAttribute("content");
    }
    window.history.replaceState(
      {},
      "",
      `${productUrl.pathname}${productUrl.search}${productUrl.hash}`,
    );
  }, [language, loadingProducts, selectedProduct]);

  useEffect(() => {
    const syncProductFromUrl = () => {
      const productId = Number(new URLSearchParams(window.location.search).get("product"));
      setSelectedProduct(
        Number.isSafeInteger(productId) && productId > 0
          ? products.find((product) => product.id === productId) || null
          : null,
      );
    };
    window.addEventListener("popstate", syncProductFromUrl);
    return () => window.removeEventListener("popstate", syncProductFromUrl);
  }, [products]);

  useEffect(() => {
    if (!selectedProduct && !authOpen && !checkoutOpen) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const firstFocusable = dialog?.querySelector<HTMLElement>(focusableSelector);
    (firstFocusable || dialog)?.focus();

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (selectedProduct) closeProductDetails();
        else if (checkoutOpen) setCheckoutOpen(false);
        else setAuthOpen(false);
      }
      if (event.key === "Tab" && dialog) {
        const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector));
        if (!focusable.length) {
          event.preventDefault();
          dialog.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [authOpen, checkoutOpen, selectedProduct]);

  useEffect(() => {
    api
      .get<{ settings: Contact }>("/site-content")
      .then(({ data }) => setContact(data.settings))
      .catch(() => undefined); // The default details stay on screen.
  }, []);

  // Password reset links end in "#reset=<token>".
  useEffect(() => {
    const openResetLink = () => {
      const token = new URLSearchParams(window.location.hash.slice(1)).get("reset");
      if (!token) return;
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setResetToken(token);
      setAuthMode("reset");
      setAuthOpen(true);
    };
    openResetLink();
    window.addEventListener("hashchange", openResetLink);
    return () => window.removeEventListener("hashchange", openResetLink);
  }, []);

  useEffect(() => {
    localStorage.setItem("marketplace-currency", currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem("marketplace-cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (user) void loadOrders();
    else setOrders([]);
  }, [loadOrders, user]);

  const addToCart = (product: Product) => {
    const existing = cart.find((line) => line.product.id === product.id);
    if (product.stock < 1 || (existing && existing.quantity >= product.stock)) {
      setNotice(
        product.stock < 1
          ? t("This item is out of stock.", "Cet article est en rupture de stock.")
          : t("You have reached the available stock.", "Vous avez atteint la quantité disponible."),
      );
      return;
    }
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) {
        return current.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: Math.min(line.quantity + 1, product.stock) }
            : line,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
    setNotice(t("Added to your bag", "Ajouté à votre panier"));
    window.setTimeout(() => setNotice(""), 2200);
  };

  const updateQuantity = (productId: number, quantity: number) => {
    setCart((current) =>
      quantity < 1
        ? current.filter((line) => line.product.id !== productId)
        : current.map((line) =>
            line.product.id === productId
              ? { ...line, quantity: Math.min(quantity, line.product.stock) }
              : line,
          ),
    );
  };

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setAuthError("");
    try {
      if (authMode === "forgot") {
        await api.post("/auth/forgot-password", { email: form.get("email"), language });
        setAuthOpen(false);
        setNotice(
          t(
            "If this address has an account, a reset link is on its way. It works for 30 minutes.",
            "Si cette adresse a un compte, un lien de réinitialisation vient d’être envoyé. Il est valable 30 minutes.",
          ),
        );
        return;
      }
      if (authMode === "reset") {
        await api.post("/auth/reset-password", {
          token: resetToken,
          password: form.get("password"),
        });
        setResetToken("");
        setUser(null);
        setAuthMode("login");
        setNotice(
          t(
            "Password changed. You can now sign in.",
            "Mot de passe modifié. Vous pouvez vous connecter.",
          ),
        );
        return;
      }
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const { data } = await api.post<{ user: User }>(endpoint, {
        email: form.get("email"),
        password: form.get("password"),
      });
      setUser(data.user);
      setAuthOpen(false);
      setNotice(t("Welcome back!", "Bienvenue !"));
    } catch (error) {
      setAuthError(getError(error, language));
    } finally {
      setBusy(false);
    }
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      setCheckoutOpen(false);
      setAuthOpen(true);
      return;
    }
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setCheckoutError("");
    try {
      const { data } = await api.post<Order>("/orders", {
        currency,
        language,
        items: cart.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
        shippingName: form.get("shippingName"),
        phone: form.get("phone"),
        address: form.get("address"),
        city: form.get("city"),
        postalCode: form.get("postalCode") || undefined,
      });
      setCart([]);
      setCheckoutOpen(false);
      setView("orders");
      setOrders((current) => [data, ...current]);
      await loadProducts();
      setNotice(
        t(
          "Order placed — payment due on delivery.",
          "Commande confirmée — paiement à la livraison.",
        ),
      );
    } catch (error) {
      setCheckoutError(getError(error, language));
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    try {
      await api.post("/auth/logout");
      setNotice(t("You have signed out.", "Vous êtes déconnecté."));
    } catch (error) {
      setNotice(getError(error, language));
    } finally {
      setUser(null);
      setOrders([]);
      setView("shop");
    }
  };

  return (
    <div className="app-shell">
      <div className="announcement">
        <span>
          {t("Thoughtful finds, delivered with care.", "De belles trouvailles, livrées avec soin.")}
        </span>
        <span className="announcement-mark" aria-hidden="true">
          ✦
        </span>
        <span>{t("Pay on delivery", "Paiement à la livraison")}</span>
      </div>
      <header className="topbar">
        <button
          className="brand"
          onClick={() => setView("shop")}
          aria-label={t("Quoreich home", "Accueil Quoreich")}
        >
          <span className="brand-mark">Q</span>
          <span>
            quoreich<span className="brand-dot">.</span>
          </span>
        </button>
        <nav className="desktop-nav" aria-label={t("Main navigation", "Navigation principale")}>
          <button
            className={view === "shop" ? "nav-link active" : "nav-link"}
            onClick={() => setView("shop")}
          >
            {t("Shop", "Boutique")}
          </button>
          {user && (
            <button
              className={view === "orders" ? "nav-link active" : "nav-link"}
              onClick={() => setView("orders")}
            >
              {t("My orders", "Mes commandes")}
            </button>
          )}
        </nav>
        <div className="top-actions">
          <button
            className="language-toggle"
            type="button"
            aria-label={t("Switch language", "Changer de langue")}
            onClick={() => setLanguage(language === "en" ? "fr" : "en")}
          >
            {language === "en" ? "FR" : "EN"}
          </button>
          <button
            className="language-toggle"
            type="button"
            aria-label={
              currency === "XOF"
                ? t("Show prices in US dollars", "Afficher les prix en dollars")
                : t("Show prices in CFA francs", "Afficher les prix en FCFA")
            }
            onClick={() => setCurrency(currency === "XOF" ? "USD" : "XOF")}
          >
            {currency === "XOF" ? "USD" : "FCFA"}
          </button>
          <button
            className="icon-button theme-toggle"
            type="button"
            aria-label={
              theme === "dark"
                ? t("Switch to light theme", "Passer au thème clair")
                : t("Switch to dark theme", "Passer au thème sombre")
            }
            title={
              theme === "dark"
                ? t("Switch to light theme", "Passer au thème clair")
                : t("Switch to dark theme", "Passer au thème sombre")
            }
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? "☼" : "☾"}
          </button>
          {user ? (
            <>
              <span className="user-chip">{user.email}</span>
              <button
                className="icon-button"
                title={t("Sign out", "Déconnexion")}
                aria-label={t("Sign out", "Se déconnecter")}
                onClick={signOut}
              >
                ↗
              </button>
            </>
          ) : (
            <button className="signin-button" onClick={() => setAuthOpen(true)}>
              {t("Sign in", "Connexion")}
            </button>
          )}
          <button
            className="bag-button"
            onClick={() => setCheckoutOpen(true)}
            aria-label={t("Open basket", "Ouvrir le panier")}
          >
            <span>{t("Bag", "Panier")}</span>
            <span className="bag-count">{cartCount}</span>
          </button>
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          {notice}
          <button
            aria-label={t("Dismiss notification", "Fermer la notification")}
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}

      {view === "shop" && (
        <main>
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="eyebrow-line" /> {t("THE QUOREICH EDIT", "LA SÉLECTION QUOREICH")}
              </div>
              <h1>{t("A little more\nmeaningful.", "Le quotidien,\nplus inspiré.")}</h1>
              <p>
                {t(
                  "Objects made with care, chosen to bring a little more joy to your everyday.",
                  "Des objets choisis avec soin pour apporter plus de beauté et de sens au quotidien.",
                )}
              </p>
              <button
                className="primary-button"
                onClick={() =>
                  document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                {t("Explore the collection", "Découvrir la collection")}{" "}
                <span aria-hidden="true">↘</span>
              </button>
              <div className="hero-meta">
                <span className="hero-meta-dot" />
                {t(
                  "A considered collection for everyday living",
                  "Une collection pensée pour le quotidien",
                )}
              </div>
            </div>
            <div
              className="hero-art"
              role="img"
              aria-label={t(
                "Handcrafted objects in a calm studio",
                "Objets artisanaux dans un atelier lumineux",
              )}
            >
              <div className="art-sun" />
              <div className="art-pedestal pedestal-back" />
              <div className="art-vase">
                <span />
              </div>
              <div className="art-pedestal pedestal-front" />
              <span className="art-label">
                {t("OBJECTS FOR", "DES OBJETS POUR")}
                <br />
                {t("SLOW LIVING", "VIVRE MIEUX")}
              </span>
              <span className="art-index">QUOREICH · 01</span>
              <span className="art-stamp" aria-hidden="true">
                Q
              </span>
            </div>
          </section>

          <section className="trust-row">
            <div>
              <span className="trust-icon" aria-hidden="true">
                ✦
              </span>
              <span>{t("Made with intention", "Fabriqué avec intention")}</span>
            </div>
            <div>
              <span className="trust-icon" aria-hidden="true">
                ◌
              </span>
              <span>{t("Thoughtful makers", "Des créateurs inspirés")}</span>
            </div>
            <div>
              <span className="trust-icon" aria-hidden="true">
                ↗
              </span>
              <span>{t("Pay on delivery", "Paiement à la livraison")}</span>
            </div>
          </section>

          <section className="collection section-wrap" id="collection">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" />{" "}
                  {t("SHOP THE COLLECTION", "TOUTE LA COLLECTION")}
                </div>
                <h2>{t("Good things, found here.", "De belles choses, ici.")}</h2>
                <p className="section-description">
                  {t(
                    "Useful, beautiful, and made to be kept.",
                    "Utiles, belles et faites pour durer.",
                  )}
                </p>
              </div>
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  aria-label={t("Search products", "Rechercher des produits")}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("Search the collection", "Rechercher un produit")}
                />
                <span className="search-hint" aria-live="polite">
                  {filteredProducts.length}{" "}
                  {filteredProducts.length === 1 ? t("item", "article") : t("items", "articles")}
                  {(search || selectedCategory) && ` / ${products.length}`}
                </span>
              </label>
            </div>
            {(categories.length > 0 || products.length > 0) && (
              <div className="catalog-controls">
                {categories.length > 0 && (
                  <div
                    className="category-filters"
                    role="group"
                    aria-label={t("Filter by category", "Filtrer par catégorie")}
                  >
                    <button
                      className={!selectedCategory ? "category-chip active" : "category-chip"}
                      aria-pressed={!selectedCategory}
                      onClick={() => setSelectedCategory("")}
                    >
                      {t("All items", "Tout")}
                    </button>
                    {categories.map((category) => (
                      <button
                        key={category}
                        className={
                          selectedCategory === category ? "category-chip active" : "category-chip"
                        }
                        aria-pressed={selectedCategory === category}
                        onClick={() => setSelectedCategory(category)}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                )}
                <label className="sort-control">
                  <span>{t("Sort", "Trier")}</span>
                  <select
                    aria-label={t("Sort products", "Trier les produits")}
                    value={sortOrder}
                    onChange={(event) =>
                      setSortOrder(event.target.value as "featured" | "price-low" | "price-high")
                    }
                  >
                    <option value="featured">{t("Featured", "Sélection")}</option>
                    <option value="price-low">{t("Price: low to high", "Prix croissant")}</option>
                    <option value="price-high">
                      {t("Price: high to low", "Prix décroissant")}
                    </option>
                  </select>
                </label>
              </div>
            )}
            {apiError && (
              <div className="api-alert" role="alert">
                <span>
                  {t("We could not load the collection.", "Impossible de charger la collection.")}
                </span>
                <button className="text-button" onClick={() => void loadProducts()}>
                  {t("Try again", "Réessayer")} ↻
                </button>
              </div>
            )}
            {loadingProducts ? (
              <div className="loading" role="status">
                {t("Finding lovely things…", "Nous préparons la collection…")}
              </div>
            ) : filteredProducts.length ? (
              <div className="product-grid">
                {filteredProducts.map((product, index) => (
                  <article className="product-card" key={product.id}>
                    <div className={`product-image product-tone-${index % 4}`}>
                      {product.images?.[0]?.url ? (
                        <img
                          src={product.images[0].url}
                          alt={product.images[0].alt || product.name}
                        />
                      ) : (
                        <div className="product-placeholder">
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          <i>✳</i>
                        </div>
                      )}
                      {product.stock === 0 && (
                        <span className="sold-out">{t("Sold out", "Épuisé")}</span>
                      )}
                      {product.category && (
                        <span className="product-category">{product.category}</span>
                      )}
                      {product.stock > 0 && product.stock <= 3 && (
                        <span className="stock-note">{t("Almost gone", "Bientôt épuisé")}</span>
                      )}
                      <button
                        className="quick-add"
                        disabled={!canOrder(product)}
                        onClick={() => addToCart(product)}
                      >
                        {!canOrder(product)
                          ? t("Unavailable", "Indisponible")
                          : t("Add to bag", "Ajouter au panier")}{" "}
                        <span aria-hidden="true">＋</span>
                      </button>
                    </div>
                    <div className="product-details">
                      <div>
                        <h3>
                          <button
                            className="product-title"
                            onClick={() => openProductDetails(product)}
                          >
                            {product.name}
                          </button>
                        </h3>
                        <p>
                          {product.description ||
                            t("Made for everyday rituals.", "Pensé pour les petits rituels.")}
                        </p>
                      </div>
                      <strong>{priceLabel(product)}</strong>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span className="empty-mark" aria-hidden="true">
                  ⌕
                </span>
                <strong>{t("No pieces found", "Aucun produit trouvé")}</strong>
                <span>
                  {t(
                    "Try a different search, or clear the field to see everything.",
                    "Essayez un autre terme ou effacez votre recherche pour tout voir.",
                  )}
                </span>
                {(search || selectedCategory) && (
                  <button
                    className="text-button"
                    onClick={() => {
                      setSearch("");
                      setSelectedCategory("");
                    }}
                  >
                    {t("Clear filters", "Effacer les filtres")}
                  </button>
                )}
              </div>
            )}
          </section>
          <section className="closing-note">
            <span className="closing-mark" aria-hidden="true">
              ✦
            </span>
            <p>{t("Choose well. Love it longer.", "Choisir mieux. Aimer plus longtemps.")}</p>
            <small>{t("THE QUOREICH WAY", "L’ESPRIT QUOREICH")}</small>
          </section>
        </main>
      )}

      {view === "orders" && (
        <main className="dashboard section-wrap">
          <div className="dashboard-heading">
            <div className="eyebrow">
              <span className="eyebrow-line" /> {t("YOUR ACCOUNT", "VOTRE COMPTE")}
            </div>
            <h1>{t("Your orders", "Vos commandes")}</h1>
            <p>
              {t(
                "A little history of the good things you chose.",
                "Retrouvez ici les belles choses que vous avez choisies.",
              )}
            </p>
          </div>
          {orders.length ? (
            <div className="orders-list">
              {orders.map((order) => (
                <OrderCard key={order.id} order={order} language={language} />
              ))}
            </div>
          ) : (
            <div className="empty-card">
              {t(
                "No orders yet. Your next favourite thing is waiting.",
                "Aucune commande. Votre prochain coup de cœur vous attend.",
              )}
              <button className="text-button" onClick={() => setView("shop")}>
                {t("Browse the shop", "Voir la boutique")} ↗
              </button>
            </div>
          )}
        </main>
      )}

      <footer className="footer">
        <div className="brand">
          <span className="brand-mark">Q</span>
          <span>
            quoreich<span className="brand-dot">.</span>
          </span>
        </div>
        <span>
          {t("Thoughtful things for everyday life.", "De belles choses pour le quotidien.")}
        </span>
        <address className="footer-contact">
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          {contact.phones.map((phone) => (
            <a key={phone} href={`tel:${phone.replace(/\s/g, "")}`}>
              {phone}
            </a>
          ))}
          {contact.whatsapp && (
            <a
              href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          )}
        </address>
        <span>© 2026 QUOREICH</span>
      </footer>

      {selectedProduct && (
        <div
          className="modal-backdrop product-backdrop"
          onMouseDown={(event) => event.target === event.currentTarget && closeProductDetails()}
        >
          <section
            ref={dialogRef}
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-dialog-title"
            tabIndex={-1}
          >
            <button
              className="icon-button modal-close"
              aria-label={t("Close product details", "Fermer la fiche produit")}
              onClick={closeProductDetails}
            >
              ×
            </button>
            <div className="product-modal-image">
              {selectedProduct.images[0]?.url ? (
                <img
                  src={selectedProduct.images[0].url}
                  alt={selectedProduct.images[0].alt || selectedProduct.name}
                />
              ) : (
                <span aria-hidden="true">✳</span>
              )}
            </div>
            <div className="product-modal-content">
              <div className="eyebrow">
                <span className="eyebrow-line" />
                {selectedProduct.category || t("THE QUOREICH EDIT", "LA SÉLECTION QUOREICH")}
              </div>
              <h2 id="product-dialog-title">{selectedProduct.name}</h2>
              <strong className="product-modal-price">{priceLabel(selectedProduct)}</strong>
              <p className="product-modal-description">
                {selectedProduct.description ||
                  t("Made for everyday rituals.", "Pensé pour les petits rituels.")}
              </p>
              <p
                className={
                  selectedProduct.stock > 0
                    ? "product-availability available"
                    : "product-availability unavailable"
                }
                aria-live="polite"
              >
                {selectedProduct.stock > 0
                  ? t("Available to order", "Disponible à la commande")
                  : t("Currently out of stock", "Actuellement épuisé")}
              </p>
              <button
                className="primary-button full-width"
                disabled={!canOrder(selectedProduct)}
                onClick={() => addToCart(selectedProduct)}
              >
                {!canOrder(selectedProduct)
                  ? t("Unavailable", "Indisponible")
                  : t("Add to bag", "Ajouter au panier")}{" "}
                <span aria-hidden="true">＋</span>
              </button>
              <button className="share-button" onClick={() => void shareProduct(selectedProduct)}>
                <span aria-hidden="true">↗</span>
                {t("Share this item", "Partager ce produit")}
              </button>
            </div>
          </section>
        </div>
      )}

      {checkoutOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => event.target === event.currentTarget && setCheckoutOpen(false)}
        >
          <section
            ref={dialogRef}
            className="side-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            tabIndex={-1}
          >
            <div className="panel-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" /> {t("YOUR BAG", "VOTRE PANIER")}
                </div>
                <h2 id="cart-title">{t("Good choices.", "Bien choisi.")}</h2>
              </div>
              <button
                className="icon-button"
                aria-label={t("Close basket", "Fermer le panier")}
                onClick={() => setCheckoutOpen(false)}
              >
                ×
              </button>
            </div>
            {cart.length ? (
              <>
                <div className="cart-items">
                  {cart.map(({ product, quantity }) => (
                    <div className="cart-item" key={product.id}>
                      <div className="cart-thumb">
                        {product.images?.[0]?.url ? (
                          <img src={product.images[0].url} alt="" />
                        ) : (
                          <span>✳</span>
                        )}
                      </div>
                      <div className="cart-item-info">
                        <b>{product.name}</b>
                        <span>{priceLabel(product)}</span>
                        <div className="quantity">
                          <button
                            aria-label={t(
                              `Decrease ${product.name} quantity`,
                              `Réduire la quantité de ${product.name}`,
                            )}
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                          >
                            −
                          </button>
                          <span aria-live="polite">{quantity}</span>
                          <button
                            aria-label={t(
                              `Increase ${product.name} quantity`,
                              `Augmenter la quantité de ${product.name}`,
                            )}
                            disabled={quantity >= product.stock}
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                          >
                            ＋
                          </button>
                        </div>
                        <button
                          className="remove-item"
                          aria-label={t(`Remove ${product.name}`, `Retirer ${product.name}`)}
                          onClick={() => updateQuantity(product.id, 0)}
                        >
                          {t("Remove", "Retirer")}
                        </button>
                      </div>
                      <b>{priceLabel(product, quantity)}</b>
                    </div>
                  ))}
                </div>
                <div className="cart-total">
                  <span>{t("Subtotal", "Sous-total")}</span>
                  <strong>
                    {cartHasUnpricedItem
                      ? t("Price on request", "Prix sur demande")
                      : formatMoney(cartTotal, currency, language)}
                  </strong>
                </div>
                {!user ? (
                  <div className="checkout-auth">
                    <p>
                      {t(
                        "Sign in or create an account to continue.",
                        "Connectez-vous ou créez un compte pour continuer.",
                      )}
                    </p>
                    <button
                      className="primary-button"
                      onClick={() => {
                        setCheckoutOpen(false);
                        setAuthOpen(true);
                      }}
                    >
                      {t("Continue to sign in", "Se connecter")} <span>→</span>
                    </button>
                  </div>
                ) : (
                  <form className="checkout-form" onSubmit={submitOrder}>
                    <h3>{t("Delivery details", "Adresse de livraison")}</h3>
                    <Field label={t("Full name", "Nom complet")} name="shippingName" required />
                    <Field label={t("Phone", "Téléphone")} name="phone" type="tel" required />
                    <Field
                      label={t("Address, area or landmark", "Adresse, quartier ou repère")}
                      name="address"
                      required
                    />
                    <div className="two-fields">
                      <Field label={t("City", "Ville")} name="city" required />
                      <Field
                        label={t("Postal code (optional)", "Code postal (facultatif)")}
                        name="postalCode"
                      />
                    </div>
                    <p className="payment-note">
                      ✓{" "}
                      {t(
                        "No card is charged now. Pay cash when your order is delivered.",
                        "Aucun paiement par carte maintenant. Réglez en espèces à la livraison.",
                      )}
                    </p>
                    {checkoutError && (
                      <p className="inline-error" role="alert">
                        {checkoutError}
                      </p>
                    )}
                    <button
                      className="primary-button full-width"
                      disabled={busy || cart.length === 0 || cartHasUnpricedItem}
                    >
                      {busy
                        ? t("Placing order…", "Commande…")
                        : t("Place order", "Confirmer la commande")}{" "}
                      <span>→</span>
                    </button>
                  </form>
                )}
              </>
            ) : (
              <div className="empty-cart">
                <span>✳</span>
                <p>
                  {t(
                    "Your bag is taking a little breather.",
                    "Votre panier attend son prochain coup de cœur.",
                  )}
                </p>
                <button
                  className="text-button"
                  onClick={() => {
                    setCheckoutOpen(false);
                    setView("shop");
                  }}
                >
                  {t("Explore the collection", "Découvrir la collection")} ↗
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {authOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => event.target === event.currentTarget && setAuthOpen(false)}
        >
          <section
            ref={dialogRef}
            className="auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            tabIndex={-1}
          >
            <button
              className="icon-button modal-close"
              aria-label={t("Close sign-in", "Fermer la connexion")}
              onClick={() => setAuthOpen(false)}
            >
              ×
            </button>
            <div className="brand-mark large-mark">Q</div>
            <div className="eyebrow">
              <span className="eyebrow-line" />{" "}
              {authMode === "register"
                ? t("JOIN THE COMMUNITY", "REJOIGNEZ-NOUS")
                : t("WELCOME BACK", "BON RETOUR")}
            </div>
            <h2 id="auth-title">
              {
                {
                  login: t("Come on in.", "Ravi de vous revoir."),
                  register: t("Make yourself at home.", "Bienvenue chez vous."),
                  forgot: t("Forgot your password?", "Mot de passe oublié ?"),
                  reset: t("Choose a new password.", "Choisissez un nouveau mot de passe."),
                }[authMode]
              }
            </h2>
            <p>
              {
                {
                  login: t(
                    "Your thoughtful finds and order updates, all in one place.",
                    "Vos trouvailles et le suivi de vos commandes, au même endroit.",
                  ),
                  register: t(
                    "Your thoughtful finds and order updates, all in one place.",
                    "Vos trouvailles et le suivi de vos commandes, au même endroit.",
                  ),
                  forgot: t(
                    "Enter your email address and we will send you a link.",
                    "Indiquez votre adresse e-mail, nous vous enverrons un lien.",
                  ),
                  reset: t(
                    "At least 10 characters. You will be signed out on all your devices.",
                    "10 caractères minimum. Vous serez déconnecté de tous vos appareils.",
                  ),
                }[authMode]
              }
            </p>
            <form className="auth-form" onSubmit={submitAuth}>
              {authMode !== "reset" && (
                <Field
                  label={t("Email address", "Adresse e-mail")}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              )}
              {authMode !== "forgot" && (
                <Field
                  key={authMode}
                  label={
                    authMode === "reset"
                      ? t("New password", "Nouveau mot de passe")
                      : t("Password", "Mot de passe")
                  }
                  name="password"
                  type="password"
                  minLength={authMode === "login" ? 6 : 10}
                  required
                  autoComplete={authMode === "login" ? "current-password" : "new-password"}
                />
              )}
              {authError && (
                <p className="inline-error" role="alert">
                  {authError}
                </p>
              )}
              <button className="primary-button full-width" disabled={busy}>
                {busy
                  ? t("Please wait…", "Patientez…")
                  : {
                      login: t("Sign in", "Connexion"),
                      register: t("Create account", "Créer un compte"),
                      forgot: t("Send the link", "Envoyer le lien"),
                      reset: t("Change password", "Changer le mot de passe"),
                    }[authMode]}{" "}
                <span>→</span>
              </button>
            </form>
            {authMode === "login" && (
              <div className="auth-switch">
                <button
                  onClick={() => {
                    setAuthError("");
                    setAuthMode("forgot");
                  }}
                >
                  {t("Forgot your password?", "Mot de passe oublié ?")}
                </button>
              </div>
            )}
            <div className="auth-switch">
              {authMode === "login"
                ? t("New around here?", "Nouveau ici ?")
                : t("Already have an account?", "Vous avez déjà un compte ?")}{" "}
              <button
                onClick={() => {
                  setAuthError("");
                  setAuthMode(authMode === "login" ? "register" : "login");
                }}
              >
                {authMode === "login"
                  ? t("Create an account", "Créer un compte")
                  : t("Sign in", "Connexion")}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function Field(props: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string | number;
  min?: string;
  max?: string;
  step?: string;
  minLength?: number;
  autoComplete?: string;
}) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <input
        name={props.name}
        type={props.type || "text"}
        required={props.required}
        defaultValue={props.defaultValue}
        min={props.min}
        max={props.max}
        step={props.step}
        minLength={props.minLength}
        autoComplete={props.autoComplete}
      />
    </label>
  );
}

function OrderCard({ order, language }: { order: Order; language: "en" | "fr" }) {
  const fr = language === "fr";
  const statusLabels: Record<string, string> = fr
    ? {
        PENDING: "EN ATTENTE",
        PAID: "PAYÉE",
        SHIPPED: "EXPÉDIÉE",
        CANCELLED: "ANNULÉE",
      }
    : {
        PENDING: "PENDING",
        PAID: "PAID",
        SHIPPED: "SHIPPED",
        CANCELLED: "CANCELLED",
      };
  return (
    <article className="order-card">
      <div className="order-summary">
        <div>
          <span className="order-number">
            {fr ? "COMMANDE" : "ORDER"} № {order.id}
          </span>
          <span className="order-date">
            {new Date(order.createdAt).toLocaleDateString(fr ? "fr-FR" : "en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </span>
        </div>
        <div className="order-total">
          <strong>{formatMoney(order.total, order.currency, language)}</strong>
          <span className={`status status-${order.status.toLowerCase()}`}>
            {statusLabels[order.status] || order.status}
          </span>
        </div>
      </div>
      <div className="order-line-items">
        {order.items.map((item) => (
          <div className="order-line" key={item.id}>
            <span>
              {item.product.name} <i>× {item.quantity}</i>
            </span>
            <span>{formatMoney(Number(item.price) * item.quantity, order.currency, language)}</span>
          </div>
        ))}
      </div>
      <div className="shipping-details">
        <b>{fr ? "Paiement à la livraison" : "Cash on delivery"}</b>
        {(order.address || order.shippingName) && (
          <>
            <b>{order.shippingName}</b>
            <span>
              {order.address}, {order.city} {order.postalCode} · {order.phone}
            </span>
          </>
        )}
      </div>
    </article>
  );
}

export default App;
