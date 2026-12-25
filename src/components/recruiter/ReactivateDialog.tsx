import { CircleAlert, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CandidateButton as Button } from "@/components/candidate/CandidateControls";
import { getErrorMessage } from "@/lib/api-client";
import { FieldLabel, fieldClassName } from "./FormField";
import IconButton from "./IconButton";

interface ReactivateDialogProps {
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

export default function ReactivateDialog({ onClose, onConfirm }: ReactivateDialogProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const [reason, setReason] = useState("");
  const [isMissing, setIsMissing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    reasonRef.current?.focus();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const trimmedReason = reason.trim();
    setError(null);
    setIsMissing(!trimmedReason);
    if (!trimmedReason) {
      reasonRef.current?.focus();
      return;
    }

    setIsSaving(true);
    try {
      await onConfirm(trimmedReason);
    } catch (error) {
      setError(getErrorMessage(error, "Gagal disimpan. Coba lagi."));
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onClose={onClose}
      onCancel={(event) => {
        if (isSaving) event.preventDefault();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-stone-200 bg-white p-5
        text-stone-900 shadow-lg backdrop:bg-stone-900/40 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={`${id}-title`} className="text-base font-semibold">Aktifkan kembali lamaran</h2>
        <IconButton label="Tutup" disabled={isSaving} onClick={() => dialogRef.current?.close()}>
          <X aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
      <p id={`${id}-description`} className="mt-1 text-sm text-stone-600">
        Status lamaran kembali menjadi Berjalan.
      </p>

      <form noValidate onSubmit={handleSubmit} className="mt-5">
        <FieldLabel htmlFor={`${id}-reason`}>Alasan</FieldLabel>
        <textarea
          ref={reasonRef}
          id={`${id}-reason`}
          rows={4}
          required
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setIsMissing(false);
          }}
          disabled={isSaving}
          aria-invalid={isMissing}
          aria-describedby={isMissing ? `${id}-missing` : undefined}
          placeholder="Tulis alasan"
          className={fieldClassName}
        />
        {isMissing && (
          <p id={`${id}-missing`} role="alert" className="mt-1.5 text-xs text-red-700">Alasan wajib diisi.</p>
        )}

        {error && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={isSaving} onClick={() => dialogRef.current?.close()}>Batal</Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Menyimpan..." : "Aktifkan kembali"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
