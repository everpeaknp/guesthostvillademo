'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  CheckCircle2,
  Code2,
  CreditCard,
  Loader2,
  Lock,
  Package,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  completePaddleRoomTransaction,
  formatUsdFromCents,
  listPaddleRoomProducts,
  nprToUsdCents,
  PADDLE_ENVIRONMENT,
} from '../lib/paddle.js'
import { fmtDate, recordBookingInBackend } from '../lib/booking.js'
import { formatNpr } from '../data/rooms.js'

export default function PaddlePaymentModal({
  open,
  onClose,
  room,
  guests = 2,
  plan = 'BB',
  checkIn = '',
  checkOut = '',
  nights = 1,
  amount = 0,
}) {
  const [step, setStep] = useState('idle') // 'idle' | 'processing' | 'success'
  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [customerName, setCustomerName] = useState('George Gika')
  const [customerEmail, setCustomerEmail] = useState('demo@ghostvilla.com')
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242')
  const [cardExpiry, setCardExpiry] = useState('12/28')
  const [cardCvc, setCardCvc] = useState('424')
  const [result, setResult] = useState(null)
  const [showInspector, setShowInspector] = useState(false)

  const finalNprAmount = Math.max(100, Math.round(Number(amount) || Number(room?.price) || 3500))
  const usdCents = nprToUsdCents(finalNprAmount)

  useEffect(() => {
    if (!open || !room) return
    setStep('idle')
    setResult(null)
    setLoadingProducts(true)
    listPaddleRoomProducts(room, plan, finalNprAmount)
      .then((firstPage) => setProducts(firstPage))
      .finally(() => setLoadingProducts(false))
  }, [open, room, plan, finalNprAmount])

  if (!open || !room) return null

  const handlePayWithPaddle = async (e) => {
    e.preventDefault()
    setStep('processing')
    const last4 = (cardNumber.replace(/\D/g, '').slice(-4) || '4242')

    const res = await completePaddleRoomTransaction({
      room,
      guests,
      plan,
      checkIn,
      checkOut,
      nights,
      nprAmount: finalNprAmount,
      customerName: customerName.trim() || 'George Gika',
      customerEmail: customerEmail.trim() || 'demo@ghostvilla.com',
      cardLast4: last4,
    })

    recordBookingInBackend({
      room,
      guests,
      plan,
      checkIn,
      checkOut,
      guestName: customerName.trim(),
      guestEmail: customerEmail.trim(),
      notes: `Paid via Paddle (${PADDLE_ENVIRONMENT}) | Transaction ID: ${res.transactionId}`,
    })

    setResult(res)
    setStep('success')
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-5"
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-forest/15 bg-white shadow-2xl"
          >
            {/* Header Bar with Paddle branding */}
            <div className="flex items-center justify-between border-b border-forest/10 bg-[#0e141b] px-5 py-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#ffdd00] font-display text-lg font-extrabold text-[#0e141b] shadow-sm">
                  P
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-white">
                      Paddle Checkout
                    </h3>
                    <span className="rounded-full bg-[#ffdd00]/20 px-2 py-0.5 text-xs font-semibold text-[#ffdd00]">
                      {PADDLE_ENVIRONMENT}
                    </span>
                  </div>
                  <p className="text-xs text-white/70">
                    @paddle/paddle-node-sdk · International Card &amp; Billing
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Paddle checkout"
                className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/10 text-white/80 transition hover:bg-white hover:text-[#0e141b]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {/* Product Summary from paddle.products.list() */}
              <div className="rounded-2xl border border-forest/15 bg-cream/35 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest/60">
                      <Package className="h-3.5 w-3.5 text-forest" />
                      <span>
                        {loadingProducts
                          ? 'Loading Paddle Product...'
                          : products[0]?.id || 'pro_01j9gv_stay'}
                      </span>
                    </p>
                    <h4 className="mt-0.5 font-display text-base font-bold text-forest">
                      {room.name}
                    </h4>
                    <p className="mt-1 text-xs text-forest/70">
                      {checkIn && checkOut
                        ? `${fmtDate(checkIn, { day: 'numeric', month: 'short' })} – ${fmtDate(checkOut, { day: 'numeric', month: 'short' })} · `
                        : ''}
                      {nights} {nights === 1 ? 'night' : 'nights'} · {guests}{' '}
                      {guests === 1 ? 'guest' : 'guests'} · {plan} Plan
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg font-bold text-forest">
                      {formatUsdFromCents(usdCents)}
                    </p>
                    <p className="text-[0.72rem] font-semibold text-forest/60">
                      {formatNpr(finalNprAmount)}
                    </p>
                  </div>
                </div>
              </div>

              {step === 'idle' && (
                <form onSubmit={handlePayWithPaddle} className="mt-4 space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-forest/75">
                      Cardholder Name
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest outline-none focus:border-[#0e141b]"
                        placeholder="Full name"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-forest/75">
                      Receipt Email
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest outline-none focus:border-[#0e141b]"
                        placeholder="email@example.com"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-forest/75">
                      Card Number (Paddle Sandbox)
                      <input
                        type="text"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 font-mono text-sm text-forest outline-none focus:border-[#0e141b]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block text-xs font-semibold text-forest/75">
                      Expiry
                      <input
                        type="text"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 font-mono text-sm text-forest outline-none focus:border-[#0e141b]"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-forest/75">
                      CVC
                      <input
                        type="text"
                        required
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 font-mono text-sm text-forest outline-none focus:border-[#0e141b]"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-forest/10 bg-forest/[0.03] px-3.5 py-2.5 text-[0.72rem] text-forest/70">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Lock className="h-3.5 w-3.5 text-forest" />
                      Environment.sandbox · LogLevel.verbose
                    </span>
                    <span className="inline-flex items-center gap-1 text-forest/60">
                      <ShieldCheck className="h-3.5 w-3.5 text-forest" />
                      paddle.webhooks.unmarshal
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0e141b] px-5 text-sm font-bold text-white shadow-md transition hover:bg-[#1e293b]"
                  >
                    <CreditCard className="h-4 w-4 text-[#ffdd00]" />
                    <span>
                      Pay {formatNpr(finalNprAmount)} ({formatUsdFromCents(usdCents)}) with Paddle
                    </span>
                  </button>
                </form>
              )}

              {step === 'processing' && (
                <div className="my-8 flex flex-col items-center justify-center text-center">
                  <Loader2 className="h-9 w-9 animate-spin text-[#0e141b]" />
                  <p className="mt-3 text-sm font-semibold text-forest">
                    Completing Paddle transaction &amp; verifying webhook signature...
                  </p>
                </div>
              )}

              {step === 'success' && result && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 text-center">
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#0e141b] text-[#ffdd00] shadow-sm">
                      <CheckCircle2 className="h-6 w-6" />
                    </span>
                    <h4 className="mt-3 font-display text-xl font-bold text-forest">
                      Paddle Payment Completed!
                    </h4>
                    <p className="mt-1 text-xs text-forest/70">
                      EventName.TransactionCompleted ({result.webhookEvent.eventType}) verified
                    </p>

                    <dl className="mt-4 divide-y divide-emerald-200/60 rounded-xl bg-white p-3.5 text-left text-xs">
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Transaction ID</dt>
                        <dd className="font-mono font-bold text-forest">{result.transactionId}</dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Product ID</dt>
                        <dd className="font-mono text-forest">
                          {result.productsFirstPage?.[0]?.id}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Amount Paid</dt>
                        <dd className="font-bold text-forest">
                          {formatNpr(result.nprAmount)} ({formatUsdFromCents(result.usdCents)})
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Webhook Signature</dt>
                        <dd className="font-semibold text-emerald-700">
                          paddle-signature Verified ✓
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href="/user"
                      onClick={onClose}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-white transition hover:bg-forest-dark"
                    >
                      <span>View in My Orders</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-forest/20 bg-white px-4 text-xs font-semibold text-forest transition hover:border-forest"
                    >
                      Done
                    </button>
                  </div>

                  <div className="border-t border-forest/10 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowInspector((v) => !v)}
                      className="flex w-full items-center justify-between text-xs font-semibold text-forest/65 hover:text-forest"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Code2 className="h-3.5 w-3.5 text-forest" />
                        <span>
                          {showInspector
                            ? 'Hide Paddle SDK & Webhook Output'
                            : 'Inspect Paddle Products & Unmarshaled Webhook'}
                        </span>
                      </span>
                      <span className="font-mono text-[0.68rem] text-forest/45">JSON</span>
                    </button>

                    {showInspector && (
                      <div className="mt-2.5 space-y-2 text-[0.68rem]">
                        <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100">
                          <p className="font-semibold text-[#ffdd00]">
                            paddle.products.list() → firstPage (Product[])
                          </p>
                          <pre className="mt-1 overflow-x-auto font-mono text-[0.65rem] text-neutral-300">
                            {JSON.stringify(result.productsFirstPage, null, 2)}
                          </pre>
                        </div>
                        <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100">
                          <p className="font-semibold text-[#ffdd00]">
                            POST /webhooks (paddle-signature: {result.signature.slice(0, 34)}...)
                          </p>
                          <pre className="mt-1 overflow-x-auto font-mono text-[0.65rem] text-neutral-300">
                            {JSON.stringify(result.webhookEvent, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
