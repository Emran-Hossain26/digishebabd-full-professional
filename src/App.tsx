import { useEffect } from "react";
import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { Toaster } from "@/components/ui/sonner";

import { Home } from "@/pages/home";
import { Shop } from "@/pages/shop";
import { ProductPage } from "@/pages/product";
import { CartPage } from "@/pages/cart";
import { CheckoutPage } from "@/pages/checkout";
import { OrderConfirmPage } from "@/pages/order-confirm";
import { TrackOrderPage } from "@/pages/track-order";
import { AuthPage } from "@/pages/auth";
import { AccountPage } from "@/pages/account";
import { AboutPage } from "@/pages/about";
import { ContactPage } from "@/pages/contact";
import { FaqPage } from "@/pages/faq";
import { BlogPage } from "@/pages/blog";
import { BlogPostPage } from "@/pages/blog-post";
import { ContentPage } from "@/pages/content-page";
import { ComparePage } from "@/pages/compare";
import { NotFoundPage } from "@/pages/not-found";
import { AdminApp } from "@/pages/admin/AdminApp";
import { LiveChat } from "@/components/site/livechat";

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <LiveChat />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order/:code" element={<OrderConfirmPage />} />
        <Route path="/track-order" element={<TrackOrderPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/page/:slug" element={<ContentPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/admin/*" element={<AdminApp />} />
    </Routes>
  );
}

export { Toaster };
