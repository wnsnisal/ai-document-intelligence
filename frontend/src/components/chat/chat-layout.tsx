import type { ReactNode } from "react";

/** The frame of a chat: title on top, scrolling messages, input at the bottom. */
export function ChatLayout({
  title,
  input,
  children,
}: {
  title: string;
  input: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <h1 className="truncate border-b px-4 pb-2 font-semibold" title={title}>
        {title}
      </h1>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-3 p-4">
          {children}
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl p-4 pt-2">{input}</div>
    </>
  );
}
