import { useLanguage } from '../../contexts/LanguageContext'
import { loadRoom, useRoomAvailable } from './lib/available'
import { PHASES, useRoom } from './lib/store'

/** The switch in the top bar, between the flat website and the room. */
export default function RoomSwitch({ isDark = false }) {
  const { getText } = useLanguage()
  const available = useRoomAvailable()
  const phase = useRoom((s) => s.phase)
  const enter = useRoom((s) => s.enter)
  if (!available) return null

  const on = phase !== PHASES.FLAT && phase !== PHASES.LEAVING
  const waiting = phase === PHASES.WAITING
  const fetchAhead = () => { loadRoom().catch(() => {}) }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-busy={waiting}
      aria-label={getText({ en: 'Step into the 3D room', no: 'Gå inn i 3D-rommet' })}
      title={getText({ en: 'Step into the 3D room', no: 'Gå inn i 3D-rommet' })}
      onPointerEnter={fetchAhead}
      onFocus={fetchAhead}
      onClick={enter}
      className={`glass-bubble group relative h-16 w-28 border backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:shadow-xl ${
        isDark ? 'border-white/20 bg-black/20' : 'border-white/30 bg-white/20'
      }`}
      style={{ borderRadius: '2rem' }}
    >
      <span
        aria-hidden
        className="absolute left-1/2 top-1/2 z-10 h-12 w-12 rounded-full border shadow-lg transition-all duration-500 ease-in-out"
        style={{
          transform: `translate(-50%, -50%) translateX(${on ? '1.25rem' : '-1.25rem'})`,
          background: on ? 'radial-gradient(circle at 50% 40%, #ffe7bd, #ffbe73)' : 'rgba(255,255,255,0.9)',
          borderColor: on ? '#ffcf94' : 'rgba(255,255,255,0.6)',
          boxShadow: on ? '0 0 26px 6px rgba(255,186,110,0.65)' : undefined,
        }}
      />
      {waiting && (
        <span
          aria-hidden
          className="absolute top-1/2 z-10 -mt-7 h-14 w-14 animate-spin rounded-full border-2 border-transparent border-t-[#ffbe73]"
          style={{ left: 'calc(50% + 1.25rem - 1.75rem)' }}
        />
      )}
      <span
        className={`absolute inset-0 z-20 text-base font-medium ${isDark ? 'text-white/70' : 'text-gray-700/70'}`}
      >
        <span className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 ${on ? '' : 'font-bold text-gray-700'}`} style={{ left: '2.25rem' }}>2D</span>
        <span className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-colors ${on ? 'font-bold text-[#5a3410]' : isDark ? 'group-hover:text-[#ffcf94]' : 'group-hover:text-[#a35f1c]'}`} style={{ left: '4.75rem' }}>3D</span>
      </span>
    </button>
  )
}
