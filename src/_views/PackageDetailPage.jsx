'use client'

import PackagesPage from './PackagesPage.jsx'

export default function PackageDetailPage({ pkg }) {
  return <PackagesPage initialPlan={pkg.id === 'map' ? 'MAP' : 'BB'} />
}
