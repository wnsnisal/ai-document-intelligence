import { Suspense } from "react";

import { NewChat } from "@/components/chat/new-chat";
import { Spinner } from "@/components/ui/spinner";

export default function DocumentPage({ params }: PageProps<"/documents/[id]">) {
  return (
    <Suspense fallback={<Spinner className="m-auto" />}>
      {/* The key gives every document its own state. */}
      {params.then(({ id }) => (
        <NewChat key={id} documentId={Number(id)} />
      ))}
    </Suspense>
  );
}
