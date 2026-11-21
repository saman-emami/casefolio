"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      className="h-8"
      onClick={async () => {
        await navigator.clipboard.writeText(window.location.origin + path);
        setDone(true);
        window.setTimeout(() => setDone(false), 1400);
      }}
    >
      {done ? <Check className="size-3.5" strokeWidth={1.75} /> : <Link2 className="size-3.5" strokeWidth={1.75} />}
      {done ? "Copied" : "Copy link"}
    </Button>
  );
}
