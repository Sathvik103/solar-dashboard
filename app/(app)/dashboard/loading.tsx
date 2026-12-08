export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-12 w-64 rounded-full" />
      <div className="skeleton mt-8 h-[380px] rounded-3xl" />
      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-[120px] rounded-xl" />
        ))}
      </div>
    </div>
  )
}
