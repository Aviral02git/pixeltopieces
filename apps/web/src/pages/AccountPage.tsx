import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, 
  LogOut, 
  CheckCircle2, 
  ShieldCheck, 
  Mail, 
  Calendar, 
  ArrowRight, 
  Package, 
  Clock, 
  MapPin, 
  ExternalLink,
  Receipt,
  FileCheck2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  options: {
    shape?: string;
    finish?: string;
    [key: string]: any;
  } | null;
  artworkFileId: string;
}

interface OrderAddress {
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  gstin?: string;
}

interface CustomerOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  status: string;
  subtotal: number;
  shippingFee: number;
  taxAmount: number;
  grandTotal: number;
  shippingMethod: string;
  paymentMethod: string;
  paymentId?: string;
  createdAt: string;
  items: OrderItem[];
  address: OrderAddress | null;
}

export default function AccountPage() {
  const { customer, loading: authLoading, logout } = useAuth();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) {
      setOrdersLoading(false);
      return;
    }

    let isMounted = true;
    const fetchOrders = async () => {
      try {
        setOrdersLoading(true);
        const res = await fetch('/api/v1/orders/my-orders', {
          credentials: 'include',
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch orders: HTTP ${res.status}`);
        }

        const data = await res.json();
        if (isMounted) {
          setOrders(data.orders || []);
          setOrdersError(null);
        }
      } catch (err: any) {
        console.error('Error fetching customer orders:', err);
        if (isMounted) {
          setOrdersError('Unable to load order history. Please try refreshing.');
        }
      } finally {
        if (isMounted) {
          setOrdersLoading(false);
        }
      }
    };

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, [customer]);

  if (authLoading) {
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PRODUCTION_QUEUED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
            Production Queued
          </span>
        );
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Paid
          </span>
        );
      case 'PREFLIGHT_PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3" />
            Preflight Proofing
          </span>
        );
      case 'SHIPPED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Package className="w-3 h-3" />
            Shipped
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" />
            Pending Payment
          </span>
        );
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
      {/* Customer Header */}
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
            className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 rounded-lg transition-colors border border-white/15 self-start sm:self-auto cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>

        {/* Account Quick Facts */}
        <div className="p-6 sm:p-8">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">
            Commercial Account Credentials
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-3">
              <Mail className="w-4 h-4 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Email</span>
                <span className="font-semibold text-gray-800 truncate block">{customer.email}</span>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Security</span>
                <span className="font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified Session
                </span>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-3">
              <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Member Since</span>
                <span className="font-semibold text-gray-800">
                  {new Date(customer.created_at).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-3">
              <User className="w-4 h-4 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <span className="text-gray-400 block text-[10px] uppercase font-bold">Customer ID</span>
                <span className="font-mono text-gray-700 text-[10px] truncate block">{customer.id}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Commercial Orders Section */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs mb-8">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-emerald-800" />
            <h2 className="text-base font-bold text-gray-900">Commercial Production Orders</h2>
          </div>
          <Link
            to="/visiting-cards"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline"
          >
            <span>New Print Job</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="p-6">
          {ordersLoading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="p-5 border border-gray-100 rounded-xl animate-pulse bg-gray-50/50">
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-3"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-gray-100 rounded w-1/3"></div>
                </div>
              ))}
            </div>
          ) : ordersError ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {ordersError}
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto mb-4 border border-emerald-100">
                <Receipt className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 mb-1">No Commercial Orders Yet</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mb-6 leading-relaxed">
                Place your first bulk visiting card order with high-precision Heidelberg offset printing, custom die-cut shapes, and direct factory pricing.
              </p>
              <Link
                to="/visiting-cards"
                className="inline-flex items-center gap-2 bg-[#173424] hover:bg-[#122b1d] text-white px-5 py-2.5 rounded-lg text-xs font-bold transition-colors shadow-xs"
              >
                <span>Browse Visiting Cards</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="border border-gray-200 rounded-xl overflow-hidden hover:border-emerald-700/50 transition-colors shadow-xs"
                >
                  {/* Order Header */}
                  <div className="bg-gray-50/80 px-5 py-3.5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-gray-400 block">Order</span>
                        <span className="font-mono font-bold text-xs text-gray-900">{order.orderNumber}</span>
                      </div>
                      <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-gray-400 block">Date Placed</span>
                        <span className="text-xs font-medium text-gray-700">
                          {new Date(order.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-gray-400 block">Dispatch City</span>
                        <span className="text-xs font-medium text-gray-700 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-700" />
                          {order.address?.city ? `${order.address.city}, ${order.address.state}` : 'Commercial Hub'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {getStatusBadge(order.status)}
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-gray-400 block">Total</span>
                        <span 
                          className="font-bold text-sm text-gray-900"
                          dangerouslySetInnerHTML={{
                            __html: `&#8377;${order.grandTotal.toLocaleString('en-IN', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Order Items List */}
                  <div className="p-5">
                    <div className="divide-y divide-gray-100">
                      {order.items.map((item) => (
                        <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-800 shrink-0 font-bold text-xs">
                              {item.quantity >= 1000 ? `${item.quantity / 1000}k` : item.quantity}
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-gray-900">{item.productName}</h4>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <span className="inline-flex items-center text-[11px] font-medium text-gray-600 bg-gray-100 px-2 py-0.5 rounded capitalize">
                                  {item.options?.shape || 'Standard'} Die-Cut
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                                  <FileCheck2 className="w-3 h-3" />
                                  Proof: {item.artworkFileId.substring(0, 8)}...
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right sm:self-center">
                            <span className="text-xs text-gray-500 block">
                              {item.quantity.toLocaleString()} @ &#8377;{item.unitPrice.toFixed(2)}/card
                            </span>
                            <span 
                              className="font-semibold text-xs text-gray-900"
                              dangerouslySetInnerHTML={{
                                __html: `&#8377;${item.totalPrice.toLocaleString('en-IN', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Card Actions */}
                    <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-[11px] text-gray-500 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>Offset Press Schedule: 350 GSM Art Card Stock</span>
                      </div>
                      <Link
                        to={`/order-confirmed/${order.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100/80 px-3.5 py-1.5 rounded-lg border border-emerald-200/60 transition-colors"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>View Confirmation / Invoice</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
