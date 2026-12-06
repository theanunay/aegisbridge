import { FileAudio, FileImage, FileText, Trash2 } from "lucide-react";
import type { InputAttachment } from "../../shared/types";

interface AttachmentListProps {
  attachments: InputAttachment[];
  onRemove: (index: number) => void;
}

/**
 * Displays attached photos, audio clips, and PDFs with accessible remove actions.
 */
export function AttachmentList({ attachments, onRemove }: AttachmentListProps) {
  if (attachments.length === 0) return null;

  return (
    <ul className="space-y-1.5" aria-label="Attached files">
      {attachments.map((att, idx) => (
        <li
          key={`${att.name}-${idx}`}
          className="glass-subcard flex items-center justify-between rounded-xl px-3 py-1.5 text-xs"
        >
          <span className="flex items-center gap-2 truncate text-slate-700 dark:text-slate-200">
            {att.mimeType.startsWith("image/") ? (
              <FileImage className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
            ) : att.mimeType.startsWith("audio/") ? (
              <FileAudio className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            )}
            <span className="truncate">{att.name}</span>
          </span>
          <button
            type="button"
            aria-label={`Remove ${att.name}`}
            onClick={() => onRemove(idx)}
            className="text-slate-400 hover:text-rose-500 transition"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
