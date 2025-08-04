import { useEffect, useRef, useState } from "react"
import { AlertCircle } from "@phosphor-icons/react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface MermaidDiagramProps {
  code: string
  id: string
}

// Load Mermaid dynamically
const loadMermaid = async () => {
  if (window.mermaid) {
    return window.mermaid
  }
  
  // Dynamically import mermaid
  const mermaidModule = await import('mermaid')
  const mermaid = mermaidModule.default
  
  // Store globally for reuse
  window.mermaid = mermaid
  
  // Initialize with our config
  mermaid.initialize({
    startOnLoad: false,
    theme: 'default',
    securityLevel: 'loose',
    fontFamily: 'Inter, system-ui, sans-serif',
    themeVariables: {
      primaryColor: '#3b82f6',
      primaryTextColor: '#1e293b',
      primaryBorderColor: '#e2e8f0',
      lineColor: '#64748b',
      secondaryColor: '#f1f5f9',
      tertiaryColor: '#f8fafc'
    },
    flowchart: {
      useMaxWidth: true,
      htmlLabels: true,
      curve: 'basis'
    },
    sequence: {
      useMaxWidth: true,
      diagramMarginX: 50,
      diagramMarginY: 10
    },
    gantt: {
      useMaxWidth: true
    }
  })
  
  return mermaid
}

// Add type declaration for window.mermaid
declare global {
  interface Window {
    mermaid?: any
  }
}

export function MermaidDiagram({ code, id }: MermaidDiagramProps) {
  const elementRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const renderDiagram = async () => {
      if (!elementRef.current || !code.trim()) {
        console.log('MermaidDiagram: No element ref or empty code')
        setIsLoading(false)
        return
      }
      
      setIsLoading(true)
      setError(null)
      
      try {
        // Load mermaid dynamically
        const mermaid = await loadMermaid()

        // Clear previous content
        elementRef.current.innerHTML = ''
        
        // Create a unique ID for this render
        const renderId = `mermaid-${id}-${Date.now()}-${Math.random().toString(36)}`
        
        // Clean the code - remove any extra whitespace
        const cleanCode = code.trim()
        console.log('MermaidDiagram: Rendering diagram', { id, renderId, codeLength: cleanCode.length, code: cleanCode.substring(0, 100) })
        
        // Render the diagram
        const { svg } = await mermaid.render(renderId, cleanCode)
        
        if (elementRef.current && svg) {
          elementRef.current.innerHTML = svg
          
          // Style the SVG for better appearance
          const svgElement = elementRef.current.querySelector('svg')
          if (svgElement) {
            svgElement.style.maxWidth = '100%'
            svgElement.style.height = 'auto'
            svgElement.style.background = 'transparent'
            svgElement.style.display = 'block'
            svgElement.style.margin = '0 auto'
          }
          
          console.log('MermaidDiagram: Successfully rendered and styled SVG')
        }
      } catch (err) {
        console.error('Mermaid rendering error:', err)
        const errorMessage = err instanceof Error ? err.message : 'Failed to render diagram'
        setError(errorMessage)
      } finally {
        setIsLoading(false)
      }
    }

    // Use a delay to ensure DOM is ready
    const timer = setTimeout(renderDiagram, 200)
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