'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { editTextAction } from '@/app/actions/staff';
import { ActionForm, SubmitButton } from '@/components/ActionForm';

/** Title + summary, editable by staff (they're what students see on the board). */
export function EditText({ issueId, title, summary, canEdit }: { issueId: string; title: string; summary: string; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className="group">
        <h1 className="mt-2 flex items-start gap-2 text-xl font-bold text-slate-900">
          <span>{title}</span>
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="mt-1 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              title="Edit title and summary"
              aria-label="Edit title and summary"
            >
              <Pencil className="size-4" aria-hidden />
            </button>
          )}
        </h1>
        <p className="mt-1 text-slate-700">{summary}</p>
      </div>
    );
  }

  return (
    // Remount on save so the form shows the saved text; close after a successful save.
    <ActionForm
      action={async (prev, form) => {
        const res = await editTextAction(prev, form);
        if (res.ok) setEditing(false);
        return res;
      }}
      className="mt-2 space-y-2"
    >
      <input type="hidden" name="issueId" value={issueId} />
      <label className="label" htmlFor="edit-title">
        Title <span className="font-normal text-slate-500">(shown on the campus board)</span>
      </label>
      <input id="edit-title" name="title" defaultValue={title} maxLength={100} required className="input font-semibold" />
      <label className="label" htmlFor="edit-summary">
        Summary
      </label>
      <textarea id="edit-summary" name="summary" defaultValue={summary} maxLength={500} rows={3} required className="input" />
      <p className="hint">Keep it neutral: no names or personal details.</p>
      <div className="flex gap-2">
        <SubmitButton>Save</SubmitButton>
        <button type="button" onClick={() => setEditing(false)} className="btn-ghost btn-sm">
          Cancel
        </button>
      </div>
    </ActionForm>
  );
}
