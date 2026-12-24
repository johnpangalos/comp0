import { useState } from "react";
import {
  Description,
  FieldError,
  Label,
  PasswordField,
  PasswordFieldInput,
  PasswordFieldToggle,
} from "@comp0/react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/16/solid";

export function Example() {
  const [hasValidationError, setHasValidationError] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  return (
    <form
      className="flex w-full max-w-sm flex-col gap-5 rounded-xl border border-zinc-950/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900"
      onSubmit={(event) => {
        event.preventDefault();
        setSignedIn(true);
      }}
    >
      <div>
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">Sign in</h2>
        <p className="mt-1 text-base text-zinc-600 sm:text-sm dark:text-zinc-400">
          Enter the password for ada@example.com.
        </p>
      </div>
      <PasswordField
        as="div"
        className="flex flex-col gap-1.5"
        invalid={hasValidationError}
        onChange={() => setHasValidationError(false)}
        required
      >
        <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Password</Label>
        <div className="relative">
          <PasswordFieldInput
            autoComplete="current-password"
            className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2.5 pr-24 text-base text-zinc-950 outline-zinc-500 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-950 dark:text-zinc-50 dark:outline-zinc-300 shadow-xs"
            name="password"
            onInvalid={() => setHasValidationError(true)}
          />
          <PasswordFieldToggle className="group absolute top-1/2 right-1 flex h-8 -translate-y-1/2 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium text-zinc-500 outline-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-2 dark:text-zinc-400 dark:outline-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
            <span className="flex items-center gap-1.5 group-data-visible:hidden">
              <EyeIcon className="size-4" aria-hidden="true" />
              Show
            </span>
            <span className="hidden items-center gap-1.5 group-data-visible:flex">
              <EyeSlashIcon className="size-4" aria-hidden="true" />
              Hide
            </span>
          </PasswordFieldToggle>
        </div>
        <Description className="text-sm text-zinc-600 dark:text-zinc-400">
          You can paste a password or use your password manager.
        </Description>
        <FieldError className="text-base text-red-600 sm:text-sm dark:text-red-400">
          Enter your password to sign in.
        </FieldError>
      </PasswordField>
      <button
        className="rounded-lg px-4 py-2.5 text-sm font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 outline-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 sm:py-2 shadow-xs"
        type="submit"
      >
        Sign in
      </button>
      <output className="text-sm text-emerald-700 empty:sr-only dark:text-emerald-400">
        {signedIn && "Signed in."}
      </output>
    </form>
  );
}
