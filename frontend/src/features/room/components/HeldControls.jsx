import { useEffect } from 'react'
import { getAssetPath } from '../../../utils/paths'
import { MODES, useAlbumStore } from '../../photography/album3d/lib/store'
import { btn, primary } from '../../photography/album3d/components/Controls'
import { CONTACTS, cardOf } from '../lib/contacts'
import { cv, turnHeld, actOnCard } from '../lib/held'
import { useRoom } from '../lib/store'
import { CARDS, FOLDER, THESIS, THINGS } from '../lib/things'

const PDF = { en: 'docs/CV_Andreas_Klaeboe_EN.pdf', no: 'docs/CV_Andreas_Klaeboe_NO.pdf' }

/** What you can do with the thing in your hand. */
export default function HeldControls({ getText, language }) {
  const held = useRoom((s) => s.held)
  const leaf = useRoom((s) => s.leaf)
  const copied = useRoom((s) => s.copied)
  const albumOut = useAlbumStore((s) => s.mode !== MODES.SHELF)

  useEffect(() => {
    if (!held) return undefined
    const onKey = (e) => {
      if (e.key === 'ArrowRight') turnHeld(1)
      else if (e.key === 'ArrowLeft') turnHeld(-1)
      else if (e.key === 'Enter' && held === CARDS && e.target?.tagName !== 'BUTTON') actOnCard()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [held])

  if (!held || albumOut) return null
  const card = held === CARDS ? CONTACTS[cardOf(leaf)] : null
  const count = held === CARDS ? CONTACTS.length : held === FOLDER ? cv.pages || 3 : 0
  const arrow = (by) => (
    <button className={btn} onClick={() => turnHeld(by)} disabled={held !== CARDS && (by < 0 ? leaf === 0 : leaf >= count - 1)}
      aria-label={by < 0 ? getText({ en: 'Previous', no: 'Forrige' }) : getText({ en: 'Next', no: 'Neste' })}>
      {by < 0 ? '←' : '→'}
    </button>
  )

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center gap-3 px-4">
      {count === 0 && (
        <p className="rounded-full bg-[#17120d]/70 px-5 py-2 text-center font-serif text-base italic tracking-wide text-[#f2e4cb]">
          {held === THESIS
            ? getText({ en: 'Not finished yet, so for now there is only the cover', no: 'Ikke ferdig ennå, så foreløpig er det bare forsiden' })
            : getText(THINGS[held].name)}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {count > 1 && arrow(-1)}
        {card && (
          <button className={primary} onClick={() => actOnCard()} aria-live="polite">
            {copied === card.id
              ? getText({ en: 'Copied', no: 'Kopiert' })
              : card.href
                ? getText({ en: `Open ${card.title.en} ↗`, no: `Åpne ${card.title.no} ↗` })
                : getText({ en: `Copy ${card.text}`, no: `Kopier ${card.text}` })}
          </button>
        )}
        {held === FOLDER && (language === 'no' ? ['no', 'en'] : ['en', 'no']).map((lang, i) => (
          <a key={lang} className={i === 0 ? primary : btn} href={getAssetPath(PDF[lang])} download>
            {lang === 'en'
              ? getText({ en: 'Download in English', no: 'Last ned på engelsk' })
              : getText({ en: 'Download in Norwegian', no: 'Last ned på norsk' })}
          </a>
        ))}
        {count > 1 && arrow(1)}
        <button className={btn} onClick={() => useRoom.getState().back()}>
          {getText({ en: 'Put back', no: 'Legg tilbake' })}
        </button>
      </div>
    </div>
  )
}
