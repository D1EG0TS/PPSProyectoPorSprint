import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "../utils";

interface CheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  label?: string;
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, checked, onChange, ...props }, ref) => {
    return (
      <label className="flex items-center gap-2 cursor-pointer">
        <div className="relative">
          <input
            type="checkbox"
            ref={ref}
            checked={checked}
            onChange={onChange}
            className="peer sr-only"
            {...props}
          />
          <div
            className={cn(
              "h-5 w-5 rounded border-2 transition-all duration-200",
              "flex items-center justify-center",
              "border-gray-300 dark:border-gray-600",
              "peer-checked:bg-primary peer-checked:border-primary",
              "peer-focus-visible:ring-2 peer-focus-visible:ring-primary/20",
              checked && "bg-primary border-primary",
            )}
          >
            <Check
              className={cn(
                "h-3 w-3 text-white transition-opacity",
                checked ? "opacity-100" : "opacity-0",
              )}
            />
          </div>
        </div>
        {label && (
          <span className="text-sm text-gray-700 dark:text-gray-300">
            {label}
          </span>
        )}
      </label>
    );
  },
);
Checkbox.displayName = "Checkbox";

export { Checkbox };
