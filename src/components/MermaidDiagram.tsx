import { useEffect, useRef, useState } from "react"
import mermaid from "mermaid"
import { AlertCircle } from "@phosphor-icons/react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface MermaidDiagramProps {
  code: string
  id: string
}

// Initialize mermaid once when the module loads
let mermaidInitialized = false

export function MermaidDiagram({ code, id }: MermaidDiagramProps) {
  const elementRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const renderDiagram = async () => {
      if (!elementRef.current || !code.trim()) {
        return
      }
      
      setIsLoading(true)
      setError(null)
      
      try {
        // Configure mermaid - only initialize once globally
        if (!mermaidInitialized) {
          mermaid.initialize({
            startOnLoad: false,
            theme: 'default',
            securityLevel: 'loose',
            fontFamily: 'Inter, system-ui, sans-serif',
            flowchart: {
              useMaxWidth: true,
              htmlLabels: true
            },
            sequence: {
              useMaxWidth: true
            }
          })
          mermaidInitialized = true
        }

        // Clear previous content
        elementRef.current.innerHTML = ''
        
        // Create a unique ID for this render
        const renderId = `mermaid-${id}-${Date.now()}`
        
        // Render the diagram
        const { svg } = await mermaid.render(renderId, code)
        
        if (elementRef.current) {
          elementRef.current.innerHTML = svg
          
          // Style the SVG for better appearance
          const svgElement = elementRef.current.querySelector('svg')
          if (svgElement) {
            svgElement.style.maxWidth = '100%'
            svgElement.style.height = 'auto'
            svgElement.style.background = 'transparent'
            svgElement.style.display = 'block'
          }
        }
      } catch (err) {
        console.error('Mermaid rendering error:', err)
        setError(err instanceof Error ? err.message : 'Failed to render diagram')
      } finally {
        setIsLoading(false)
      }
    }

    // Add a small delay to ensure DOM is ready
    const timer = setTimeout(renderDiagram, 100)
    return () => clearTimeout(timer)
  }, [code, id])

  if (error) {
    return (
      <Alert variant="destructive" className="my-4">
        <AlertCircle size={16} />
        <AlertDescription>
          <strong>Mermaid Error:</strong> {error}
          <details className="mt-2">
            <summary className="cursor-pointer text-sm opacity-80">Show diagram code</summary>
            <pre className="mt-2 text-xs bg-background/50 p-2 rounded overflow-auto">
              {code}
            </pre>
          </details>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="my-6 flex justify-center">
      <div className="max-w-full overflow-auto border rounded-lg bg-card p-4">
        {isLoading && (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mr-2"></div>
            Rendering diagram...
          </div>
        )}
        <div ref={elementRef} className={isLoading ? 'hidden' : ''} />
      </div>
    </div>
  )
}