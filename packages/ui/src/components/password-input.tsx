"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "../utils";

export interface PasswordInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  error?: string;
  showStrength?: boolean;
  strengthLevel?: number;
}

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, error, showStrength, strengthLevel, ...props }, ref) => {
    const [showPassword, setShowPassword] = React.useState(false);

    const getStrengthColor = (level: number) => {
      if (level === 0) return "bg-gray-200 dark:bg-gray-600";
      if (level <= 2) return "bg-error";
      if (level <= 3) return "bg-warning";
      return "bg-success";
    };

    const getStrengthLabel = (level: number) => {
      if (level === 0) return "";
      if (level === 1) return "Muy débil";
      if (level === 2) return "Débil";
      if (level === 3) return "Regular";
      if (level === 4) return "Fuerte";
      return "Muy fuerte";
    };

    return (
      <div className="w-full space-y-2">
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            className={cn(
              "flex h-11 w-full rounded-lg border border-gray-200 bg-white px-4 py-2 pr-10 text-sm transition-all duration-200",
              "placeholder:text-gray-400",
              "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
              "disabled:cursor-not-allowed disabled:opacity-50",
              "dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100",
              "dark:placeholder:text-gray-500",
              "dark:focus:border-primary dark:focus:ring-primary/20",
              error && "border-error focus:border-error focus:ring-error/20",
              className,
            )}
            ref={ref}
            {...props}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-300"
            tabIndex={-1}
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" />
            ) : (
              <Eye className="h-5 w-5" />
            )}
          </button>
        </div>

        {showStrength && strengthLevel !== undefined && (
          <div className="space-y-1">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((level) => (
                <div
                  key={level}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors",
                    level <= strengthLevel
                      ? getStrengthColor(strengthLevel)
                      : "bg-gray-200 dark:bg-gray-700",
                  )}
                />
              ))}
            </div>
            {strengthLevel > 0 && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Fortaleza: {getStrengthLabel(strengthLevel)}
              </p>
            )}
          </div>
        )}

        {error && <p className="text-sm text-error">{error}</p>}
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";

export { PasswordInput };
