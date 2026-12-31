"use client";

import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** Ask before deleting, then report the result. */
export function DeleteDialog({
  kind,
  name,
  consequence,
  open,
  onOpenChange,
  isDeleting,
  onDelete,
}: {
  kind: "document" | "chat";
  name: string;
  /** What will be lost, as a full sentence. */
  consequence: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isDeleting: boolean;
  onDelete: () => Promise<void>;
}) {
  async function handleDelete() {
    try {
      await onDelete();
      toast.success(`"${name}" was deleted`);
    } catch (error) {
      toast.error(`Could not delete "${name}"`, {
        description: (error as Error).message,
      });
    }
    onOpenChange(false);
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this {kind}?</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {consequence} This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
