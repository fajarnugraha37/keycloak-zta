import * as React from "react"
import { Button } from "../../../components/ui/Button"
import { CheckCircle2, XCircle } from "lucide-react"

interface ApprovalActionBarProps {
  onApproveAll: () => void
  onRejectAll: () => void
  onPartialSubmit: () => void
  isSubmitting: boolean
  hasPartialDecisions: boolean
}

export function ApprovalActionBar({ onApproveAll, onRejectAll, onPartialSubmit, isSubmitting, hasPartialDecisions }: ApprovalActionBarProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 md:left-64 border-t border-white/[0.06] bg-[#050506]/90 backdrop-blur-xl p-4 z-40 transform transition-transform duration-300">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-sm text-foreground-muted">
          {hasPartialDecisions ? (
             <span className="text-accent-bright">Mixed decisions detected. Submit partial approval.</span>
          ) : (
             <span>Review the items and make a decision for the entire report.</span>
          )}
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {hasPartialDecisions ? (
             <Button variant="primary" className="w-full sm:w-auto px-8" onClick={onPartialSubmit} disabled={isSubmitting}>
               Submit Partial Approval
             </Button>
          ) : (
            <>
              <Button variant="danger" className="w-full sm:w-auto" onClick={onRejectAll} disabled={isSubmitting}>
                <XCircle size={16} className="mr-2 opacity-70" /> Reject All
              </Button>
              <Button variant="primary" className="w-full sm:w-auto bg-green-600 hover:bg-green-500 shadow-[0_0_20px_rgba(22,163,74,0.3)]" onClick={onApproveAll} disabled={isSubmitting}>
                <CheckCircle2 size={16} className="mr-2 opacity-70" /> Approve All
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
