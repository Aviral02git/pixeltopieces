import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import CartDrawer from './components/CartDrawer';
import HomePage from './pages/HomePage';
import CategoryPage from './pages/CategoryPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmedPage from './pages/OrderConfirmedPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AccountPage from './pages/AccountPage';
import ProductionQueuePage from './pages/admin/ProductionQueuePage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900 selection:bg-emerald-100 selection:text-emerald-900">
            <Navbar />
            <CartDrawer />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/visiting-cards" element={<CategoryPage />} />
                <Route path="/category/:category" element={<CategoryPage />} />
                <Route path="/visiting-cards/:slug" element={<ProductDetailPage />} />
                <Route path="/category/:category/:slug" element={<ProductDetailPage />} />
                
                {/* Sprint 5 Multi-Product Catalog Routes */}
                <Route path="/stationery/letterheads" element={<ProductDetailPage />} />
                <Route path="/marketing/flyers" element={<ProductDetailPage />} />
                <Route path="/envelopes/dl" element={<ProductDetailPage />} />
                <Route path="/:category/:slug" element={<ProductDetailPage />} />

                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/order-confirmed/:orderId" element={<OrderConfirmedPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/admin/production" element={<ProductionQueuePage />} />
              </Routes>
            </main>
            <footer className="bg-white border-t border-gray-200 py-10 text-xs text-gray-500">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 text-left">
                  <div className="space-y-3">
                    <div className="font-extrabold text-base text-gray-900 tracking-tight">
                      Pixel<span className="text-emerald-700">To</span>Pieces
                    </div>
                    <p className="text-gray-500 text-xs leading-relaxed">
                      Commercial Heidelberg offset printing facility in Bangalore. High-volume visiting cards, letterheads, flyers, envelopes, and automated CTP proofing.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 uppercase tracking-wider mb-3 text-[11px]">Print Catalog</h4>
                    <ul className="space-y-2">
                      <li>
                        <Link to="/visiting-cards" className="text-gray-600 hover:text-gray-900 transition-colors">
                          Visiting Cards
                        </Link>
                      </li>
                      <li>
                        <Link to="/stationery/letterheads" className="text-gray-600 hover:text-gray-900 transition-colors">
                          Corporate Letterheads (A4)
                        </Link>
                      </li>
                      <li>
                        <Link to="/marketing/flyers" className="text-gray-600 hover:text-gray-900 transition-colors">
                          Marketing Flyers (A5)
                        </Link>
                      </li>
                      <li>
                        <Link to="/envelopes/dl" className="text-gray-600 hover:text-gray-900 transition-colors">
                          Executive Envelopes (DL)
                        </Link>
                      </li>
                      <li>
                        <Link to="/cart" className="text-gray-600 hover:text-gray-900 transition-colors">
                          Production Cart
                        </Link>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 uppercase tracking-wider mb-3 text-[11px]">Company &amp; Press</h4>
                    <ul className="space-y-2">
                      <li>
                        <Link to="/about" className="text-gray-600 hover:text-gray-900 transition-colors">
                          About Heidelberg Press
                        </Link>
                      </li>
                      <li>
                        <Link to="/contact" className="text-gray-600 hover:text-gray-900 transition-colors">
                          Contact Press Support
                        </Link>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 uppercase tracking-wider mb-3 text-[11px]">Press Facility</h4>
                    <p className="text-gray-600 mb-2">Bangalore Production Hub</p>
                    <a href="mailto:teampixeltopieces@gmail.com" className="font-semibold text-emerald-700 hover:underline">
                      teampixeltopieces@gmail.com
                    </a>
                  </div>
                </div>
                <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                  <span className="font-medium text-gray-700">PixelToPieces In-House Precision Commercial Press</span>
                  <span>&copy; {new Date().getFullYear()} PixelToPieces &bull; All rights reserved.</span>
                </div>
              </div>
            </footer>
          </div>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
