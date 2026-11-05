// src/components/PageWrapper.jsx
import { useEffect, useRef } from 'react'

export default function PageWrapper({ children, pageKey }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.classList.remove('page-enter')
    // Force reflow
    void el.offsetWidth
    el.classList.add('page-enter')
  }, [pageKey])

  return (
    <div ref={ref} className="page-enter" style={{ width: '100%' }}>
      {children}
    </div>
  )
}