"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "motion/react";
import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useState,
  type ComponentPropsWithoutRef,
  type ElementRef,
  type ReactNode,
} from "react";
import { cn } from "../lib/cn";
import { useReducedMotion } from "../lib/use-reduced-motion";
import { transitionBase } from "../lib/motion";

type TabsContextValue = { value: string; instanceId: string };

const TabsContext = createContext<TabsContextValue>({ value: "", instanceId: "tabs" });

export type TabsProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Root> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
};

/**
 * Radix Tabs for behaviour, plus a single Motion element shared across the
 * triggers via layoutId so the underline glides instead of jumping.
 */
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  className,
  children,
  ...props
}: TabsProps) {
  const instanceId = useId();
  const [internal, setInternal] = useState(defaultValue ?? "");
  const current = value ?? internal;

  return (
    <TabsContext.Provider value={{ value: current, instanceId }}>
      <TabsPrimitive.Root
        value={current}
        onValueChange={(next) => {
          setInternal(next);
          onValueChange?.(next);
        }}
        className={cn("flex flex-col", className)}
        {...props}
      >
        {children}
      </TabsPrimitive.Root>
    </TabsContext.Provider>
  );
}

export const TabsList = forwardRef<
  ElementRef<typeof TabsPrimitive.List>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(function TabsList({ className, ...props }, ref) {
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        "relative no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-line",
        className,
      )}
      {...props}
    />
  );
});

TabsList.displayName = "TabsList";

type TabsTriggerProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
  icon?: ReactNode;
  count?: number;
};

export const TabsTrigger = forwardRef<ElementRef<typeof TabsPrimitive.Trigger>, TabsTriggerProps>(
  function TabsTrigger({ className, children, icon, count, value, ...props }, ref) {
    const context = useContext(TabsContext);
    const reduceMotion = useReducedMotion();
    const isActive = context.value === value;

    return (
      <TabsPrimitive.Trigger
        ref={ref}
        value={value}
        className={cn(
          "group relative inline-flex h-12 shrink-0 items-center gap-2 px-3 text-body-sm font-medium whitespace-nowrap",
          "text-ink-muted transition-colors duration-[var(--duration-fast)]",
          "hover:text-ink focus-visible:rounded-sm focus-visible:focus-ring focus-visible:outline-none",
          "data-[state=active]:font-semibold data-[state=active]:text-brand",
          "disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {icon ? (
          <span aria-hidden="true" className="[&_svg]:size-4">
            {icon}
          </span>
        ) : null}
        {children}
        {typeof count === "number" ? (
          <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-[11px] leading-none text-ink-muted tabular group-data-[state=active]:bg-teal-50 group-data-[state=active]:text-brand">
            {count}
          </span>
        ) : null}

        {isActive ? (
          <motion.span
            aria-hidden="true"
            layoutId={reduceMotion ? undefined : `tab-indicator-${context.instanceId}`}
            className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand"
            transition={reduceMotion ? { duration: 0 } : transitionBase}
          />
        ) : null}
      </TabsPrimitive.Trigger>
    );
  },
);

TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = forwardRef<
  ElementRef<typeof TabsPrimitive.Content>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(function TabsContent({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn("focus-visible:outline-none", className)}
      {...props}
    />
  );
});

TabsContent.displayName = "TabsContent";
