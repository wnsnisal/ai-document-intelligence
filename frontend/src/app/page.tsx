export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-2xl font-semibold">Ask your documents</h1>
      <p className="max-w-md text-muted-foreground">
        Answers come only from the PDFs you upload, with the page they were found on.
      </p>
    </div>
  );
}
