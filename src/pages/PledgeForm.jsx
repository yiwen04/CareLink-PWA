import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import BottomSheet from '../components/BottomSheet'
import ConfirmOfferSheet from '../components/ConfirmOfferSheet'
import DeliveryFields from '../components/DeliveryFields'
import PledgeTypeChoice from '../components/PledgeTypeChoice'
import PaymentDetails from '../components/PaymentDetails'
import ItemArt from '../components/ItemArt'
import ReceiptUpload from '../components/ReceiptUpload'
import { receiptPath, validateReceipt, validateRequiredReceipt } from '../utils/receipt'
import { useAvailability } from '../hooks/useAvailability'
import { overPledgedMessage, readOverPledgedError, remainingQty, reservedPercent, reservedQty } from '../utils/pledgeLimits'
import { requestSlipRead } from '../lib/readSlip'
import { readDeliveryError, validateDelivery } from '../utils/delivery'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Loading, "not available" and "fully pledged" messages: a white card that doesn't stretch on a computer
const messageCard = 'max-w-[640px] rounded-[22px] bg-white p-6'
const backLink = 'inline-block py-3 font-semibold text-primary hover:underline'

// One reusable input box with label + error message
function Field({ label, name, type = 'text', placeholder, value, onChange, error }) {
  return (
    <label className="block">
      <span className="mb-2 block font-semibold text-ink">{label}</span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        aria-invalid={!!error}
        className={`h-[52px] w-full rounded-2xl border bg-white px-4 text-ink outline-none focus:border-primary focus:ring-1 focus:ring-primary ${
          error ? 'border-urgent-text' : 'border-muted/70'
        }`}
      />
      {error && <span className="mt-1 block text-sm text-urgent-text">{error}</span>}
    </label>
  )
}

