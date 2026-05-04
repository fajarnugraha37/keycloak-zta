import * as React from "react"
import { cn } from "../../lib/utils"

interface TimelineItemProps {
  actor: string
  action: string
  date: string
  comment?: string
  isLast?: boolean
  statusVariant?: "success" | "danger" | "warning" | "default"
}

export function TimelineItem({ actor, action, date, comment, isLast = false, statusVariant = "default" }: TimelineItemProps) {
  const colorMap = {
    success: "bg-green-500",
    danger: "bg-red-500",
    warning: "bg-yellow-500",
    default: "bg-accent"
  }

  return (
    <div className="relative pl-8 pb-8 group">
      {!isLast && <div className="absolute left-[11px] top-4 bottom-0 w-px bg-white/[0.06] group-hover:bg-white/[0.1] transition-colors" />}
      <div className={cn("absolute left-0 top-1 h-6 w-6 rounded-full border-4 border-[#050506] shadow-sm", colorMap[statusVariant])} />
      
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-sm font-medium text-foreground">
            <span className="text-foreground-muted mr-1">{actor}</span>
            {action}
          </p>
          <span className="text-xs text-foreground-subtle whitespace-nowrap">{date}</span>
        </div>
        {comment && (
          <div className="mt-2 rounded-lg bg-white/[0.03] border border-white/[0.06] p-3 text-sm text-foreground-muted italic shadow-inner-highlight">
            "{comment}"
          </div>
        )}
      </div>
    </div>
  )
}
