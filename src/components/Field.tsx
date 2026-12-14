import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "../utils/cn";
import { Icon } from "./Icon";

type FieldProps = { label: string; help?: string; error?: string; required?: boolean };

const box = "w-full rounded-xl bg-mel-surface px-4 text-base text-mel-ink outline-none ring-1 ring-inset ring-mel-line transition placeholder:text-mel-muted/70 focus:ring-2 focus:ring-mel-accent disabled:opacity-50 aria-[invalid=true]:ring-mel-danger";

/** Label, control and the text under it, wired together. */
function Field({ label, help, error, required, children }: FieldProps & { children: (a: { id: string; "aria-describedby"?: string; "aria-invalid"?: true; required?: boolean }) => ReactNode }) {
  const id = useId();
  const note = error || help;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block px-1 text-sm font-semibold">
        {label}
        {required ? <span className="text-mel-danger"> *</span> : null}
      </label>
      {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined, required })}
      {note ? (
        <div id={`${id}-note`} className={cn("mt-1.5 px-1 text-xs", error ? "text-mel-danger" : "text-mel-muted")}>
          {note}
        </div>
      ) : null}
    </div>
  );
}

export function TextField({ label, help, error, required, className, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} help={help} error={error} required={required}>
      {(a) => <input {...rest} {...a} className={cn(box, "h-[52px]", className)} />}
    </Field>
  );
}

export function TextArea({ label, help, error, required, className, rows = 4, ...rest }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field label={label} help={help} error={error} required={required}>
      {(a) => <textarea {...rest} {...a} rows={rows} className={cn(box, "py-3", className)} />}
    </Field>
  );
}

export function Select({ label, help, error, required, className, placeholder, options, ...rest }: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <Field label={label} help={help} error={error} required={required}>
      {(a) => (
        <div className="relative">
          <select {...rest} {...a} className={cn(box, "h-[52px] appearance-none pr-11", className)}>
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Icon name="unfold_more" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[20px] text-mel-muted" />
        </div>
      )}
    </Field>
  );
}
