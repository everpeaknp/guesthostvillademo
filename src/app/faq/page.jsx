import FaqPage from '../../_views/FaqPage.jsx'

export const metadata = {
  title: 'FAQ moved to About',
  description: 'Find questions, answers and careers on the About page.',
  robots: { index: false, follow: true },
}

export default function Page() {
  return <FaqPage />
}
