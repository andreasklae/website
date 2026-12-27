import { useLanguage } from '../../contexts/LanguageContext'
import { loadRoom, useRoomAvailable } from './lib/available'
import { PHASES, useRoom } from './lib/store'

const Shape = ({ left, className, children }) => (
  <svg
    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 ${className}`} style={{ left }}
    width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"
  >
    {children}
  </svg>
)
const Square = (props) => <Shape left="2.25rem" {...props}><rect x="5.5" y="5.5" width="17" height="17" rx="1.5" /></Shape>
/** The same square with depth to it: lit from above, darkest on the right. */
const Cube = (props) => (
  <Shape left="4.75rem" {...props}>
    <path d="M14 14l9.5-5.5v11L14 25z" fill="currentColor" fillOpacity=".42" stroke="none" />
    <path d="M14 14L4.500 8.500v11L14 25z" fill="currentColor" fillOpacity=".16" stroke="none" />
    <path d="M14 3l9.500 5.500v11L14 25l-9.500-5.500v-11zM4.500 8.500L14 14l9.500-5.500M14 14v11" />
  </Shape>
)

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
      <span aria-hidden className={`absolute inset-0 z-20 ${isDark ? 'text-white/75' : 'text-gray-600'}`}>
        <Square className={`transition-colors ${on ? '' : 'text-gray-800'}`} />
        <Cube className={`transition-colors ${on ? 'text-[#5a3410]' : isDark ? 'group-hover:text-[#ffcf94]' : 'group-hover:text-[#a35f1c]'}`} />
      </span>
    </button>
  )
}
