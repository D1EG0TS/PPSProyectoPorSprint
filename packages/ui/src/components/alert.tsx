import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "../utils";

const alertVariants = cva(
  "relative w-full rounded-lg border p-4 [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg+div]:translate-y-[-3px] [&:has(svg)]:pl-11",
  {
    variants: {
      variant: {
        default:
          "bg-white text-gray-900 border-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700",
        info: "bg-info-light/50 border-info text-info [&>svg]:text-info",
        success:
          "bg-success-light/50 border-success text-success [&>svg]:text-success",
        warning:
          "bg-warning-light/50 border-warning text-warning [&>svg]:text-warning",
        error: "bg-error-light/50 border-error text-error [&>svg]:text-error",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

interface AlertProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  children?: React.ReactNode;
}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant, children, ...props }, ref) => (
    <div
      ref={ref}
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {children}
    </div>
  ),
);
Alert.displayName = "Alert";

const AlertTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h5
    ref={ref}
    className={cn("mb-1 font-medium leading-none tracking-tight", className)}
    {...props}
  />
));
AlertTitle.displayName = "AlertTitle";

const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm [&_p]:leading-relaxed", className)}
    {...props}
  />
));
AlertDescription.displayName = "AlertDescription";

interface AlertDismissableProps extends AlertProps {
  onDismiss?: () => void;
}

const AlertDismissable = React.forwardRef<
  HTMLDivElement,
  AlertDismissableProps
>(({ className, variant, children, onDismiss, ...props }, ref) => {
  return (
    <Alert ref={ref} variant={variant} className={className} {...props}>
      <button
        onClick={onDismiss}
        className="absolute right-4 top-4 rounded-md p-1 opacity-50 transition-opacity hover:opacity-100"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
      {children}
    </Alert>
  );
});
AlertDismissable.displayName = "AlertDismissable";

export { Alert, AlertTitle, AlertDescription, AlertDismissable };
