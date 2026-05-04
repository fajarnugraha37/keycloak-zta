import * as React from "react"
import { TimelineItem } from "../../../components/ui/TimelineItem"
import { Textarea } from "../../../components/ui/Textarea"
import { Button } from "../../../components/ui/Button"

// Mock server state
const mockHistory = [
  { id: "h1", actor: "John Doe (Employee)", action: "created the draft", date: "May 4, 10:00 AM", variant: "default" as const },
  { id: "h2", actor: "John Doe (Employee)", action: "submitted for approval", date: "May 4, 10:15 AM", variant: "warning" as const },
  { id: "h3", actor: "Jane Smith (Manager)", action: "requested clarification", date: "May 4, 11:30 AM", comment: "Please attach the missing receipt for the client dinner.", variant: "danger" as const },
  { id: "h4", actor: "John Doe (Employee)", action: "updated and resubmitted", date: "May 4, 12:00 PM", variant: "warning" as const },
]

export function WorkflowTimeline() {
  const [comment, setComment] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleAddMinute = (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) return
    setIsSubmitting(true)
    setTimeout(() => {
      // In real app: invalidate React Query cache to fetch new timeline
      setComment("")
      setIsSubmitting(false)
    }, 500)
  }

  return (
    <section className="rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent p-6">
      <h3 className="text-lg font-semibold tracking-tight text-foreground mb-6">Workflow History</h3>
      
      <div className="mb-6">
        {mockHistory.map((item, index) => (
          <TimelineItem 
            key={item.id}
            actor={item.actor}
            action={item.action}
            date={item.date}
            comment={item.comment}
            statusVariant={item.variant}
            isLast={index === mockHistory.length - 1}
          />
        ))}
      </div>

      <form onSubmit={handleAddMinute} className="mt-8 pt-6 border-t border-white/[0.06]">
        <div className="flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground-muted">Add Comment / Minutes</label>
          <Textarea 
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder="Type your clarification or note here..."
            className="min-h-[80px]"
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={!comment.trim() || isSubmitting} size="sm">
              Post Comment
            </Button>
          </div>
        </div>
      </form>
    </section>
  )
}
