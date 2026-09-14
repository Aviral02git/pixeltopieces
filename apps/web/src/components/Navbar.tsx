import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Layers, ShoppingCart, LogIn, LogOut, UserCheck, Printer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const location = useLocation();
  const { customer, loading, logout } = useAuth();
  const { items, openDrawer } = useCart();

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    await logout();
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Commercial Press Badging */}
        <Link to="/" className="flex items-center gap-3 group focus:outline-none">
          <div className="w-9 h-9 rounded-lg bg-[#173424] flex items-center justify-center text-white shadow-xs group-hover:bg-[#122b1d] transition-colors">
            <Layers className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-lg text-gray-900 tracking-tight leading-none">
              Pixel<span className="text-emerald-700">To</span>Pieces
            </span>
            <span className="text-[10px] uppercase font-semibold text-gray-400 tracking-wider mt-0.5">
              Commercial Press
            </span>
          </div>
        </Link>

        {/* Primary Navigation Links */}
        <nav className="hidden md:flex items-center gap-8">
          <Link
            to="/"
            className={`text-sm font-semibold transition-colors py-1 relative ${
              isActive('/') && location.pathname === '/'
                ? 'text-[#173424] border-b-2 border-[#173424]'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Home
          </Link>
          <Link
            to="/visiting-cards"
            className={`text-sm font-semibold transition-colors py-1 relative ${
              isActive('/visiting-cards')
                ? 'text-[#173424] border-b-2 border-[#173424]'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Visiting Cards
          </Link>
          <Link
            to="/about"
            className={`text-sm font-semibold transition-colors py-1 relative ${
              isActive('/about')
                ? 'text-[#173424] border-b-2 border-[#173424]'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            About
          </Link>
          <Link
            to="/contact"
            className={`text-sm font-semibold transition-colors py-1 relative ${
              isActive('/contact')
                ? 'text-[#173424] border-b-2 border-[#173424]'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Contact
          </Link>
          {customer?.role === 'ADMIN' && (
            <Link
              to="/admin/production"
              className={`text-sm font-bold transition-colors py-1 relative flex items-center gap-1.5 ${
                isActive('/admin')
                  ? 'text-purple-800 border-b-2 border-purple-800'
                  : 'text-purple-700 hover:text-purple-900'
              }`}
            >
              <Printer className="w-4 h-4 text-purple-600" />
              <span>Pressroom Queue</span>
            </Link>
          )}
        </nav>

        {/* Auth & Cart Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {loading ? (
            <div className="h-8 w-24 bg-gray-100 animate-pulse rounded-md"></div>
          ) : customer ? (
            /* Logged-In State */
            <div className="flex items-center gap-2 sm:gap-3">
              {customer.role === 'ADMIN' && (
                <Link
                  to="/admin/production"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2.5 py-1.5 rounded-full transition-colors md:hidden"
                  title="Heidelberg Production Queue"
                >
                  <Printer className="w-3.5 h-3.5 text-purple-600" />
                  <span>Queue</span>
                </Link>
              )}
              <Link
                to="/account"
                className="flex items-center gap-2 text-xs font-semibold text-gray-800 bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200/60 px-3 py-1.5 rounded-full transition-colors"
                title={`Logged in as ${customer.email}`}
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span className="max-w-[120px] sm:max-w-[160px] truncate">
                  {customer.name || customer.email.split('@')[0]}
                </span>
              </Link>

              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-rose-600 p-1.5 rounded-md hover:bg-gray-100 transition-colors"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          ) : (
            /* Logged-Out State */
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#173424] px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <LogIn className="w-4 h-4 text-gray-500" />
                <span>Log in</span>
              </Link>
              <Link
                to="/signup"
                className="hidden sm:inline-flex text-xs font-semibold bg-[#173424] hover:bg-[#122b1d] text-white px-3.5 py-2 rounded-lg transition-colors shadow-xs"
              >
                Sign Up
              </Link>
            </div>
          )}

          {/* Cart Icon with Live Badge & Drawer Trigger */}
          <div className="h-5 w-px bg-gray-200 mx-1 hidden sm:block"></div>
          <button
            type="button"
            onClick={openDrawer}
            className="text-gray-600 hover:text-[#173424] p-2 rounded-lg hover:bg-gray-100 transition-colors relative"
            title={`Production Cart (${items.length} ${items.length === 1 ? 'item' : 'items'})`}
            aria-label="Open Shopping Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {items.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-emerald-700 text-white text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-white">
                {items.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
