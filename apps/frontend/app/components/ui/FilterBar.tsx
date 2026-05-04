import * as React from "react"
import { Search, Filter } from "lucide-react"
import { Input } from "./Input"
import { Button } from "./Button"

export function FilterBar() {
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
      <div className="relative flex-1 w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" size={16} />
        <Input placeholder="Search expenses..." className="pl-10" />
      </div>
      <div className="flex items-center gap-4 w-full sm:w-auto">
        <Button variant="secondary" className="w-full sm:w-auto">
          <Filter size={16} />
          Status
        </Button>
        <Button variant="secondary" className="w-full sm:w-auto">
          Date Range
        </Button>
      </div>
    </div>
  )
}
