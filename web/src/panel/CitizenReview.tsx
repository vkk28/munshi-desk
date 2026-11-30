import { useEffect, useRef } from 'react'
import { Check, Ear, MessageCircle, Volume2, X } from 'lucide-react'
import type { DeskController, DeskView } from '@munshi/engine'

const copy = {
  hi: {
    title: 'अपनी जानकारी जाँचें', screen: 'हर जानकारी पढ़ें या सुनने का विकल्प चुनें। कुछ गलत लगे तो उसे बदलवा सकते हैं।',
    unavailable: 'आवाज़ पूरी नहीं हो सकी। जानकारी पढ़ें या ऑपरेटर से सुनें।',
    read: 'बोलकर सुनाएँ', reading: 'पढ़ रहे हैं…', confirm: 'हाँ, सब सही है', correct: 'जानकारी बदलें',
    confirmed: 'आपने जानकारी की पुष्टि कर दी है।', close: 'डेस्क पर लौटें',
  },
  bho: {
    title: 'आपन जानकारी जाँच लीं', screen: 'जानकारी पढ़ लीं भा सुन लीं। कुछ गलत बा त बताईं।',
    unavailable: 'आवाज पूरा ना भइल। जानकारी पढ़ लीं भा ऑपरेटर से सुन लीं।',
    read: 'बोल के सुनाईं', reading: 'पढ़त बानी…', confirm: 'हाँ, सब सही बा', correct: 'जानकारी बदलीं',
    confirmed: 'रउआ जानकारी सही बतवनी।', close: 'डेस्क पर लवटीं',
  },
  hinglish: {
    title: 'Check your details', screen: 'Check each detail on screen or listen to it aloud.',
    unavailable: 'Audio could not finish. Read the details on screen or ask the operator to read them aloud.',
    read: 'Read aloud', reading: 'Reading aloud…', confirm: 'Haan, everything is correct', correct: 'Change a detail',
    confirmed: 'You confirmed these details.', close: 'Return to desk',
  },
}

export function CitizenReview({ view, desk, playback, onClose, onCorrect }: {
  view: DeskView; desk: DeskController; playback: boolean; onClose: () => void; onCorrect: () => void
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const words = copy[view.language]
  const ready = view.phase === 'READY'
  useEffect(() => {
    const dialog = modal.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    if (!view.review.length) modal.current?.close()
  }, [view.review.length])
  return <dialog ref={modal} className="citizen-dialog" aria-labelledby="citizen-title" onClose={onClose} lang={view.language === 'hinglish' ? 'en-IN' : view.language}>
    <header>
      <div className="citizen-kicker"><Ear size={18} /><span lang="en">Citizen review</span></div>
      <button className="icon-button" aria-label={words.close} onClick={() => modal.current?.close()}><X size={20} /></button>
      <h2 id="citizen-title">{words.title}</h2>
      <p>{ready ? words.confirmed : words.screen}</p>
      {view.readbackFallback && <p role="status">{words.unavailable}</p>}
    </header>
    <dl>{view.review.map((line, i) => {
      const split = line.indexOf(', ')
      return <div key={i} className={view.line === line ? 'reading' : ''}>
        <dt>{split >= 0 ? line.slice(0, split) : ''}</dt><dd>{split >= 0 ? line.slice(split + 2) : line}</dd>
      </div>
    })}</dl>
    <footer>
      <button className="button" disabled={playback || view.reviewPlaying} onClick={() => void desk.readCitizenReview()}>
        <Volume2 size={17} />{view.reviewPlaying ? words.reading : words.read}
      </button>
      {ready ? <button className="button primary" onClick={() => modal.current?.close()}><Check size={17} />{words.close}</button> : <>
        <button className="button" disabled={playback} onClick={() => {
          modal.current?.close()
          desk.requestCorrection()
          onCorrect()
        }}><MessageCircle size={17} />{words.correct}</button>
        <button className="button primary" disabled={playback} onClick={() => desk.confirmCitizenReview()}><Check size={17} />{words.confirm}</button>
      </>}
    </footer>
  </dialog>
}
