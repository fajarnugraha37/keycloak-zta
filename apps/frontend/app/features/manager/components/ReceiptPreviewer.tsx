import * as React from "react"
import { Spinner } from "../../../components/ui/Spinner"
import { FileText } from "lucide-react"

interface ReceiptPreviewerProps {
  receiptUrlKey: string | null
}

export function ReceiptPreviewer({ receiptUrlKey }: ReceiptPreviewerProps) {
  const [isLoading, setIsLoading] = React.useState(false)
  const [presignedUrl, setPresignedUrl] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!receiptUrlKey) {
      setPresignedUrl(null)
      return
    }

    let isMounted = true
    setIsLoading(true)

    // Simulate fetching the presigned URL from the backend
    // ZTA flow: GET /api/v1/expenses/{id}/receipt -> 302 Redirect to MinIO Presigned URL
    // Here we simulate the final resolved URL
    const fetchPresignedUrl = async () => {
      await new Promise(r => setTimeout(r, 800)) // network delay
      if (isMounted) {
        // Mock PDF preview image for demonstration
        setPresignedUrl("https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=600&q=80")
        setIsLoading(false)
      }
    }

    fetchPresignedUrl()

    return () => {
      isMounted = false
    }
  }, [receiptUrlKey])

  if (!receiptUrlKey) {
    return (
      <div className="h-full min-h-[400px] flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.01] text-foreground-muted">
        <FileText size={48} className="mb-4 opacity-20" />
        <p className="text-sm">Select a line item to preview its receipt.</p>
      </div>
    )
  }

  return (
    <div className="h-full min-h-[500px] rounded-2xl border border-white/[0.06] bg-[#0a0a0c] overflow-hidden flex flex-col relative shadow-card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06] bg-white/[0.02]">
        <span className="text-xs font-mono text-foreground-subtle tracking-wider uppercase">Secure Preview</span>
        <span className="text-xs text-green-400">Presigned URL Active</span>
      </div>
      
      <div className="flex-1 relative flex items-center justify-center bg-black/20">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0c]/80 backdrop-blur-sm z-10">
             <Spinner size="lg" className="mb-4" />
             <span className="text-sm text-foreground-muted">Generating secure link...</span>
          </div>
        )}
        
        {presignedUrl && (
          <img 
            src={presignedUrl} 
            alt="Receipt Preview" 
            className="max-w-full max-h-full object-contain"
            onLoad={() => setIsLoading(false)}
          />
        )}
      </div>
    </div>
  )
}
