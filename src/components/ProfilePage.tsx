import { useEffect, useState } from 'react';
import { LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteCustomerAddress,
  saveCustomerAddress,
  updateCustomerProfile,
} from '../services/firestoreService';
import { TIRUVOTTIYUR_ORIGIN } from '../types/order';

interface ProfilePageProps {
  onOpenAuth: () => void;
  onGoToOrders: () => void;
}

export function ProfilePage({ onOpenAuth, onGoToOrders }: ProfilePageProps) {
  const {
    user,
    profile,
    addresses,
    refreshCustomerData,
    signOutUser,
  } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [showNewAddr, setShowNewAddr] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine, setAddrLine] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setPhone(profile.phone || '');
      setEmail(profile.email || '');
    }
  }, [profile]);

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-8 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#0B192C]/10 flex items-center justify-center mx-auto mb-4">
            <User className="w-6 h-6 text-[#E85D04]" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B192C]">
            Customer Profile
          </h1>
          <p className="text-sm text-[#0B192C]/70 mt-2">
            Sign in with your mobile OTP or Google account to manage your saved
            Tiruvottiyur addresses and track orders.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      </section>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!fullName.trim()) {
      setStatusMsg('Full name is required.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateCustomerProfile(user.uid, { fullName, phone, email });
      await refreshCustomerData();
      setStatusMsg('Profile details saved.');
    } catch {
      setStatusMsg('Unable to update profile details.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addrLine.trim().length < 5) {
      setStatusMsg('Please enter a complete street address (at least 5 characters).');
      return;
    }
    setSavingAddr(true);
    setStatusMsg(null);
    try {
      const id = `addr_${Date.now()}`;
      await saveCustomerAddress(user.uid, {
        id,
        label: addrLabel.trim() || 'Home',
        fullAddress: addrLine.trim(),
        landmark: addrLandmark.trim(),
        lat: TIRUVOTTIYUR_ORIGIN.lat,
        lng: TIRUVOTTIYUR_ORIGIN.lng,
        isDefault: addresses.length === 0,
      });
      await refreshCustomerData();
      setAddrLine('');
      setAddrLandmark('');
      setShowNewAddr(false);
      setStatusMsg('Delivery address saved.');
    } catch {
      setStatusMsg('Unable to save address.');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddr = async (addressId: string) => {
    try {
      await deleteCustomerAddress(user.uid, addressId);
      await refreshCustomerData();
    } catch {
      setStatusMsg('Unable to delete address.');
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E85D04]">
            Account Details
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C]">
            {profile?.fullName || 'Customer Account'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoToOrders}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#0B192C]/15 bg-white text-sm font-semibold text-[#0B192C] hover:bg-[#FAF8F5] cursor-pointer"
          >
            <Package className="w-4 h-4 text-[#E85D04]" aria-hidden="true" />
            <span>My Orders</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B192C] text-white text-sm font-semibold hover:bg-[#13294B] cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 font-medium">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Info Form */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-2xl border border-[#0B192C]/10 p-6 space-y-4 shadow-xs"
        >
          <h2 className="font-display text-lg font-bold text-[#0B192C]">
            Personal Information
          </h2>
          <div>
            <label
              htmlFor="prof-name"
              className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
            >
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 text-sm text-[#0B192C] focus:outline-none focus:border-[#E85D04]"
            />
          </div>
          <div>
            <label
              htmlFor="prof-phone"
              className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
            >
              Mobile Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 text-sm text-[#0B192C] focus:outline-none focus:border-[#E85D04] tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="prof-email"
              className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
            >
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 text-sm text-[#0B192C] focus:outline-none focus:border-[#E85D04]"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Account Details'}
          </button>
        </form>

        {/* Saved Delivery Addresses */}
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0B192C]">
              Saved Delivery Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowNewAddr((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E85D04] hover:underline cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showNewAddr ? 'Cancel' : 'Add Address'}</span>
            </button>
          </div>

          {showNewAddr && (
            <form
              onSubmit={handleAddAddress}
              className="bg-[#FAF8F5] rounded-xl p-4 border border-[#0B192C]/10 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="addr-label"
                    className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
                  >
                    Label (Home / Work)
                  </label>
                  <input
                    id="addr-label"
                    type="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="addr-landmark"
                    className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
                  >
                    Nearby Landmark
                  </label>
                  <input
                    id="addr-landmark"
                    type="text"
                    value={addrLandmark}
                    onChange={(e) => setAddrLandmark(e.target.value)}
                    placeholder="Near Theradi Metro"
                    className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 bg-white text-sm"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="addr-full"
                  className="block text-xs font-semibold text-[#0B192C]/70 mb-1"
                >
                  Door No, Street & Area (Chennai 600019)
                </label>
                <textarea
                  id="addr-full"
                  rows={2}
                  value={addrLine}
                  onChange={(e) => setAddrLine(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 bg-white text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingAddr}
                className="px-4 py-2 rounded-lg bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] cursor-pointer"
              >
                {savingAddr ? 'Saving...' : 'Save Address'}
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#0B192C]/60">
              No saved addresses yet. Add one here or pick your pin on the map
              during checkout.
            </div>
          ) : (
            <ul className="space-y-3">
              {addresses.map((addr) => (
                <li
                  key={addr.id}
                  className="p-3.5 rounded-xl border border-[#0B192C]/12 bg-[#FAF8F5] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <MapPin
                        className="w-4 h-4 text-[#E85D04] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold text-[#0B192C]">
                        {addr.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#0B192C]/80 mt-1">
                      {addr.fullAddress}
                    </p>
                    {addr.landmark && (
                      <p className="text-xs text-[#0B192C]/55 mt-0.5">
                        Landmark: {addr.landmark}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddr(addr.id)}
                    aria-label={`Delete ${addr.label} address`}
                    className="text-xs text-red-700 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
