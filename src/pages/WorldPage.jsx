// src/pages/WorldPage.jsx
import { useState } from 'react'
import WorldMap from '../world/WorldMap'
import LocationPanel from '../world/LocationPanel'

export default function WorldPage({ session, embedded = false, active = true, onNavigate }) {
  const [selectedLocation, setSelectedLocation] = useState(null)

  const enterFeature = (location) => {
    if (location.type === 'church' && location.id === 'abbayouth-palem') onNavigate?.('dashboard')
    else if (location.type === 'garden' && location.id === 'prayer-garden') onNavigate?.('prayer')
    else if (location.type === 'komsel') onNavigate?.('komsel')
  }

  const getFeatureLabel = (location) => {
    if (location.type === 'church' && location.id === 'abbayouth-palem') return 'Buka Check-in'
    if (location.type === 'garden' && location.id === 'prayer-garden') return 'Buka Prayer Wall'
    if (location.type === 'komsel') return 'Buka Komsel'
    return null
  }

  return (
    <div style={{
      width: embedded ? '100%' : '100vw', height: embedded ? '100%' : '100vh',
      background: '#100A18',
      position: 'relative', overflow: 'hidden',
      fontFamily: 'DM Sans, sans-serif'
    }}>
      {!embedded && <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
        background: 'rgba(16,10,24,0.85)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(199,162,213,0.1)',
        padding: '0 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: 52
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'linear-gradient(135deg,#3d1f5c,#572039)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13
          }}>🙏</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#F4EEF7' }}>Komunitas Sel</div>
            <div style={{ fontSize: 9, color: '#655080', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Abbalove Youth · Virtual World</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* Quick nav to locations */}
          {['AbbaYouth Palem', 'Prayer Garden'].map(name => (
            <button key={name} style={{
              padding: '5px 12px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(199,162,213,0.15)',
              borderRadius: 8, color: '#AAA0B5',
              fontFamily: 'DM Sans, sans-serif', fontSize: 11,
              cursor: 'pointer', transition: 'all 0.2s'
            }}
            onMouseEnter={e => e.target.style.color = '#F4EEF7'}
            onMouseLeave={e => e.target.style.color = '#AAA0B5'}
            >
              {name}
            </button>
          ))}
          {session && (
            <div style={{
              padding: '5px 12px',
              background: 'rgba(87,32,57,0.2)',
              border: '1px solid rgba(87,32,57,0.3)',
              borderRadius: 8, color: '#e07a8c',
              fontSize: 11, fontWeight: 600
            }}>
              ✦ Member
            </div>
          )}
        </div>
      </div>}

      {/* World canvas */}
      <div style={{ position: 'absolute', inset: 0, paddingTop: 52 }}>
        <WorldMap
          onLocationSelect={setSelectedLocation}
          session={session}
          active={active}
        />
      </div>

      {/* Location panel */}
      {selectedLocation && (
        <LocationPanel
          location={selectedLocation}
          onClose={() => setSelectedLocation(null)}
          session={session}
          onEnterFeature={() => enterFeature(selectedLocation)}
          featureLabel={getFeatureLabel(selectedLocation)}
        />
      )}
    </div>
  )
}
