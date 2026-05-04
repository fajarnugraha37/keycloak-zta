import * as React from "react"
import { Button } from "./Button"
import { ChevronLeft, ChevronRight } from "lucide-react"

export function PaginationControls() {
  return (
    <div className="flex items-center justify-between mt-6 px-2">
      <span className="text-sm text-foreground-muted">Showing 1 to 10 of 42 results</span>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="icon" disabled>
          <ChevronLeft size={16} />
        </Button>
        <Button variant="secondary" size="icon">
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  )
}