export default function PledgeForm() {
  const { id } = useParams() // the item id from the address /pledge/:id
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [qty, setQty] = useState(1)
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [errors, setErrors] = useState({})
  const [showCheckout, setShowCheckout] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const [receiptError, setReceiptError] = useState(null)
  const [allowGeneralFund, setAllowGeneralFund] = useState(true)
  const [pledgeType, setPledgeType] = useState('money') // or 'item': the donor sends the item itself
  const [delivery, setDelivery] = useState({ method: '', date: '' })
  const [deliveryErrors, setDeliveryErrors] = useState({})
  const [pageError, setPageError] = useState(null) // e.g. "someone just pledged this item"
  // Reserved quantity: confirmed + pending pledges both count as taken
  const { availability, loading: availLoading, reload: reloadAvailability } = useAvailability(id)

  // Load this one item from Supabase
  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('wishlist_items')
        .select('*')
        .eq('id', id)
        .eq('status', 'active')
        .maybeSingle()

      if (error || !data) setLoadError('This item is no longer available.')
      else setItem(data)
    }
    load()
  }, [id])

  if (loadError) {
    return (
      <div className={messageCard}>
        <p className="text-muted">{loadError}</p>
        <Link to="/" className={`mt-2 ${backLink}`}>← Back to wishlist</Link>
      </div>
    )
  }
  if (!item || availLoading) return <p className={`${messageCard} text-muted`}>Loading…</p>

  const remaining = remainingQty(item, availability)
  const reserved = reservedQty(item, availability)
  const price = item.unit_price ? Number(item.unit_price) : null
  const amount = price ? qty * price : null
  // Sending goods is only for items where the admin switched it on
  const sendsItem = item.accepts_physical === true && pledgeType === 'item'

  function updateField(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function updateDelivery(name, value) {
    setDelivery((d) => ({ ...d, [name]: value }))
    setDeliveryErrors((e) => ({ ...e, [name]: undefined }))
  }

  function chooseType(type) {
    setPledgeType(type)
    setPageError(null)
  }

  function validate() {
    const newErrors = {}
    if (!form.name.trim()) newErrors.name = 'Please enter your name.'
    if (!emailPattern.test(form.email.trim())) newErrors.email = 'Please enter a valid email, e.g. name@example.com.'
    if (form.phone.trim() && !/^[0-9+\-\s]{8,15}$/.test(form.phone.trim()))
      newErrors.phone = 'Please enter a valid phone number.'
    setErrors(newErrors)
    const newDeliveryErrors = sendsItem ? validateDelivery(delivery) : {}
    setDeliveryErrors(newDeliveryErrors)
    return Object.keys({ ...newErrors, ...newDeliveryErrors }).length === 0 // true = no errors
  }

  function handlePledge() {
    if (validate()) {
      setSubmitError(null)
      setPageError(null)
      setShowCheckout(true)
    }
  }

  function chooseReceipt(file) {
    setReceipt(file)
    setReceiptError(validateReceipt(file))
  }

  // The database says someone else took the last units first:
  // show the fresh number on the form. taken: from readOverPledgedError().
  async function showTaken(taken) {
    const row = await reloadAvailability()
    const left = row ? row.qty_remaining : taken.remaining
    setQty(Math.max(1, Math.min(qty, left)))
    setShowCheckout(false)
    setPageError(overPledgedMessage(left))
  }

  // Save an offer to send the item itself, also as "pending". No receipt and no slip to read.
  async function confirmOffer() {
    setSubmitting(true)
    setSubmitError(null)
    const pledgeId = crypto.randomUUID()
    const { error } = await supabase.from('pledges').insert({
      id: pledgeId,
      wishlist_item_id: item.id,
      donor_name: form.name.trim(),
      donor_email: form.email.trim(),
      donor_phone: form.phone.trim() || null,
      qty,
      pledge_type: 'item',
      delivery_method: delivery.method,
      expected_date: delivery.date,
      allow_general_fund: false, // goods can't move to the General Fund
    })
    setSubmitting(false)
    if (error) {
      const taken = readOverPledgedError(error)
      if (taken) return showTaken(taken)
      const refused = readDeliveryError(error)
      if (!refused) return setSubmitError('Sorry, we could not save your offer. Please try again.')
      setShowCheckout(false)
      if (refused.reason === 'date') return setDeliveryErrors({ date: refused.message })
      setItem({ ...item, accepts_physical: false }) // back to the money form
      return setPageError(refused.message)
    }

    navigate('/thank-you', {
      replace: true,
      state: {
        type: 'item',
        name: form.name.trim(),
        email: form.email.trim(),
        itemName: item.name,
        qty,
        delivery,
        reference: pledgeId.slice(0, 8).toUpperCase(),
      },
    })
  }

  // Save the pledge as "pending". An admin confirms it after the transfer arrives.
  // No .select() after insert: visitors may create pledges but not read them back (RLS).
  // So we make the pledge id here, upload the receipt under it first, then save the row.
  async function confirmPledge() {
    // A receipt is required: stop here (and say why) if none was chosen
    const receiptProblem = validateRequiredReceipt(receipt)
    if (receiptProblem) {
      setReceiptError(receiptProblem)
      return
    }
    setSubmitting(true)
    setSubmitError(null)

    const pledgeId = crypto.randomUUID()
    const path = receiptPath(pledgeId, receipt)
    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(path, receipt, { contentType: receipt.type, upsert: false })
    if (uploadError) {
      setSubmitting(false)
      setSubmitError('Sorry, we could not upload your receipt. Please try again, or choose a different file.')
      return
    }

    const { error } = await supabase.from('pledges').insert({
      id: pledgeId,
      wishlist_item_id: item.id,
      donor_name: form.name.trim(),
      donor_email: form.email.trim(),
      donor_phone: form.phone.trim() || null,
      qty,
      receipt_path: path,
      allow_general_fund: allowGeneralFund,
      slip_read_status: 'pending', // queue the receipt for reading (see read-slip)
    })
    setSubmitting(false)
    if (error) {
      const taken = readOverPledgedError(error)
      if (taken) return showTaken(taken)
      setSubmitError('Sorry, we could not save your pledge. Please try again.')
      return
    }

    requestSlipRead('pledge', pledgeId) // background, never blocks

    // Go to the thank-you page. "replace" swaps this form out of the history,
    // so pressing Back returns to the wishlist instead of a filled-in form.
    // The summary travels as router state, never in the URL (keeps the name private).
    navigate('/thank-you', {
      replace: true,
      state: {
        name: form.name.trim(),
        email: form.email.trim(), // prefills the "Track your donations" login
        itemName: item.name,
        qty,
        amount,
        reference: pledgeId.slice(0, 8).toUpperCase(),
        hasReceipt: !!path,
      },
    })
  }

  if (remaining <= 0) {
    return (
      <div className={messageCard}>
        {pageError && (
          <p role="alert" data-cy="pledge-taken-error" className="mb-4 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text">
            {pageError}
          </p>
        )}
        <p className="text-muted">This item is fully pledged. Thank you!</p>
        <Link to="/" className={`mt-2 ${backLink}`}>← Back to wishlist</Link>
      </div>
    )
  }

  const stepButton =
    'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-primary text-2xl leading-none text-primary transition-colors enabled:hover:bg-accent disabled:opacity-30'

  return (
    // Less space above than other pages: the back link comes first
    <div className="-mt-4 lg:-mt-6">
      <Link to="/" className={backLink}>← Back to wishlist</Link>

      {/* One box, two panels. Phone and tablet: item above the form. Computer: side by side. */}
      <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_16px_40px_rgba(27,35,80,0.12)] lg:mt-3 lg:grid lg:grid-cols-[45fr_55fr] lg:rounded-[32px]">
        {/* The item */}
        <section
          aria-label="Item"
          className="flex items-center gap-2 bg-brand py-[22px] pl-6 pr-3 text-white md:px-8 lg:flex-col-reverse lg:items-stretch lg:justify-end lg:gap-8 lg:p-12"
        >
          <div className="min-w-0 flex-1 lg:flex lg:flex-col lg:justify-end">
            <p className="text-[15px] text-line lg:text-[17px]" data-cy="item-type-chip">{item.item_type}</p>
            <h1 className="mt-1 font-display text-[38px] font-extrabold leading-none tracking-[-0.04em] break-words lg:mt-1.5 lg:text-5xl xl:text-[64px]">
              {item.name}
            </h1>
            <div className="mt-[18px] h-2.5 rounded-full bg-white/15 lg:mt-8 lg:h-3">
              <div
                className="h-full rounded-full bg-highlight transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${reservedPercent(reserved, item.target_qty)}%` }}
              />
            </div>
            <p className="mt-2.5 flex flex-wrap justify-between gap-x-3 text-[15px] lg:mt-3.5 lg:text-[17px]">
              <span>{reserved} of {item.target_qty} pledged</span>
              <span className="font-semibold text-highlight">{remaining} still needed</span>
            </p>
          </div>
          <ItemArt type={item.item_type} className="h-[116px] w-[116px] shrink-0 md:h-40 md:w-40 lg:mx-auto lg:h-60 lg:w-60" />
        </section>

        {/* The form */}
        <section aria-labelledby="pledge-form-title" className="px-5 pb-6 pt-[26px] md:p-8 lg:px-14 lg:py-12">
          <h2 id="pledge-form-title" className="font-display text-2xl font-bold tracking-[-0.02em] text-brand lg:text-3xl">Your pledge</h2>

          {item.accepts_physical && (
            <div className="mt-5 lg:mt-6">
              <PledgeTypeChoice value={sendsItem ? 'item' : 'money'} onChange={chooseType} />
            </div>
          )}

          {/* Quantity + amount */}
          <div className="mt-5 border-b border-line pb-6 lg:mt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div role="group" aria-label="Quantity" className="flex items-center gap-3.5 lg:gap-5">
                <button type="button" aria-label="One less" className={stepButton} onClick={() => setQty(qty - 1)} disabled={qty <= 1}>−</button>
                <span className="min-w-7 text-center text-2xl font-semibold" data-cy="pledge-qty">{qty}</span>
                <button type="button" aria-label="One more" className={stepButton} onClick={() => setQty(qty + 1)} disabled={qty >= remaining}>+</button>
                {price && !sendsItem && <span className="text-muted">RM {price.toFixed(2)} each</span>}
              </div>
              {amount !== null && !sendsItem && (
                <p className="font-display text-[34px] font-extrabold leading-tight tracking-[-0.03em] text-brand lg:text-[40px]" data-cy="pledge-amount">
                  <span className="sr-only">Pledge amount: </span>RM {amount.toFixed(2)}
                </p>
              )}
            </div>
          </div>

          {/* Donor details */}
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:mt-7">
            <Field label="Your name" name="name" placeholder="Full name" value={form.name} onChange={updateField} error={errors.name} />
            <Field label="Phone (optional)" name="phone" type="tel" placeholder="012-345 6789" value={form.phone} onChange={updateField} error={errors.phone} />
            <div className="md:col-span-2">
              <Field label="Email" name="email" type="email" placeholder="name@example.com" value={form.email} onChange={updateField} error={errors.email} />
            </div>
          </div>

          {sendsItem ? (
            <DeliveryFields values={delivery} errors={deliveryErrors} onChange={updateDelivery} />
          ) : (
            <label className="mt-6 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={allowGeneralFund}
                onChange={(e) => setAllowGeneralFund(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                data-cy="pledge-general-fund"
              />
              <span className="text-ink">
                If this item is already fully funded, use my donation for the General Fund (daily needs).
              </span>
            </label>
          )}

          {pageError && (
            <p role="alert" data-cy="pledge-taken-error" className="mt-5 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text">
              {pageError}
            </p>
          )}

          <button
            type="button"
            data-cy="pledge-submit"
            onClick={handlePledge}
            className="mt-7 min-h-14 w-full rounded-full bg-primary px-6 font-display text-[17px] font-semibold text-white transition-colors hover:bg-brand"
          >
            {sendsItem ? 'Check my offer' : 'Continue to payment'}
          </button>
          <p className="mt-3.5 text-center text-[15px] text-muted">We only use your details to confirm your pledge.</p>
        </section>
      </div>

      {showCheckout && sendsItem && (
        <ConfirmOfferSheet
          itemName={item.name}
          qty={qty}
          delivery={delivery}
          donor={form}
          busy={submitting}
          error={submitError}
          onClose={() => setShowCheckout(false)}
          onConfirm={confirmOffer}
        />
      )}

      {showCheckout && !sendsItem && (
        <BottomSheet title="Confirm your pledge" onClose={() => !submitting && setShowCheckout(false)}>
          <div className="space-y-1 text-ink">
            <p>
              <span className="font-semibold">{qty} × {item.name}</span>
            </p>
            {amount !== null && <p className="text-2xl font-bold text-brand">RM {amount.toFixed(2)}</p>}
            <p className="text-sm text-muted">
              {form.name.trim()} · {form.email.trim()}
            </p>
          </div>

          <div className="mt-4">
            <PaymentDetails />
          </div>

          <p className="mt-4 text-sm text-muted">
            Please transfer by bank or DuitNow QR. Your pledge stays pending until we confirm the payment.
          </p>

          <div className="mt-5">
            <ReceiptUpload file={receipt} onChange={chooseReceipt} error={receiptError} disabled={submitting} required />
          </div>

          {submitError && (
            <p data-cy="pledge-error" className="mt-4 text-sm text-urgent-text">{submitError}</p>
          )}

          <button
            data-cy="pledge-confirm"
            onClick={confirmPledge}
            disabled={submitting || !!receiptError}
            className="mt-6 min-h-14 w-full rounded-full bg-primary px-6 font-display text-[17px] font-semibold text-white transition-colors hover:bg-brand disabled:opacity-60 disabled:hover:bg-primary"
          >
            {submitting ? 'Uploading…' : 'Confirm pledge'}
          </button>
        </BottomSheet>
      )}
    </div>
  )
}
