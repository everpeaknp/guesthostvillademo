'use client'

import Jobs from '../components/Jobs.jsx'
import { PageHeader } from '../components/ui.jsx'
import { useBackendData } from '../lib/backend.jsx'

export default function JobsPage() {
  const backend = useBackendData()
  const content = backend?.jobs?.content
  return (
    <div className="bg-white text-forest">
      <PageHeader
        title={content?.heroTitle || 'Jobs at the villa'}
        text={content?.heroText || 'Kitchen, service and housekeeping work in Sarangkot.'}
      />
      <Jobs />
    </div>
  )
}
