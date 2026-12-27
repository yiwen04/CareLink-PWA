import { createPortal } from 'react-dom'
import { useDialog } from '../hooks/useDialog'

// The DuitNow QR, full screen. Drawn at the end of <body>, because a glass
// pop-up would otherwise trap it inside its own box.
export default function EnlargedQr({ src, alt, onClose }) {
  const boxRef = useDialog(onClose)

  return createPortal(
    <div
      ref={boxRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="DuitNow QR code, enlarged"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/70 p-4 font-sans outline-none"
      onClick={onClose}
      data-cy="payment-qr-enlarged"
    >
      <img src={src} alt={alt} className="max-h-[75vh] w-full max-w-sm rounded-xl bg-white object-contain p-3" />
      <button
        type="button"
        className="rounded-full bg-white px-5 py-2 font-display text-sm font-semibold uppercase tracking-widest text-primary focus-visible:outline-white"
      >
        Close
      </button>
    </div>,
    document.body,
  )
}
