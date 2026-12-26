export const AVATAR_CROP_PREVIEW_SIZE = 320
const OUTPUT_SIZE = 512
const SUPPORTED_OUTPUT_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/avif', 'avif'],
])

function normalizedRotation(rotation) {
  return ((Number(rotation) || 0) % 360 + 360) % 360
}

function cropGeometry(imageWidth, imageHeight, zoom, rotation, size) {
  const radians = normalizedRotation(rotation) * Math.PI / 180
  const cosine = Math.abs(Math.cos(radians))
  const sine = Math.abs(Math.sin(radians))
  const rotatedWidth = cosine * imageWidth + sine * imageHeight
  const rotatedHeight = sine * imageWidth + cosine * imageHeight
  const fitScale = Math.max(size / rotatedWidth, size / rotatedHeight)
  const scale = fitScale * Math.min(3, Math.max(1, Number(zoom) || 1))

  return {
    radians,
    scale,
    rotatedWidth: rotatedWidth * scale,
    rotatedHeight: rotatedHeight * scale,
  }
}

function boundedOffset(value, maximum) {
  const bounded = Math.min(maximum, Math.max(-maximum, value))
  return Math.round(bounded * 1_000_000) / 1_000_000 || 0
}

export function clampAvatarCrop(imageWidth, imageHeight, settings = {}, size = AVATAR_CROP_PREVIEW_SIZE) {
  if (!(imageWidth > 0 && imageHeight > 0 && size > 0)) return { offsetX: 0, offsetY: 0 }
  const geometry = cropGeometry(imageWidth, imageHeight, settings.zoom, settings.rotation, size)
  const maxX = Math.max(0, (geometry.rotatedWidth - size) / 2)
  const maxY = Math.max(0, (geometry.rotatedHeight - size) / 2)
  const requestedX = Number(settings.offsetX) || 0
  const requestedY = Number(settings.offsetY) || 0

  return {
    offsetX: boundedOffset(requestedX, maxX),
    offsetY: boundedOffset(requestedY, maxY),
  }
}

export function drawAvatarCrop(context, image, settings = {}, size = AVATAR_CROP_PREVIEW_SIZE, referenceSize = size) {
  if (!context || !image || !(image.naturalWidth || image.width) || !(image.naturalHeight || image.height)) return

  const imageWidth = image.naturalWidth || image.width
  const imageHeight = image.naturalHeight || image.height
  const geometry = cropGeometry(imageWidth, imageHeight, settings.zoom, settings.rotation, size)
  const offsets = clampAvatarCrop(imageWidth, imageHeight, settings, referenceSize)
  const offsetScale = size / referenceSize

  context.clearRect(0, 0, size, size)
  context.fillStyle = '#f8fafc'
  context.fillRect(0, 0, size, size)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.save()
  context.translate(size / 2 + offsets.offsetX * offsetScale, size / 2 + offsets.offsetY * offsetScale)
  context.scale(settings.flipX ? -1 : 1, settings.flipY ? -1 : 1)
  context.rotate(geometry.radians)
  context.scale(geometry.scale, geometry.scale)
  context.drawImage(image, -imageWidth / 2, -imageHeight / 2)
  context.restore()
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const source = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(source)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(source)
      reject(new Error('This image could not be opened. Choose another photo.'))
    }
    image.src = source
  })
}

export async function createCroppedAvatar(file, settings) {
  const image = await loadImage(file)
  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not prepare this photo. Please try another image.')

  drawAvatarCrop(context, image, settings, OUTPUT_SIZE, AVATAR_CROP_PREVIEW_SIZE)
  const preferredType = SUPPORTED_OUTPUT_TYPES.has(file.type) ? file.type : 'image/png'
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      result => result ? resolve(result) : reject(new Error('Your browser could not crop this photo. Please try again.')),
      preferredType,
      preferredType === 'image/jpeg' || preferredType === 'image/webp' ? 0.92 : undefined,
    )
  })
  const outputType = SUPPORTED_OUTPUT_TYPES.has(blob.type) ? blob.type : 'image/png'
  const extension = SUPPORTED_OUTPUT_TYPES.get(outputType)
  return new File([blob], `profile-photo-cropped.${extension}`, { type: outputType, lastModified: Date.now() })
}
