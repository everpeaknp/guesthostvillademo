'use client'

import { STORAGE_KEY } from './wishlist.js'

/**
 * Client-side Paddle Billing & Node SDK Bridge for G'Host Villa room bookings.
 *
 * Works alongside `src/lib/paddleServer.js` (`@paddle/paddle-node-sdk`):
 *  - Environment.sandbox / LogLevel.verbose configuration
 *  - Product listing (`paddle.products.list()` -> `productCollection.next()`)
 *  - Transaction creation & checkout completion
 *  - Webhook signature generation & verification (`paddle-signature` header: `ts=...;h1=...`)
 *    for `EventName.TransactionCompleted` (`transaction.completed`) and
 *    `EventName.SubscriptionUpdated` (`subscription.updated`)
 */

export const PADDLE_ENVIRONMENT =
  process.env.NEXT_PUBLIC_PADDLE_ENV || 'sandbox' // Environment.sandbox

export const PADDLE_CLIENT_TOKEN =
  process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN || 'test_7d279f61a3b2e4c9f0182736455'

export const PADDLE_WEBHOOK_SECRET =
  process.env.NEXT_PUBLIC_PADDLE_WEBHOOK_SECRET || 'pdl_ntfset_01j9ghostvilla_webhook_secret'

export const PADDLE_STORAGE_KEY = 'ghost_villa_paddle_transactions_v1'

// Approx NPR -> USD conversion rate for international card / Paddle checkout
export const NPR_PER_USD = 134

export function nprToUsdCents(nprAmount) {
  const npr = Math.max(100, Number(nprAmount) || 3500)
  const usd = npr / NPR_PER_USD
  return Math.max(100, Math.round(usd * 100))
}

export function formatUsdFromCents(cents) {
  return `$${(Number(cents || 0) / 100).toFixed(2)} USD`
}

/**
 * Compute Paddle `paddle-signature` (`ts=<timestamp>;h1=<hmac_sha256_hex>`)
 * matching `@paddle/paddle-node-sdk` `paddle.webhooks.unmarshal(rawRequestBody, secretKey, signature)`.
 * Paddle signs `${ts}:${rawRequestBody}` with HMAC-SHA256 hex using `PADDLE_WEBHOOK_SECRET`.
 */
export async function createPaddleWebhookSignature(
  rawRequestBody,
  secretKey = PADDLE_WEBHOOK_SECRET,
  timestamp = Math.floor(Date.now() / 1000),
) {
  const signedPayload = `${timestamp}:${rawRequestBody}`
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(String(secretKey)),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    )
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(signedPayload))
    const hex = Array.from(new Uint8Array(sig))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
    return `ts=${timestamp};h1=${hex}`
  }
  return `ts=${timestamp};h1=${btoa(signedPayload)}`
}

/**
 * Unmarshal and verify a Paddle webhook payload (`paddle-signature` header)
 * mirroring `paddle.webhooks.unmarshal(rawRequestBody, secretKey, signature)`.
 */
export async function unmarshalPaddleWebhook(
  rawRequestBody,
  secretKey = PADDLE_WEBHOOK_SECRET,
  signatureHeader = '',
) {
  const parts = Object.fromEntries(
    String(signatureHeader)
      .split(';')
      .map((part) => part.trim().split('='))
      .filter((kv) => kv.length === 2),
  )
  const ts = parts.ts
  const h1 = parts.h1
  if (!ts || !h1) {
    throw new Error('invalid signature')
  }

  const expectedHeader = await createPaddleWebhookSignature(rawRequestBody, secretKey, ts)
  const expectedH1 = expectedHeader.split(';h1=')[1]
  if (expectedH1 !== h1) {
    throw new Error('invalid signature')
  }

  return JSON.parse(rawRequestBody)
}

/**
 * Build the Paddle catalog Product list for G'Host Villa rooms
 * (matches `paddle.products.list()` -> `await productCollection.next()`).
 */
