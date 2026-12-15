import { useEffect, useState } from 'react';
import { ArrowRight, Clock, Package, Receipt } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { subscribeCustomerOrders } from '../services/firestoreService';
import type { OrderRecord } from '../types/order';

interface MyOrdersPageProps {
  onOpenAuth: () => void;
  onSelectOrder: (orderId: string) => void;
  onBrowseMenu: () => void;
}

export function MyOrdersPage({
  onOpenAuth,
  onSelectOrder,
  onBrowseMenu,
}: MyOrdersPageProps) {
  const { user, authReady } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeCustomerOrders(user.uid, (list) => {
      setOrders(list);
      setLoading(false);
    });
    return unsub;
  }, [authReady, user]);

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-8 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#0B192C]/10 flex items-center justify-center mx-auto mb-4">
            <Package className="w-6 h-6 text-[#E85D04]" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B192C]">
            My Orders
          </h1>
          <p className="text-sm text-[#0B192C]/70 mt-2">
            Sign in with your phone number OTP or Google account to view your
            order history and live kitchen progress.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold cursor-pointer"
          >
            Sign In to View Orders
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#E85D04]">
          Order History & Tracking
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C]">
          My Orders
        </h1>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-10 text-center text-sm text-[#0B192C]/65">
          Loading your orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-10 text-center">
          <Receipt
            className="w-8 h-8 text-[#E85D04] mx-auto mb-3"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-bold text-[#0B192C]">
            No orders placed yet
          </h2>
          <p className="text-sm text-[#0B192C]/65 mt-1">
            Order fresh Burmese Atho, Mohinga, or Bejjiyo Masala and track every
            step live here.
          </p>
          <button
            type="button"
            onClick={onBrowseMenu}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#E85D04] text-white text-sm font-semibold hover:bg-[#D94E00] cursor-pointer"
          >
            Explore Food Menu
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="bg-white rounded-2xl border border-[#0B192C]/10 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display font-bold text-base text-[#0B192C] tabular-nums">
                    {order.orderNumber}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${
                      order.orderStatus === 'Delivered'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : order.orderStatus === 'Cancelled'
                          ? 'bg-red-50 text-red-800 border border-red-200'
                          : 'bg-amber-50 text-[#E85D04] border border-amber-200'
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                <p className="text-xs text-[#0B192C]/75">
                  {order.items
                    .map((i) => `${i.englishName} × ${i.quantity}`)
                    .join(', ')}
                </p>

                <p className="text-xs text-[#0B192C]/55 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {order.createdAt?.toDate
                      ? order.createdAt.toDate().toLocaleString('en-IN')
                      : 'Just now'}{' '}
                    · {order.distanceKm} km · UPI:{' '}
                    {order.paymentStatus === 'pending'
                      ? 'Pending verification'
                      : order.paymentStatus}
                    {order.upiTransactionId
                      ? ` (${order.upiTransactionId})`
                      : ''}
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <span className="font-display text-lg font-bold text-[#0B192C] tabular-nums">
                  ₹{order.totalInr}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectOrder(order.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] cursor-pointer"
                >
                  <span>Track Order</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
