
import { Link } from 'react-router-dom';
import { User, LogOut, CheckCircle2, ShieldCheck, Mail, Calendar, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AccountPage() {
  const { customer, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 animate-pulse text-center">
          <div className="w-12 h-12 bg-gray-200 rounded-full mx-auto mb-4"></div>
          <div className="h-6 w-40 bg-gray-200 rounded mx-auto mb-2"></div>
          <div className="h-4 w-60 bg-gray-100 rounded mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="max-w-md mx-auto py-16 px-4">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <User className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Sign In Required</h1>
          <p className="text-xs text-gray-500 mb-6 leading-relaxed">
            Please log in to view your customer account dashboard, order history, and print files.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              to="/login"
              className="w-full bg-[#173424] hover:bg-[#122b1d] text-white py-2.5 rounded-lg text-xs font-bold transition-colors"
            >
              Sign In to Account
            </Link>
            <Link to="/signup" className="text-xs font-semibold text-emerald-800 hover:underline py-1">
              Create an Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6">
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs mb-8">
        <div className="bg-[#173424] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-emerald-800 text-emerald-300 font-extrabold text-xl flex items-center justify-center border-2 border-emerald-600/40">
              {(customer.name ? customer.name[0] : customer.email[0]).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold">{customer.name || 'Commercial Customer'}</h1>
              <p className="text-xs text-emerald-200/80 mt-0.5">{customer.email}</p>
            </div>
          </div>

          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 rounded-lg transition-colors border border-white/15 self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">
            Account Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mb-8">
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-3">
              <Mail className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Email Address</span>
                <span className="font-semibold text-gray-800">{customer.email}</span>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Account Status</span>
                <span className="font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified Session
                </span>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-3">
              <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Member Since</span>
                <span className="font-semibold text-gray-800">
                  {new Date(customer.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-3">
              <User className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Customer ID</span>
                <span className="font-mono text-gray-700 text-[11px] truncate block max-w-[180px]">{customer.id}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-6 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-sm text-gray-900">Need Visiting Cards?</h3>
              <p className="text-xs text-gray-500">Configure new shapes and upload print-ready files directly to our press queue.</p>
            </div>
            <Link
              to="/visiting-cards"
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#173424] hover:bg-[#122b1d] text-white px-4 py-2.5 rounded-lg transition-colors"
            >
              <span>Go to Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
