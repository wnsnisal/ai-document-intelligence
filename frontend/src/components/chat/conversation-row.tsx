"use client";

import { MessageSquare, Trash2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { DeleteDialog } from "@/components/delete-dialog";
import { SidebarRow } from "@/components/sidebar-row";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useDeleteConversation } from "@/hooks/use-conversations";
import type { Conversation } from "@/lib/api/types";

export function ConversationRow({ conversation }: { conversation: Conversation }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const remove = useDeleteConversation();
  const router = useRouter();
  const pathname = usePathname();
  const href = `/conversations/${conversation.id}`;
  // The title is set when the first question is answered.
  const title = conversation.title ?? "New chat";

  async function handleDelete() {
    await remove.mutateAsync(conversation.id);
    if (pathname === href) router.push("/");
  }

  return (
    <>
      <SidebarRow
        href={href}
        icon={<MessageSquare aria-hidden />}
        title={title}
        menuItems={
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setConfirmingDelete(true)}
          >
            <Trash2 aria-hidden />
            Delete
          </DropdownMenuItem>
        }
      />
      <DeleteDialog
        kind="chat"
        name={title}
        consequence={`"${title}" and all its messages will be deleted.`}
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        isDeleting={remove.isPending}
        onDelete={handleDelete}
      />
    </>
  );
}
