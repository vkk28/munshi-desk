export interface Speaker {
  speak(lines: string[], locale: string, onLine?: (line: string) => void): Promise<boolean | void>
  cancel(): void
  readonly muted: boolean
}

export class BrowserSpeaker implements Speaker {
  private version = 0
  private finish?: (spoken: boolean) => void
  muted = false
  constructor(private readonly onPlayback?: (playing: boolean) => void) {}

  private setMuted(value: boolean) {
    if (this.muted === value) return
    this.muted = value
    this.onPlayback?.(value)
  }

  cancel() {
    this.version++
    this.setMuted(false)
    this.finish?.(false)
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
  }

  async speak(lines: string[], locale: string, onLine?: (line: string) => void) {
    this.cancel()
    if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return false
    const token = this.version
    this.setMuted(true)
    const voice = await this.findVoice(locale).catch(() => undefined)
    if (token !== this.version) return false
    const spoken = voice ? await this.play(lines, locale, voice, token, onLine).catch(() => false) : false
    if (token !== this.version) return false
    await new Promise(resolve => setTimeout(resolve, 300))
    if (token !== this.version) return false
    this.setMuted(false)
    return spoken
  }

  private findVoice(locale: string) {
    const requested = locale.toLowerCase()
    const language = requested.split('-')[0]
    const voices = () => {
      const matching = speechSynthesis.getVoices().filter(voice => voice.lang.toLowerCase().split(/[-_]/)[0] === language)
      const exact = matching.filter(voice => voice.lang.toLowerCase().replace('_', '-') === requested)
      return exact.find(voice => voice.localService) || exact[0] || matching.find(voice => voice.localService) || matching[0]
    }
    const current = voices()
    if (current) return Promise.resolve(current)
    return new Promise<SpeechSynthesisVoice | undefined>(resolve => {
      const done = (voice?: SpeechSynthesisVoice) => {
        clearTimeout(timer)
        speechSynthesis.removeEventListener('voiceschanged', changed)
        if (this.finish === cancel) this.finish = undefined
        resolve(voice)
      }
      const changed = () => {
        const voice = voices()
        if (voice) done(voice)
      }
      const cancel = () => done()
      const timer = setTimeout(cancel, 1000)
      this.finish = cancel
      speechSynthesis.addEventListener('voiceschanged', changed)
      changed()
    })
  }

  private async play(lines: string[], locale: string, voice: SpeechSynthesisVoice, token: number, onLine?: (line: string) => void) {
    for (const line of lines) {
      if (token !== this.version) return false
      onLine?.(line)
      for (const chunk of line.match(/.{1,110}(?:\s|$)|.{1,110}/gu) || [line]) {
        if (token !== this.version || !await this.chunk(chunk.trim(), locale, voice)) return false
      }
    }
    return true
  }

  private chunk(text: string, locale: string, voice: SpeechSynthesisVoice) {
    return new Promise<boolean>(resolve => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = locale
      utterance.voice = voice
      utterance.rate = 0.94
      const done = (spoken: boolean) => {
        clearTimeout(timer)
        if (this.finish === done) this.finish = undefined
        resolve(spoken)
      }
      const timer = setTimeout(() => {
        done(false)
        speechSynthesis.cancel()
      }, Math.min(9000, Math.max(2200, text.length * 125)))
      this.finish = done
      utterance.onend = () => done(true)
      utterance.onerror = () => done(false)
      try { speechSynthesis.speak(utterance) } catch { done(false) }
    })
  }
}
