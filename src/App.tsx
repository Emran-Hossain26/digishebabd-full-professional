import { Suspense, lazy, useEffect } from "react";
import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { MobileTabBar } from "@/components/site/mobile-nav";
import { CategoryPage } from "@/pages/category";
import { Toaster } from "@/components/ui/sonner";

import { Home } from "@/pages/home";
import { Shop } from "@/pages/shop";
import { SoftwarePage } from "@/pages/software";
import { SoftwareDetailPage } from "@/pages/software-detail";
import { ServicesPage } from "@/pages/services";
import { ServiceDetailPage } from "@/pages/service-detail";
import { DemoRequestPage } from "@/pages/demo-request";
import { ProductPage } from "@/pages/product";
import { ContactPage } from "@/pages/contact";
import { NotFoundPage } from "@/pages/not-found";
import { LiveChat } from "@/components/site/livechat";
import { CookieNotice } from "@/components/site/cookie-notice";

// Heavy or rarely visited areas load on demand so the first page stays small.
const AdminApp = lazy(() => import("@/pages/admin/AdminApp").then((m) => ({ default: m.AdminApp })));
const CartPage = lazy(() => import("@/pages/cart").then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import("@/pages/checkout").then((m) => ({ default: m.CheckoutPage })));
const OrderConfirmPage = lazy(() => import("@/pages/order-confirm").then((m) => ({ default: m.OrderConfirmPage })));
const TrackOrderPage = lazy(() => import("@/pages/track-order").then((m) => ({ default: m.TrackOrderPage })));
const SoftwareDemoPage = lazy(() => import("@/pages/software-demo").then((m) => ({ default: m.SoftwareDemoPage })));
const AuthPage = lazy(() => import("@/pages/auth").then((m) => ({ default: m.AuthPage })));
const AccountPage = lazy(() => import("@/pages/account").then((m) => ({ default: m.AccountPage })));
const AboutPage = lazy(() => import("@/pages/about").then((m) => ({ default: m.AboutPage })));
const FaqPage = lazy(() => import("@/pages/faq").then((m) => ({ default: m.FaqPage })));
const BlogPage = lazy(() => import("@/pages/blog").then((m) => ({ default: m.BlogPage })));
const BlogPostPage = lazy(() => import("@/pages/blog-post").then((m) => ({ default: m.BlogPostPage })));
const ContentPage = lazy(() => import("@/pages/content-page").then((m) => ({ default: m.ContentPage })));
const SupportPage = lazy(() => import("@/pages/support").then((m) => ({ default: m.SupportPage })));
const ComparePage = lazy(() => import("@/pages/compare").then((m) => ({ default: m.ComparePage })));

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (hash) return; // let in-page anchors scroll naturally
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, search, hash]);
  return null;
}

function PageFallback() {
  return <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm text-muted-foreground" role="status">Loading...</div>;
}

function SiteLayout() {
  return (
    <div className="app-pad flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
        Skip to content
      </a>
      <ScrollToTop />
      <Header />
      <main id="main" className="flex-1">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <MobileTabBar />
      <LiveChat />
      <CookieNotice />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/software/:slug/demo" element={<Suspense fallback={null}><SoftwareDemoPage /></Suspense>} />
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="/software" element={<SoftwarePage />} />
        <Route path="/software/category/:slug" element={<CategoryPage kind="software" />} />
        <Route path="/software/:slug" element={<SoftwareDetailPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/category/:slug" element={<CategoryPage kind="services" />} />
        <Route path="/services/:slug" element={<ServiceDetailPage />} />
        <Route path="/demo" element={<DemoRequestPage />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/category/:slug" element={<CategoryPage kind="shop" />} />
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order/:code" element={<OrderConfirmPage />} />
        <Route path="/track-order" element={<TrackOrderPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/page/:slug" element={<ContentPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<PageFallback />}>
            <AdminApp />
          </Suspense>
        }
      />
    </Routes>
  );
}

export { Toaster };
