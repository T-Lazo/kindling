export default function Loading() {
  return (
    <div className="mx-auto grid max-w-[1360px] gap-8 px-4 pt-16 md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)_260px] lg:gap-12 lg:px-8 lg:pt-28">
      <div className="waiting aspect-2/3 rounded-card max-md:max-w-[200px]" />
      <div>
        <div className="waiting h-12 w-3/4 rounded-tag" />
        <div className="waiting mt-4 h-5 w-1/2 rounded-tag" />
        <div className="waiting mt-10 h-32 w-full max-w-[62ch] rounded-tag" />
      </div>
    </div>
  );
}
