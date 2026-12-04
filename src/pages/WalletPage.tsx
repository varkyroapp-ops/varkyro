import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowDownLeft, ArrowUpRight, CheckCircle2, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { SiteItem, TransactionItem } from '../types';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

const PRESET_AMOUNTS = [100, 500, 1000];

export function WalletPage() {
  const { user, authLoading, navigate, refreshAuth, showToast } = useApp();

  const [balanceInr, setBalanceInr] = useState(0);
  const [pricePerPageInr, setPricePerPageInr] = useState(5);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [topupAmount, setTopupAmount] = useState<number>(500);
  const [processingTopup, setProcessingTopup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);

  // One-tap confirm screen for extra pages
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const pendingSiteId = params.get('siteId');
  const pendingTargetPages = Number(params.get('targetPages') || 0);
  const [pendingSite, setPendingSite] = useState<SiteItem | null>(null);
  const [confirmingPages, setConfirmingPages] = useState(false);
  const [shortfallInr, setShortfallInr] = useState<number | null>(null);

  const loadWallet = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        balanceInr: number;
        pricePerPageInr: number;
        razorpayConfigured: boolean;
        transactions: TransactionItem[];
      }>('/api/wallet');
      setBalanceInr(res.balanceInr);
      setPricePerPageInr(res.pricePerPageInr);
      setRazorpayConfigured(res.razorpayConfigured);
      setTransactions(res.transactions);
    } catch {
      // handled by auth guard
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    if (user) {
      loadWallet();
      if (pendingSiteId) {
        apiFetch<{ sites: SiteItem[] }>('/api/my/sites')
          .then((res) => {
            const match = res.sites.find((s) => s.id === pendingSiteId);
            if (match) setPendingSite(match);
          })
          .catch(() => {});
      }
    }
  }, [user, authLoading, navigate, loadWallet, pendingSiteId]);

  if (!user) return null;

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleAddMoney = async () => {
    setError(null);
    if (!Number.isFinite(topupAmount) || topupAmount < 10) {
      setError('Minimum top-up amount is ₹10 INR.');
      return;
    }

    setProcessingTopup(true);
    try {
      const order = await apiFetch<{
        orderId: string;
        amount: number;
        currency: string;
        keyId: string;
      }>('/api/wallet/create-order', {
        method: 'POST',
        body: JSON.stringify({ amountInr: topupAmount }),
      });

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout script.');
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'varkyro',
        description: `Add ₹${topupAmount} INR to varkyro wallet`,
        order_id: order.orderId,
        prefill: {
          name: user.name,
          email: user.email,
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await apiFetch<{ balanceInr: number }>('/api/wallet/verify', {
              method: 'POST',
              body: JSON.stringify({
                ...response,
                amountInr: topupAmount,
              }),
            });
            setBalanceInr(verified.balanceInr);
            setShortfallInr(null);
            await refreshAuth();
            await loadWallet();
            showToast(`Added ₹${topupAmount} to wallet`);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Payment verification failed.');
          }
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start Razorpay checkout.');
    } finally {
      setProcessingTopup(false);
    }
  };

  const handleConfirmExtraPages = async () => {
    if (!pendingSite || !pendingTargetPages) return;
    setError(null);
    setConfirmingPages(true);
    try {
      const res = await apiFetch<{ balanceInr: number; site: SiteItem; costInr: number }>(
        `/api/sites/${pendingSite.id}/add-pages`,
        {
          method: 'POST',
          body: JSON.stringify({ targetTotalPages: pendingTargetPages }),
        }
      );
      setBalanceInr(res.balanceInr);
      setPendingSite(null);
      setShortfallInr(null);
      await refreshAuth();
      await loadWallet();
      showToast(`Unlocked ${res.site.pagesLimit} pages for ${res.site.domain}`);
      navigate(`/site/${res.site.slug}`);
    } catch (err) {
      const typed = err as Error & { data?: { error?: string; shortfallInr?: number } };
      if (typed.data?.error === 'INSUFFICIENT_BALANCE' && typed.data.shortfallInr) {
        setShortfallInr(typed.data.shortfallInr);
        setTopupAmount(Math.max(100, Math.ceil(typed.data.shortfallInr)));
      } else {
        setError(typed.message || 'Unable to confirm page addition.');
      }
    } finally {
      setConfirmingPages(false);
    }
  };

  const pendingPagesToAdd = pendingSite ? Math.max(0, pendingTargetPages - pendingSite.pagesLimit) : 0;
  const pendingCostInr = pendingPagesToAdd * pricePerPageInr;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-neutral-950 dark:text-white">
            Wallet
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Prepaid INR balance for adding pages beyond the 5 free pages per site.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefundOpen((v) => !v)}
          className="text-xs font-medium text-neutral-600 dark:text-neutral-300 underline"
        >
          Refund policy
        </button>
      </div>

      {refundOpen && (
        <div className="rounded-[20px] border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 p-4 text-xs text-neutral-600 dark:text-neutral-300 space-y-1">
          <div className="font-semibold text-neutral-950 dark:text-white">varkyro Wallet Refund Policy</div>
          <p>
            Unused INR wallet top-ups are eligible for refund within 7 days of payment via Razorpay. Once pages are unlocked and indexed for a domain, the deduction is final. Email VARKYRO.app@gmail.com with your transaction ID for support.
          </p>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* One-tap confirm extra pages banner */}
      {pendingSite && pendingPagesToAdd > 0 && (
        <section className="rounded-[24px] border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/20 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                One-tap confirmation
              </div>
              <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                Add {pendingPagesToAdd} extra pages to {pendingSite.domain}
              </h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 font-mono">
                New limit: {pendingTargetPages} pages · Total deduction: ₹{pendingCostInr.toLocaleString()} INR
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmExtraPages}
              disabled={confirmingPages}
              className="px-5 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {confirmingPages ? 'Deducting…' : `Confirm & Pay ₹${pendingCostInr.toLocaleString()}`}
            </button>
          </div>

          {shortfallInr !== null && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
              <span>
                Wallet balance too low. Shortfall:{' '}
                <strong className="font-mono">₹{shortfallInr.toLocaleString()} INR</strong>. Add money below to proceed.
              </span>
              <button
                type="button"
                onClick={handleAddMoney}
                className="px-3.5 py-1.5 rounded-full bg-amber-900 text-white font-semibold shrink-0"
              >
                Add money
              </button>
            </div>
          )}
        </section>
      )}

      {/* Balance + Add Money */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-xs text-neutral-500">
              <Wallet className="w-4 h-4 text-emerald-600" />
              <span>Available balance</span>
            </div>
            <div className="mt-3 font-mono text-4xl font-bold text-neutral-950 dark:text-white tabular-nums">
              ₹{balanceInr.toLocaleString()}
              <span className="text-base font-normal text-neutral-400 ml-1.5">INR</span>
            </div>
          </div>
          <p className="mt-6 text-xs text-neutral-500">
            Rate: <span className="font-mono">₹{pricePerPageInr} INR</span> per page beyond the 5 free pages.
          </p>
        </div>

        <div className="rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] p-6 space-y-4">
          <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Add money (Razorpay Checkout)
          </h2>
          <div className="flex flex-wrap gap-2">
            {PRESET_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setTopupAmount(amt)}
                className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-semibold transition-colors ${
                  topupAmount === amt
                    ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                    : 'border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                + ₹{amt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={10}
              max={100000}
              value={topupAmount}
              onChange={(e) => setTopupAmount(Number(e.target.value) || 0)}
              aria-label="Custom INR amount"
              className="flex-1 h-10 px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 font-mono text-sm"
            />
            <button
              type="button"
              onClick={handleAddMoney}
              disabled={processingTopup}
              className="inline-flex items-center justify-center h-10 px-5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <span>{processingTopup ? 'Opening…' : 'Add money'}</span>
            </button>
          </div>
          {!razorpayConfigured && (
            <p className="text-[11px] text-neutral-500">
              Requires RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in Settings &gt; Secrets (Razorpay Test Mode supported).
            </p>
          )}
        </div>
      </div>

      {/* Transaction History */}
      <section className="rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Transaction history
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-neutral-500">Loading ledger…</div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500">
            No wallet transactions recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {transactions.map((tx) => (
              <div key={tx.id} className="px-6 py-4 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 ${
                      tx.type === 'topup'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {tx.type === 'topup' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium text-neutral-900 dark:text-white truncate">
                      {tx.description}
                    </div>
                    <div className="text-neutral-500 mt-0.5">
                      {new Date(tx.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`font-mono font-bold tabular-nums ${
                      tx.type === 'topup'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-neutral-950 dark:text-white'
                    }`}
                  >
                    {tx.type === 'topup' ? '+' : '-'}₹{tx.amountInr.toLocaleString()}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    <span>{tx.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