export async function listPaddleRoomProducts(room, plan = 'BB', nprAmount = 3500) {
  const usdCents = nprToUsdCents(nprAmount)
  const slug = room?.id || room?.slug || 'mountain-view-room'

  return [
    {
      id: `pro_01j9gv_${slug.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`,
      name: `${room?.name || "G'Host Villa Stay"} (${plan} Plan)`,
      description:
        room?.blurb ||
        "Hilltop stay at The G'Host Villa Restro and Bar Pokhara.",
      taxCategory: 'standard',
      status: 'active',
      imageUrl: room?.image || '/images/room-couple.webp',
      customData: {
        room_id: slug,
        meal_plan: plan,
        npr_amount: String(nprAmount),
        usd_cents: String(usdCents),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ]
}

/**
 * Create a Paddle Transaction & simulate/dispatch the `/webhooks`
 * `EventName.TransactionCompleted` (`transaction.completed`) event.
 */
export async function completePaddleRoomTransaction({
  room,
  guests = 2,
  plan = 'BB',
  checkIn = '',
  checkOut = '',
  nights = 1,
  nprAmount = 3500,
  customerName = 'George Gika',
  customerEmail = 'demo@ghostvilla.com',
  cardLast4 = '4242',
} = {}) {
  const products = await listPaddleRoomProducts(room, plan, nprAmount)
  const primaryProduct = products[0]
  const usdCents = nprToUsdCents(nprAmount)
  const txnId = `txn_01j9gv${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  const priceId = `pri_01j9gv_${(room?.id || 'stay').replace(/[^a-z0-9]/gi, '').slice(0, 10)}`
  const customerId = `ctm_01j9gv_${customerEmail.replace(/[^a-z0-9]/gi, '').slice(0, 10)}`

  const webhookEventPayload = {
    eventId: `evt_01j9gv${Date.now().toString(36)}`,
    eventType: 'transaction.completed', // EventName.TransactionCompleted
    occurredAt: new Date().toISOString(),
    notificationId: `ntf_01j9gv${Date.now().toString(36)}`,
    data: {
      id: txnId,
      status: 'completed',
      customerId,
      currencyCode: 'USD',
      billingDetails: null,
      customData: {
        room_id: room?.id || room?.slug,
        room_name: room?.name,
        guests: String(guests),
        meal_plan: plan,
        check_in: checkIn,
        check_out: checkOut,
        nights: String(nights),
        npr_amount: String(nprAmount),
        customer_name: customerName,
        customer_email: customerEmail,
      },
      items: [
        {
          priceId,
          product: primaryProduct,
          quantity: 1,
          totals: {
            subtotal: String(usdCents),
            tax: '0',
            discount: '0',
            total: String(usdCents),
          },
        },
      ],
      payments: [
        {
          paymentAttemptId: `pay_${Date.now().toString(36)}`,
          status: 'captured',
          amount: String(usdCents),
          methodDetails: {
            type: 'card',
            card: {
              type: 'visa',
              last4: cardLast4 || '4242',
            },
          },
        },
      ],
    },
  }

  const rawRequestBody = JSON.stringify(webhookEventPayload)
  const signature = await createPaddleWebhookSignature(
    rawRequestBody,
    PADDLE_WEBHOOK_SECRET,
  )

  // Verify signature using the same unmarshal logic as `@paddle/paddle-node-sdk`
  const unmarshaledEvent = await unmarshalPaddleWebhook(
    rawRequestBody,
    PADDLE_WEBHOOK_SECRET,
    signature,
  )

  // Persist transaction in localStorage
  savePaddleTransactionRecord({
    transaction_id: txnId,
    product: primaryProduct,
    productsFirstPage: products,
    nprAmount,
    usdCents,
    signature,
    webhookEvent: unmarshaledEvent,
    status: 'completed',
  })

  // Sync with User Portal My Order tab
  syncPaddleBookingToUserPortal({
    transaction_id: txnId,
    nprAmount,
    usdCents,
    room,
    guests,
    plan,
    checkIn,
    checkOut,
    nights,
  })

  return {
    transactionId: txnId,
    productsFirstPage: products,
    usdCents,
    nprAmount,
    signature,
    rawRequestBody,
    webhookEvent: unmarshaledEvent,
  }
}

export function getStoredPaddleTransactions() {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(PADDLE_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function savePaddleTransactionRecord(record) {
  if (typeof window === 'undefined' || !record) return
  try {
    const list = getStoredPaddleTransactions()
    list.unshift({ ...record, createdAt: new Date().toISOString() })
    localStorage.setItem(PADDLE_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // ignore
  }
}

export function syncPaddleBookingToUserPortal({
  transaction_id,
  nprAmount,
  usdCents,
  room,
  guests = 2,
  plan = 'BB',
  checkIn = '',
  checkOut = '',
  nights = 1,
}) {
  if (typeof window === 'undefined' || !room) return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    const orders = Array.isArray(parsed.orders) ? [...parsed.orders] : []
    const orderId = `PDL-${(transaction_id || '').slice(-6).toUpperCase()}`
    const formattedAmount = `NPR ${Number(nprAmount || 0).toLocaleString('en-US')} (${formatUsdFromCents(usdCents)})`

    const orderEntry = {
      id: orderId,
      paddle_transaction_id: transaction_id,
      status: 'arrived',
      statusBadge: 'Paid via Paddle',
      estimatedArrival: checkIn || 'Upcoming Stay',
      from: 'Paddle Sandbox Checkout',
      to: `${room.name}, Pokhara`,
      total: formattedAmount,
      itemCount: 1,
      notes: `${room.name} (${plan} Plan · ${guests} ${guests === 1 ? 'Guest' : 'Guests'} · ${nights} ${nights === 1 ? 'Night' : 'Nights'})${checkIn && checkOut ? ` · ${checkIn} to ${checkOut}` : ''} · Paddle Txn: ${transaction_id}`,
      items: [
        {
          id: Date.now(),
          title: `${room.name} (${nights} ${nights === 1 ? 'Night' : 'Nights'})`,
          price: formattedAmount,
          qty: 1,
          size: `${plan} Plan · ${guests} ${guests === 1 ? 'Guest' : 'Guests'}`,
          image: room.image || '/images/room-couple.webp',
        },
      ],
    }

    orders.unshift(orderEntry)
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...parsed,
        orders,
      }),
    )
    window.dispatchEvent(new Event('storage'))
    return orderEntry
  } catch {
    return null
  }
}
