'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'
import {
  bookEsewaIntentPayment,
  cancelEsewaIntentPayment,
  checkEsewaIntentStatus,
  detectEsewaDeviceEnvironment,
  ESEWA_APP_STORE_WEB_URL,
  ESEWA_PLAY_STORE_WEB_URL,
  ESEWA_PRODUCT_CODE,
  generateTransactionUuid,
  launchEsewaAppOrStore,
  syncEsewaBookingToUserPortal,
  verifyEsewaSignature,
} from '../lib/esewa.js'
import { fmtDate, recordBookingInBackend } from '../lib/booking.js'
import { formatNpr } from '../data/rooms.js'

export default function EsewaPaymentModal({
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
  const [step, setStep] = useState('idle') // 'idle' | 'booking' | 'booked' | 'checking' | 'success' | 'canceling' | 'canceled' | 'error'
  const [errorMsg, setErrorMsg] = useState('')
  const [errorCode, setErrorCode] = useState('')
  const [customerId, setCustomerId] = useState('CUST12345')
  const [guestName, setGuestName] = useState('George Gika')
  const [guestPhone, setGuestPhone] = useState('+977 986-0106709')
  const [remarks, setRemarks] = useState('')
  const [intentData, setIntentData] = useState(null)
  const [statusData, setStatusData] = useState(null)
  const [callbackData, setCallbackData] = useState(null)
  const [callbackVerified, setCallbackVerified] = useState(false)
  const [cancelData, setCancelData] = useState(null)
  const [showPayloadInspector, setShowPayloadInspector] = useState(false)
  const [copiedField, setCopiedField] = useState('')
  const [deviceEnv, setDeviceEnv] = useState({
    isMobileUA: false,
    isTouchDevice: false,
    isSmallScreen: false,
    mobileBrowser: false,
    flutterWebView: false,
    isAndroid: false,
    isIOS: false,
  })

  const finalAmount = Math.max(1, Math.round(Number(amount) || Number(room?.price) || 3500))

  useEffect(() => {
    if (!open) return
    setDeviceEnv(detectEsewaDeviceEnvironment())
    const defaultRemarks = `${room?.name || 'Room'} booking (${plan} Plan, ${guests} ${guests === 1 ? 'guest' : 'guests'}, ${nights} ${nights === 1 ? 'night' : 'nights'})`
    setRemarks(defaultRemarks)
    setStep('idle')
    setErrorMsg('')
    setErrorCode('')
    setIntentData(null)
    setStatusData(null)
    setCallbackData(null)
    setCancelData(null)
  }, [open, room, plan, guests, nights])

  if (!open || !room) return null

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(label)
      setTimeout(() => setCopiedField(''), 1800)
    } catch {
      // ignore
    }
  }

  const handleBookIntent = async (e) => {
    if (e) e.preventDefault()
    setStep('booking')
    setErrorMsg('')
    setErrorCode('')

    const txnUuid = generateTransactionUuid('txn')
    const redirectUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/esewa/callback`
        : 'http://yoursite.com/callback'

    try {
      const result = await bookEsewaIntentPayment({
        amount: finalAmount,
        transaction_uuid: txnUuid,
        product_code: ESEWA_PRODUCT_CODE,
        customer_id: customerId.trim() || 'CUST12345',
        remarks: remarks.trim() || `${room.name} stay payment`,
        redirect_url: redirectUrl,
      })

      setIntentData(result)

      if (result.response?.code === 'IP-201' && result.response?.data?.booking_id) {
        setStep('booked')
        // Record pending booking in backend and user portal
        recordBookingInBackend({
          room,
          guests,
          plan,
          checkIn,
          checkOut,
          guestName,
          guestPhone,
          notes: `eSewa Intent Booking ID: ${result.response.data.booking_id} | Correlation ID: ${result.response.data.correlation_id}`,
        })
        syncEsewaBookingToUserPortal({
          transaction_uuid: txnUuid,
          booking_id: result.response.data.booking_id,
          correlation_id: result.response.data.correlation_id,
          status: 'PENDING',
          amount: finalAmount,
          room,
          guests,
          plan,
          checkIn,
          checkOut,
          nights,
        })
      } else {
        setErrorCode(result.response?.code || 'IP-400')
        setErrorMsg(result.response?.error_message || 'Invalid Signature')
        setStep('error')
      }
    } catch (err) {
      setErrorCode('IP-400')
      setErrorMsg(err?.message || 'Unable to reach eSewa Intent endpoint')
      setStep('error')
    }
  }

  const handleCheckStatus = async () => {
    if (!intentData?.response?.data) return
    setStep('checking')
    setErrorMsg('')
    const { booking_id, correlation_id } = intentData.response.data
    const txnUuid = intentData.requestBody?.transaction_uuid

    try {
      const res = await checkEsewaIntentStatus({
        booking_id,
        correlation_id,
        transaction_uuid: txnUuid,
        amount: finalAmount,
        product_code: ESEWA_PRODUCT_CODE,
        simulateSuccess: true,
      })
      setStatusData(res)
      setCallbackData(res.callbackPayload)
      const isValidSig = await verifyEsewaSignature(res.callbackPayload)
      setCallbackVerified(isValidSig)

      if (res.response?.code === 'IP-201' && res.response?.data?.status === 'SUCCESS') {
        setStep('success')
        syncEsewaBookingToUserPortal({
          transaction_uuid: txnUuid,
          booking_id,
          correlation_id,
          reference_code: res.response.data.reference_code,
          status: 'SUCCESS',
          amount: finalAmount,
          room,
          guests,
          plan,
          checkIn,
          checkOut,
          nights,
        })
      } else {
        setStep('booked')
      }
    } catch (err) {
      setErrorCode('IP-400')
      setErrorMsg(err?.message || 'Failed to check eSewa payment status')
      setStep('error')
    }
  }

  const handleCancelIntent = async () => {
    if (!intentData?.response?.data) return
    setStep('canceling')
    setErrorMsg('')
    const { booking_id, correlation_id } = intentData.response.data
    const txnUuid = intentData.requestBody?.transaction_uuid

    try {
      const res = await cancelEsewaIntentPayment({
        booking_id,
        correlation_id,
        transaction_uuid: txnUuid,
        product_code: ESEWA_PRODUCT_CODE,
      })
      setCancelData(res)

      if (res.response?.code === 'IP-210') {
        setStep('canceled')
        syncEsewaBookingToUserPortal({
          transaction_uuid: txnUuid,
          booking_id,
          correlation_id,
          status: 'CANCELED',
          amount: finalAmount,
          room,
          guests,
          plan,
          checkIn,
          checkOut,
          nights,
        })
      } else {
        // e.g. IP-410 Transaction already processed
        setErrorCode(res.response?.code || 'IP-410')
        setErrorMsg(res.response?.error_message || 'Transaction already processed')
        setStep('error')
      }
    } catch (err) {
      setErrorCode('IP-410')
      setErrorMsg(err?.message || 'Could not cancel transaction')
      setStep('error')
    }
  }

  const bookingId = intentData?.response?.data?.booking_id
  const deeplink = intentData?.response?.data?.deeplink
  const correlationId = intentData?.response?.data?.correlation_id
  const txnUuid = intentData?.requestBody?.transaction_uuid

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
            {/* Header Bar with eSewa branding */}
            <div className="flex items-center justify-between border-b border-forest/10 bg-[#60BB46]/10 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#60BB46] font-display text-lg font-bold text-white shadow-sm">
                  e
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-forest">
                      eSewa Intent Checkout
                    </h3>
                    <span className="rounded-full bg-[#60BB46]/20 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-[#2d6a1e]">
                      {ESEWA_PRODUCT_CODE}
                    </span>
                  </div>
                  <p className="text-xs text-forest/65">
                    HMAC-SHA256 Signed Room Booking Payment
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close eSewa checkout"
                className="grid h-9 w-9 place-items-center rounded-full border border-forest/15 bg-white text-forest/70 transition hover:bg-forest hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {/* Stay Summary Card */}
              <div className="rounded-2xl border border-forest/15 bg-cream/35 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-forest/55">
                      Stay Reservation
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
                    <p className="text-[0.68rem] font-semibold uppercase tracking-wider text-forest/55">
                      Amount
                    </p>
                    <p className="font-display text-xl font-bold text-forest">
                      {formatNpr(finalAmount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* STEP 1: IDLE / FORM BEFORE BOOKING INTENT */}
              {step === 'idle' && (
                <form onSubmit={handleBookIntent} className="mt-4 space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-forest/75">
                      Guest Name
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest outline-none focus:border-[#60BB46]"
                        placeholder="Full name"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-forest/75">
                      Phone / eSewa ID
                      <input
                        type="tel"
                        required
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest outline-none focus:border-[#60BB46]"
                        placeholder="+977 98..."
                      />
                    </label>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-forest/75">
                      Customer ID
                      <input
                        type="text"
                        required
                        value={customerId}
                        onChange={(e) => setCustomerId(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest outline-none focus:border-[#60BB46]"
                        placeholder="CUST12345"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-forest/75">
                      Remarks
                      <input
                        type="text"
                        required
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm text-forest outline-none focus:border-[#60BB46]"
                        placeholder="Room booking payment"
                      />
                    </label>
                  </div>

                  {/* Environment Detection Indicator */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-forest/10 bg-forest/[0.03] px-3.5 py-2.5 text-[0.72rem] text-forest/70">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Smartphone className="h-3.5 w-3.5 text-[#60BB46]" />
                      Device:{' '}
                      <strong className="text-forest">
                        {deviceEnv.flutterWebView
                          ? 'Flutter / WebView'
                          : deviceEnv.mobileBrowser
                            ? 'Mobile Browser'
                            : 'Desktop Browser'}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-forest/60">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#60BB46]" />
                      HMAC-SHA256 Base64
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#60BB46] px-5 text-sm font-bold text-white shadow-md transition hover:bg-[#52a43b]"
                  >
                    <Wallet className="h-4 w-4" />
                    <span>Pay {formatNpr(finalAmount)} with eSewa</span>
                  </button>
                </form>
              )}

              {/* LOADING STATES */}
              {(step === 'booking' || step === 'checking' || step === 'canceling') && (
                <div className="my-8 flex flex-col items-center justify-center text-center">
                  <Loader2 className="h-9 w-9 animate-spin text-[#60BB46]" />
                  <p className="mt-3 text-sm font-semibold text-forest">
                    {step === 'booking' && 'Booking eSewa payment intent (/payment/book)...'}
                    {step === 'checking' && 'Verifying payment status (/payment/status)...'}
                    {step === 'canceling' && 'Cancelling payment intent (/payment/cancel)...'}
                  </p>
                  <p className="mt-1 text-xs text-forest/60">
                    Generating HMAC-SHA256 signature &amp; contacting eSewa RC checkout
                  </p>
                </div>
              )}

              {/* STEP 2: INTENT BOOKED (IP-201) -> DEEPLINK / STATUS / CANCEL */}
              {step === 'booked' && intentData && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl border border-[#60BB46]/35 bg-[#60BB46]/10 p-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2d6a1e]">
                        <CheckCircle2 className="h-4 w-4 text-[#60BB46]" />
                        Intent Booked ({intentData.response?.code})
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[0.68rem] font-bold text-forest">
                        Booking ID: {bookingId}
                      </span>
                    </div>

                    <dl className="mt-3 space-y-1.5 text-xs text-forest/80">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-forest/55">Transaction UUID</dt>
                        <dd className="font-mono font-semibold text-forest">{txnUuid}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-forest/55">Correlation ID</dt>
                        <dd className="truncate font-mono text-[0.7rem] font-semibold text-forest">
                          {correlationId}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-forest/55">Deeplink</dt>
                        <dd className="flex items-center gap-1.5 truncate font-mono text-[0.7rem] text-[#2d6a1e]">
                          <span className="truncate">{deeplink}</span>
                          <button
                            type="button"
                            onClick={() => copyText(deeplink, 'deeplink')}
                            className="rounded p-1 hover:bg-white/60"
                            title="Copy deeplink"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Primary Action: Launch eSewa App Deeplink */}
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => launchEsewaAppOrStore(deeplink)}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#60BB46] px-5 text-sm font-bold text-white shadow-md transition hover:bg-[#52a43b]"
                    >
                      <Smartphone className="h-4 w-4" />
                      <span>Open eSewa App to Pay</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleCheckStatus}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-forest/20 bg-forest px-4 text-xs font-semibold text-white transition hover:bg-forest-dark"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Verify Payment Status</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCancelIntent}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Cancel Intent</span>
                      </button>
                    </div>
                  </div>

                  {/* App Store / Play Store Fallback links for mobile */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-forest/10 bg-neutral-50 px-3.5 py-2.5 text-[0.7rem] text-forest/65">
                    <span>Don&apos;t have the eSewa app installed?</span>
                    <div className="flex items-center gap-3 font-semibold text-[#2d6a1e]">
                      <a
                        href={ESEWA_PLAY_STORE_WEB_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-[#60BB46]"
                      >
                        Google Play
                      </a>
                      <a
                        href={ESEWA_APP_STORE_WEB_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-[#60BB46]"
                      >
                        App Store
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: PAYMENT SUCCESS (IP-201 STATUS: SUCCESS) */}
              {step === 'success' && statusData && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 text-center">
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#60BB46] text-white shadow-sm">
                      <CheckCircle2 className="h-6 w-6" />
                    </span>
                    <h4 className="mt-3 font-display text-xl font-bold text-forest">
                      Payment Confirmed!
                    </h4>
                    <p className="mt-1 text-xs text-forest/70">
                      {statusData.response?.message || 'Payment status fetched successfully'}
                    </p>

                    <dl className="mt-4 divide-y divide-emerald-200/60 rounded-xl bg-white p-3.5 text-left text-xs">
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Status</dt>
                        <dd className="font-bold text-[#2d6a1e]">
                          {statusData.response?.data?.status} ({statusData.response?.code})
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Reference Code</dt>
                        <dd className="font-mono font-bold text-forest">
                          {statusData.response?.data?.reference_code}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Booking ID</dt>
                        <dd className="font-mono text-forest">
                          {statusData.response?.data?.booking_id}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Transaction ID</dt>
                        <dd className="font-mono text-forest">
                          {statusData.response?.data?.transaction_id}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-forest/55">Callback Signature</dt>
                        <dd className="font-semibold text-[#2d6a1e]">
                          {callbackVerified ? 'Verified ✓' : 'Signed'}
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
                </div>
              )}

              {/* STEP 4: CANCELED (IP-210) */}
              {step === 'canceled' && cancelData && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-center">
                    <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-neutral-200 text-neutral-700">
                      <XCircle className="h-5 w-5" />
                    </span>
                    <h4 className="mt-3 font-display text-lg font-bold text-forest">
                      Transaction Cancelled ({cancelData.response?.code})
                    </h4>
                    <p className="mt-1 text-xs text-forest/65">
                      {cancelData.response?.message} · Status:{' '}
                      <strong>{cancelData.response?.data?.status}</strong>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStep('idle')}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#60BB46] px-4 text-xs font-bold text-white transition hover:bg-[#52a43b]"
                    >
                      Start New Payment
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-forest/20 bg-white px-4 text-xs font-semibold text-forest"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}

              {/* ERROR STATE (IP-400 Invalid Signature / IP-410 Transaction already processed) */}
              {step === 'error' && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                    <div className="flex items-center gap-2 font-bold text-red-900">
                      <AlertCircle className="h-4 w-4 text-red-600" />
                      <span>
                        eSewa Error ({errorCode || 'IP-400'}): {errorMsg}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStep(intentData ? 'booked' : 'idle')}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full bg-forest px-4 text-xs font-semibold text-white"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full border border-forest/20 px-4 text-xs font-semibold text-forest"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}

              {/* Signed Payload & API Response Inspector Toggle */}
              {intentData && (
                <div className="mt-5 border-t border-forest/10 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setShowPayloadInspector((v) => !v)}
                    className="flex w-full items-center justify-between text-xs font-semibold text-forest/65 hover:text-forest"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Code2 className="h-3.5 w-3.5 text-[#60BB46]" />
                      <span>
                        {showPayloadInspector
                          ? 'Hide Signed API Payloads'
                          : 'Inspect HMAC-SHA256 Signed Payloads'}
                      </span>
                    </span>
                    <span className="font-mono text-[0.68rem] text-forest/45">
                      {copiedField ? `Copied ${copiedField}!` : 'JSON'}
                    </span>
                  </button>

                  {showPayloadInspector && (
                    <div className="mt-3 space-y-2.5 text-[0.68rem]">
                      <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100">
                        <p className="font-semibold text-[#60BB46]">
                          POST /api/client/intent/payment/book
                        </p>
                        <pre className="mt-1.5 overflow-x-auto font-mono text-[0.65rem] leading-relaxed text-neutral-300">
                          {JSON.stringify(
                            {
                              request: intentData.requestBody,
                              response: intentData.response,
                            },
                            null,
                            2,
                          )}
                        </pre>
                      </div>

                      {statusData && (
                        <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100">
                          <p className="font-semibold text-[#60BB46]">
                            POST /api/client/intent/payment/status + Callback Signature
                          </p>
                          <pre className="mt-1.5 overflow-x-auto font-mono text-[0.65rem] leading-relaxed text-neutral-300">
                            {JSON.stringify(
                              {
                                request: statusData.requestBody,
                                response: statusData.response,
                                callbackVerification: callbackData,
                              },
                              null,
                              2,
                            )}
                          </pre>
                        </div>
                      )}

                      {cancelData && (
                        <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100">
                          <p className="font-semibold text-amber-400">
                            POST /api/client/intent/payment/cancel
                          </p>
                          <pre className="mt-1.5 overflow-x-auto font-mono text-[0.65rem] leading-relaxed text-neutral-300">
                            {JSON.stringify(
                              {
                                request: cancelData.requestBody,
                                response: cancelData.response,
                              },
                              null,
                              2,
                            )}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
