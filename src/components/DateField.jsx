import { useRef, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { DATE_ERROR, dateToText, isWrongDate, textToValue, tidyDateText } from '../utils/dateText'
import FormField from './FormField'

// A date box that always shows DD/MM/YYYY (<input type="date"> follows the browser's
// language instead), with a button for the browser's own calendar.
// value: "YYYY-MM-DD", '' or the text typed so far when that is not a date. The form's
// check must refuse such text. onChange(value). min, max: "YYYY-MM-DD", for the calendar.
// fromAi: yellow border. dataCy: on the text box; the button gets "-calendar" after it.
export default function DateField({ id, name, label, hint, error, value, onChange, min, max, fromAi, dataCy }) {
  const textBox = useRef(null)
  const picker = useRef(null)
  // What is being typed and the value it gave, so "5/12/2026" isn't rewritten halfway.
  // Ignored as soon as the form holds another value (the AI or the calendar set it).
  const [typing, setTyping] = useState(null)
  const [left, setLeft] = useState(false) // left the box since the last change

  const wrong = isWrongDate(value)
  const message = error || (left && wrong ? DATE_ERROR : undefined)

  function type(e) {
    const box = e.target
    const text = tidyDateText(box.value, box.selectionStart === box.value.length)
    const next = textToValue(text)
    setTyping({ text, value: next })
    setLeft(false)
    onChange(next)
  }

  function leave() {
    setTyping(null) // now show it tidily: 05/12/2026
    setLeft(true)
  }

  function openCalendar() {
    try {
      picker.current.showPicker()
    } catch {
      textBox.current.focus() // old or restricted browser: type it instead
    }
  }

  return (
    <FormField id={id} label={label} hint={hint} error={message}>
      <div className="relative">
        <input
          ref={textBox}
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="DD/MM/YYYY"
          value={typing?.value === value ? typing.text : dateToText(value)}
          onChange={type}
          onBlur={leave}
          aria-invalid={!!message}
          aria-describedby={`${id}-msg`}
          data-cy={dataCy}
          className={`h-[52px] w-full rounded-2xl border bg-white pl-4 pr-14 text-ink outline-none focus:border-primary focus:ring-1 focus:ring-primary ${
            message ? 'border-urgent-text' : fromAi ? 'border-needed-text' : 'border-muted/70'
          }`}
        />
        {/* Only here to open the calendar under the box. Never seen, tabbed to or read out. */}
        <input
          ref={picker}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          min={min}
          max={max}
          value={wrong ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          data-cy={`${dataCy}-picker`}
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
        <button
          type="button"
          onClick={openCalendar}
          aria-label="Choose a date"
          data-cy={`${dataCy}-calendar`}
          className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-xl text-primary transition-colors hover:bg-accent"
        >
          <CalendarDays aria-hidden="true" className="size-5" />
        </button>
      </div>
    </FormField>
  )
}
