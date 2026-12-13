"use client";
import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

const commands = "npm ci\nnpm run demo:ticket";

export function Setup() {
  const [feedback, setFeedback] = useState("Copy");
  async function copy() {
    try {
      await navigator.clipboard.writeText(commands);
      setFeedback("Copied");
    } catch {
      setFeedback("Select the commands to copy");
    }
    setTimeout(() => setFeedback("Copy"), 3000);
  }
  return (
    <div className="pt-terminal">
      <div>
        <Terminal size={17} />
        Terminal
        <button type="button" onClick={copy} aria-live="polite">
          {feedback === "Copied" ? <Check size={15} /> : <Copy size={15} />}
          {feedback}
        </button>
      </div>
      <pre>{commands}</pre>
    </div>
  );
}
