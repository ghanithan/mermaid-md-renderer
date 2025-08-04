import { useEffect, useRef, useState } from "react"
import { AlertCircle } from "@phosphor-icons/react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import mermaid from 'mermaid'

interface MermaidDiagramProps {
  code: string
  id: string
}

// Initialize Mermaid once
let mermaidInitialized = false

const initializeMermaid = () => {
  if (mermaidInitialized) return
  
  mermaid.initialize({
    startOnLoad: false,
    theme: 'default',
    securityLevel: 'loose',
    fontFamily: 'Inter, system-ui, sans-serif',
    // Enhanced theme variables for better quality
    themeVariables: {
      primaryColor: '#3b82f6',
      primaryTextColor: '#1e293b',
      primaryBorderColor: '#e2e8f0',
      lineColor: '#64748b',
      secondaryColor: '#f1f5f9',
      tertiaryColor: '#f8fafc',
      background: '#ffffff',
      mainBkg: '#ffffff',
      secondBkg: '#f8fafc',
      tertiaryColor: '#f1f5f9'
    },
    flowchart: {
      useMaxWidth: true,
      htmlLabels: true,
      curve: 'basis',
      padding: 20,
      nodeSpacing: 50,
      rankSpacing: 50
    },
    sequence: {
      useMaxWidth: true,
      diagramMarginX: 50,
      diagramMarginY: 10,
      actorMargin: 50,
      width: 150,
      height: 45,
      boxMargin: 10,
      boxTextMargin: 5,
      noteMargin: 10,
      messageMargin: 35
    },
    gantt: {
      useMaxWidth: true,
      leftPadding: 75,
      gridLineStartPadding: 35
    },
    // High-quality rendering settings
    er: {
      useMaxWidth: true
    },
    journey: {
      useMaxWidth: true
    }
  })
  
  mermaidInitialized = true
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
        // Initialize mermaid if not done yet
        initializeMermaid()

        // Clear previous content
        elementRef.current.innerHTML = ''
        
        // Create a unique ID for this render
        const renderId = `mermaid-${id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        
        // Clean the code - remove any extra whitespace
        const cleanCode = code.trim()
        console.log('MermaidDiagram: Rendering diagram', { id, renderId, codeLength: cleanCode.length, code: cleanCode.substring(0, 100) })
        
        // Render the diagram
        const { svg } = await mermaid.render(renderId, cleanCode)
        
        if (elementRef.current && svg) {
          elementRef.current.innerHTML = svg
          
          // Enhanced SVG styling for crisp, high-quality rendering
          const svgElement = elementRef.current.querySelector('svg')
          if (svgElement) {
            // Set high-quality rendering attributes
            svgElement.setAttribute('shape-rendering', 'geometricPrecision')
            svgElement.setAttribute('text-rendering', 'optimizeLegibility')
            svgElement.setAttribute('image-rendering', 'crisp-edges')
            
            // Set viewBox and dimensions for proper scaling
            const viewBox = svgElement.getAttribute('viewBox')
            if (viewBox) {
              const [, , width, height] = viewBox.split(' ').map(Number)
              // Set explicit dimensions with high DPI scaling
              svgElement.setAttribute('width', (width * 1.5).toString())
              svgElement.setAttribute('height', (height * 1.5).toString())
              // Maintain aspect ratio
              svgElement.style.maxWidth = '100%'
              svgElement.style.height = 'auto'
            } else {
              svgElement.style.maxWidth = '100%'
              svgElement.style.height = 'auto'
            }
            
            svgElement.style.background = 'transparent'
            svgElement.style.display = 'block'
            svgElement.style.margin = '0 auto'
            
            // Enhance text elements for better readability
            const textElements = svgElement.querySelectorAll('text')
            textElements.forEach(text => {
              text.style.fontFamily = 'Inter, system-ui, sans-serif'
              text.style.fontWeight = '500'
              text.setAttribute('text-rendering', 'optimizeLegibility')
            })
            
            // Enhance line elements for crisp rendering
            const lineElements = svgElement.querySelectorAll('line, path, polyline, polygon')
            lineElements.forEach(line => {
              line.setAttribute('shape-rendering', 'geometricPrecision')
              line.style.vectorEffect = 'non-scaling-stroke'
            })
          }
          
          console.log('MermaidDiagram: Successfully rendered and enhanced SVG for high quality')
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
      <div className="max-w-full overflow-auto border rounded-lg bg-card p-6">
        {isLoading && (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mr-2"></div>
            Rendering high-quality diagram...
          </div>
        )}
        <div 
          ref={elementRef} 
          className={isLoading ? 'hidden' : 'diagram-container'}
          style={{
            // Ensure crisp rendering at the container level
            imageRendering: 'crisp-edges',
            // Add subtle shadow for better visual separation
            filter: 'drop-shadow(0 1px 3px rgba(0, 0, 0, 0.1))'
          }}
        />
      </div>
    </div>
  )
}