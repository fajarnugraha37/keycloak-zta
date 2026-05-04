import * as React from "react"
import { cn } from "../../lib/utils"

export interface MetricCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string
  value: string | number
  trend?: string
  trendDirection?: "up" | "down" | "neutral"
  icon?: React.ReactNode
}

export function MetricCard({
  title,
  value,
  trend,
  trendDirection,
  icon,
  className,
  ...props
}: MetricCardProps) {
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
        "group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-6 shadow-card transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-white/[0.10] hover:shadow-card-hover",
        className
      )}
      {...props}
    >
      {/* Mouse-tracking spotlight effect */}
      <div
        className="pointer-events-none absolute -inset-px z-0 rounded-2xl opacity-0 transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(300px circle at ${position.x}px ${position.y}px, rgba(94,106,210,0.15), transparent 80%)`,
        }}
      />
      
      {/* Inner glow line highlight at top edge */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-px bg-gradient-to-r from-transparent via-white/[0.15] to-transparent" />

      <div className="relative z-10">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-medium tracking-tight text-foreground-muted">{title}</h3>
          {icon && (
            <div className="text-foreground-subtle transition-colors duration-300 group-hover:text-accent-bright">
              {icon}
            </div>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="bg-gradient-to-b from-white via-white/95 to-white/70 bg-clip-text text-3xl font-semibold tracking-tight text-transparent">
            {value}
          </span>
          {trend && (
            <span
              className={cn(
                "text-xs font-medium tracking-wide",
                trendDirection === "up" && "text-green-400",
                trendDirection === "down" && "text-red-400",
                (!trendDirection || trendDirection === "neutral") && "text-foreground-subtle"
              )}
            >
              {trend}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
