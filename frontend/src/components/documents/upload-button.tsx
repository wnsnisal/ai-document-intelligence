"use client";

import { Upload } from "lucide-react";
import { useRef, type ChangeEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useUploadDocument } from "@/hooks/use-documents";

export function UploadButton() {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadDocument();

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset, so choosing the same file again still triggers a change.
    event.target.value = "";
    if (!file) return;

    upload.mutate(file, {
      onSuccess: (document) => {
        if (document.chunk_count === 0) {
          toast.warning(`"${document.title}" was saved, but not indexed`, {
            description: "Open its menu and choose Retry indexing.",
          });
        } else {
          toast.success(`"${document.title}" is ready`);
        }
      },
      onError: (error) =>
        toast.error(`Could not upload "${file.name}"`, {
          description: error.message,
        }),
    });
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        aria-label="PDF file"
        onChange={handleChange}
      />
      <Button
        className="w-full"
        disabled={upload.isPending}
        onClick={() => input.current?.click()}
      >
        {upload.isPending ? <Spinner /> : <Upload aria-hidden />}
        {upload.isPending ? "Uploading…" : "Upload PDF"}
      </Button>
      <p className="text-xs text-muted-foreground">
        The text is sent to Google Gemini. Do not upload private files.
      </p>
    </div>
  );
}
