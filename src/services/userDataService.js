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
const MAX_SEEN_JOB_IDS = 250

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

export function normalizeSavedSearchCheck(patch = {}) {
  const seenJobIds = [...new Set((Array.isArray(patch.seen_job_ids) ? patch.seen_job_ids : [])
    .map(id => String(id || '').trim())
    .filter(Boolean))]
  if (seenJobIds.length > MAX_SEEN_JOB_IDS || seenJobIds.some(id => id.length > 4000)) {
    throw new Error(`A search check can keep up to ${MAX_SEEN_JOB_IDS} valid job IDs.`)
  }
  const lastCheckedAt = patch.last_checked_at == null ? null : String(patch.last_checked_at)
  if (lastCheckedAt && !Number.isFinite(Date.parse(lastCheckedAt))) throw new Error('Invalid saved-search check time.')
  return { seen_job_ids: seenJobIds, last_checked_at: lastCheckedAt }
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
  for (const field of ['follow_up_at', 'interview_at']) {
    if (!Object.hasOwn(patch, field)) continue
    const value = patch[field] == null || patch[field] === '' ? null : String(patch[field])
    if (value) {
      const parsed = new Date(`${value}T00:00:00.000Z`)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
        throw new Error(`${field === 'follow_up_at' ? 'Follow-up date' : 'Interview date'} must be a valid date.`)
      }
    }
    result[field] = value
  }
  if (Object.hasOwn(patch, 'contact_name')) {
    if (typeof patch.contact_name !== 'string' || patch.contact_name.trim().length > 120) throw new Error('Contact name must be 120 characters or fewer.')
    result.contact_name = patch.contact_name.trim()
  }
  if (Object.hasOwn(patch, 'contact_email')) {
    const email = typeof patch.contact_email === 'string' ? patch.contact_email.trim() : ''
    if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw new Error('Enter a valid contact email address.')
    result.contact_email = email
  }
  if (Object.hasOwn(patch, 'resume_id')) {
    const resumeId = patch.resume_id == null || patch.resume_id === '' ? null : String(patch.resume_id)
    if (resumeId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(resumeId)) throw new Error('Choose a valid saved resume.')
    result.resume_id = resumeId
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
      if (['42P01', 'PGRST204', 'PGRST205'].includes(error.code)) {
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

  async function attachApplicationEvents(userId, applications) {
    if (!applications?.length) return applications || []
    const events = await unwrap(requireClient()
      .from('application_events')
      .select('id, application_id, from_status, to_status, occurred_at')
      .eq('user_id', userId)
      .in('application_id', applications.map(application => application.id))
      .order('occurred_at', { ascending: true }))
    const eventsByApplication = new Map()
    for (const event of Array.isArray(events) ? events : []) {
      const history = eventsByApplication.get(event.application_id) || []
      history.push(event)
      eventsByApplication.set(event.application_id, history)
    }
    return applications.map(application => ({ ...application, timeline: eventsByApplication.get(application.id) || [] }))
  }

  return {
    listSavedSearches(userId) {
      requireUserId(userId)
      return unwrap(requireClient()
        .from('saved_searches')
        .select('id, name, search_data, seen_job_ids, last_checked_at, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }))
    },

    createSavedSearch(userId, input) {
      requireUserId(userId)
      const record = createSavedSearchRecord(input)
      return unwrap(requireClient()
        .from('saved_searches')
        .insert({ user_id: userId, ...record })
        .select('id, name, search_data, seen_job_ids, last_checked_at, created_at')
        .single())
    },

    updateSavedSearch(userId, id, patch) {
      requireUserId(userId)
      const update = { ...normalizeSavedSearchCheck(patch) }
      return unwrap(requireClient()
        .from('saved_searches')
        .update(update)
        .eq('user_id', userId)
        .eq('id', id)
        .select('id, name, search_data, seen_job_ids, last_checked_at, created_at')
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

    async listApplications(userId) {
      requireUserId(userId)
      const applications = await unwrap(requireClient()
        .from('applications')
        .select('id, job_id, job_data, status, notes, applied_at, follow_up_at, interview_at, contact_name, contact_email, resume_id, created_at, updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false }))
      return attachApplicationEvents(userId, applications || [])
    },

    async createApplication(userId, job) {
      requireUserId(userId)
      const jobData = toApplicationJobData(job)
      const application = await unwrap(requireClient()
        .from('applications')
        .insert({
          user_id: userId,
          job_id: jobData.job_id,
          job_data: jobData,
          status: 'saved',
          notes: '',
        })
        .select('id, job_id, job_data, status, notes, applied_at, follow_up_at, interview_at, contact_name, contact_email, resume_id, created_at, updated_at')
        .single())
      return (await attachApplicationEvents(userId, [application]))[0]
    },

    async updateApplication(userId, id, patch) {
      requireUserId(userId)
      const update = { ...normalizeApplicationPatch(patch), updated_at: new Date().toISOString() }
      if (update.status === 'applied') update.applied_at = new Date().toISOString()
      if (update.resume_id) {
        const resume = await unwrap(requireClient()
          .from('resumes')
          .select('id')
          .eq('user_id', userId)
          .eq('id', update.resume_id)
          .maybeSingle())
        if (!resume) throw new Error('Choose a resume saved in your account.')
      }
      const application = await unwrap(requireClient()
        .from('applications')
        .update(update)
        .eq('user_id', userId)
        .eq('id', id)
        .select('id, job_id, job_data, status, notes, applied_at, follow_up_at, interview_at, contact_name, contact_email, resume_id, created_at, updated_at')
        .single())
      return (await attachApplicationEvents(userId, [application]))[0]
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
