import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "@/context/theme";
import { LangProvider } from "@/context/lang";
import { CurrencyProvider } from "@/context/currency";
import { AuthProvider } from "@/context/auth";
import { CartProvider } from "@/context/cart";
import { db } from "@/data/store";
import { App, Toaster } from "@/App";
import "./styles.css";

async function boot() {
  // Load (and seed on first run) all data before first paint.
  await db.ready;
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <BrowserRouter>
        <ThemeProvider>
          <LangProvider>
            <CurrencyProvider>
              <AuthProvider>
                <CartProvider>
                  <App />
                  <Toaster position="top-center" richColors />
                </CartProvider>
              </AuthProvider>
            </CurrencyProvider>
          </LangProvider>
        </ThemeProvider>
      </BrowserRouter>
    </StrictMode>,
  );

  // PWA service worker (F25)
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* offline support optional */
    });
  }
}

void boot();
