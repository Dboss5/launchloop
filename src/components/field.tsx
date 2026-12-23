import { Label } from "./ui/label";

type Props = { id: string; label: string; hint?: React.ReactNode; error?: string; children: React.ReactNode };

/** Pair with aria-describedby={`${id}-note`} on the control. */
export function Field({ id, label, hint, error, children }: Props) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-semibold">{label}</Label>
      {children}
      <p id={`${id}-note`} className={`text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>{error ?? hint}</p>
    </div>
  );
}
