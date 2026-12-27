import { img } from '../assets'
import { useTypewriter } from './useTypewriter'

const POSES = ['idle', 'think', 'talk']

export function Praktisk({ pose = 'idle' }) {
  return (
    <span className="vs-praktisk">
      {POSES.map((p) => <img key={p} src={img(`praktisk-${p}`)} alt="" hidden={p !== pose} draggable="false" />)}
    </span>
  )
}

/** A speech bubble with Mr. Praktisk, who says something new when tapped. */
export default function SpeakingPraktisk({ text, request, onAsk, active, greet, small }) {
  const { thinking, typing, typed, count } = useTypewriter(text, request, active, greet)
  const busy = thinking || typing
  const pose = thinking ? 'think' : typing && count % 12 < 6 ? 'talk' : 'idle'
  return (
    <div className={small ? 'vs-talk vs-small' : 'vs-talk'}>
      <div className="vs-bubble">
        {thinking && <span className="vs-dots" role="img" aria-label="Mr. Praktisk is thinking"><i /><i /><i /></span>}
        {/* The unwritten rest is there unseen, so that the bubble has its size from the start. */}
        <p aria-hidden={busy || undefined}>{typed}<span className="vs-unwritten">{text.slice(typed.length)}</span></p>
        <span className="vs-sr" aria-live="polite">{busy ? '' : text}</span>
      </div>
      <button type="button" className="vs-ask" aria-label="Ask Mr. Praktisk for new advice" title="Ask Mr. Praktisk" aria-busy={busy} onClick={() => { if (!busy) onAsk() }}>
        <Praktisk pose={pose} />
        {!small && <span className="vs-hint">Tap me!</span>}
      </button>
    </div>
  )
}
