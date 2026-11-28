import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { money } from "../lib/format";
import { errorMessage } from "../services/api";

export default function DeleteDialog({ transaction, onClose, onConfirm }) {
  const dialogRef = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      previous?.focus();
    };
  }, []);
  async function remove() {
    if (submitting.current) return;
    submitting.current = true;
    setDeleting(true);
    setError("");
    try {
      await onConfirm(transaction.id);
      onClose();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      submitting.current = false;
      setDeleting(false);
    }
  }
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border-0 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 p-7 shadow-xl backdrop:bg-slate-950/45"
      onCancel={(event) => {
        event.preventDefault();
        if (!deleting) onClose();
      }}
    >
      <span className="mb-5 inline-flex rounded-xl bg-rose-50 dark:bg-rose-950 p-3 text-rose-600 dark:text-rose-400">
        <Trash2 size={24} />
      </span>
      <h2
        id="delete-title"
        className="text-xl font-bold text-slate-900 dark:text-slate-100"
      >
        ¿Eliminar este movimiento?
      </h2>
      <p className="mt-3 break-words text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        Se eliminará{" "}
        <strong className="text-slate-700 dark:text-slate-300">
          {transaction.title}
        </strong>{" "}
        por {money(transaction.amount)}. Esta acción no se puede deshacer.
      </p>
      {error && (
        <p className="error-message mt-4" role="alert">
          {error}
        </p>
      )}
      <div className="mt-7 flex justify-end gap-3">
        <button
          type="button"
          autoFocus
          disabled={deleting}
          onClick={onClose}
          className="secondary-button"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={remove}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
        >
          {deleting && <LoaderCircle size={17} className="animate-spin" />}
          {deleting ? "Eliminando…" : "Eliminar movimiento"}
        </button>
      </div>
    </dialog>
  );
}
