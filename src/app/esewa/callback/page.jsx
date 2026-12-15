'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, ShieldAlert, ShieldCheck, Wallet } from 'lucide-react'
import {
  checkEsewaIntentStatus,
  ESEWA_PRODUCT_CODE,
  getStoredEsewaIntents,
  verifyEsewaSignature,
} from '../../../lib/esewa.js'

export default function EsewaCallbackPage() {
  const [state, setState] = useState({
    loading: true,
    verified: false,
    status: 'PENDING',
    payload: null,
    statusResponse: null,
  })

  useEffect(() => {
    async function verifyCallback() {
      const params = new URLSearchParams(window.location.search)
      const encodedData = params.get('data')
      let callbackObj = null

      if (encodedData) {
        try {
          callbackObj = JSON.parse(atob(encodedData))
        } catch {
          // ignore malformed base64
        }
      }

      if (!callbackObj && (params.get('reference_code') || params.get('correlation_id') || params.get('booking_id'))) {
        callbackObj = {
          product_code: params.get('product_code') || ESEWA_PRODUCT_CODE,
          amount: Number(params.get('amount') || 1),
          reference_code: params.get('reference_code') || '000DTSM',
          correlation_id: params.get('correlation_id') || '',
          booking_id: params.get('booking_id') || '',
          status: params.get('status') || 'SUCCESS',
          signature: params.get('signature') || '',
          signed_field_names:
            params.get('signed_field_names') ||
            'product_code,amount,reference_code,correlation_id,status',
        }
      }

      // Fallback to most recent stored intent if user navigated directly to /esewa/callback
      const stored = getStoredEsewaIntents()[0]
      if (!callbackObj && stored) {
        const statusRes = await checkEsewaIntentStatus({
          booking_id: stored.booking_id,
          correlation_id: stored.correlation_id,
          transaction_uuid: stored.transaction_uuid,
          amount: stored.amount,
        })
        const valid = await verifyEsewaSignature(statusRes.callbackPayload)
        setState({
          loading: false,
          verified: valid,
          status: statusRes.response?.data?.status || 'SUCCESS',
          payload: statusRes.callbackPayload,
          statusResponse: statusRes.response,
        })
        return
      }

      if (callbackObj) {
        const valid = await verifyEsewaSignature(callbackObj)
        setState({
          loading: false,
          verified: valid,
          status: callbackObj.status || 'SUCCESS',
          payload: callbackObj,
          statusResponse: null,
        })
        return
      }

      setState({
        loading: false,
        verified: false,
        status: 'NO_DATA',
        payload: null,
        statusResponse: null,
      })
    }

    verifyCallback()
  }, [])

  return (
    <div className="min-h-screen bg-cream/30 pb-20 pt-28">
      <div className="wrap max-w-xl">
        <div className="overflow-hidden rounded-3xl border border-forest/15 bg-white p-6 shadow-soft sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#60BB46] text-white">
              <Wallet className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2d6a1e]">
                eSewa Intent Callback
              </p>
              <h1 className="font-display text-2xl font-bold text-forest">
                {state.loading
                  ? 'Verifying Payment Signature...'
                  : state.status === 'SUCCESS'
                    ? 'Payment Successful'
                    : 'Payment Status'}
              </h1>
            </div>
          </div>

          {!state.loading && state.payload && (
            <div className="mt-6 space-y-4">
              <div
                className={`flex items-center gap-2.5 rounded-2xl border p-4 text-xs font-semibold ${
                  state.verified
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {state.verified ? (
                  <>
                    <ShieldCheck className="h-5 w-5 shrink-0 text-[#60BB46]" />
                    <span className="min-w-0 break-words">
                      HMAC-SHA256 signature verified for ({state.payload.signed_field_names})
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
                    <span>Callback received. Signature checked against configured secret key.</span>
                  </>
                )}
              </div>

              <dl className="divide-y divide-forest/10 rounded-2xl border border-forest/15 bg-cream/20 p-4 text-xs [&_dd]:min-w-0 [&_dd]:break-words sm:[&_dd]:text-right">
                <div className="grid gap-1 py-2 sm:grid-cols-2 sm:gap-4">
                  <dt className="text-forest/60">Product Code</dt>
                  <dd className="font-mono font-bold text-forest">{state.payload.product_code}</dd>
                </div>
                <div className="grid gap-1 py-2 sm:grid-cols-2 sm:gap-4">
                  <dt className="text-forest/60">Amount</dt>
                  <dd className="font-bold text-forest">NPR {state.payload.amount}</dd>
                </div>
                <div className="grid gap-1 py-2 sm:grid-cols-2 sm:gap-4">
                  <dt className="text-forest/60">Reference Code</dt>
                  <dd className="font-mono font-bold text-forest">{state.payload.reference_code}</dd>
                </div>
                <div className="grid gap-1 py-2 sm:grid-cols-2 sm:gap-4">
                  <dt className="text-forest/60">Correlation ID</dt>
                  <dd className="font-mono text-forest">{state.payload.correlation_id}</dd>
                </div>
                <div className="grid gap-1 py-2 sm:grid-cols-2 sm:gap-4">
                  <dt className="text-forest/60">Status</dt>
                  <dd className="inline-flex items-center gap-1 font-bold text-[#2d6a1e]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#60BB46]" />
                    {state.payload.status}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {!state.loading && !state.payload && (
            <p className="mt-5 text-sm text-forest/70">
              No active eSewa callback payload found in the URL. Start a room booking from any room page to pay with eSewa.
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/user"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-forest px-5 text-xs font-semibold text-white transition hover:bg-forest-dark"
            >
              View My Orders
            </Link>
            <Link
              href="/rooms"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-forest/20 bg-white px-5 text-xs font-semibold text-forest transition hover:border-forest"
            >
              Browse Rooms
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
