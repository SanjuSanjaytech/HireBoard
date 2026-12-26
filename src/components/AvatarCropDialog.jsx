import { useEffect, useRef, useState } from 'react'
import { Check, FlipHorizontal2, FlipVertical2, Minus, Plus, RotateCcw, RotateCw, X } from 'lucide-react'
import { AVATAR_CROP_PREVIEW_SIZE, clampAvatarCrop, createCroppedAvatar, drawAvatarCrop } from '../utils/avatarCrop'
import { validateAvatarFile } from '../services/profileService'

const CANVAS_SCALE = 2

export default function AvatarCropDialog({ file, onCancel, onApply }) {
  const dialogRef = useRef(null)
  const canvasRef = useRef(null)
  const imageRef = useRef(null)
  const dragRef = useRef(null)
  const [imageReady, setImageReady] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [flipX, setFlipX] = useState(false)
  const [flipY, setFlipY] = useState(false)
  const [showGrid, setShowGrid] = useState(false)
  const [imageDimensions, setImageDimensions] = useState(null)
  const [offset, setOffset] = useState({ offsetX: 0, offsetY: 0 })
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    let active = true
    const source = URL.createObjectURL(file)
    const image = new Image()
    setImageReady(false)
    setError('')
    image.onload = () => {
      if (!active) return
      imageRef.current = image
      setImageDimensions({ width: image.naturalWidth, height: image.naturalHeight })
      setImageReady(true)
      URL.revokeObjectURL(source)
    }
    image.onerror = () => {
      if (!active) return
      setError('This image could not be opened. Choose another photo.')
      setImageDimensions(null)
      URL.revokeObjectURL(source)
    }
    image.src = source
    return () => {
      active = false
      URL.revokeObjectURL(source)
      imageRef.current = null
    }
  }, [file])

  useEffect(() => {
    const canvas = canvasRef.current
    const image = imageRef.current
    if (!canvas || !image || !imageReady) return
    canvas.width = AVATAR_CROP_PREVIEW_SIZE * CANVAS_SCALE
    canvas.height = AVATAR_CROP_PREVIEW_SIZE * CANVAS_SCALE
    const context = canvas.getContext('2d')
    if (!context) {
      setError('Your browser could not display the photo preview.')
      return
    }
    context.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0)
    drawAvatarCrop(context, image, { zoom, rotation, flipX, flipY, ...offset }, AVATAR_CROP_PREVIEW_SIZE)
  }, [flipX, flipY, imageReady, offset, rotation, zoom])

  const moveCrop = (deltaX, deltaY) => {
    const image = imageRef.current
    if (!image) return
    setOffset(current => clampAvatarCrop(
      image.naturalWidth,
      image.naturalHeight,
      { zoom, rotation, offsetX: current.offsetX + deltaX, offsetY: current.offsetY + deltaY },
    ))
  }

  const handlePointerDown = event => {
    if (!imageReady || applying) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
  }

  const handlePointerMove = event => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const scale = AVATAR_CROP_PREVIEW_SIZE / bounds.width
    moveCrop((event.clientX - drag.x) * scale, (event.clientY - drag.y) * scale)
    dragRef.current = { ...drag, x: event.clientX, y: event.clientY }
  }

  const handlePointerEnd = event => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }

  const handleKeyDown = event => {
    if (event.key.toLowerCase() === 'r') {
      event.preventDefault()
      handleRotate(event.shiftKey ? -90 : 90)
      return
    }
    if (event.key === '0') {
      event.preventDefault()
      resetCrop()
      return
    }
    const step = event.shiftKey ? 24 : 8
    const movements = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const movement = movements[event.key]
    if (!movement) return
    event.preventDefault()
    moveCrop(...movement)
  }

  const updateZoom = value => {
    const nextZoom = Math.min(3, Math.max(1, Math.round(Number(value) * 10) / 10))
    const image = imageRef.current
    setZoom(nextZoom)
    if (image) setOffset(current => clampAvatarCrop(image.naturalWidth, image.naturalHeight, { ...current, zoom: nextZoom, rotation }))
  }

  const handleRotate = direction => {
    const nextRotation = (rotation + direction + 360) % 360
    const image = imageRef.current
    setRotation(nextRotation)
    if (image) setOffset(current => clampAvatarCrop(image.naturalWidth, image.naturalHeight, { ...current, zoom, rotation: nextRotation }))
  }

  const handleFlip = axis => {
    if (axis === 'horizontal') {
      setFlipX(current => !current)
      setOffset(current => clampAvatarCrop(imageRef.current?.naturalWidth, imageRef.current?.naturalHeight, { zoom, rotation, ...current, offsetX: -current.offsetX }))
    } else {
      setFlipY(current => !current)
      setOffset(current => clampAvatarCrop(imageRef.current?.naturalWidth, imageRef.current?.naturalHeight, { zoom, rotation, ...current, offsetY: -current.offsetY }))
    }
  }

  const resetCrop = () => {
    setZoom(1)
    setRotation(0)
    setFlipX(false)
    setFlipY(false)
    setOffset({ offsetX: 0, offsetY: 0 })
  }

  const handleApply = async () => {
    setApplying(true)
    setError('')
    try {
      const croppedFile = await createCroppedAvatar(file, { zoom, rotation, flipX, flipY, ...offset })
      validateAvatarFile(croppedFile)
      onApply(croppedFile)
    } catch (cropError) {
      setError(cropError.message || 'Could not prepare this photo. Please try again.')
    } finally {
      setApplying(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="avatar-crop-title"
      aria-describedby="avatar-crop-description"
      onCancel={event => { event.preventDefault(); onCancel() }}
      className="w-[min(calc(100vw-24px),760px)] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 text-slate-950 shadow-2xl backdrop:bg-slate-950/70 dark:border-slate-700 dark:bg-[#151c30] dark:text-white"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
        <div>
          <p className="eyebrow">Profile photo</p>
          <h2 id="avatar-crop-title" className="mt-1 text-xl font-bold tracking-tight">Crop and adjust</h2>
          <p id="avatar-crop-description" className="mt-1 max-w-sm text-sm leading-5 text-slate-600 dark:text-slate-400">Drag to frame your photo, then fine-tune zoom, rotation, and mirroring. The saved 512 px crop displays as a circle.</p>
        </div>
        <button type="button" autoFocus onClick={onCancel} className="button-secondary min-h-10 w-10 shrink-0 px-0" aria-label="Cancel photo crop">
          <X size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-6 p-5 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-center sm:p-7">
        <div className="mx-auto w-full max-w-[390px]">
          <div className="avatar-crop-frame relative aspect-square w-full rounded-full">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label="Photo crop preview. Drag to reposition, or focus and use the arrow keys. Hold Shift for larger movements."
              aria-describedby="avatar-keyboard-help"
              aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown R Shift+R 0"
              tabIndex={0}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onKeyDown={handleKeyDown}
              className="absolute inset-0 h-full w-full touch-none rounded-full bg-slate-100 object-cover cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 focus-visible:outline-offset-8 dark:bg-slate-800"
            />
            {showGrid && <svg className="pointer-events-none absolute inset-0 h-full w-full rounded-full" viewBox="0 0 100 100" aria-hidden="true"><path d="M33.33 0v100M66.67 0v100M0 33.33h100M0 66.67h100" fill="none" stroke="white" strokeOpacity=".78" strokeWidth=".55" /></svg>}
          </div>
          {imageDimensions && <div className="avatar-crop-image-info mt-4 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400"><span className="min-w-0 truncate font-medium text-slate-700 dark:text-slate-300">{file.name}</span><span className="shrink-0 tabular-nums">{imageDimensions.width} × {imageDimensions.height}</span></div>}
          {!imageReady && !error && <p role="status" className="mt-3 text-center text-xs text-slate-500">Preparing your photo preview…</p>}
        </div>

        <div className="avatar-crop-controls space-y-4">
          <section aria-labelledby="avatar-zoom-label">
            <div className="mb-2 flex items-center justify-between gap-3">
              <label id="avatar-zoom-label" htmlFor="avatar-zoom" className="text-sm font-semibold">Zoom</label>
              <output htmlFor="avatar-zoom" className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{zoom.toFixed(1)}×</output>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => updateZoom(zoom - 0.1)} disabled={!imageReady || applying || zoom <= 1} className="avatar-crop-step" aria-label="Zoom out"><Minus size={14} aria-hidden="true" /></button>
              <input id="avatar-zoom" type="range" min="1" max="3" step="0.1" value={zoom} onChange={event => updateZoom(event.target.value)} disabled={!imageReady || applying} className="h-2 min-w-0 flex-1 cursor-pointer accent-brand-600" />
              <button type="button" onClick={() => updateZoom(zoom + 0.1)} disabled={!imageReady || applying || zoom >= 3} className="avatar-crop-step" aria-label="Zoom in"><Plus size={14} aria-hidden="true" /></button>
            </div>
            <div className="mt-2 flex gap-2" role="group" aria-label="Zoom presets">
              {[['Fit', 1], ['1.5×', 1.5], ['Close-up', 2]].map(([label, value]) => <button key={label} type="button" onClick={() => updateZoom(value)} disabled={!imageReady || applying} aria-pressed={zoom === value} className={`avatar-crop-preset${zoom === value ? ' active' : ''}`}>{label}</button>)}
            </div>
          </section>

          <section aria-labelledby="avatar-rotate-label">
            <div className="mb-2 flex items-center justify-between"><p id="avatar-rotate-label" className="text-sm font-semibold">Rotate</p><span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{rotation}°</span></div>
            <div className="flex gap-2" role="group" aria-label="Mirror photo">
              <button type="button" onClick={() => handleRotate(-90)} disabled={!imageReady || applying} className="button-secondary min-h-10 flex-1 px-2 text-xs"><RotateCcw size={15} aria-hidden="true" />Left</button>
              <button type="button" onClick={() => handleRotate(90)} disabled={!imageReady || applying} className="button-secondary min-h-10 flex-1 px-2 text-xs"><RotateCw size={15} aria-hidden="true" />Right</button>
            </div>
          </section>

          <section aria-labelledby="avatar-mirror-label">
            <p id="avatar-mirror-label" className="mb-2 text-sm font-semibold">Mirror</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => handleFlip('horizontal')} disabled={!imageReady || applying} aria-pressed={flipX} className={`avatar-crop-toggle${flipX ? ' active' : ''}`}><FlipHorizontal2 size={15} aria-hidden="true" />Horizontal</button>
              <button type="button" onClick={() => handleFlip('vertical')} disabled={!imageReady || applying} aria-pressed={flipY} className={`avatar-crop-toggle${flipY ? ' active' : ''}`}><FlipVertical2 size={15} aria-hidden="true" />Vertical</button>
            </div>
          </section>

          <section aria-labelledby="avatar-position-label">
            <div className="mb-2 flex items-center justify-between gap-2"><p id="avatar-position-label" className="text-sm font-semibold">Position</p><button type="button" onClick={() => setOffset({ offsetX: 0, offsetY: 0 })} disabled={!imageReady || applying} className="avatar-crop-text-button">Center</button></div>
            <div className="avatar-crop-nudge-row" role="group" aria-label="Nudge crop position">
              <button type="button" onClick={() => moveCrop(-12, 0)} disabled={!imageReady || applying} aria-label="Move crop left">←</button>
              <button type="button" onClick={() => moveCrop(0, -12)} disabled={!imageReady || applying} aria-label="Move crop up">↑</button>
              <button type="button" onClick={() => moveCrop(0, 12)} disabled={!imageReady || applying} aria-label="Move crop down">↓</button>
              <button type="button" onClick={() => moveCrop(12, 0)} disabled={!imageReady || applying} aria-label="Move crop right">→</button>
            </div>
          </section>

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button type="button" onClick={() => setShowGrid(current => !current)} disabled={!imageReady || applying} aria-pressed={showGrid} className="avatar-crop-text-button">{showGrid ? 'Hide framing grid' : 'Show framing grid'}</button>
            <button type="button" onClick={resetCrop} disabled={!imageReady || applying} className="avatar-crop-text-button">Reset all</button>
          </div>
          <p id="avatar-keyboard-help" className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">Drag to move. Arrow keys nudge; hold Shift for a larger move. R rotates right, Shift+R left, and 0 resets.</p>
        </div>
      </div>

      {error && <p role="alert" className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:mx-6 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">{error}</p>}

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end sm:px-6">
        <button type="button" onClick={onCancel} disabled={applying} className="button-secondary">Cancel</button>
        <button type="button" onClick={handleApply} disabled={!imageReady || applying} className="button-primary"><Check size={15} aria-hidden="true" />{applying ? 'Preparing crop...' : 'Use this photo'}</button>
      </div>
    </dialog>
  )
}
