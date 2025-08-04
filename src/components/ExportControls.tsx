import { useState } from "react"
import { Download, FilePdf, FileHtml, Image as ImageIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "sonner"
import html2canvas from "html2canvas"
import jsPDF from "jspdf"
import { marked } from "marked"

interface ExportControlsProps {
  content: string
  fileName: string
  previewRef: React.RefObject<HTMLElement>
}

export function ExportControls({ content, fileName, previewRef }: ExportControlsProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [exportError, setExportError] = useState<string | null>(null)

  const baseName = fileName.replace('.md', '')

  const exportToPDF = async () => {
    if (!previewRef.current) return

    setIsExporting(true)
    setExportProgress(0)
    setExportError(null)

    try {
      setExportProgress(20)

      // Find the actual content div inside the preview
      const contentDiv = previewRef.current.querySelector('[class*="overflow-auto"]') || previewRef.current
      
      // Wait for all images to load
      const images = contentDiv.querySelectorAll('img, svg')
      await Promise.all(Array.from(images).map(img => {
        if (img.complete) return Promise.resolve()
        return new Promise(resolve => {
          img.onload = resolve
          img.onerror = resolve
        })
      }))

      setExportProgress(40)

      // Capture the content as canvas with better options
      const canvas = await html2canvas(contentDiv as HTMLElement, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        height: contentDiv.scrollHeight,
        windowHeight: contentDiv.scrollHeight,
        onclone: (clonedDoc) => {
          // Ensure all SVGs are visible in the clone
          const svgs = clonedDoc.querySelectorAll('svg')
          svgs.forEach(svg => {
            svg.style.display = 'block'
            svg.style.visibility = 'visible'
          })
        }
      })

      setExportProgress(70)

      // Create PDF with proper sizing
      const imgData = canvas.toDataURL('image/png', 1.0)
      const pdf = new jsPDF('p', 'mm', 'a4')
      
      const pageWidth = 210 // A4 width in mm
      const pageHeight = 297 // A4 height in mm
      const margin = 10
      const imgWidth = pageWidth - (margin * 2)
      const imgHeight = (canvas.height * imgWidth) / canvas.width

      // If content is taller than one page, split it
      if (imgHeight > pageHeight - (margin * 2)) {
        const pageRatio = (pageHeight - (margin * 2)) / imgHeight
        const scaledHeight = pageHeight - (margin * 2)
        pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, scaledHeight)
        
        // Add additional pages if needed
        let remainingHeight = imgHeight - scaledHeight
        let yOffset = scaledHeight
        
        while (remainingHeight > 0) {
          pdf.addPage()
          const nextPageHeight = Math.min(remainingHeight, pageHeight - (margin * 2))
          pdf.addImage(imgData, 'PNG', margin, margin - yOffset, imgWidth, imgHeight)
          remainingHeight -= nextPageHeight
          yOffset += nextPageHeight
        }
      } else {
        pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, imgHeight)
      }
      
      setExportProgress(90)

      // Download
      pdf.save(`${baseName}.pdf`)
      setExportProgress(100)
      toast.success(`PDF exported successfully: ${baseName}.pdf`)

      setTimeout(() => {
        setIsExporting(false)
        setExportProgress(0)
      }, 1000)

    } catch (error) {
      console.error('PDF export error:', error)
      console.error('PDF error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        previewExists: !!previewRef.current,
        contentDivExists: !!(previewRef.current?.querySelector('[class*="overflow-auto"]')),
      })
      setExportError(`PDF Export Failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      setIsExporting(false)
      setExportProgress(0)
      toast.error('PDF export failed')
    }
  }

  const exportToHTML = async () => {
    setIsExporting(true)
    setExportProgress(0)
    setExportError(null)

    try {
      setExportProgress(20)

      // Process mermaid diagrams to base64 images
      const mermaidBlocks: { placeholder: string; code: string; imageData?: string }[] = []
      let processedContent = content

      const mermaidRegex = /```mermaid\s*\n([\s\S]*?)\n```/gi
      let match
      let index = 0

      while ((match = mermaidRegex.exec(content)) !== null) {
        const placeholder = `__MERMAID_${index++}__`
        mermaidBlocks.push({ placeholder, code: match[1].trim() })
        processedContent = processedContent.replace(match[0], placeholder)
      }

      setExportProgress(40)

      // Convert diagrams to images by finding them in the DOM
      if (previewRef.current && mermaidBlocks.length > 0) {
        const svgElements = previewRef.current.querySelectorAll('svg')
        
        for (let i = 0; i < Math.min(mermaidBlocks.length, svgElements.length); i++) {
          try {
            const svgElement = svgElements[i]
            
            // Create a temporary container for the SVG
            const tempContainer = document.createElement('div')
            tempContainer.style.position = 'absolute'
            tempContainer.style.left = '-9999px'
            tempContainer.style.background = 'white'
            tempContainer.style.padding = '20px'
            
            // Clone the SVG
            const clonedSvg = svgElement.cloneNode(true) as SVGElement
            clonedSvg.style.background = 'white'
            tempContainer.appendChild(clonedSvg)
            document.body.appendChild(tempContainer)
            
            // Convert to canvas and then to base64
            const canvas = await html2canvas(tempContainer, {
              backgroundColor: '#ffffff',
              scale: 2,
              logging: false,
              useCORS: true
            })
            
            const base64 = canvas.toDataURL('image/png', 1.0)
            mermaidBlocks[i].imageData = base64
            
            // Clean up
            document.body.removeChild(tempContainer)
            
          } catch (error) {
            console.warn('Failed to convert diagram to image:', error)
            // Keep the block without image data for fallback
          }
        }
      }

      setExportProgress(70)

      // Replace placeholders with images or fallback code blocks
      for (const block of mermaidBlocks) {
        if (block.imageData) {
          processedContent = processedContent.replace(
            block.placeholder,
            `<div style="text-align: center; margin: 2rem 0;"><img src="${block.imageData}" alt="Mermaid Diagram" style="max-width: 100%; height: auto; border: 1px solid #e5e5e5; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);" /></div>`
          )
        } else {
          // Fallback to code block
          processedContent = processedContent.replace(
            block.placeholder,
            `\`\`\`mermaid\n${block.code}\n\`\`\``
          )
        }
      }

      setExportProgress(85)

      // Convert markdown to HTML
      const htmlContent = marked(processedContent)

      setExportProgress(90)

      // Create complete HTML document
      const completeHTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${baseName}</title>
    <style>
        body {
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            line-height: 1.6;
            max-width: 800px;
            margin: 0 auto;
            padding: 2rem;
            color: #1a1a1a;
            background: #ffffff;
        }
        h1, h2, h3, h4, h5, h6 {
            font-weight: 600;
            margin-top: 2rem;
            margin-bottom: 1rem;
            line-height: 1.2;
        }
        h1 {
            font-size: 2rem;
            border-bottom: 1px solid #e5e5e5;
            padding-bottom: 0.5rem;
        }
        h2 { font-size: 1.5rem; }
        h3 { font-size: 1.25rem; }
        p { margin-bottom: 1rem; }
        ul, ol { margin: 1rem 0; padding-left: 2rem; }
        li { margin: 0.25rem 0; }
        blockquote {
            border-left: 4px solid #3b82f6;
            padding-left: 1rem;
            margin: 1.5rem 0;
            font-style: italic;
            color: #6b7280;
        }
        code {
            background: #f3f4f6;
            padding: 0.125rem 0.25rem;
            border-radius: 0.25rem;
            font-size: 0.875rem;
            font-family: 'JetBrains Mono', monospace;
        }
        pre {
            background: #f3f4f6;
            padding: 1rem;
            border-radius: 0.5rem;
            overflow-x: auto;
            margin: 1rem 0;
        }
        pre code {
            background: none;
            padding: 0;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 1rem 0;
        }
        th, td {
            border: 1px solid #e5e5e5;
            padding: 0.5rem;
            text-align: left;
        }
        th {
            background: #f3f4f6;
            font-weight: 600;
        }
        a {
            color: #3b82f6;
            text-decoration: underline;
        }
        a:hover {
            opacity: 0.8;
        }
        img {
            max-width: 100%;
            height: auto;
            display: block;
            margin: 1rem auto;
        }
        @media print {
            body { margin: 0; padding: 1rem; }
            img { break-inside: avoid; }
        }
    </style>
