'use client';

import { checkZomatoEligibility, getZomatoEligibleStationIds, OfflineBundle } from '@metrovoice/shared';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { getStationName, UI_COPY } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

interface MenuItem {
  id: string;
  name: string;
  category: 'Snacks' | 'Meals' | 'Beverages';
  isVeg: boolean;
  priceInr: number;
  prepMin: number;
}

const ZOMATO_MENU: MenuItem[] = [
  // Veg items
  { id: 'vada-pav', name: 'Pune Vada Pav + Masala Chai', category: 'Snacks', isVeg: true, priceInr: 75, prepMin: 8 },
  { id: 'misal-pav', name: 'Puneri Misal Pav Combo', category: 'Meals', isVeg: true, priceInr: 130, prepMin: 12 },
  { id: 'veg-sandwich', name: 'Grilled Bombay Veg Sandwich', category: 'Snacks', isVeg: true, priceInr: 110, prepMin: 10 },
  { id: 'paneer-roll', name: 'Paneer Tikka Kathi Roll', category: 'Snacks', isVeg: true, priceInr: 155, prepMin: 11 },
  { id: 'sabudana', name: 'Sabudana Khichdi & Curd', category: 'Meals', isVeg: true, priceInr: 120, prepMin: 9 },
  { id: 'masala-dosa', name: 'Crispy Masala Dosa + Filter Coffee', category: 'Meals', isVeg: true, priceInr: 140, prepMin: 12 },
  { id: 'veg-biryani', name: 'Subz Dum Biryani Bowl + Raita', category: 'Meals', isVeg: true, priceInr: 180, prepMin: 14 },
  { id: 'cold-coffee', name: 'Thick Cold Coffee (350ml)', category: 'Beverages', isVeg: true, priceInr: 95, prepMin: 5 },
  // Non-Veg items
  { id: 'chicken-keema', name: 'Chicken Keema Pav (2 Pav)', category: 'Meals', isVeg: false, priceInr: 175, prepMin: 12 },
  { id: 'butter-chicken-roll', name: 'Butter Chicken Kathi Roll', category: 'Snacks', isVeg: false, priceInr: 190, prepMin: 11 },
  { id: 'chicken-biryani', name: 'Chicken Tikka Biryani Bowl', category: 'Meals', isVeg: false, priceInr: 230, prepMin: 15 },
  { id: 'egg-bhurji', name: 'Spicy Egg Bhurji + 2 Butter Pav', category: 'Meals', isVeg: false, priceInr: 125, prepMin: 9 },
  { id: 'chicken-sandwich', name: 'Peri-Peri Grilled Chicken Sandwich', category: 'Snacks', isVeg: false, priceInr: 165, prepMin: 10 },
];

interface OrderReceipt {
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  stationName: string;
  gate: string;
  items: Array<{ name: string; qty: number; subtotal: number }>;
  totalInr: number;
}

