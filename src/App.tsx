import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { BagProvider } from './lib/bag';
import { ShopProvider } from './lib/shop';
import Home from './pages/Home';

const ProductPage = lazy(() => import('./pages/ProductPage'));
const BagPage = lazy(() => import('./pages/BagPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrderPage = lazy(() => import('./pages/OrderPage'));
const NotFound = lazy(() => import('./pages/NotFound'));
const TermsPage = lazy(() => import('./pages/TermsPage'));

function PageFallback() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="skeleton h-8 w-48" />
      <div className="skeleton mt-6 h-72 w-full" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ShopProvider>
        <BagProvider>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="bouquet/:slug" element={<ProductPage />} />
                <Route path="bag" element={<BagPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="order/:token" element={<OrderPage />} />
                <Route path="terms" element={<TermsPage />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </BagProvider>
      </ShopProvider>
    </BrowserRouter>
  );
}
