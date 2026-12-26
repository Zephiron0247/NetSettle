import { AlertCircle, Check, Copy, Loader2 } from "lucide-react";

export function CheckIcon({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return <Check className={className} strokeWidth={2} aria-hidden="true" />;
}

export function AlertIcon({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return <AlertCircle className={className} strokeWidth={1.75} aria-hidden="true" />;
}

export function CopyIcon({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return <Copy className={className} strokeWidth={1.75} aria-hidden="true" />;
}

export function SpinnerIcon({ className = "h-4 w-4 shrink-0 animate-spin" }: { className?: string }) {
  return <Loader2 className={className} strokeWidth={2} aria-hidden="true" />;
}
