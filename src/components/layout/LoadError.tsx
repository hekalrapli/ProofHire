export default function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      <p>{message}</p>
      <button type="button" onClick={retry} className="rounded-full border border-red-300 bg-white px-4 py-1.5 font-medium">
        Coba lagi
      </button>
    </div>
  );
}