export function ZomatoStationOrder({
  bundle,
  selectedStationId,
  onSelectStationId,
  onSpeak,
}: {
  bundle: OfflineBundle;
  selectedStationId: string;
  onSelectStationId: (id: string) => void;
  onSpeak: (text: string) => void;
}) {
  const { language, userName, userEmail, userPhone, isGuest } = useAppStore();
  const copy = UI_COPY[language];

  const eligibleIds = useMemo(() => getZomatoEligibleStationIds(bundle), [bundle]);
  const eligibility = useMemo(
    () => checkZomatoEligibility(selectedStationId, bundle),
    [selectedStationId, bundle],
  );

  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg'>('all');
  const [cart, setCart] = useState<Record<string, number>>({ 'vada-pav': 1 });
  const [pickupGate, setPickupGate] = useState('Gate 1');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  const filteredMenu = useMemo(() => {
    if (dietFilter === 'veg') return ZOMATO_MENU.filter((m) => m.isVeg);
    if (dietFilter === 'nonveg') return ZOMATO_MENU.filter((m) => !m.isVeg);
    return ZOMATO_MENU;
  }, [dietFilter]);

  const totalInr = ZOMATO_MENU.reduce((sum, item) => sum + item.priceInr * (cart[item.id] ?? 0), 0);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + delta) }));
  };

  const placeOrder = () => {
    if (!eligibility.eligible || totalInr <= 0 || !eligibility.station) return;
    const customerName = userName || (userEmail ? userEmail.split('@')[0] : 'Walk-in Commuter');
    const customerEmail = userEmail || 'Not signed in';
    const customerPhone = userPhone || 'Not provided';

    const items = ZOMATO_MENU.filter((m) => (cart[m.id] ?? 0) > 0).map((m) => ({
      name: m.name,
      qty: cart[m.id] ?? 0,
      subtotal: m.priceInr * (cart[m.id] ?? 0),
    }));

    const newReceipt: OrderReceipt = {
      orderId: `ZMT-${Math.floor(100000 + Math.random() * 900000)}`,
      customerName,
      customerEmail,
      customerPhone,
      stationName: eligibility.station.name_en,
      gate: pickupGate,
      items,
      totalInr,
    };
    setReceipt(newReceipt);
    onSpeak(
      `Order ${newReceipt.orderId} placed for ${customerName} at ${eligibility.station.name_en}, ${pickupGate}. Total ${totalInr} rupees.`,
    );
  };

  return (
    <section className="rounded-2xl border border-rose-800/60 bg-zinc-900/80 p-5 space-y-5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span className="rounded bg-rose-600 px-2 py-0.5 text-xs font-extrabold">ZOMATO</span>
            {copy.foodTitle}
          </h2>
          <p className="text-xs text-zinc-400">{copy.foodSubtitle}</p>
        </div>
        <a
          href="https://www.zomato.com/pune"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-rose-700 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-950/50"
        >
          Open Zomato Pune ↗
        </a>
      </div>

      {/* Customer Details Fetched from Login */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 text-xs">
          <div className="text-zinc-400 font-semibold uppercase tracking-wide">
            Ordering As {isGuest ? '(Guest)' : userEmail ? '(Synced from Login)' : '(Not Logged In)'}
          </div>
          {userEmail ? (
            <div className="text-sm text-white font-medium">
              {userName || userEmail.split('@')[0]} • <span className="text-zinc-400">{userEmail}</span>
              {userPhone && <span className="text-emerald-300"> • {userPhone}</span>}
            </div>
          ) : (
            <div className="text-xs text-amber-300">
              Sign in to auto-fill your Name, Email &amp; Phone for station pickup.
            </div>
          )}
        </div>
        <Link
          href="/login"
          className="rounded-lg bg-purple-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-600"
        >
          {userEmail ? 'Switch Account' : 'Login to Auto-fill'}
        </Link>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-xs text-zinc-400">
          Pickup Station
          <select
            value={selectedStationId}
            onChange={(e) => {
              onSelectStationId(e.target.value);
              setReceipt(null);
            }}
            className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
          >
            {bundle.stations.map((s) => {
              const ok = eligibleIds.has(s.id);
              return (
                <option key={s.id} value={s.id}>
                  {getStationName(s, language)} {ok ? '✓' : '✗'}
                </option>
              );
            })}
          </select>
        </label>

        {eligibility.eligible && eligibility.station && (
          <label className="text-xs text-zinc-400">
            Pickup Gate
            <select
              value={pickupGate}
              onChange={(e) => setPickupGate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
            >
              {(eligibility.station.gates.length > 0
                ? eligibility.station.gates
                : [{ id: 'Main Gate', direction: 'Station Concourse' }]
              ).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.id} — {g.direction}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {!eligibility.eligible ? (
        <div className="rounded-xl border border-amber-700/60 bg-amber-950/30 p-3.5 text-sm text-amber-200">
          <strong>Not Available Here:</strong> {eligibility.reason}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-emerald-300 font-medium">{eligibility.reason}</div>

            {/* Veg / Non-Veg Toggle */}
            <div className="inline-flex rounded-xl border border-zinc-700 bg-zinc-950 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDietFilter('all')}
                className={`rounded-lg px-3 py-1 transition ${
                  dietFilter === 'all' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                All ({ZOMATO_MENU.length})
              </button>
              <button
                type="button"
                onClick={() => setDietFilter('veg')}
                className={`rounded-lg px-3 py-1 transition ${
                  dietFilter === 'veg' ? 'bg-emerald-700 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                🟢 Veg
              </button>
              <button
                type="button"
                onClick={() => setDietFilter('nonveg')}
                className={`rounded-lg px-3 py-1 transition ${
                  dietFilter === 'nonveg' ? 'bg-rose-700 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                🔴 Non-Veg
              </button>
            </div>
          </div>

          <div className="grid gap-2.5 md:grid-cols-2">
            {filteredMenu.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm"
                >
                  <div className="pr-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-sm border ${
                          item.isVeg
                            ? 'border-emerald-400 bg-emerald-500'
                            : 'border-rose-400 bg-rose-500'
                        }`}
                        title={item.isVeg ? 'Veg' : 'Non-Veg'}
                      />
                      <span className="font-medium text-white">{item.name}</span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {item.category} • ₹{item.priceInr} • ~{item.prepMin} min prep
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      className="h-7 w-7 rounded-lg bg-zinc-800 text-white hover:bg-zinc-700"
                    >
                      -
                    </button>
                    <span className="w-5 text-center text-xs font-semibold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="h-7 w-7 rounded-lg bg-rose-600 text-white hover:bg-rose-500"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-zinc-800">
            <div className="text-base font-bold text-white">Order Total: ₹{totalInr}</div>
            <button
              type="button"
              onClick={placeOrder}
              disabled={totalInr === 0}
              className="rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 px-6 py-2.5 text-sm font-bold text-white shadow hover:opacity-95 disabled:opacity-50"
            >
              {copy.placeOrder}
            </button>
          </div>

          {receipt && (
            <div className="rounded-xl border border-emerald-700 bg-emerald-950/30 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between text-sm font-bold text-emerald-300">
                <span>Order Confirmed • {receipt.orderId}</span>
                <span>₹{receipt.totalInr}</span>
              </div>
              <div className="text-zinc-200">
                <strong>Customer:</strong> {receipt.customerName} ({receipt.customerEmail} • {receipt.customerPhone})
              </div>
              <div className="text-zinc-200">
                <strong>Pickup:</strong> {receipt.stationName} — {receipt.gate}
              </div>
              <ul className="border-t border-emerald-800/50 pt-2 space-y-1 text-zinc-300">
                {receipt.items.map((it, i) => (
                  <li key={i} className="flex justify-between">
                    <span>
                      {it.qty}× {it.name}
                    </span>
                    <span>₹{it.subtotal}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
