import { safeExternalUrl } from '../utils/helpers.js'

const RESUME_BUCKET = 'candidate-resumes'
export const MAX_RESUME_BYTES = 10 * 1024 * 1024

function requireUserId(userId) {
  if (!userId) throw new Error('Sign in to manage your career workspace.')
}

function cleanName(value, label, maxLength) {
  const text = String(value || '').trim()
  if (!text || text.length > maxLength) throw new Error(`${label} must be between 1 and ${maxLength} characters.`)
  return text
}

export function normalizeCompany(input = {}) {
  const companyName = cleanName(input.company_name || input.employer_name, 'Company name', 200)
  const key = companyName.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  return {
    company_key: key,
    company_name: companyName,
    employer_website: safeExternalUrl(input.employer_website) || '',
    employer_logo: safeExternalUrl(input.employer_logo) || '',
  }
}

export function validateResumeFile(file) {
  if (!file || file.type !== 'application/pdf') throw new Error('Choose a PDF resume.')
  if (!Number.isFinite(file.size) || file.size <= 0) throw new Error('Choose a resume file that is not empty.')
  if (file.size > MAX_RESUME_BYTES) throw new Error('Resumes must be 10 MB or smaller.')
  return true
}

async function validatePdfContent(file) {
  if (typeof file.slice !== 'function') throw new Error('This PDF file cannot be checked.')
  const header = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer())
  if (header !== '%PDF-') throw new Error('This file does not contain a valid PDF header.')
}

function unwrap({ data, error }) {
  if (error) {
    if (['42P01', 'PGRST204', 'PGRST205'].includes(error.code)) {
      const migrationError = new Error('Career workspace storage is not ready. Review and apply the local workflow migration first.')
      migrationError.code = error.code
      throw migrationError
    }
    throw error
  }
  return data
}

export function createCareerService(client) {
  function requireClient() {
    if (!client) throw new Error('Career workspace storage is not configured.')
    return client
  }

  return {
    listCompanies(userId) {
      requireUserId(userId)
      return Promise.resolve(requireClient().from('saved_companies')
        .select('id, company_key, company_name, employer_website, employer_logo, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })).then(unwrap)
    },

    followCompany(userId, input) {
      requireUserId(userId)
      const company = normalizeCompany(input)
      return Promise.resolve(requireClient().from('saved_companies')
        .upsert({ user_id: userId, ...company }, { onConflict: 'user_id,company_key' })
        .select('id, company_key, company_name, employer_website, employer_logo, created_at')
        .single()).then(unwrap)
    },

    unfollowCompany(userId, id) {
      requireUserId(userId)
      return Promise.resolve(requireClient().from('saved_companies').delete().eq('user_id', userId).eq('id', id)).then(unwrap)
    },

    listResumes(userId) {
      requireUserId(userId)
      return Promise.resolve(requireClient().from('resumes')
        .select('id, name, file_path, size_bytes, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })).then(unwrap)
    },

    async uploadResume(userId, file, name) {
      requireUserId(userId)
      validateResumeFile(file)
      await validatePdfContent(file)
      const resumeName = cleanName(name || file.name?.replace(/\.pdf$/i, ''), 'Resume name', 120)
      const randomId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const filePath = `${userId}/${randomId}.pdf`
      const storage = requireClient().storage.from(RESUME_BUCKET)
      const uploadResult = await storage.upload(filePath, file, { cacheControl: '3600', contentType: 'application/pdf', upsert: false })
      if (uploadResult.error) throw uploadResult.error
      try {
        return unwrap(await requireClient().from('resumes')
          .insert({ user_id: userId, name: resumeName, file_path: filePath, size_bytes: file.size })
          .select('id, name, file_path, size_bytes, created_at')
          .single())
      } catch (error) {
        try { await storage.remove([filePath]) } catch { /* Keep the metadata failure visible. */ }
        throw error
      }
    },

    async getResumeUrl(userId, resumeId) {
      requireUserId(userId)
      const row = unwrap(await requireClient().from('resumes')
        .select('id, file_path')
        .eq('user_id', userId)
        .eq('id', resumeId)
        .maybeSingle())
      if (!row) throw new Error('That resume is not in your account.')
      const { data, error } = await requireClient().storage.from(RESUME_BUCKET).createSignedUrl(row.file_path, 60 * 5, { download: true })
      if (error) throw error
      return data?.signedUrl || data?.signedURL || null
    },

    async deleteResume(userId, resumeId) {
      requireUserId(userId)
      const row = unwrap(await requireClient().from('resumes')
        .select('id, file_path')
        .eq('user_id', userId)
        .eq('id', resumeId)
        .maybeSingle())
      if (!row) return
      const { error: storageError } = await requireClient().storage.from(RESUME_BUCKET).remove([row.file_path])
      if (storageError) throw storageError
      return unwrap(await requireClient().from('resumes').delete().eq('user_id', userId).eq('id', resumeId))
    },
  }
}
