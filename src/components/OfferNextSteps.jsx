import { MessageCircle } from 'lucide-react'
import { deliveryDetails } from '../config/delivery'
import { whatsAppLink } from '../utils/delivery'

const TITLE = 'font-display text-xl font-bold tracking-[-0.02em] text-brand'
const LINK = 'inline-flex min-h-11 items-center font-semibold text-primary underline'

// After an item offer: contact En. Yahya first, then where to bring or send it (US13).
// offer: { itemName, qty, reference, delivery: { method, date } }.
export default function OfferNextSteps({ offer }) {
  const { contactName, contactShortName, contactPhone, homePhone, addressLines } = deliveryDetails
  const byCourier = offer.delivery.method === 'courier'
  const steps = [
    `Contact ${contactShortName} to agree a day and time. Your expected date is a plan, not an appointment.`,
    byCourier
      ? `Write the reference ${offer.reference} on the parcel, then send it to the address above.`
      : `Write the reference ${offer.reference} on the item, then bring it on the day you agreed.`,
    'When it arrives, the home marks it as received and the wishlist progress updates.',
  ]

  return (
    <>
      <section className="mt-5 rounded-[22px] bg-accent p-4 md:p-5" data-cy="offer-contact">
        <h2 className={TITLE}>Please contact {contactShortName} first to agree a day and time</h2>
        <p className="mt-1">
          {contactName}, {contactPhone}
        </p>
        <a
          href={whatsAppLink(offer)}
          target="_blank"
          rel="noopener noreferrer"
          data-cy="offer-whatsapp"
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-center font-display font-semibold text-white transition-colors hover:bg-brand"
        >
          <MessageCircle aria-hidden="true" className="size-5" />
          WhatsApp {contactShortName}
        </a>
        <p className="mt-2 text-sm text-muted">The message is filled in for you. You can change it before you send it.</p>
      </section>

      <section className="mt-5 border-t border-line pt-5" data-cy="offer-address">
        <h2 className={TITLE}>{byCourier ? 'Send it to' : 'Bring it to'}</h2>
        <address className="mt-2 not-italic">
          {addressLines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
        <p>
          Home phone:{' '}
          <a href={`tel:${homePhone.replace(/[^+\d]/g, '')}`} className={LINK}>
            {homePhone}
          </a>
        </p>
      </section>

      <section className="mt-3 border-t border-line pt-5">
        <h2 className={TITLE}>What happens next</h2>
        <ol className="mt-3 space-y-3">
          {steps.map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                {i + 1}
              </span>
              <span className="min-w-0 pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
