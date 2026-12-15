export default function ProofHireMark({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center rounded-[20%] bg-zinc-900 font-semibold text-white ${className}`}
    >
      P
    </span>
  );
}
