export default function Header() {
  return (
    <header className="h-14 sticky top-0 z-40 w-full border-b border-gray-100 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-full max-w-screen-2xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          {/* placeholder logo dot */}
          <div className="h-3 w-3 rounded-full bg-blue-600" />
          <span className="text-sm font-semibold tracking-wide">HepFax</span>
        </div>
        <div className="flex items-center gap-3">
          {/* reserved for future auth */}
          <button className="rounded-md border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50">
            Sign in
          </button>
        </div>
      </div>
    </header>
  );
}
