import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function LoadError({
  title,
  error,
  onRetry,
}: {
  title: string;
  error: Error | null;
  onRetry: () => void;
}) {
  return (
    <Alert variant="destructive" className="m-auto w-full max-w-md">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="space-y-2">
        <p>{error?.message}</p>
        <Button size="sm" variant="outline" onClick={() => onRetry()}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}
