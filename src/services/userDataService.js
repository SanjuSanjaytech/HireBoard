import { MAX_JOB_ID_LENGTH } from '../utils/jobId.js'

export const APPLICATION_STATUSES = [
  { value: 'saved', label: 'Saved to apply' },
  { value: 'applied', label: 'Applied' },
  { value: 'interviewing', label: 'Interviewing' },
  { value: 'offer', label: 'Offer received' },
  { value: 'rejected', label: 'Not selected' },
  { value: 'withdrawn', label: 'Withdrawn' },
]

const STATUS_VALUES = new Set(APPLICATION_STATUSES.map(status => status.value))
const EMPLOYMENT_TYPES = new Set(['', 'FULLTIME', 'PARTTIME', 'CONTRACTOR', 'INTERN'])
const POSTING_DATES = new Set(['', 'today', '3days', 'week', 'month'])

export function normalizeSearchSnapshot(search = {}) {
  const query = String(search.query || '').trim()
  const location = String(search.location || '').trim()
  const employmentType = search.employment_type || ''
  const datePosted = search.date_posted || ''
  const sort = search.sort || ''

  if (!query || query.length > 200) throw new Error('Search keywords must be between 1 and 200 characters.')
  if (location.length > 120) throw new Error('Location must be 120 characters or fewer.')
  if (!EMPLOYMENT_TYPES.has(employmentType)) throw new Error('Unsupported employment type.')
  if (!POSTING_DATES.has(datePosted)) throw new Error('Unsupported posting-date filter.')
  if (!['', 'date'].includes(sort)) throw new Error('Unsupported sort option.')

  return {
    query,
    location,
    employment_type: employmentType,
    date_posted: datePosted,
    remote: search.remote === true,
    sort,
  }
}

export function createSavedSearchRecord(input = {}) {
  const searchData = normalizeSearchSnapshot(input)
  const defaultName = [searchData.query, searchData.location].filter(Boolean).join(' · ')
  const name = String(input.name || defaultName).trim()
  if (!name || name.length > 160) throw new Error('Saved-search name must be between 1 and 160 characters.')
  return { name, search_data: searchData }
}

export function savedSearchHref(searchData) {
  const search = normalizeSearchSnapshot(searchData)
  const params = new URLSearchParams({ q: search.query })
  if (search.location) params.set('loc', search.location)
  if (search.employment_type) params.set('type', search.employment_type)
  if (search.date_posted) params.set('date_posted', search.date_posted)
  if (search.remote) params.set('remote', 'true')
  if (search.sort) params.set('sort', search.sort)
  return `/jobs?${params.toString()}`
}

export function toApplicationJobData(job = {}) {
  const jobId = String(job.job_id || '').trim()
  if (!jobId || jobId.length > MAX_JOB_ID_LENGTH) throw new Error('A valid job is required to add it to the tracker.')

  return {
    job_id: jobId,
    job_title: String(job.job_title || 'Untitled job').slice(0, 300),
    employer_name: String(job.employer_name || 'Company not specified').slice(0, 200),
    employer_logo: job.employer_logo || null,
    job_city: job.job_city || null,
    job_country: job.job_country || null,
    job_apply_link: job.job_apply_link || null,
    job_posted_at_datetime_utc: job.job_posted_at_datetime_utc || null,
    job_employment_type: job.job_employment_type || null,
    job_is_remote: Boolean(job.job_is_remote),
    job_min_salary: job.job_min_salary ?? null,
    job_max_salary: job.job_max_salary ?? null,
    job_salary_currency: job.job_salary_currency || null,
    job_salary_period: job.job_salary_period || null,
  }
}

export function normalizeApplicationPatch(patch = {}) {
  const result = {}
  if (Object.hasOwn(patch, 'status')) {
    if (!STATUS_VALUES.has(patch.status)) throw new Error('Unsupported application status.')
    result.status = patch.status
  }
  if (Object.hasOwn(patch, 'notes')) {
    if (typeof patch.notes !== 'string' || patch.notes.length > 4000) {
      throw new Error('Notes must be text and 4,000 characters or fewer.')
    }
    result.notes = patch.notes
  }
  if (!Object.keys(result).length) throw new Error('There are no application changes to save.')
  return result
}

function requireUserId(userId) {
  if (!userId) throw new Error('Sign in to use this feature.')
}

function unwrap(result) {
  return Promise.resolve(result).then(({ data, error }) => {
    if (error) {
      if (['42P01', 'PGRST205'].includes(error.code)) {
        const migrationError = new Error('Account storage is not ready. Apply the required local Supabase migration before using this feature.')
        migrationError.code = error.code
        throw migrationError
      }
      throw error
    }
    return data
  })
}

export function createUserDataService(client) {
  function requireClient() {
    if (!client) throw new Error('Account storage is not configured.')
    return client
  }

  return {
    listSavedSearches(userId) {
      requireUserId(userId)
      return unwrap(requireClient()
        .from('saved_searches')
        .select('id, name, search_data, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }))
    },

    createSavedSearch(userId, input) {
      requireUserId(userId)
      const record = createSavedSearchRecord(input)
      return unwrap(requireClient()
        .from('saved_searches')
        .insert({ user_id: userId, ...record })
        .select('id, name, search_data, created_at')
        .single())
    },

    deleteSavedSearch(userId, id) {
      requireUserId(userId)
      return unwrap(requireClient()
        .from('saved_searches')
        .delete()
        .eq('user_id', userId)
        .eq('id', id))
    },

    listApplications(userId) {
      requireUserId(userId)
      return unwrap(requireClient()
        .from('applications')
        .select('id, job_id, job_data, status, notes, applied_at, created_at, updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false }))
    },

    createApplication(userId, job) {
      requireUserId(userId)
      const jobData = toApplicationJobData(job)
      return unwrap(requireClient()
        .from('applications')
        .insert({
          user_id: userId,
          job_id: jobData.job_id,
          job_data: jobData,
          status: 'saved',
          notes: '',
        })
        .select('id, job_id, job_data, status, notes, applied_at, created_at, updated_at')
        .single())
    },

    updateApplication(userId, id, patch) {
      requireUserId(userId)
      const update = { ...normalizeApplicationPatch(patch), updated_at: new Date().toISOString() }
      if (update.status === 'applied') update.applied_at = new Date().toISOString()
      return unwrap(requireClient()
        .from('applications')
        .update(update)
        .eq('user_id', userId)
        .eq('id', id)
        .select('id, job_id, job_data, status, notes, applied_at, created_at, updated_at')
        .single())
    },

    deleteApplication(userId, id) {
      requireUserId(userId)
      return unwrap(requireClient()
        .from('applications')
        .delete()
        .eq('user_id', userId)
        .eq('id', id))
    },
  }
}
