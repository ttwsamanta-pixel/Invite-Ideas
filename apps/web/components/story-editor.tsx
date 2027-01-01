'use client'
import { useRef, useState } from 'react'
import { useWatch, type UseFieldArrayReturn, type UseFormReturn } from 'react-hook-form'
import type { Config } from '../lib/data'
import { CEREMONIES, ceremonyOf, languagesOf, NG_ART, splitNames, type Languages } from '../templates/notun-golpo-ceremonies'
import type { EditorFields } from './editor'

// Guided editor for the illustrated story templates (Notun Golpo). Couples fill in each name once per language,
// and pick their ceremonies from picture cards. It writes into the same form the standard editor saves.

type Track = { id: string; name: string; artist: string; file?: string }
type Event = EditorFields['events'][number]
const emptyEvent: Event = { name: '', date: '', venue: '', mapUrl: '', description: '' }
const MAX_EVENTS = 8

const LANGUAGE_CHOICES: [Languages, string][] = [['bn', 'Bangla'], ['en', 'English'], ['both', 'Bangla + English']]

function Counter({ value = '', max }: { value?: string; max: number }) {
  return <span className="se-count" aria-hidden="true">{value.length}/{max}</span>
}

export function StoryEditor({ form, events, config, tracks }: {
  form: UseFormReturn<EditorFields>
  events: UseFieldArrayReturn<EditorFields, 'events'>
  config: Config
  tracks: Track[]
}) {
  const { register, setValue, getValues, control } = form
  const values = useWatch({ control })
  const details = values.details || {}
  const example = (key: string) => config.fields?.find(field => field.key === key)?.example || ''
  const languages = languagesOf(details.languages)
  const showBangla = languages !== 'en'
  const showEnglish = languages !== 'bn'
  const [hidden, setHidden] = useState<Event[]>([])
  const [listening, setListening] = useState('')
  const player = useRef<HTMLAudioElement>(null)

  const setDetail = (key: string, value: string) => setValue(`details.${key}`, value, { shouldDirty: true })

  // The invitation keeps one names line per language: "শুভাশিস ও অরুনিমা" and "Shubhashis & Arunima".
  const [groom, bride] = splitNames(values.names || '')
  const [groomEn, brideEn] = splitNames(details['names-en'] || '')
  const joinNames = (first: string, second: string, word: string) => [first.trim(), second.trim()].filter(Boolean).join(word)
  function setName(part: 'groom' | 'bride', english: boolean, value: string) {
    const next = english
      ? joinNames(part === 'groom' ? value : groomEn, part === 'bride' ? value : brideEn, ' & ')
      : joinNames(part === 'groom' ? value : groom, part === 'bride' ? value : bride, ' ও ')
    if (english) setDetail('names-en', next)
    // With English only, the English names are also the invitation's main names.
    if (!english || languages === 'en') {
      const names = next
      const previous = getValues('names')
      setValue('names', names, { shouldDirty: true, shouldValidate: Boolean(names) })
      const title = getValues('title')
      if (!title || title === previous) setValue('title', names, { shouldDirty: true, shouldValidate: Boolean(names) })
    }
  }

  function chooseLanguages(choice: Languages) {
    setDetail('languages', choice)
    setValue('language', choice === 'en' ? 'en' : 'bn', { shouldDirty: true })
    // English only: the English spelling becomes the main names line.
    if (choice === 'en' && details['names-en']) setValue('names', details['names-en'], { shouldDirty: true, shouldValidate: true })
  }

  const list = values.events || []
  const used = [...list, ...hidden].map(event => event?.name || '')
  const spare = CEREMONIES.filter(item => !used.some(name => item.test.test(name)))

  function setWhen(index: number, date: string, time: string) {
    setValue(`events.${index}.date`, date ? `${date}T${time || '18:00'}` : '', { shouldDirty: true, shouldValidate: true })
  }
  function hide(index: number) {
    // Read the ceremony before removing it: the state update below runs later, after the list has shifted.
    const event = { ...getValues(`events.${index}`) }
    setHidden(previous => [...previous, event])
    events.remove(index)
  }
  function show(position: number) {
    const event = hidden[position]
    setHidden(previous => previous.filter((_, index) => index !== position))
    events.append(event)
  }
  function preview(track: Track) {
    const audio = player.current
    if (!audio || !track.file) return
    if (listening === track.id) { audio.pause(); setListening(''); return }
    audio.src = track.file
    void audio.play().then(() => setListening(track.id)).catch(() => setListening(''))
  }

  return <div className="stack se">
    <header className="se-intro">
      <h2>Let&apos;s get started</h2>
      <p>The wording of the invitation is already written for you. Fill in your details below; you can change anything later.</p>
    </header>

    <section className="panel stack">
      <h2>Invitation language</h2>
      <div className="se-segment" role="radiogroup" aria-label="Invitation language">
        {LANGUAGE_CHOICES.map(([value, label]) => <button type="button" role="radio" key={value} aria-checked={languages === value} onClick={() => chooseLanguages(value)}>{label}</button>)}
      </div>
      <p className="se-help">{languages === 'both'
        ? 'Guests can switch between বাং and EN. Each box has a second box under it for the English spelling.'
        : languages === 'bn' ? 'The whole invitation is shown in Bangla.' : 'The whole invitation is shown in English.'}</p>
    </section>

    <section className="panel stack">
      <h2>The couple</h2>
      {(['groom', 'bride'] as const).map(part => {
        const label = part === 'groom' ? "Groom's name" : "Bride's name"
        const bangla = part === 'groom' ? groom : bride
        const english = part === 'groom' ? groomEn : brideEn
        const [sampleBn, sampleEn] = [splitNames(config.names)[part === 'groom' ? 0 : 1], splitNames(example('names-en'))[part === 'groom' ? 0 : 1]]
        return <div className="se-pair" key={part}>
          {showBangla && <label><span>{label} <span className="se-required">*</span></span>
            <input value={bangla} onChange={event => setName(part, false, event.target.value)} placeholder={sampleBn} maxLength={40} required lang="bn" /><Counter value={bangla} max={40} /></label>}
          {showEnglish && <label className={showBangla ? 'se-english' : ''}><span>{showBangla ? `${label} (English)` : <>{label} <span className="se-required">*</span></>}</span>
            <input value={english} onChange={event => setName(part, true, event.target.value)} placeholder={sampleEn} maxLength={40} required={!showBangla} lang="en" /><Counter value={english} max={40} /></label>}
        </div>
      })}
      <div className="se-pair">
        {showBangla && <label>City (optional)<input {...register('details.city')} placeholder={example('city')} maxLength={40} lang="bn" /><Counter value={details.city} max={40} /></label>}
        {showEnglish && <label className={showBangla ? 'se-english' : ''}>City{showBangla ? ' (English)' : ' (optional)'}<input {...register('details.city-en')} placeholder={example('city-en')} maxLength={40} lang="en" /><Counter value={details['city-en']} max={40} /></label>}
        <p className="se-help">Shown next to the date on the first screen.</p>
      </div>
    </section>

    <section className="panel stack">
      <h2>Families</h2>
      <p className="se-help">Shown on the family card, for example “সুবীর দাস ও মিতা দাসের পুত্র”. Leave empty to skip.</p>
      {([['groom-family', "Groom's parents"], ['bride-family', "Bride's parents"]] as const).map(([key, label]) => <div className="se-pair" key={key}>
        {showBangla && <label>{label}<input {...register(`details.${key}`)} placeholder={example(key)} maxLength={80} lang="bn" /></label>}
        {showEnglish && <label className={showBangla ? 'se-english' : ''}>{label}{showBangla && ' (English)'}<input {...register(`details.${key}-en`)} placeholder={example(key + '-en')} maxLength={80} lang="en" /></label>}
      </div>)}
      {showBangla && <div className="field-grid">
        <label>Blessing line at the top<input {...register('details.invocation')} placeholder={example('invocation')} maxLength={60} lang="bn" /></label>
        <label>Bengali calendar date (optional)<input {...register('details.bengali-date')} placeholder={example('bengali-date')} maxLength={40} lang="bn" /></label>
      </div>}
    </section>

    <section className="panel stack">
      <h2>Ceremonies</h2>
      <p className="se-help">Keep 1 to {MAX_EVENTS} ceremonies. Hide the ones you don&apos;t need or delete them. They are sorted by date on the invitation automatically. Times are India Standard Time.</p>
      {events.fields.map((field, index) => {
        const event = list[index] || emptyEvent
        const art = ceremonyOf(event.name || '', index).art
        const [date, time] = [(event.date || '').slice(0, 10), (event.date || '').slice(11, 16)]
        return <fieldset className="se-event" key={field.id}>
          <legend className="se-sr">Ceremony {index + 1}</legend>
          <div className="se-event-head">
            <img src={NG_ART + art + '.webp'} alt="" width={48} height={56} />
            <label className="se-event-name"><span className="se-sr">Ceremony name</span><input {...register(`events.${index}.name`)} required maxLength={60} /></label>
            <div className="se-event-actions">
              {events.fields.length > 1 && <><button type="button" onClick={() => hide(index)}>Hide</button>
                <button type="button" onClick={() => events.remove(index)}>Delete</button></>}
            </div>
          </div>
          <div className="se-when">
            <label><span>Date <span className="se-required">*</span></span><input type="date" value={date} onChange={change => setWhen(index, change.target.value, time)} required /></label>
            <label>Start time<input type="time" value={time} onChange={change => setWhen(index, date, change.target.value)} disabled={!date} /></label>
          </div>
          <div className="se-pair">
            <label><span>Venue <span className="se-required">*</span></span><input {...register(`events.${index}.venue`)} required maxLength={120} placeholder={showBangla ? 'বরের বাড়ি, শাঁখারীবাজার' : 'Groom’s home, Shankhari Bazar'} /><Counter value={event.venue} max={120} /></label>
            {showBangla && showEnglish && <label className="se-english">Venue (English)<input {...register(`events.${index}.description`)} maxLength={120} placeholder="Groom’s home, Shankhari Bazar" lang="en" /><Counter value={event.description} max={120} /></label>}
          </div>
          <label>Map link (optional)<input type="url" {...register(`events.${index}.mapUrl`)} placeholder="https://maps.google.com/…" /></label>
        </fieldset>
      })}
      {hidden.map((event, position) => <div className="se-hidden" key={position}>
        <img src={NG_ART + ceremonyOf(event.name, position).art + '.webp'} alt="" width={36} height={42} />
        <div><strong>{event.name}</strong><span>Hidden. Guests won&apos;t see it.</span></div>
        <button type="button" onClick={() => show(position)} disabled={events.fields.length >= MAX_EVENTS}>Show again</button>
      </div>)}
      {events.fields.length < MAX_EVENTS && <div className="se-add">
        <p className="se-help">More ceremonies? Add them here:</p>
        <div>
          {spare.map(item => <button type="button" key={item.art} onClick={() => events.append({ ...emptyEvent, name: item.name })}>+ {item.name}</button>)}
          <button type="button" onClick={() => events.append({ ...emptyEvent, name: '' })}>+ Other ceremony</button>
        </div>
      </div>}
    </section>

    <section className="panel stack">
      <h2>Song</h2>
      <p className="se-help">The song starts when guests tap the seal to open the envelope. They can pause it with the sound button.</p>
      <audio ref={player} onEnded={() => setListening('')} onPause={() => setListening('')} />
      <div className="se-songs" role="radiogroup" aria-label="Song">
        <label className="se-song"><input type="radio" value="" {...register('musicId')} /><span><strong>No song</strong></span></label>
        {tracks.map(track => <label className="se-song" key={track.id}>
          <input type="radio" value={track.id} {...register('musicId')} />
          <span><strong>{track.name}</strong>{track.artist}</span>
          {track.file && <button type="button" onClick={() => preview(track)} aria-label={(listening === track.id ? 'Stop ' : 'Listen to ') + track.name}>{listening === track.id ? '❚❚' : '▶'}</button>}
        </label>)}
      </div>
      {!tracks.length && <p className="se-help">No songs have been added to the library yet.</p>}
    </section>
  </div>
}
