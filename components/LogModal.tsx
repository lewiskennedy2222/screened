'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Cinema, Screen, Film } from '@/lib/types'

type Step = 'cinema' | 'film' | 'screen' | 'showtime' | 'camera' | 'details' | 'done'

const FORMATS = ['Standard', 'Digital 4K', 'IMAX', '70mm', '35mm', 'Dolby', '4DX']

type Props = { onClose: () => void }

export default function LogModal({ onClose }: Props) {
  const [step, setStep] = useState<Step>('cinema')

  // Selections
  const [cinemas, setCinemas] = useState<Cinema[]>([])
  const [films, setFilms] = useState<Film[]>([])
  const [screens, setScreens] = useState<Screen[]>([])

  const [selectedCinema, setSelectedCinema] = useState<Cinema | null>(null)
  const [selectedFilm, setSelectedFilm] = useState<Film | null>(null)
  const [selectedScreen, setSelectedScreen] = useState<Screen | null>(null)
  const [selectedFormat, setSelectedFormat] = useState('Standard')
  const [showtime, setShowtime] = useState('')
  const [seatRow, setSeatRow] = useState('')
  const [seatNumber, setSeatNumber] = useState('')
  const [crowdVibe, setCrowdVibe] = useState(3)
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const [cinemaSearch, setCinemaSearch] = useState('')
  const [filmSearch, setFilmSearch] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Camera
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.from('cinemas').select('*').order('name').then(({ data }) => {
      if (data) setCinemas(data)
    })
    supabase.from('films').select('*').order('title').then(({ data }) => {
      if (data) setFilms(data)
    })
  }, [])

  useEffect(() => {
    if (!selectedCinema) return
    const supabase = createClient()
    supabase
      .from('screens')
      .select('*')
      .eq('cinema_id', selectedCinema.id)
      .order('screen_number')
      .then(({ data }) => {
        if (data) setScreens(data)
      })
  }, [selectedCinema])

  // Start camera when on camera step
  useEffect(() => {
    if (step !== 'camera') return

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      } catch {
        setError('Could not access camera. Please allow camera permissions and try again.')
        setStep('showtime')
      }
    }

    startCamera()

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [step])

  function capturePhoto() {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        setPhotoBlob(blob)
        setPhotoPreview(URL.createObjectURL(blob))
        streamRef.current?.getTracks().forEach((t) => t.stop())
        setStep('details')
      },
      'image/jpeg',
      0.92
    )
  }

  function retakePhoto() {
    setPhotoBlob(null)
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(null)
    setStep('camera')
  }

  async function handleSubmit() {
    if (!selectedCinema || !selectedFilm || !photoBlob || !showtime) return
    setSubmitting(true)
    setError('')

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not signed in.'); setSubmitting(false); return }

    // Upload photo
    const fileName = `${user.id}/${Date.now()}.jpg`
    const { error: uploadError } = await supabase.storage
      .from('seat-photos')
      .upload(fileName, photoBlob, { contentType: 'image/jpeg' })

    if (uploadError) {
      setError('Failed to upload photo. Please try again.')
      setSubmitting(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage
      .from('seat-photos')
      .getPublicUrl(fileName)

    // Compute reaction unlock time
    const showtimeDate = new Date(showtime)
    const unlockDate = new Date(
      showtimeDate.getTime() + selectedFilm.runtime_minutes * 60 * 1000
    )

    const { error: insertError } = await supabase.from('screenings').insert({
      user_id: user.id,
      cinema_id: selectedCinema.id,
      film_id: selectedFilm.id,
      screen_id: selectedScreen?.id ?? null,
      format: selectedFormat,
      showtime,
      seat_row: seatRow || null,
      seat_number: seatNumber ? parseInt(seatNumber) : null,
      crowd_vibe: crowdVibe,
      photo_url: publicUrl,
      reaction_unlocked_at: unlockDate.toISOString(),
    })

    if (insertError) {
      setError('Failed to save. Please try again.')
      setSubmitting(false)
      return
    }

    setStep('done')
    setSubmitting(false)
  }

  const filteredCinemas = cinemas.filter((c) =>
    c.name.toLowerCase().includes(cinemaSearch.toLowerCase())
  )
  const filteredFilms = films.filter((f) =>
    f.title.toLowerCase().includes(filmSearch.toLowerCase())
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full sm:max-w-md bg-cinema-card border border-cinema-border sm:rounded-sm overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-cinema-border shrink-0">
          <div className="flex items-center gap-3">
            {step !== 'cinema' && step !== 'done' && (
              <button
                onClick={() => {
                  const prev: Record<Step, Step> = {
                    cinema: 'cinema',
                    film: 'cinema',
                    screen: 'film',
                    showtime: 'screen',
                    camera: 'showtime',
                    details: 'camera',
                    done: 'done',
                  }
                  setStep(prev[step])
                }}
                className="text-cinema-text-muted hover:text-cinema-cream transition-colors"
                aria-label="Back"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M10 12L6 8l4-4" />
                </svg>
              </button>
            )}
            <p className="text-xs font-mono text-cinema-text-muted tracking-widest uppercase">
              {stepLabel(step)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-cinema-text-muted hover:text-cinema-cream transition-colors"
            aria-label="Close"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M2 2l12 12M14 2L2 14" />
            </svg>
          </button>
        </div>

        {/* Steps */}
        <div className="overflow-y-auto flex-1">
          {step === 'cinema' && (
            <StepCinema
              cinemas={filteredCinemas}
              search={cinemaSearch}
              onSearch={setCinemaSearch}
              onSelect={(c) => { setSelectedCinema(c); setStep('film') }}
            />
          )}

          {step === 'film' && (
            <StepFilm
              films={filteredFilms}
              search={filmSearch}
              onSearch={setFilmSearch}
              onSelect={(f) => { setSelectedFilm(f); setStep('screen') }}
            />
          )}

          {step === 'screen' && selectedCinema && (
            <StepScreen
              cinema={selectedCinema}
              screens={screens}
              selectedScreen={selectedScreen}
              selectedFormat={selectedFormat}
              onScreenSelect={setSelectedScreen}
              onFormatSelect={setSelectedFormat}
              onNext={() => setStep('showtime')}
            />
          )}

          {step === 'showtime' && selectedFilm && (
            <StepShowtime
              film={selectedFilm}
              showtime={showtime}
              onChange={setShowtime}
              onNext={() => setStep('camera')}
            />
          )}

          {step === 'camera' && (
            <StepCamera
              videoRef={videoRef}
              canvasRef={canvasRef}
              onCapture={capturePhoto}
              error={error}
            />
          )}

          {step === 'details' && photoPreview && (
            <StepDetails
              photoPreview={photoPreview}
              seatRow={seatRow}
              seatNumber={seatNumber}
              crowdVibe={crowdVibe}
              onSeatRowChange={setSeatRow}
              onSeatNumberChange={setSeatNumber}
              onVibeChange={setCrowdVibe}
              onRetake={retakePhoto}
              onSubmit={handleSubmit}
              submitting={submitting}
              error={error}
              // Summary
              cinema={selectedCinema!}
              film={selectedFilm!}
              screen={selectedScreen}
              format={selectedFormat}
              showtime={showtime}
            />
          )}

          {step === 'done' && (
            <StepDone
              cinema={selectedCinema!}
              film={selectedFilm!}
              onClose={onClose}
            />
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Step components ──────────────────────────────────────────────────────────

function StepCinema({
  cinemas, search, onSearch, onSelect,
}: {
  cinemas: Cinema[]
  search: string
  onSearch: (v: string) => void
  onSelect: (c: Cinema) => void
}) {
  return (
    <div className="p-5">
      <h2 className="text-base font-mono font-bold text-cinema-cream mb-4">
        Which cinema?
      </h2>
      <input
        type="text"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        placeholder="Search cinemas..."
        autoFocus
        className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm px-4 py-3 placeholder-cinema-text-muted mb-3"
      />
      <div className="space-y-1">
        {cinemas.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelect(c)}
            className="w-full text-left px-4 py-3 hover:bg-cinema-dark border border-transparent hover:border-cinema-border transition-colors"
          >
            <p className="text-sm font-mono text-cinema-cream">{c.name}</p>
            <p className="text-xs font-mono text-cinema-text-muted">{c.address}</p>
          </button>
        ))}
        {cinemas.length === 0 && (
          <p className="text-xs font-mono text-cinema-text-muted px-4 py-3">
            No cinemas found.
          </p>
        )}
      </div>
    </div>
  )
}

function StepFilm({
  films, search, onSearch, onSelect,
}: {
  films: Film[]
  search: string
  onSearch: (v: string) => void
  onSelect: (f: Film) => void
}) {
  return (
    <div className="p-5">
      <h2 className="text-base font-mono font-bold text-cinema-cream mb-4">
        What are you seeing?
      </h2>
      <input
        type="text"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        placeholder="Search films..."
        autoFocus
        className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm px-4 py-3 placeholder-cinema-text-muted mb-3"
      />
      <div className="space-y-1">
        {films.map((f) => (
          <button
            key={f.id}
            onClick={() => onSelect(f)}
            className="w-full text-left px-4 py-3 hover:bg-cinema-dark border border-transparent hover:border-cinema-border transition-colors"
          >
            <p className="text-sm font-mono text-cinema-cream">{f.title}</p>
            <p className="text-xs font-mono text-cinema-text-muted">
              {f.director ?? ''}{f.director && f.release_year ? ' · ' : ''}{f.release_year ?? ''}
            </p>
          </button>
        ))}
        {films.length === 0 && (
          <p className="text-xs font-mono text-cinema-text-muted px-4 py-3">
            No films found.
          </p>
        )}
      </div>
    </div>
  )
}

function StepScreen({
  cinema, screens, selectedScreen, selectedFormat,
  onScreenSelect, onFormatSelect, onNext,
}: {
  cinema: Cinema
  screens: Screen[]
  selectedScreen: Screen | null
  selectedFormat: string
  onScreenSelect: (s: Screen | null) => void
  onFormatSelect: (f: string) => void
  onNext: () => void
}) {
  return (
    <div className="p-5">
      <h2 className="text-base font-mono font-bold text-cinema-cream mb-1">
        Screen &amp; format
      </h2>
      <p className="text-xs font-mono text-cinema-text-muted mb-5">{cinema.name}</p>

      {screens.length > 0 && (
        <div className="mb-5">
          <p className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-2">
            Screen
          </p>
          <div className="grid grid-cols-3 gap-2">
            {screens.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  onScreenSelect(s)
                  if (s.formats.length === 1) onFormatSelect(s.formats[0])
                }}
                className={`px-3 py-2 border text-xs font-mono transition-colors text-left ${
                  selectedScreen?.id === s.id
                    ? 'border-cinema-gold text-cinema-gold bg-cinema-gold/10'
                    : 'border-cinema-border text-cinema-cream hover:border-cinema-text-muted'
                }`}
              >
                <p>{s.name ?? `Screen ${s.screen_number}`}</p>
                <p className="text-cinema-text-muted text-[10px] mt-0.5">
                  {s.formats.join(', ')}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-6">
        <p className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-2">
          Format
        </p>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map((f) => (
            <button
              key={f}
              onClick={() => onFormatSelect(f)}
              className={`px-3 py-1.5 border text-xs font-mono transition-colors ${
                selectedFormat === f
                  ? 'border-cinema-gold text-cinema-gold bg-cinema-gold/10'
                  : 'border-cinema-border text-cinema-cream hover:border-cinema-text-muted'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={onNext}
        className="btn-gold w-full bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.25em] uppercase py-3 transition-all hover:bg-cinema-gold-light"
      >
        Next
      </button>
    </div>
  )
}

function StepShowtime({ film, showtime, onChange, onNext }: {
  film: Film
  showtime: string
  onChange: (v: string) => void
  onNext: () => void
}) {
  const now = new Date()
  // Default to nearest hour rounded down, today
  const defaultVal = now.toISOString().slice(0, 16)

  return (
    <div className="p-5">
      <h2 className="text-base font-mono font-bold text-cinema-cream mb-1">
        What time does it start?
      </h2>
      <p className="text-xs font-mono text-cinema-text-muted mb-5">{film.title}</p>

      <div className="mb-6">
        <label className="block text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-2">
          Showtime
        </label>
        <input
          type="datetime-local"
          value={showtime || defaultVal}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm px-4 py-3"
          style={{ colorScheme: 'dark' }}
        />
      </div>

      <div className="bg-cinema-dark border border-cinema-border p-4 mb-6">
        <p className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-1">
          How it works
        </p>
        <p className="text-xs font-mono text-cinema-cream/70 leading-relaxed">
          Your post locks when the film starts.
          Your reaction unlocks {film.runtime_minutes} minutes later — after the credits.
        </p>
      </div>

      <button
        onClick={onNext}
        disabled={!showtime}
        className="btn-gold w-full bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.25em] uppercase py-3 transition-all hover:bg-cinema-gold-light disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Open camera
      </button>
    </div>
  )
}

function StepCamera({
  videoRef, canvasRef, onCapture, error,
}: {
  videoRef: React.RefObject<HTMLVideoElement>
  canvasRef: React.RefObject<HTMLCanvasElement>
  onCapture: () => void
  error: string
}) {
  return (
    <div>
      <div className="relative bg-black aspect-video">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
        {/* Viewfinder corners */}
        {['top-3 left-3', 'top-3 right-3', 'bottom-3 left-3', 'bottom-3 right-3'].map((pos) => (
          <div
            key={pos}
            className={`absolute ${pos} w-5 h-5 border-cinema-gold`}
            style={{
              borderTopWidth: pos.includes('top') ? '2px' : '0',
              borderBottomWidth: pos.includes('bottom') ? '2px' : '0',
              borderLeftWidth: pos.includes('left') ? '2px' : '0',
              borderRightWidth: pos.includes('right') ? '2px' : '0',
            }}
          />
        ))}
      </div>
      <canvas ref={canvasRef} className="hidden" />

      <div className="p-5">
        {error && (
          <p className="text-xs font-mono text-cinema-gold/80 mb-3">{error}</p>
        )}
        <p className="text-xs font-mono text-cinema-text-muted text-center mb-4 leading-relaxed">
          Take your seat photo. Live capture only — no uploads.
        </p>
        <button
          onClick={onCapture}
          className="btn-gold w-full bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.25em] uppercase py-3 transition-all hover:bg-cinema-gold-light"
        >
          Take photo
        </button>
      </div>
    </div>
  )
}

function StepDetails({
  photoPreview, seatRow, seatNumber, crowdVibe,
  onSeatRowChange, onSeatNumberChange, onVibeChange,
  onRetake, onSubmit, submitting, error,
  cinema, film, screen, format, showtime,
}: {
  photoPreview: string
  seatRow: string
  seatNumber: string
  crowdVibe: number
  onSeatRowChange: (v: string) => void
  onSeatNumberChange: (v: string) => void
  onVibeChange: (v: number) => void
  onRetake: () => void
  onSubmit: () => void
  submitting: boolean
  error: string
  cinema: Cinema
  film: Film
  screen: Screen | null
  format: string
  showtime: string
}) {
  const showtimeDisplay = showtime
    ? new Date(showtime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div className="p-5 space-y-5">
      {/* Summary */}
      <div className="bg-cinema-dark border border-cinema-border p-4 space-y-2">
        <Row label="Cinema" value={cinema.name} />
        <Row label="Film" value={film.title} />
        <Row label="Screen" value={screen ? (screen.name ?? `Screen ${screen.screen_number}`) : '—'} />
        <Row label="Format" value={format} />
        <Row label="Showtime" value={showtimeDisplay} />
      </div>

      {/* Photo thumbnail */}
      <div className="relative">
        <img
          src={photoPreview}
          alt="Seat photo"
          className="w-full aspect-video object-cover"
        />
        <button
          onClick={onRetake}
          className="absolute bottom-2 right-2 text-[10px] font-mono bg-cinema-black/80 text-cinema-cream px-3 py-1.5 border border-cinema-border hover:border-cinema-gold transition-colors"
        >
          Retake
        </button>
      </div>

      {/* Seat row + number */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-2">
            Row (optional)
          </label>
          <input
            type="text"
            value={seatRow}
            onChange={(e) => onSeatRowChange(e.target.value.toUpperCase().slice(0, 2))}
            placeholder="G"
            maxLength={2}
            className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm px-4 py-3 placeholder-cinema-text-muted"
          />
        </div>
        <div>
          <label className="block text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-2">
            Seat no. (optional)
          </label>
          <input
            type="number"
            value={seatNumber}
            onChange={(e) => onSeatNumberChange(e.target.value)}
            placeholder="14"
            min={1}
            max={99}
            className="w-full bg-cinema-dark border border-cinema-border text-cinema-cream font-mono text-sm px-4 py-3 placeholder-cinema-text-muted"
          />
        </div>
      </div>

      {/* Crowd vibe */}
      <div>
        <label className="block text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase mb-3">
          Crowd vibe — {['Dead', 'Quiet', 'Decent', 'Buzzing', 'Electric'][crowdVibe - 1]}
        </label>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              onClick={() => onVibeChange(v)}
              className={`flex-1 py-2 border text-xs font-mono transition-colors ${
                crowdVibe >= v
                  ? 'border-cinema-gold bg-cinema-gold/10 text-cinema-gold'
                  : 'border-cinema-border text-cinema-text-muted'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="text-xs font-mono text-cinema-gold/80">{error}</p>
      )}

      <button
        onClick={onSubmit}
        disabled={submitting}
        className="btn-gold w-full bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.25em] uppercase py-3 transition-all hover:bg-cinema-gold-light disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? 'Logging...' : 'Drop the seat'}
      </button>
    </div>
  )
}

function StepDone({ cinema, film, onClose }: { cinema: Cinema; film: Film; onClose: () => void }) {
  return (
    <div className="p-8 text-center">
      <div
        className="inline-flex items-center justify-center w-14 h-14 border border-cinema-gold/40 mb-6 mx-auto"
        style={{ background: 'rgba(201,168,76,0.08)' }}
      >
        <span className="text-cinema-gold text-xl">✓</span>
      </div>
      <p className="text-sm font-mono font-bold text-cinema-cream tracking-wider uppercase mb-2">
        Seat dropped
      </p>
      <p className="text-xs font-mono text-cinema-text-muted mb-1">{film.title}</p>
      <p className="text-xs font-mono text-cinema-text-muted mb-8">{cinema.name}</p>
      <p className="text-xs font-mono text-cinema-text-muted mb-8 leading-relaxed max-w-xs mx-auto">
        Phone off. Enjoy the film.
        <br />
        Your reaction unlocks after the credits.
      </p>
      <button
        onClick={onClose}
        className="btn-gold w-full bg-cinema-gold text-cinema-black font-mono font-bold text-xs tracking-[0.25em] uppercase py-3 transition-all hover:bg-cinema-gold-light"
      >
        Done
      </button>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-mono text-cinema-text-muted tracking-widest uppercase">{label}</span>
      <span className="text-xs font-mono text-cinema-cream">{value}</span>
    </div>
  )
}

function stepLabel(step: Step): string {
  const labels: Record<Step, string> = {
    cinema: 'Select cinema',
    film: 'Select film',
    screen: 'Screen & format',
    showtime: 'Showtime',
    camera: 'Take photo',
    details: 'Final details',
    done: 'Logged',
  }
  return labels[step]
}
