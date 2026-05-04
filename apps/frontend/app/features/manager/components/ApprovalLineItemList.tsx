import * as React from "react"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"
import { Check, X, AlertTriangle } from "lucide-react"
import { cn } from "../../../lib/utils"

interface LineItem {
  id: string
  description: string
  category: string
  date: string
  amount: string
  isPolicyViolation: boolean
  violationReason?: string
  receiptUrlKey?: string
}

interface ApprovalLineItemListProps {
  items: LineItem[]
  onSelectReceipt: (key: string) => void
  activeReceiptKey: string | null
}

export function ApprovalLineItemList({ items, onSelectReceipt, activeReceiptKey }: ApprovalLineItemListProps) {
  // State to track partial approval (true = approved, false = rejected, null = undecided)
  const [itemDecisions, setItemDecisions] = React.useState<Record<string, boolean | null>>({})

  const handleDecision = (id: string, approved: boolean) => {
    setItemDecisions(prev => ({ ...prev, [id]: approved }))
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-foreground mb-2">Line Items ({items.length})</h2>
      
      {items.map(item => (
        <div 
          key={item.id} 
          className={cn(
            "rounded-xl border p-4 transition-all duration-300",
            activeReceiptKey === item.receiptUrlKey ? "border-accent/50 bg-accent/5 shadow-accent-glow" : "border-white/[0.06] bg-white/[0.02]",
            itemDecisions[item.id] === true && "border-green-500/30 bg-green-500/5",
            itemDecisions[item.id] === false && "border-red-500/30 bg-red-500/5"
          )}
        >
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="font-medium text-foreground">{item.description}</h3>
              <p className="text-xs text-foreground-muted mt-1">{item.date} • {item.category}</p>
            </div>
            <div className="text-right">
              <span className="font-semibold text-foreground">{item.amount}</span>
            </div>
          </div>

          {item.isPolicyViolation && (
            <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-500/10 border border-red-500/20 p-3">
              <AlertTriangle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-red-200">
                <strong className="block text-red-400 mb-0.5">Policy Violation</strong>
                {item.violationReason}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
            <div>
              {item.receiptUrlKey ? (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className={cn("h-8 text-xs", activeReceiptKey === item.receiptUrlKey ? "text-accent-bright" : "text-foreground-muted")}
                  onClick={() => onSelectReceipt(item.receiptUrlKey!)}
                >
                  View Receipt
                </Button>
              ) : (
                <span className="text-xs text-foreground-subtle italic">No receipt attached</span>
              )}
            </div>
            
            <div className="flex items-center gap-2">
               <Button 
                 variant={itemDecisions[item.id] === false ? "danger" : "secondary"} 
                 size="sm" 
                 className={cn("h-8 w-8 px-0", itemDecisions[item.id] === false && "ring-2 ring-red-500 ring-offset-2 ring-offset-background-base")}
                 onClick={() => handleDecision(item.id, false)}
                 title="Reject Item"
               >
                 <X size={14} />
               </Button>
               <Button 
                 variant={itemDecisions[item.id] === true ? "primary" : "secondary"} 
                 size="sm" 
                 className={cn("h-8 w-8 px-0", itemDecisions[item.id] === true && "bg-green-600 hover:bg-green-500 shadow-[0_0_12px_rgba(22,163,74,0.4)]")}
                 onClick={() => handleDecision(item.id, true)}
                 title="Approve Item"
               >
                 <Check size={14} />
               </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
