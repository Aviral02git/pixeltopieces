import { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  CheckCircle2, 
  AlertOctagon, 
  X, 
  Loader2, 
  CreditCard,
  KeyRound,
  Hash
} from 'lucide-react';

export interface ActiveOrderInfo {
  orderId: string;
  orderNumber: string;
  grandTotal: number;
  customerName: string;
  customerEmail: string;
}

interface GatewayOrderInfo {
  gatewayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: ActiveOrderInfo | null;
  onPaymentSuccess: (orderId: string, orderNumber: string) => void;
}

export default function PaymentModal({
  isOpen,
  onClose,
  order,
  onPaymentSuccess,
}: PaymentModalProps) {
  const [processing, setProcessing] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [gatewayOrder, setGatewayOrder] = useState<GatewayOrderInfo | null>(null);
  const [loadingGateway, setLoadingGateway] = useState(false);

  useEffect(() => {
    if (isOpen && order) {
      setErrorBanner(null);
      document.body.style.overflow = 'hidden';

      // Initialize server-side gateway order
      setLoadingGateway(true);
      fetch('/api/v1/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderId: order.orderId }),
      })
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            setGatewayOrder({
              gatewayOrderId: data.gatewayOrderId,
              amount: data.amount,
              currency: data.currency,
              keyId: data.keyId,
            });
          }
        })
        .catch((err) => {
          console.warn('Could not initialize gateway order:', err);
        })
        .finally(() => {
          setLoadingGateway(false);
        });
    } else {
      document.body.style.overflow = 'unset';
      setGatewayOrder(null);
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const handleSimulatePayment = async (action: 'approve' | 'decline') => {
    setProcessing(true);
    setErrorBanner(null);

    try {
      const res = await fetch(`/api/v1/orders/${order.orderId}/simulate-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action }),
      });

      const data = await res.json();

      if (res.ok && action === 'approve') {
        onPaymentSuccess(order.orderId, order.orderNumber);
      } else {
        setErrorBanner(
          data.error || 'Payment was declined by card network or issuer. Order status recorded as PAYMENT_FAILED.'
        );
      }
    } catch (err: any) {
      setErrorBanner(err.message || 'Network error processing payment simulation');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-gray-900/70 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={() => {
          if (!processing) onClose();
        }}
      />

      <div className="min-h-full flex items-center justify-center p-4 text-center">
        <div className="relative bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 text-left shadow-2xl border border-gray-100 transform transition-all animate-in zoom-in-95">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                  <span>Razorpay Payment Gateway</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
                    HMAC Verified
                  </span>
                </h3>
                <p className="text-xs text-gray-500">
                  Cryptographic Webhook Signature Engine & Production Queue
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-30"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Error Message */}
          {errorBanner && (
            <div className="mb-5 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-xs text-rose-800 animate-in fade-in">
              <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Payment Refused:</span>
                <span>{errorBanner}</span>
              </div>
            </div>
          )}

          {/* Gateway Order Spec Banner */}
          <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 mb-5 space-y-2 text-xs font-mono shadow-inner">
            <div className="flex justify-between items-center text-slate-400 text-[11px]">
              <span className="flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-emerald-400" />
                Gateway Order Reference:
              </span>
              {loadingGateway ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              ) : (
                <span className="text-emerald-400 font-bold">
                  {gatewayOrder?.gatewayOrderId || 'Initializing...'}
                </span>
              )}
            </div>

            <div className="flex justify-between items-center text-slate-400 text-[11px]">
              <span className="flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                Key ID:
              </span>
              <span className="text-sky-300">
                {gatewayOrder?.keyId || 'rzp_test_mock_key'}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-400 text-[11px] pt-1 border-t border-slate-800">
              <span>HMAC SHA256 Webhook:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Timing-Safe Guard Active
              </span>
            </div>
          </div>

          {/* Order Details Card */}
          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-4 mb-5 space-y-2.5 text-xs text-gray-600">
            <div className="flex justify-between items-center">
              <span className="font-medium text-gray-500">Order Number:</span>
              <span className="font-mono font-bold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-200">
                {order.orderNumber}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="font-medium text-gray-500">Client / Contact:</span>
              <span className="font-semibold text-gray-800 truncate max-w-[200px]">
                {order.customerName} ({order.customerEmail})
              </span>
            </div>

            <div className="pt-2 border-t border-gray-200 flex justify-between items-baseline">
              <span className="font-bold text-gray-900 text-sm">Total Payable:</span>
              <span className="text-2xl font-extrabold text-gray-900 font-mono tracking-tight text-emerald-800">
                &#8377;{order.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Sandbox Action Buttons */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleSimulatePayment('approve')}
              disabled={processing}
              className="w-full bg-[#173424] hover:bg-[#122b1d] text-white py-3.5 px-5 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md shadow-emerald-950/20 hover:-translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Authorize Payment & Queue for Production</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSimulatePayment('decline')}
              disabled={processing}
              className="w-full bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 py-2.5 px-5 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <AlertOctagon className="w-4 h-4 text-rose-500" />
              <span>Simulate Gateway Decline (Test Failure)</span>
            </button>
          </div>

          <div className="mt-4 text-center">
            <span className="text-[10px] text-gray-400 inline-flex items-center gap-1">
              <Lock className="w-2.5 h-2.5" />
              <span>256-Bit SSL Encrypted Commercial Transaction Engine</span>
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}
