import test from 'node:test'
import assert from 'node:assert/strict'
import { clampAvatarCrop, drawAvatarCrop } from './avatarCrop.js'

test('avatar crop keeps a portrait image covering the square crop', () => {
  assert.deepEqual(clampAvatarCrop(800, 1200, { zoom: 1, offsetX: 40, offsetY: 500 }), {
    offsetX: 0,
    offsetY: 80,
  })
})

test('avatar crop clamps movement symmetrically for landscape images', () => {
  assert.deepEqual(clampAvatarCrop(1200, 800, { zoom: 1, offsetX: -500, offsetY: -36 }), {
    offsetX: -80,
    offsetY: 0,
  })
})

test('rotating a photo swaps the crop overflow direction', () => {
  assert.deepEqual(clampAvatarCrop(1200, 800, { zoom: 1, rotation: 90, offsetX: 55, offsetY: -90 }), {
    offsetX: 0,
    offsetY: -80,
  })
})

test('zoom allows more positioning while still preventing empty crop areas', () => {
  assert.deepEqual(clampAvatarCrop(800, 1200, { zoom: 2, offsetX: 40, offsetY: 500 }), {
    offsetX: 40,
    offsetY: 320,
  })
})

test('mirroring does not allow the crop window to expose empty image space', () => {
  assert.deepEqual(clampAvatarCrop(1200, 800, { zoom: 2, flipX: true, flipY: true, offsetX: 900, offsetY: -900 }), {
    offsetX: 320,
    offsetY: -160,
  })
})

test('horizontal and vertical mirror settings are applied to the canvas transform', () => {
  const scales = []
  const context = {
    clearRect() {},
    fillRect() {},
    save() {},
    translate() {},
    rotate() {},
    scale(...values) { scales.push(values) },
    drawImage() {},
    restore() {},
  }

  drawAvatarCrop(context, { width: 800, height: 800 }, { zoom: 1, flipX: true, flipY: false })
  drawAvatarCrop(context, { width: 800, height: 800 }, { zoom: 1, flipX: false, flipY: true })

  assert.deepEqual(scales, [[-1, 1], [0.4, 0.4], [1, -1], [0.4, 0.4]])
})
