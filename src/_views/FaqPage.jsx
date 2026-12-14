'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function FaqPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace(`/about${window.location.hash || '#faq'}`)
  }, [router])

  return (
    <div className="wrap page-top">
      <p>The FAQ is now on the <Link href="/about#faq" className="underline underline-offset-4">About page</Link>.</p>
    </div>
  )
}
