import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2 text-sm text-burgundy-800 placeholder:text-neutral-400 focus:border-burgundy-600 focus:outline-none focus:ring-2 focus:ring-burgundy-600/20 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[88px] w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm text-burgundy-800 placeholder:text-neutral-400 focus:border-burgundy-600 focus:outline-none focus:ring-2 focus:ring-burgundy-600/20 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm text-burgundy-800 focus:border-burgundy-600 focus:outline-none focus:ring-2 focus:ring-burgundy-600/20 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Select.displayName = "Select";

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn("text-sm font-medium text-burgundy-800 leading-none", className)}
    {...props}
  />
));
Label.displayName = "Label";
