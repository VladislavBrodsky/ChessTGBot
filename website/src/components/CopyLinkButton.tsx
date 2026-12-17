"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/icons";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function CopyLinkButton({ href, label = "Copy bot link" }: { href: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const manual = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state === "manual") {
      manual.current?.focus();
      manual.current?.select();
    }
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(href);
      setState("copied");
    } catch {
      setState("manual");
    }
  }

  return (
    <div className="grid min-w-0 max-w-full justify-items-start gap-2">
      <Button variant="secondary" onClick={copy}>
        <Icon name={state === "copied" ? "check" : "copy"} size={16} />
        {state === "copied" ? "Link copied" : label}
      </Button>
      <span className="sr-only" role="status">
        {state === "copied" ? "Link copied to clipboard" : ""}
      </span>
      {state === "manual" && (
        <label className="grid min-w-0 w-full gap-2 text-caption">
          Copy this link manually
          <Input ref={manual} value={href} readOnly onFocus={(event) => event.target.select()} />
        </label>
      )}
    </div>
  );
}
