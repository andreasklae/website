import { useState } from 'react'
import { MAX_AGE, MIN_AGE } from '../advice'
import { img } from '../assets'
import { BACKGROUNDS } from '../store'
import Icon from './Icon'
import { Praktisk } from './MrPraktisk'

const NAMES = { sky: 'Sky', flowers: 'Flowers', glitter: 'Glitter', neutral: 'Neutral' }
const IDEAS = ['football', 'skiing', 'jogging', 'cycling', 'gaming', 'fishing']

function Hobbies({ hobbies, onChange }) {
  const [text, setText] = useState('')
  const add = (hobby) => {
    const name = hobby.trim()
    if (name && !hobbies.some((h) => h.toLowerCase() === name.toLowerCase())) onChange([...hobbies, name].slice(-8))
    setText('')
  }
  return (
    <section className="vs-box">
      <h2>Do you have any hobbies?</h2>
      <p>Mr. Praktisk takes them into account when he gives you tips</p>
      <form onSubmit={(e) => { e.preventDefault(); add(text) }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a hobby..." aria-label="Hobby" maxLength="24" autoComplete="off" />
        <button type="submit" disabled={!text.trim()}>Add</button>
      </form>
      <h3>Hobbies:</h3>
      <div className="vs-chips">
        {hobbies.map((h) => (
          <button key={h} type="button" className="vs-chip" aria-label={`Remove ${h}`} onClick={() => onChange(hobbies.filter((o) => o !== h))}>{h} <Icon name="close" size={18} /></button>
        ))}
        {IDEAS.filter((i) => !hobbies.some((h) => h.toLowerCase() === i)).map((i) => (
          <button key={i} type="button" className="vs-chip vs-idea" aria-label={`Add ${i}`} onClick={() => add(i)}>+ {i}</button>
        ))}
      </div>
    </section>
  )
}

export default function Settings({ age, hobbies, background, onChange }) {
  return (
    <div className="vs-screen vs-settings">
      <div className="vs-stack">
        <h1>Settings</h1>
        <div>
          <p className="vs-box">Hi! I’m Mr. Praktisk, your personal assistant. When you see me on the home screen, you can tap me for advice and information. In the app I was built on an AI model; in this demo I speak from written lines. Still, take what I say with a pinch of salt. Have a nice day!</p>
          <Praktisk />
        </div>
        <section className="vs-box">
          <h2>How old are you?</h2>
          <p>Used so that Mr. Praktisk can give you fitting answers</p>
          <input type="range" min={MIN_AGE} max={MAX_AGE} value={age} onChange={(e) => onChange({ age: Number(e.target.value) })} aria-label="Age" />
          <output>{age === MAX_AGE ? `${MAX_AGE}+` : age} years</output>
        </section>
        <Hobbies hobbies={hobbies} onChange={(list) => onChange({ hobbies: list })} />
        <section className="vs-box">
          <h2>Which background do you want?</h2>
          <div className="vs-backgrounds">
            {BACKGROUNDS.map((b) => (
              <button key={b} type="button" aria-label={NAMES[b]} aria-pressed={b === background} style={{ backgroundImage: `url(${img(`bg-${b}`)})` }} onClick={() => onChange({ background: b })} />
            ))}
          </div>
        </section>
        <section className="vs-box vs-about">
          <h2>About</h2>
          <p>This is a demo: the weather and the warnings are invented.</p>
          <p>The original VærSmart was an Android app made in the course IN2000 at the University of Oslo in 2024 by a team of six: Muntaha Dheeg, Shanza Ehsan, Hanan Mohamud, Andreas Klæboe, Christian Thorkildsen and Viktoriia Olonova.</p>
          <p>The original used weather data from MET Norway.</p>
        </section>
      </div>
    </div>
  )
}
