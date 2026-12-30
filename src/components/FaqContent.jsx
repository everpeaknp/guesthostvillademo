'use client'

import { Clock } from 'lucide-react'
import Faq from './Faq.jsx'
import Jobs from './Jobs.jsx'
import { PageHeader } from './ui.jsx'
import { useBackendData } from '../lib/backend.jsx'
import { lucideByName } from '../lib/lucideByName'

export default function FaqContent({ embedded = false }) {
  const backend = useBackendData()
  const content = backend?.faq?.content
  const quickFacts = content?.quickFacts ?? []
  const title = content?.heroTitle || 'Common questions'
  const text = content?.heroText || 'Rooms, rates, check-in, food and how to get here.'
  const details = (
    <>
      <a href="#jobs" className="mt-2 inline-flex min-h-12 items-center text-base underline underline-offset-4 hover:text-sun-text">Looking for work? See careers</a>
      {quickFacts.length > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickFacts.map((fact, idx) => {
            const Ico = lucideByName(fact.icon, Clock)
            return (
              <div key={`${fact.label}-${idx}`} className="rounded-2xl border border-forest/15 bg-white p-4 shadow-soft">
                <Ico className="h-5 w-5 text-sun-text" aria-hidden="true" />
                <p className="mt-2.5 text-xs font-semibold text-forest/55">{fact.label}</p>
                <p className="mt-1 text-sm font-semibold leading-snug text-forest">{fact.value}</p>
              </div>
            )
          })}
        </div>
      )}
    </>
  )

  return (
    <div className="bg-white text-forest">
      {embedded ? (
        <header className="section-y">
          <div className="wrap">
            <h2 className="font-display font-semibold text-forest type-section">{title}</h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-forest/75 md:text-lg">{text}</p>
            {details}
          </div>
        </header>
      ) : (
        <PageHeader title={title} text={text}>
          {details}
        </PageHeader>
      )}
      <Faq />
      <Jobs />
    </div>
  )
}
