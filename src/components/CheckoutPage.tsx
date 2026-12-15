import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  MapPin,
  Minus,
  Phone,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  PAYMENT_QR_IMAGE_URL,
  PAYMENT_UPI_NUMBER,
} from '../data/menuData';
import {
  createPendingOrder,
  saveCustomerAddress,
} from '../services/firestoreService';
import type { CartItem } from '../types/menu';
import {
  computeCheckoutBreakdown,
  generateOrderNumber,
  isValidUpiTransactionId,
  type ShopConfigData,
} from '../utils/checkoutLogic';
import type { ShopStatusResult } from '../utils/shopHours';
import {
  DeliveryLocationPicker,
  type SelectedDeliveryLocation,
} from './DeliveryLocationPicker';

interface CheckoutPageProps {
  cart: CartItem[];
  shopConfig: ShopConfigData;
  shopStatus: ShopStatusResult;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onClearCart: () => void;
  onOpenAuth: () => void;
  onBackToMenu: () => void;
  onOrderConfirmed: (orderId: string) => void;
}

export function CheckoutPage({
  cart,
  shopConfig,
  shopStatus,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onOpenAuth,
  onBackToMenu,
  onOrderConfirmed,
}: CheckoutPageProps) {
  const { user, profile, addresses, getIdToken, refreshCustomerData } =
    useAuth();

  const [customerName, setCustomerName] = useState(profile?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [selectedLoc, setSelectedLoc] =
    useState<SelectedDeliveryLocation | null>(null);
  const [addressInput, setAddressInput] = useState('');
  const [landmarkInput, setLandmarkInput] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [saveAddressChecked, setSaveAddressChecked] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      if (!customerName && profile.fullName) setCustomerName(profile.fullName);
      if (!customerPhone && profile.phone) setCustomerPhone(profile.phone);
    }
  }, [profile]);

  const prelimSubtotal = cart.reduce(
    (sum, entry) => sum + entry.item.priceInr * entry.quantity,
    0
  );

  const breakdown = computeCheckoutBreakdown(
    cart,
    selectedLoc ? selectedLoc.distanceKm : null,
    shopConfig
  );

  const handleApplySavedAddress = async (addr: (typeof addresses)[number]) => {
    setErrorMsg(null);
    setAddressInput(addr.fullAddress);
    setLandmarkInput(addr.landmark || '');
    try {
      const res = await fetch('/api/routes/delivery-distance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinationLat: addr.lat,
          destinationLng: addr.lng,
          subtotalInr: prelimSubtotal,
          freeDeliveryThresholdInr: shopConfig.freeDeliveryThresholdInr,
        }),
      });
      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (res.ok) {
        const data = (await res.json()) as {
          distanceKm: number;
          roundedKm: number;
          durationMinutes: number;
          deliverable: boolean;
          feeInr: number;
          reason?: string;
        };
        setSelectedLoc({
          lat: addr.lat,
          lng: addr.lng,
          address: addr.fullAddress,
          distanceKm: data.distanceKm,
          roundedDistanceKm: data.roundedKm,
          durationMinutes: data.durationMinutes,
          deliverable: data.deliverable,
          feeInr: data.feeInr,
          rejectionReason: data.reason,
        });
        return;
      }
    } catch {
      // Fallback: let interactive map compute route when user taps/moves pin
    }
    setSelectedLoc({
      lat: addr.lat,
      lng: addr.lng,
      address: addr.fullAddress,
      distanceKm: 1,
      roundedDistanceKm: 1,
      durationMinutes: 12,
      deliverable: true,
      feeInr: prelimSubtotal >= shopConfig.freeDeliveryThresholdInr ? 0 : 25,
    });
  };

  const handleCopyPaymentNumber = async () => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(PAYMENT_UPI_NUMBER);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const helper = document.createElement('textarea');
        helper.value = PAYMENT_UPI_NUMBER;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        copied = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedNumber(true);
      window.setTimeout(() => setCopiedNumber(false), 2000);
    }
  };

  const handlePlaceUpiOrder = async () => {
    setErrorMsg(null);

    if (!shopStatus.isOpen) {
      setErrorMsg(
        `${shopStatus.label}: Orders are accepted during shop hours (${shopConfig.openingTime} – ${shopConfig.closingTime} IST).`
      );
      return;
    }

    if (!user) {
      onOpenAuth();
      return;
    }

    if (!breakdown.meetsMinimumOrder) {
      setErrorMsg(
        `Minimum order value is ₹${shopConfig.minOrderInr}. Add ₹${breakdown.amountToMinimumInr} more.`
      );
      return;
    }

    if (!selectedLoc) {
      setErrorMsg('Please select your delivery location on the map above.');
      return;
    }

    if (!breakdown.deliverable) {
      setErrorMsg(
        breakdown.rejectionReason ||
          'Sorry! We currently deliver only within 5 km of Nanban Atho Kadai.'
      );
      return;
    }

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (!customerName.trim() || cleanPhone.length < 10) {
      setErrorMsg('Please enter your full name and a 10-digit mobile number.');
      return;
    }

    const finalAddress = (addressInput || selectedLoc.address).trim();
    if (finalAddress.length < 5) {
      setErrorMsg('Please enter your complete door number & street address.');
      return;
    }

    const cleanUtr = upiTransactionId.trim();
    if (!isValidUpiTransactionId(cleanUtr)) {
      setErrorMsg(
        'Please pay via the QR code or number 8825507957 and enter your 6–40 character UPI Transaction ID / UTR reference.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const idToken = await getIdToken();
      if (!idToken) {
        setErrorMsg('Session expired. Please sign in again.');
        setSubmitting(false);
        return;
      }

      if (saveAddressChecked) {
        await saveCustomerAddress(user.uid, {
          id: `addr_${Date.now()}`,
          label: 'Delivery Pin',
          fullAddress: finalAddress,
          landmark: landmarkInput.trim(),
          lat: selectedLoc.lat,
          lng: selectedLoc.lng,
          isDefault: addresses.length === 0,
        });
        await refreshCustomerData();
      }

      const validateRes = await fetch('/api/checkout/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          items: cart.map((entry) => ({
            id: entry.item.id,
            englishName: entry.item.englishName,
            priceInr: entry.item.priceInr,
            quantity: entry.quantity,
          })),
          distanceKm: selectedLoc.distanceKm,
          upiTransactionId: cleanUtr,
          flatDiscountActive: shopConfig.flatDiscountActive,
          flatDiscountAmountInr: shopConfig.flatDiscountAmountInr,
          flatDiscountThresholdInr: shopConfig.flatDiscountThresholdInr,
          freeDeliveryThresholdInr: shopConfig.freeDeliveryThresholdInr,
          minOrderInr: shopConfig.minOrderInr,
        }),
      });

      const validateData = (await validateRes.json()) as {
        valid?: boolean;
        error?: string;
        breakdown?: typeof breakdown;
      };

      if (!validateRes.ok || !validateData.valid || !validateData.breakdown) {
        setErrorMsg(
          validateData.error ||
            'Unable to validate order details. Please check your cart and UPI reference.'
        );
        setSubmitting(false);
        return;
      }

      const serverBreakdown = validateData.breakdown;
      const firestoreOrderId = `ord_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      const orderNumber = generateOrderNumber();

      await createPendingOrder(firestoreOrderId, {
        orderNumber,
        customerId: user.uid,
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        deliveryAddress: finalAddress,
        deliveryLandmark: landmarkInput.trim(),
        deliveryLat: selectedLoc.lat,
        deliveryLng: selectedLoc.lng,
        distanceKm: selectedLoc.distanceKm,
        roundedDistanceKm: serverBreakdown.roundedDistanceKm,
        items: cart.map((entry) => ({
          id: entry.item.id,
          tamilName: entry.item.tamilName,
          englishName: entry.item.englishName,
          priceInr: entry.item.priceInr,
          quantity: entry.quantity,
        })),
        subtotalInr: serverBreakdown.subtotalInr,
        deliveryFeeInr: serverBreakdown.deliveryFeeInr,
        discountInr: serverBreakdown.discountInr,
        totalInr: serverBreakdown.totalInr,
        specialInstructions: specialInstructions.trim(),
        upiTransactionId: cleanUtr,
        paymentPhone: PAYMENT_UPI_NUMBER,
      });

      onClearCart();
      setSubmitting(false);
      onOrderConfirmed(firestoreOrderId);
    } catch {
      setErrorMsg('Unable to submit order right now. Please try again.');
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-8 shadow-xs">
          <h1 className="font-display text-2xl font-bold text-[#0B192C]">
            Your Cart is Empty
          </h1>
          <p className="text-sm text-[#0B192C]/70 mt-2">
            Add at least ₹{shopConfig.minOrderInr} of Burmese street food from
            our menu before checking out.
          </p>
          <button
            type="button"
            onClick={onBackToMenu}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#E85D04] text-white text-sm font-semibold hover:bg-[#D94E00] cursor-pointer"
          >
            Browse Menu
          </button>
        </div>
      </section>
    );
  }

  const canPay =
    shopStatus.isOpen &&
    breakdown.meetsMinimumOrder &&
    Boolean(selectedLoc) &&
    breakdown.deliverable &&
    !submitting;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBackToMenu}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B192C]/75 hover:text-[#E85D04] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Menu</span>
      </button>

      <div className="mb-8">
        <p className="font-tamil text-sm font-semibold text-[#E85D04]">
          நண்பன் அத்தோ கடை · Tiruvottiyur Checkout
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C] mt-1">
          Review Order & Delivery Location
        </h1>
      </div>

      {!shopStatus.isOpen && (
        <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-900 font-medium flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-700" aria-hidden="true" />
          <span>{shopStatus.detail}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-sm text-amber-950 font-medium flex items-start gap-2.5"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-[#E85D04] mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Auth, Maps Location & Address */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Customer Auth Card */}
          <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#E85D04]">
                  1. Customer Account
                </p>
                <h2 className="font-display text-lg font-bold text-[#0B192C]">
                  {user
                    ? `Signed in as ${profile?.fullName || user.displayName || user.phoneNumber}`
                    : 'Login required before payment'}
                </h2>
              </div>
              {!user ? (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-4 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] cursor-pointer"
                >
                  Login with Phone OTP / Google
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Verified Session</span>
                </span>
              )}
            </div>

            {user && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-[#0B192C]/10">
                <div>
                  <label
                    htmlFor="chk-name"
                    className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
                  >
                    Receiver Name
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chk-phone"
                    className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
                  >
                    10-Digit Mobile Number
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    inputMode="numeric"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="8825507957"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 text-sm tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Saved Addresses + Interactive Google Map */}
          <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-6 shadow-xs space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#E85D04]">
                2. Delivery Pin & 5 km Distance Check
              </p>
              <h2 className="font-display text-lg font-bold text-[#0B192C]">
                Select Location in Tiruvottiyur / North Chennai
              </h2>
            </div>

            {user && addresses.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#0B192C]/65">
                  Saved Addresses
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => void handleApplySavedAddress(addr)}
                      className="text-left p-3 rounded-xl border border-[#0B192C]/15 bg-[#FAF8F5] hover:border-[#E85D04] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B192C]">
                        <MapPin className="w-3.5 h-3.5 text-[#E85D04]" aria-hidden="true" />
                        <span>{addr.label}</span>
                      </div>
                      <p className="text-xs text-[#0B192C]/70 mt-1 line-clamp-2">
                        {addr.fullAddress}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <DeliveryLocationPicker
              subtotalInr={prelimSubtotal}
              freeDeliveryThresholdInr={shopConfig.freeDeliveryThresholdInr}
              selectedLocation={selectedLoc}
              onLocationResolved={(loc) => {
                setSelectedLoc(loc);
                if (loc.address && !addressInput) {
                  setAddressInput(loc.address);
                }
              }}
            />

            {selectedLoc && (
              <div
                className={`rounded-xl px-4 py-3 border text-xs font-medium ${
                  breakdown.deliverable
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {breakdown.deliverable ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    <span>
                      Road distance from Nanban Atho Kadai:{' '}
                      <strong>{selectedLoc.distanceKm} km</strong> (~
                      {selectedLoc.durationMinutes} mins)
                    </span>
                    <span className="font-bold">
                      {breakdown.deliveryFeeInr === 0
                        ? 'FREE Delivery'
                        : `Delivery Slab (${breakdown.roundedDistanceKm} km): ₹${breakdown.deliveryFeeInr}`}
                    </span>
                  </div>
                ) : (
                  <p className="font-semibold">
                    {breakdown.rejectionReason ||
                      'Sorry! We currently deliver only within 5 km of Nanban Atho Kadai.'}{' '}
                    (Measured {selectedLoc.distanceKm} km)
                  </p>
                )}
              </div>
            )}

            <div className="space-y-3 pt-2">
              <div>
                <label
                  htmlFor="chk-address"
                  className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
                >
                  Complete Door No, Street & Area
                </label>
                <textarea
                  id="chk-address"
                  rows={2}
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="Door/Flat No, Building, Street Name, Tiruvottiyur, Chennai 600019"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="chk-landmark"
                    className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
                  >
                    Landmark (Optional)
                  </label>
                  <input
                    id="chk-landmark"
                    type="text"
                    value={landmarkInput}
                    onChange={(e) => setLandmarkInput(e.target.value)}
                    placeholder="Opposite Metro Pillar / Temple"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#0B192C]/20 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chk-instructions"
                    className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
                  >
                    Cooking Instructions (Optional)
                  </label>
                  <input
                    id="chk-instructions"
                    type="text"
                    maxLength={250}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Extra crispy garlic, mild chili"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#0B192C]/20 text-sm"
                  />
                </div>
              </div>

              {user && (
                <label className="inline-flex items-center gap-2 text-xs text-[#0B192C]/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAddressChecked}
                    onChange={(e) => setSaveAddressChecked(e.target.checked)}
                    className="rounded border-[#0B192C]/30 accent-[#E85D04]"
                  />
                  <span>Save this delivery address to my profile</span>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary & UPI QR / Number Payment */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#0B192C]/12 p-6 shadow-sm space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-[#0B192C]">
            Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          <ul className="divide-y divide-[#0B192C]/8 max-h-60 overflow-y-auto pr-1">
            {cart.map(({ item, quantity }) => (
              <li
                key={item.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-tamil text-sm font-bold text-[#0B192C] truncate">
                    {item.tamilName}
                  </p>
                  <p className="text-xs text-[#0B192C]/70">
                    {item.englishName} ·{' '}
                    <span className="tabular-nums">₹{item.priceInr}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="inline-flex items-center rounded-lg border border-[#0B192C]/15 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onDecrement(item.id)}
                      aria-label={`Decrease quantity of ${item.englishName}`}
                      className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#FAF8F5] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <span className="w-7 text-center text-xs font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onIncrement(item.id)}
                      aria-label={`Increase quantity of ${item.englishName}`}
                      className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#FAF8F5] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                  <span className="text-sm font-bold text-[#0B192C] w-14 text-right tabular-nums">
                    ₹{item.priceInr * quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Remove ${item.englishName}`}
                    className="text-[#0B192C]/40 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Bill Breakdown */}
          <div className="border-t border-[#0B192C]/10 pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-[#0B192C]/80">
              <span>Food Subtotal</span>
              <span className="font-semibold tabular-nums">
                ₹{breakdown.subtotalInr}
              </span>
            </div>

            <div className="flex justify-between text-[#0B192C]/80">
              <span>
                Delivery Fee{' '}
                {selectedLoc ? `(${breakdown.roundedDistanceKm} km)` : ''}
              </span>
              <span className="font-semibold tabular-nums">
                {!selectedLoc
                  ? 'Select pin'
                  : breakdown.deliveryFeeInr === 0
                    ? 'FREE'
                    : `₹${breakdown.deliveryFeeInr}`}
              </span>
            </div>

            {breakdown.discountInr > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>
                  Special Offer (&gt;₹{shopConfig.flatDiscountThresholdInr})
                </span>
                <span className="tabular-nums">-₹{breakdown.discountInr}</span>
              </div>
            )}

            <div className="border-t border-[#0B192C]/12 pt-3 flex justify-between text-base font-bold text-[#0B192C]">
              <span>Final Payable</span>
              <span className="text-lg tabular-nums">
                ₹{breakdown.totalInr}
              </span>
            </div>
          </div>

          {!breakdown.meetsMinimumOrder && (
            <p className="text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 tabular-nums">
              Add ₹{breakdown.amountToMinimumInr} more to reach the ₹
              {shopConfig.minOrderInr} minimum order.
            </p>
          )}

          {/* Direct UPI QR & Mobile Number Payment Card */}
          <div className="rounded-2xl bg-[#FAF8F5] border border-[#0B192C]/12 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#E85D04]" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-[#0B192C]">
                  Pay via UPI QR or Number
                </h3>
              </div>
              <span className="text-xs font-bold text-[#E85D04] tabular-nums">
                ₹{breakdown.totalInr}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
              <div className="bg-white p-2 rounded-xl border border-[#0B192C]/12 shadow-xs shrink-0">
                <img
                  src={PAYMENT_QR_IMAGE_URL}
                  alt="Nanban Atho Kadai PhonePe UPI QR Code for payment"
                  className="w-44 h-auto object-contain rounded-lg"
                />
              </div>

              <div className="w-full space-y-2.5 text-center sm:text-left lg:text-center xl:text-left">
                <p className="text-xs text-[#0B192C]/75 leading-relaxed">
                  Scan QR in GPay, PhonePe, Paytm, or BHIM and pay{' '}
                  <strong className="text-[#0B192C] tabular-nums">
                    ₹{breakdown.totalInr}
                  </strong>
                  , or send directly to our payment number:
                </p>

                <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-[#0B192C]/15 px-3 py-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0B192C] tabular-nums">
                    <Phone
                      className="w-3.5 h-3.5 text-[#E85D04] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{PAYMENT_UPI_NUMBER}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyPaymentNumber()}
                    aria-label={`Copy UPI payment number ${PAYMENT_UPI_NUMBER}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B192C] text-white text-[11px] font-semibold hover:bg-[#13294B] cursor-pointer shrink-0"
                  >
                    {copiedNumber ? (
                      <>
                        <Check className="w-3 h-3 text-[#FFB703]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#FFB703]" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="chk-utr"
                className="block text-xs font-semibold text-[#0B192C]/80 mb-1"
              >
                UPI Transaction ID / UTR Reference *
              </label>
              <input
                id="chk-utr"
                type="text"
                maxLength={40}
                value={upiTransactionId}
                onChange={(e) => setUpiTransactionId(e.target.value)}
                placeholder="Enter 12-digit UTR (e.g. 435012345678)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 bg-white text-sm tabular-nums"
              />
              <p className="text-[11px] text-[#0B192C]/60 mt-1">
                Our kitchen checks your UTR against payments to{' '}
                <span className="tabular-nums font-medium">
                  {PAYMENT_UPI_NUMBER}
                </span>{' '}
                to confirm your order.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!canPay && Boolean(user)}
              onClick={() => void handlePlaceUpiOrder()}
              className={`w-full py-3.5 px-5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                !user || canPay
                  ? 'bg-[#E85D04] hover:bg-[#D94E00] text-white cursor-pointer'
                  : 'bg-[#0B192C]/15 text-[#0B192C]/45 cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>
                {!user
                  ? 'Sign In to Place Order'
                  : submitting
                    ? 'Submitting Order...'
                    : `Confirm Payment & Place Order (₹${breakdown.totalInr})`}
              </span>
            </button>

            <p className="text-[11px] text-[#0B192C]/60 flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#0B192C]/50" aria-hidden="true" />
              <span>
                Direct UPI QR &amp; Number payment only · No Cash on Delivery
              </span>
            </p>
            <p className="text-[11px] text-[#0B192C]/55 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>
                Pay directly to Nanban Atho Kadai ({PAYMENT_UPI_NUMBER})
              </span>
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
