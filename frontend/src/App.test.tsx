import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("axios", () => ({
  default: {
    create: vi.fn(() => api),
    isAxiosError: (error: unknown) =>
      typeof error === "object" && error !== null && "isAxiosError" in error,
  },
}));

const products = [
  {
    id: 7,
    name: "Stoneware cup",
    description: "Hand-thrown ceramic",
    category: "Home",
    price: "12.50",
    priceXof: 7500,
    stock: 5,
    images: [],
  },
  {
    id: 8,
    name: "Linen throw",
    description: "Soft woven linen",
    category: "Textiles",
    price: "32.00",
    priceXof: null,
    stock: 3,
    images: [],
  },
];

const customer = { id: 41, email: "shopper@example.com", role: "CLIENT" as const };

afterEach(cleanup);

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("marketplace-language", "en");
  api.get.mockImplementation((path: string) => {
    if (path === "/products") return Promise.resolve({ data: products });
    if (path === "/auth/me") {
      return Promise.reject({
        isAxiosError: true,
        response: { status: 401 },
      });
    }
    if (path === "/site-content") {
      return Promise.resolve({
        data: {
          settings: { email: "hello@example.com", phones: ["+226 70 00 00 01"], whatsapp: null },
        },
      });
    }
    if (path === "/orders") return Promise.resolve({ data: [] });
    throw new Error(`Unexpected GET ${path}`);
  });
  api.post.mockImplementation((path: string) => {
    if (path === "/auth/login" || path === "/auth/register") {
      return Promise.resolve({ data: { user: customer } });
    }
    if (path === "/auth/forgot-password" || path === "/auth/reset-password") {
      return Promise.resolve({ data: { ok: true } });
    }
    if (path === "/auth/logout") return Promise.resolve({ data: { ok: true } });
    throw new Error(`Unexpected POST ${path}`);
  });
});

describe("marketplace storefront", () => {
  it("loads products and filters them by search text", async () => {
    render(<App />);

    expect(await screen.findByText("Stoneware cup")).toBeInTheDocument();
    expect(screen.getByText("Linen throw")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Search products" }), {
      target: { value: "linen" },
    });

    expect(screen.getByText("Linen throw")).toBeInTheDocument();
    expect(screen.queryByText("Stoneware cup")).not.toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/products");
  });

  it("switches the storefront language and persists the theme preference", async () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Switch language" })[0]);
    expect(await screen.findByText("Découvrir la collection")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("fr");

    fireEvent.click(screen.getByRole("button", { name: "Passer au thème sombre" }));
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("dark");
      expect(localStorage.getItem("marketplace-theme")).toBe("dark");
    });
    expect(screen.getByRole("button", { name: "Passer au thème clair" })).toBeInTheDocument();
  });

  it("opens in French for a new visitor", async () => {
    localStorage.clear();
    render(<App />);
    expect(await screen.findByText("Découvrir la collection")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("fr");
  });

  it("shows CFA prices first and switches to dollars", async () => {
    render(<App />);
    const card = (name: string) => within(screen.getByText(name).closest("article") as HTMLElement);

    await screen.findByText("Stoneware cup");
    expect(card("Stoneware cup").getByText(/7,500/)).toBeInTheDocument();
    expect(card("Linen throw").getByText("Price on request")).toBeInTheDocument();
    expect(card("Linen throw").getByRole("button", { name: /Unavailable/ })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Show prices in US dollars" }));
    expect(card("Stoneware cup").getByText("$12.50")).toBeInTheDocument();
    expect(card("Linen throw").getByText("$32.00")).toBeInTheDocument();
    expect(localStorage.getItem("marketplace-currency")).toBe("USD");
  });

  it("adds a product to the basket and prompts guests to sign in at checkout", async () => {
    render(<App />);

    const productCard = await screen.findByText("Stoneware cup");
    const addButton = within(productCard.closest("article") as HTMLElement).getByRole("button", {
      name: /Add to bag/i,
    });
    fireEvent.click(addButton);
    await waitFor(() => {
      expect(
        screen
          .getAllByRole("button", { name: "Open basket" })
          .some((button) => button.textContent?.includes("1")),
      ).toBe(true);
    });
    const basketButton = screen
      .getAllByRole("button", { name: "Open basket" })
      .find((button) => button.textContent?.includes("1"));
    if (!basketButton) throw new Error("Basket count did not update after adding a product");
    fireEvent.click(basketButton);

    const dialog = screen.getByRole("dialog", { name: "Good choices." });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText("Stoneware cup")).toBeInTheDocument();
    expect(
      within(dialog).getByText("Sign in or create an account to continue."),
    ).toBeInTheDocument();
  });

  it("shows the contact details set in the back office", async () => {
    render(<App />);
    expect(await screen.findByRole("link", { name: "+226 70 00 00 01" })).toHaveAttribute(
      "href",
      "tel:+22670000001",
    );
  });

  it("asks for a reset link, then sets a new password from it", async () => {
    render(<App />);
    fireEvent.click((await screen.findAllByRole("button", { name: "Sign in" }))[0]);
    fireEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: customer.email },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send the link/ }));
    expect(await screen.findByText(/reset link is on its way/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith("/auth/forgot-password", {
      email: customer.email,
      language: "en",
    });

    window.location.hash = "#reset=token-from-email";
    fireEvent.change(await screen.findByLabelText("New password"), {
      target: { value: "a brand new password" },
    });
    expect(window.location.hash).toBe("");
    fireEvent.click(screen.getByRole("button", { name: /Change password/ }));
    expect(await screen.findByText(/Password changed/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith("/auth/reset-password", {
      token: "token-from-email",
      password: "a brand new password",
    });
  });

  it("logs in without persisting an access token in browser storage", async () => {
    render(<App />);
    fireEvent.click((await screen.findAllByRole("button", { name: "Sign in" }))[0]);
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: customer.email },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "correct-password" },
    });
    const authForm = screen.getByLabelText("Email address").closest("form");
    if (!authForm) throw new Error("Sign-in form was not rendered");
    fireEvent.click(within(authForm).getByRole("button", { name: /Sign in →/i }));

    await waitFor(() => expect(screen.getByText(customer.email)).toBeInTheDocument());
    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: customer.email,
      password: "correct-password",
    });
    expect(localStorage.getItem("marketplace-token")).toBeNull();
    expect(localStorage.getItem("marketplace-user")).toBeNull();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/orders"));
  });
});
