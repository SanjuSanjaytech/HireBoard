const EMPLOYMENT_TYPES = new Set(['', 'FULLTIME', 'PARTTIME', 'CONTRACTOR', 'INTERN'])
const AVATAR_BUCKET = 'profile-photos'
const AVATAR_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/avif', 'avif'],
])
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024

function cleanText(value, label, maxLength, { required = false } = {}) {
  const text = String(value ?? '').trim()
  if (required && !text) throw new Error(`${label} is required.`)
  if (text.length > maxLength) throw new Error(`${label} must be ${maxLength} characters or fewer.`)
  return text
}

function cleanHttpsUrl(value, label, { linkedin = false } = {}) {
  const text = cleanText(value, label, 2048)
  if (!text) return ''
  let url
  try { url = new URL(text) } catch { throw new Error(`${label} must be a valid HTTPS link.`) }
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) {
    throw new Error(`${label} must be a valid HTTPS link.`)
  }
  if (linkedin && url.hostname !== 'linkedin.com' && !url.hostname.endsWith('.linkedin.com')) {
    throw new Error('LinkedIn URL must point to linkedin.com.')
  }
  return url.toString().replace(/\/$/, '')
}

function normalizeList(value, label, { limit, maxLength }) {
  const source = Array.isArray(value) ? value : String(value || '').split(/[\n,]/)
  const items = [...new Set(source.map(item => String(item).trim()).filter(Boolean))]
  if (items.length > limit) throw new Error(`Choose up to ${limit} ${label.toLowerCase()}.`)
  if (items.some(item => item.length > maxLength)) throw new Error(`Each ${label.toLowerCase().replace(/s$/, '')} must be ${maxLength} characters or fewer.`)
  return items
}

export function normalizeProfile(input = {}) {
  const skills = normalizeList(input.skills, 'Skills', { limit: 20, maxLength: 40 })
  const targetRoles = normalizeList(input.target_roles, 'Target roles', { limit: 6, maxLength: 80 })

  const preferences = input.preferences || {}
  const employmentType = preferences.employment_type || ''
  if (!EMPLOYMENT_TYPES.has(employmentType)) throw new Error('Choose a supported employment type.')
  const experienceYears = input.experience_years === '' || input.experience_years == null ? null : Number(input.experience_years)
  if (experienceYears !== null && (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 60)) {
    throw new Error('Years of experience must be a whole number from 0 to 60.')
  }

  return {
    full_name: cleanText(input.full_name, 'Name', 100, { required: true }),
    headline: cleanText(input.headline, 'Headline', 160),
    location: cleanText(input.location, 'Location', 120),
    summary: cleanText(input.summary, 'Summary', 1200),
    skills,
    target_roles: targetRoles,
    experience_years: experienceYears,
    linkedin_url: cleanHttpsUrl(input.linkedin_url, 'LinkedIn URL', { linkedin: true }),
    portfolio_url: cleanHttpsUrl(input.portfolio_url, 'Portfolio URL'),
    preferences: {
      employment_type: employmentType,
      remote: preferences.remote === true,
    },
  }
}

export function validateAvatarFile(file) {
  if (!file) throw new Error('Choose a photo to upload.')
  if (!AVATAR_TYPES.has(file.type)) throw new Error('Use a JPG, PNG, WebP, or AVIF image.')
  if (!Number.isFinite(file.size) || file.size <= 0) throw new Error('Choose an image that is not empty.')
  if (file.size > MAX_AVATAR_BYTES) throw new Error('Profile photos must be 5 MB or smaller.')
  return AVATAR_TYPES.get(file.type)
}

async function validateAvatarContent(file, extension) {
  if (typeof file.slice !== 'function') throw new Error('This image file cannot be checked. Choose another photo.')
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const ascii = (start, end) => String.fromCharCode(...bytes.slice(start, end))
  const signatures = {
    jpg: bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    png: bytes[0] === 0x89 && ascii(1, 4) === 'PNG',
    webp: ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP',
    avif: ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12)),
  }
  if (!signatures[extension]) throw new Error('This file does not match the selected image format.')
}

function requireUserId(userId) {
  if (!userId) throw new Error('Sign in to manage your profile.')
}

function isMissingProfileSchema(error) {
  return ['42P01', 'PGRST204', 'PGRST205'].includes(error?.code)
}

function rethrowProfileError(error) {
  if (isMissingProfileSchema(error)) {
    const migrationError = new Error('Profile storage is not ready. Apply the local profile migrations to the Supabase project.')
    migrationError.code = error.code
    throw migrationError
  }
  throw error
}

async function unwrap(result) {
  const { data, error } = await result
  if (error) rethrowProfileError(error)
  return data
}

function profileColumns() {
  return 'user_id, full_name, headline, location, summary, skills, target_roles, experience_years, linkedin_url, portfolio_url, preferences, avatar_path, updated_at'
}

export function createProfileService(client) {
  function requireClient() {
    if (!client) throw new Error('Profile storage is not configured.')
    return client
  }

  async function withAvatarUrl(row) {
    if (!row?.avatar_path) return row
    const { data, error } = await requireClient().storage.from(AVATAR_BUCKET).createSignedUrl(row.avatar_path, 60 * 60)
    if (error) throw error
    return { ...row, avatar_url: data?.signedUrl || data?.signedURL || null }
  }

  return {
    async getProfile(userId) {
      requireUserId(userId)
      const row = await unwrap(requireClient()
        .from('profiles')
        .select(profileColumns())
        .eq('user_id', userId)
        .maybeSingle())
      return withAvatarUrl(row)
    },

    async saveProfile(userId, input) {
      requireUserId(userId)
      const profile = normalizeProfile(input)
      const avatarPath = input.avatar_path || null
      if (avatarPath && !avatarPath.startsWith(`${userId}/`)) {
        throw new Error('Profile photo must belong to the signed-in user.')
      }
      const row = await unwrap(requireClient()
        .from('profiles')
        .upsert({
          user_id: userId,
          ...profile,
          avatar_path: avatarPath,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
        .select(profileColumns())
        .single())
      return withAvatarUrl(row)
    },

    async uploadAvatar(userId, file) {
      requireUserId(userId)
      const extension = validateAvatarFile(file)
      await validateAvatarContent(file, extension)
      const uniqueId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const path = `${userId}/${uniqueId}.${extension}`
      const { error } = await requireClient().storage.from(AVATAR_BUCKET).upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      })
      if (error) throw error
      return path
    },

    async removeAvatar(userId, path) {
      requireUserId(userId)
      if (!path) return
      const prefix = `${userId}/`
      const objectName = String(path)
      if (!objectName.startsWith(prefix) || objectName.slice(prefix.length).includes('/') || objectName.includes('..')) {
        throw new Error('Profile photo must belong to the signed-in user.')
      }
      const { error } = await requireClient().storage.from(AVATAR_BUCKET).remove([objectName])
      if (error) throw error
    },
  }
}
