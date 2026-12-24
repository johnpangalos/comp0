import { useState } from "react";
import { PinInput, PinInputField, Status } from "@comp0/react";

export function Example() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("Enter the 6-digit code from your email.");

  return (
    <div className="flex w-full max-w-72 flex-col gap-2">
      <p className="text-base font-medium text-zinc-900 sm:text-sm dark:text-zinc-100">
        Verification code
      </p>
      <PinInput
        aria-label="Verification code"
        className="grid grid-cols-6 gap-2"
        name="otp"
        value={code}
        onChange={(next) => {
          setCode(next);
          setStatus("Enter the 6-digit code from your email.");
        }}
        onComplete={(next) => setStatus(`Checking ${next}…`)}
      >
        {[1, 2, 3, 4, 5, 6].map((digit) => (
          <PinInputField
            key={digit}
            aria-label={`Digit ${digit}`}
            className="h-11 w-full min-w-0 rounded-lg border border-zinc-500 bg-white text-center text-lg text-zinc-950 outline-zinc-500 focus-visible:outline-2 sm:text-base dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 shadow-xs"
          />
        ))}
      </PinInput>
      <Status as="p" className="text-base text-zinc-600 sm:text-sm dark:text-zinc-400">
        {status}
      </Status>
    </div>
  );
}
