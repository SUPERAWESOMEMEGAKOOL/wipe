"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { PASSWORD_RULES } from "@/lib/password";
import { Label, inputClass } from "@/components/ui";

/**
 * A password box with an eye button to show or hide what was typed.
 * rules: list what a new password needs under the box, ticked off while typing.
 */
export function PasswordField({ label, rules = false, ...props }: { label: string; rules?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  const [value, setValue] = useState("");
  const rulesId = useId();
  const inputId = useId();

  return (
    <div className="flex flex-col gap-1.5">
      {/* The eye button sits outside the <label>, so screen readers don't read it as part of the field's name. */}
      <label htmlFor={inputId}><Label>{label}</Label></label>
      <span className="relative flex">
        <input
          {...props}
          id={inputId}
          type={shown ? "text" : "password"}
          // While shown as text, keyboards must not capitalise, correct or learn the password.
          autoCapitalize="none" autoCorrect="off" spellCheck={false}
          className={`${inputClass} w-full pr-11`}
          aria-describedby={rules ? rulesId : undefined}
          onChange={(e) => { setValue(e.target.value); props.onChange?.(e); }}
        />
        <button
          type="button"
          // Keep focus (and the phone keyboard) in the password box.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-gray-500 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400"
        >
          <EyeIcon crossed={shown} />
        </button>
      </span>
      {rules && (
        <ul id={rulesId} className="flex flex-col gap-0.5 text-sm">
          {PASSWORD_RULES.map((r) => {
            const met = r.test(value);
            return (
              <li key={r.id} className={`flex items-center gap-2 ${met ? "text-gray-900" : "text-gray-500"}`}>
                <span aria-hidden className={`w-4 text-center ${met ? "text-[#009E73]" : "text-gray-400"}`}>{met ? "✓" : "○"}</span>
                {r.label}
                <span className="sr-only">{met ? " (done)" : " (still needed)"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** An eye; crossed out while the password is showing (click to hide it again). */
function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {crossed && <path d="M4 4l16 16" />}
    </svg>
  );
}
