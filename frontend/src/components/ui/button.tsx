import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { RingLoader } from "@/components/ui/ring-loader"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center gap-2.5 rounded-none border border-transparent text-base font-medium whitespace-nowrap transition-[background-color,border-color,color,scale,text-decoration-thickness] duration-150 ease-soft select-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "border-ink bg-primary text-primary-foreground hover:border-ink-hover hover:bg-ink-hover",
        outline:
          "border-ink bg-transparent text-ink hover:bg-ink hover:text-paper aria-expanded:bg-ink aria-expanded:text-paper",
        secondary: "border-ink bg-leaf text-ink hover:bg-ink hover:text-paper",
        ghost: "text-ink hover:bg-tint aria-expanded:bg-tint",
        destructive:
          "border-danger bg-transparent text-danger hover:bg-danger hover:text-paper focus-visible:outline-danger",
        link: "text-ink underline decoration-1 underline-offset-4 hover:decoration-2",
      },
      size: {
        default:
          "h-12 px-6 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        xs: "h-10 px-4 text-[0.9375rem] pointer-coarse:h-11 [&_svg:not([class*='size-'])]:size-4",
        sm: "h-11 px-4 text-[0.9375rem]",
        lg: "h-14 px-8 text-[1.0625rem]",
        icon: "size-12",
        "icon-xs": "size-10 pointer-coarse:size-11 [&_svg:not([class*='size-'])]:size-4",
        "icon-sm": "size-11",
        "icon-lg": "size-14",
      },
    },
    compoundVariants: [{ variant: "link", class: "h-auto border-0 px-1" }],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Shows the loading mark, keeps the button's width and blocks activation. The button stays focusable. */
    loading?: boolean
  }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-loading={loading ? "" : undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      focusableWhenDisabled={loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading ? (
        <>
          <span className="inline-flex items-center gap-3 opacity-0">
            {children}
          </span>
          <RingLoader className="absolute" />
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
