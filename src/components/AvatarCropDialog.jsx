import { useEffect, useRef, useState } from 'react'
import { Check, RotateCcw, RotateCw, X } from 'lucide-react'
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
      setImageReady(true)
      URL.revokeObjectURL(source)
    }
    image.onerror = () => {
      if (!active) return
      setError('This image could not be opened. Choose another photo.')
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
    drawAvatarCrop(context, image, { zoom, rotation, ...offset }, AVATAR_CROP_PREVIEW_SIZE)
  }, [imageReady, offset, rotation, zoom])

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

  const handleZoom = event => {
    const nextZoom = Number(event.target.value)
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

  const handleApply = async () => {
    setApplying(true)
    setError('')
    try {
      const croppedFile = await createCroppedAvatar(file, { zoom, rotation, ...offset })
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
      className="w-[min(calc(100vw-24px),520px)] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 text-slate-950 shadow-2xl backdrop:bg-slate-950/70 dark:border-slate-700 dark:bg-[#151c30] dark:text-white"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
        <div>
          <p className="eyebrow">Profile photo</p>
          <h2 id="avatar-crop-title" className="mt-1 text-xl font-bold tracking-tight">Crop and adjust</h2>
          <p id="avatar-crop-description" className="mt-1 max-w-sm text-sm leading-5 text-slate-600 dark:text-slate-400">Drag to reposition, zoom for detail, or rotate. Your profile displays this crop as a circle.</p>
        </div>
        <button type="button" autoFocus onClick={onCancel} className="button-secondary min-h-10 w-10 shrink-0 px-0" aria-label="Cancel photo crop">
          <X size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_150px] sm:items-center sm:p-6">
        <div className="mx-auto w-full max-w-[320px]">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Photo crop preview. Drag to reposition, or focus and use the arrow keys. Hold Shift for larger movements."
            tabIndex={0}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onKeyDown={handleKeyDown}
            className="aspect-square w-full touch-none rounded-full bg-slate-100 object-cover shadow-[0_0_0_5px_white,0_0_0_7px_#cbd5e1] outline-offset-8 cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:bg-slate-800 dark:shadow-[0_0_0_5px_#151c30,0_0_0_7px_#475569]"
          />
          {!imageReady && !error && <p role="status" className="mt-3 text-center text-xs text-slate-500">Preparing your photo...</p>}
        </div>

        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label htmlFor="avatar-zoom" className="text-sm font-semibold">Zoom</label>
              <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{zoom.toFixed(1)}x</span>
            </div>
            <input id="avatar-zoom" type="range" min="1" max="3" step="0.05" value={zoom} onChange={handleZoom} disabled={!imageReady || applying} className="h-2 w-full cursor-pointer accent-brand-600" />
            <div className="mt-1 flex justify-between text-[10px] text-slate-500"><span>Fit</span><span>3x</span></div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Rotate</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => handleRotate(-90)} disabled={!imageReady || applying} className="button-secondary min-h-10 flex-1 px-2 text-xs"><RotateCcw size={15} aria-hidden="true" />Left</button>
              <button type="button" onClick={() => handleRotate(90)} disabled={!imageReady || applying} className="button-secondary min-h-10 flex-1 px-2 text-xs"><RotateCw size={15} aria-hidden="true" />Right</button>
            </div>
          </div>

          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">Keyboard: focus the preview and use arrow keys. Hold Shift to move farther.</p>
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
