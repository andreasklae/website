import { img } from '../assets'
import { BACKGROUNDS } from '../store'
import { Praktisk } from './MrPraktisk'

const NAMES = { sky: 'Sky', flowers: 'Flowers', glitter: 'Glitter', neutral: 'Neutral' }
const Out = ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>

export default function Settings({ background, onChange }) {
  return (
    <div className="vs-screen vs-settings">
      <div className="vs-stack">
        <h1>Settings</h1>
        <div>
          <p className="vs-box">Hi! I’m Mr. Praktisk, your personal assistant. When you see me on the home screen, you can tap me for advice and information. In the original app I was an AI model; here I look at the forecast myself and choose my words from a drawer. Take what I say with a pinch of salt. Have a nice day!</p>
          <Praktisk />
        </div>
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
          <p>VærSmart was an Android app made in the course IN2000 at the University of Oslo in 2024 by a team of six: Muntaha Dheeg, Shanza Ehsan, Hanan Mohamud, Andreas Klæboe, Christian Thorkildsen and Viktoriia Olonova. This is a recreation of it for the web, with real weather for the whole world.</p>
          <h3>Where it all comes from</h3>
          <p>Forecasts, and warnings for Norway: <Out href="https://api.met.no/">MET Norway</Out>, adapted, under <Out href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Out>.</p>
          <p>Place search: <Out href="https://open-meteo.com/">Open-Meteo</Out>, with names from <Out href="https://www.geonames.org/">GeoNames</Out>, also CC BY 4.0.</p>
          <p>The name of your position: <Out href="https://www.bigdatacloud.com/">BigDataCloud</Out>.</p>
          <p>Mr. Praktisk’s advice is put together here from written lines, by the weather and the time of day. No AI is asked, and nothing you do is sent to him.</p>
          <p>If the forecast can’t be reached, the app shows the last one it got, or else demo weather, and says so.</p>
          <h3>Your position</h3>
          <p>The app only knows it if you allow it. It is rounded to about a kilometre, kept in this browser, and sent to MET Norway and BigDataCloud. Like any website you visit, they can also see your IP address. To make the app forget it, clear this website’s data in your browser.</p>
        </section>
      </div>
    </div>
  )
}
