export function JobCardSkeleton() {
  return (
    <div aria-hidden="true" className="job-card job-card-skeleton">
      <div className="job-card-mark skeleton-block" />
      <div className="job-card-content">
        <span className="skeleton-line w-1/4" />
        <span className="skeleton-line mt-2 h-4 w-3/5" />
        <span className="skeleton-line mt-3 h-5 w-2/5" />
        <div className="job-card-bottom"><span className="skeleton-line w-1/3" /><span className="skeleton-line w-1/4" /></div>
      </div>
    </div>
  )
}

export function JobDetailSkeleton() {
  return (
    <div aria-hidden="true" className="detail-card job-detail-skeleton">
      <div className="job-card-heading">
        <span className="skeleton-block h-14 w-14 rounded-2xl" />
        <div className="flex-1"><span className="skeleton-line h-6 w-3/4" /><span className="skeleton-line mt-2 w-2/5" /></div>
      </div>
      <div className="mt-7 space-y-3">
        {[92, 84, 72, 95, 63, 80, 47].map((width, index) => <span key={index} className="skeleton-line" style={{ width: `${width}%` }} />)}
      </div>
    </div>
  )
}
