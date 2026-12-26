import { useId, type ComponentProps } from "react";

export const fieldClassName = `block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900
  placeholder:text-stone-500 focus-visible:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-1
  focus-visible:outline-stone-900 aria-invalid:border-red-600 disabled:cursor-not-allowed disabled:bg-stone-50
  disabled:text-stone-500`;

const numberClassName = `${fieldClassName} [appearance:textfield]
  [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`;

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}

type InputProps = FieldProps & Pick<ComponentProps<"input">, "maxLength" | "placeholder">;

export function TextField({ label, invalid, onChange, ...props }: InputProps) {
  const id = useId();

  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input
        {...props}
        id={id}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
        className={fieldClassName}
      />
    </div>
  );
}

type TextAreaProps = FieldProps & Pick<ComponentProps<"textarea">, "rows" | "placeholder">;

export function TextAreaField({ label, invalid, onChange, ...props }: TextAreaProps) {
  const id = useId();

  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <textarea
        {...props}
        id={id}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
        className={fieldClassName}
      />
    </div>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-stone-900">
      {children}
    </label>
  );
}

type NumberInputProps = Omit<ComponentProps<"input">, "className" | "onChange" | "type"> & {
  invalid?: boolean;
  onChange: (value: string) => void;
};

export function NumberInput({ invalid, onChange, ...props }: NumberInputProps) {
  return (
    <input
      {...props}
      type="number"
      aria-invalid={invalid}
      onChange={(event) => onChange(event.target.value)}
      className={numberClassName}
    />
  );
}
