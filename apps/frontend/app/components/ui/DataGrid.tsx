import * as React from "react"
import { cn } from "../../lib/utils"

interface DataGridProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

export function DataGrid({ className, children, ...props }: DataGridProps) {
  const divRef = React.useRef<HTMLDivElement>(null)
  const [position, setPosition] = React.useState({ x: 0, y: 0 })
  const [opacity, setOpacity] = React.useState(0)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return
    const rect = divRef.current.getBoundingClientRect()
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent shadow-card",
        className
      )}
      {...props}
    >
      {/* Mouse-tracking spotlight effect */}
      <div
        className="pointer-events-none absolute -inset-px z-0 rounded-2xl opacity-0 transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(300px circle at ${position.x}px ${position.y}px, rgba(94,106,210,0.1), transparent 80%)`,
        }}
      />
      <div className="relative z-10 w-full overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          {children}
        </table>
      </div>
    </div>
  )
}

export function DataGridHeader({ children, className }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className={cn("border-b border-white/[0.06] bg-white/[0.02] text-foreground-muted", className)}>
      <tr>{children}</tr>
    </thead>
  )
}

export function DataGridRow({ children, className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={cn("border-b border-white/[0.06] last:border-0 hover:bg-white/[0.04] transition-colors", className)} {...props}>
      {children}
    </tr>
  )
}

export function DataGridCell({ children, className, isHeader = false, ...props }: React.TdHTMLAttributes<HTMLTableCellElement> & { isHeader?: boolean }) {
  const Comp = isHeader ? "th" : "td"
  return (
    <Comp className={cn("p-4 font-normal", isHeader && "font-medium", className)} {...props}>
      {children}
    </Comp>
  )
}
