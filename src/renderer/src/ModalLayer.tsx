import { useLayoutEffect, useRef, type ReactNode } from 'react'

// Native dialogs stack above the setup editor and keep focus in the top dialog.
export default function ModalLayer({
  children,
  onCancel,
  labelledBy,
  describedBy,
}: {
  children: ReactNode
  onCancel: () => void
  labelledBy: string
  describedBy?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className="modal-layer"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      {children}
    </dialog>
  )
}
