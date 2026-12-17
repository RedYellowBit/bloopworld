import { useRef } from 'react'
import { X, RotateCcw, Star } from 'lucide-react'
import { hunt, resetHunt, treasures } from '../hunt'
import { keys, home, note } from '../navigation'

export function HuntPanel() {
  const { found, message } = hunt()
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        className="hunt"
        aria-label={'Bloop Hunt ' + found.length + ' of 5'}
        onClick={() => {
          keys.clear()
          note(610)
          dialog.current?.showModal()
        }}
      >
        <Star fill="#ffce47" />
        <span>Bloop Hunt</span> {found.length}/5
      </button>
      <div className="huntNotice" role="status">
        {message}
      </div>
      <dialog className="huntPanel" ref={dialog} aria-label="Bloop Hunt">
        <div className="heading">
          <h2>Bloop Hunt</h2>
          <button
            aria-label="Close hunt"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>
          {found.length === 5
            ? 'You unlocked the mint taxi!'
            : 'Drive up to each smiling coin or tap it. Find all five for a mint taxi.'}
        </p>
        {treasures.map((t) => (
          <p key={t.id}>
            <Star fill={found.includes(t.id) ? '#ffcf36' : 'none'} />
            {found.includes(t.id) ? 'Found · ' : ''}
            {t.clue}
          </p>
        ))}
        <button
          disabled={!found.length}
          onClick={() => {
            home()
            resetHunt()
            dialog.current?.close()
          }}
        >
          <RotateCcw />
          Reset hunt and taxi
        </button>
      </dialog>
    </>
  )
}