</head>
<body>
    ${htmlContent}
</body>
</html>`

      setExportProgress(95)

      // Download HTML file
      const blob = new Blob([completeHTML], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}.html`
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setExportProgress(100)
      toast.success(`HTML exported successfully: ${baseName}.html`)

      setTimeout(() => {
        setIsExporting(false)
        setExportProgress(0)
      }, 1000)

    } catch (error) {
      console.error('HTML export error:', error)
      console.error('HTML error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        previewExists: !!previewRef.current,
        contentLength: content.length,
      })
      setExportError(`HTML Export Failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      setIsExporting(false)
      setExportProgress(0)
      toast.error('HTML export failed')
    }
  }

  const debugExport = () => {
    console.log('Export Debug Info:', {
      previewRefExists: !!previewRef.current,
      contentLength: content.length,
      fileName: fileName,
      baseName: baseName,
      previewContent: previewRef.current?.innerHTML?.substring(0, 200),
      svgElements: previewRef.current?.querySelectorAll('svg').length || 0,
      overflowElement: !!previewRef.current?.querySelector('[class*="overflow-auto"]'),
    })
    
    if (previewRef.current) {
      const svgs = previewRef.current.querySelectorAll('svg')
      svgs.forEach((svg, i) => {
        console.log(`SVG ${i}:`, {
          id: svg.id,
          width: svg.getAttribute('width') || svg.clientWidth,
          height: svg.getAttribute('height') || svg.clientHeight,
          viewBox: svg.getAttribute('viewBox'),
          visible: svg.style.visibility !== 'hidden' && svg.style.display !== 'none'
        })
      })
    }
    
    toast.success('Debug info logged to console')
  }

  const exportMarkdown = () => {
    try {
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success(`Markdown exported successfully: ${fileName}`)
    } catch (error) {
      console.error('Markdown export error:', error)
      setExportError(error instanceof Error ? error.message : 'Failed to export Markdown')
    }
  }

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-2">Export Options</h3>
          <p className="text-sm text-muted-foreground">
            Choose your preferred export format
          </p>
        </div>

        {exportError && (
          <Alert variant="destructive">
            <AlertDescription>{exportError}</AlertDescription>
          </Alert>
        )}

        {isExporting && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Exporting...</span>
              <span>{exportProgress}%</span>
            </div>
            <Progress value={exportProgress} className="w-full" />
          </div>
        )}

        <div className="space-y-4">
          <div>
            <Button
              onClick={exportToPDF}
              disabled={isExporting}
              className="w-full justify-start gap-2"
              size="lg"
            >
              <FilePdf size={20} />
              Export as PDF
            </Button>
            <p className="text-xs text-muted-foreground mt-1 ml-7">
              High-quality PDF with embedded diagrams
            </p>
          </div>

          <div>
            <Button
              onClick={exportToHTML}
              disabled={isExporting}
              variant="outline"
              className="w-full justify-start gap-2"
              size="lg"
            >
              <FileHtml size={20} />
              Export as HTML
            </Button>
            <p className="text-xs text-muted-foreground mt-1 ml-7">
              HTML file with base64 images for Google Docs
            </p>
          </div>

          <Separator />

          <div>
            <Button
              onClick={exportMarkdown}
              variant="ghost"
              className="w-full justify-start gap-2"
              size="lg"
            >
              <Download size={20} />
              Download Original
            </Button>
            <p className="text-xs text-muted-foreground mt-1 ml-7">
              Original Markdown file
            </p>
          </div>

          <Separator />
          
          <div>
            <Button
              onClick={debugExport}
              variant="ghost"
              className="w-full justify-start gap-2"
              size="sm"
            >
              Debug Export
            </Button>
            <p className="text-xs text-muted-foreground mt-1">
              Log debug info to console
            </p>
          </div>
        </div>
      </div>
    </Card>
  )
}