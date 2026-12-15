import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  XCircle,
} from 'lucide-react';
import {
  subscribeOrderById,
  subscribeRiderTracking,
} from '../services/firestoreService';
import type { OrderRecord, RiderTrackingRecord } from '../types/order';
import { ORDER_TIMELINE_STEPS } from '../utils/checkoutLogic';
import { OrderTrackingMap } from './OrderTrackingMap';

interface OrderTrackingViewProps {
  orderId: string;
  onBackToOrders: () => void;
}

export function OrderTrackingView({
  orderId,
  onBackToOrders,
}: OrderTrackingViewProps) {
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [rider, setRider] = useState<RiderTrackingRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsubOrder = subscribeOrderById(orderId, (data) => {
      setOrder(data);
      setLoading(false);
    });
    const unsubRider = subscribeRiderTracking(orderId, (track) => {
      setRider(track);
    });
    return () => {
      unsubOrder();
      unsubRider();
    };
  }, [orderId]);

  if (loading) {
    return (
      <section className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-[#0B192C]/65">
        Loading live order status...
      </section>
    );
  }

  if (!order) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-8">
          <h1 className="font-display text-xl font-bold text-[#0B192C]">
            Order not found
          </h1>
          <button
            type="button"
            onClick={onBackToOrders}
            className="mt-4 px-4 py-2 rounded-xl bg-[#0B192C] text-white text-sm font-semibold cursor-pointer"
          >
            Back to My Orders
          </button>
        </div>
      </section>
    );
  }

  const activeStepIdx = ORDER_TIMELINE_STEPS.indexOf(order.orderStatus);
  const isCancelled = order.orderStatus === 'Cancelled';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <button
        type="button"
        onClick={onBackToOrders}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B192C]/75 hover:text-[#E85D04] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>All Orders</span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0B192C] text-white rounded-2xl p-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#FFB703] font-semibold">
            Nanban Atho Kadai · Live Order Status
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1 tabular-nums">
            {order.orderNumber}
          </h1>
          <p className="text-xs text-white/75 mt-1">
            Payment:{' '}
            {order.paymentStatus === 'pending'
              ? 'PENDING VERIFICATION'
              : order.paymentStatus.toUpperCase()}
            {order.upiTransactionId
              ? ` · UPI Ref ${order.upiTransactionId}`
              : ''}
            {order.paymentPhone ? ` · Paid to ${order.paymentPhone}` : ''}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs text-white/70">Current Stage</p>
          <p className="font-display text-xl font-bold text-[#FFB703]">
            {order.orderStatus}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timeline + Receipt */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[#0B192C] mb-4">
              Order Progress
            </h2>

            {isCancelled ? (
              <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
                <XCircle
                  className="w-5 h-5 text-red-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-red-900">
                    Order Cancelled
                  </p>
                  <p className="text-xs text-red-800 mt-1">
                    {order.rejectionReason ||
                      'This order was cancelled. For UPI payment assistance, call 8825507957.'}
                  </p>
                </div>
              </div>
            ) : (
              <ol className="space-y-4">
                {ORDER_TIMELINE_STEPS.map((step, index) => {
                  const completed = index <= activeStepIdx;
                  const isCurrent = index === activeStepIdx;
                  return (
                    <li key={step} className="flex items-start gap-3">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          completed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#FAF8F5] border border-[#0B192C]/20 text-[#0B192C]/40'
                        }`}
                      >
                        {completed ? (
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div>
                        <p
                          className={`text-sm ${
                            isCurrent
                              ? 'font-bold text-[#E85D04]'
                              : completed
                                ? 'font-semibold text-[#0B192C]'
                                : 'text-[#0B192C]/45'
                          }`}
                        >
                          {step}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Delivery Details & Receipt */}
          <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-6 shadow-xs space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0B192C]">
              Receipt & Delivery Details
            </h2>
            <div className="text-xs text-[#0B192C]/80 space-y-1">
              <p className="font-semibold text-[#0B192C] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#E85D04]" aria-hidden="true" />
                <span>{order.deliveryAddress}</span>
              </p>
              {order.deliveryLandmark && (
                <p className="text-[#0B192C]/60">
                  Landmark: {order.deliveryLandmark}
                </p>
              )}
              {order.specialInstructions && (
                <p className="text-[#0B192C]/65">
                  Note: {order.specialInstructions}
                </p>
              )}
            </div>

            <ul className="divide-y divide-[#0B192C]/8 text-sm">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="py-2 flex items-center justify-between"
                >
                  <span>
                    {item.englishName} × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">
                    ₹{item.priceInr * item.quantity}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-[#0B192C]/10 pt-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">₹{order.subtotalInr}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery ({order.roundedDistanceKm} km)</span>
                <span className="tabular-nums">
                  {order.deliveryFeeInr === 0 ? 'FREE' : `₹${order.deliveryFeeInr}`}
                </span>
              </div>
              {order.discountInr > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Offer Discount</span>
                  <span className="tabular-nums">-₹{order.discountInr}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#0B192C] pt-1">
                <span>Total Paid</span>
                <span className="tabular-nums">₹{order.totalInr}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Map + Real Rider Dispatch Card */}
        <div className="lg:col-span-7 space-y-4">
          <OrderTrackingMap
            deliveryLat={order.deliveryLat}
            deliveryLng={order.deliveryLng}
            riderTracking={rider}
          />

          <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-5 shadow-xs">
            {rider ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <Bike className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                      Delivery Partner Assigned
                    </p>
                    <p className="font-display text-base font-bold text-[#0B192C]">
                      {rider.driverName}
                    </p>
                    <p className="text-xs text-[#0B192C]/65">
                      {rider.note || 'On the way from Tiruvottiyur'} · Updated{' '}
                      {rider.updatedAt?.toDate
                        ? rider.updatedAt.toDate().toLocaleTimeString('en-IN')
                        : 'recently'}
                    </p>
                  </div>
                </div>
                <a
                  href={`tel:${rider.driverPhone}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5 text-[#FFB703]" aria-hidden="true" />
                  <span>{rider.driverPhone}</span>
                </a>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] text-[#E85D04] flex items-center justify-center shrink-0">
                  <Bike className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    Delivery Partner Location Pending Dispatch
                  </p>
                  <p className="text-xs text-[#0B192C]/65">
                    Real rider GPS coordinates appear automatically here as soon
                    as our kitchen dispatches your order from Nanban Atho Kadai.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
