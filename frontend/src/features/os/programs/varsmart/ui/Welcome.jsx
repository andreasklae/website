import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { LocateNote, sorry } from './locating'
import { Praktisk } from './MrPraktisk'

/** The first thing the app asks, as the original did: whether it may know where you are. */
export default function Welcome({ onLocate, onDone }) {
  const [step, setStep] = useState('ask')
  const [problem, setProblem] = useState(null)
  const here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  // The tick is seen for a moment before the app opens.
  useEffect(() => {
    if (step !== 'given') return undefined
    const timer = setTimeout(onDone, 700)
    return () => clearTimeout(timer)
  }, [step, onDone])

  const ask = async () => {
    setStep('asking')
    setProblem(null)
    try {
      await onLocate()
      if (here.current) setStep('given')
    } catch (error) {
      if (here.current) { setProblem(sorry(error)); setStep('ask') }
    }
  }
  const given = step === 'given'
  return (
    <main className="vs-screen vs-welcome">
      <h1>VærSmart</h1>
      <div className="vs-bubble">Hi! I’m Mr. Praktisk. Tell me where you are, and I’ll tell you what to wear.</div>
      <Praktisk pose={step === 'asking' ? 'think' : 'idle'} />
      <section className="vs-box">
        <h2>Would you like to give the app access to your position?</h2>
        <p>You can also do it later, from the search.</p>
        <button type="button" className={given ? 'vs-pill vs-given' : 'vs-pill'} disabled={step !== 'ask'} onClick={ask}>
          <Icon name={given ? 'check' : 'pin'} /> {given ? 'Access given' : step === 'asking' ? 'Finding you...' : 'Give access'}
        </button>
        {problem && <p role="alert" className="vs-problem">{problem}</p>}
        <LocateNote />
      </section>
      <button type="button" className="vs-later" disabled={given} onClick={onDone}>{problem ? 'Go on without it' : 'Not now'} <Icon name="right" /></button>
    </main>
  )
}
