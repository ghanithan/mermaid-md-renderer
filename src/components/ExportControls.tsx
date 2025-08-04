import { useState } from "react"
import { Download, FilePdf, FileHtml, Image as ImageIcon, Copy } from "@phosphor-icons/react"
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
  const [pdfExporting, setPdfExporting] = useState(false)
  const [htmlExporting, setHtmlExporting] = useState(false)
  const [copyExporting, setCopyExporting] = useState(false)
  const [pdfProgress, setPdfProgress] = useState(0)
  const [htmlProgress, setHtmlProgress] = useState(0)
  const [copyProgress, setCopyProgress] = useState(0)
  const [exportError, setExportError] = useState<string | null>(null)
  
  const isAnyExporting = pdfExporting || htmlExporting || copyExporting

  const baseName = fileName.replace('.md', '')

  const exportToPDF = async () => {
    if (!previewRef.current) return

    setPdfExporting(true)
    setPdfProgress(0)
    setExportError(null)

    try {
      console.log('PDF Export: Starting...')
      setPdfProgress(10)

      // Find the actual content div inside the preview and prepare it for capture
      const contentDiv = previewRef.current.querySelector('[class*="overflow-auto"]') || previewRef.current
      
      // Store original styles
      const originalOverflow = contentDiv.style.overflow
      const originalMaxHeight = contentDiv.style.maxHeight
      const originalHeight = contentDiv.style.height
      
      // Temporarily remove scroll restrictions for full capture
      contentDiv.style.overflow = 'visible'
      contentDiv.style.maxHeight = 'none'
      contentDiv.style.height = 'auto'
      contentDiv.scrollTop = 0
      
      console.log('PDF Export: Found content div', { 
        width: contentDiv.clientWidth, 
        height: contentDiv.clientHeight,
        scrollHeight: contentDiv.scrollHeight,
        scrollTop: contentDiv.scrollTop,
        stylesModified: true
      })
      
      // Wait for layout to settle after style changes
      await new Promise(resolve => setTimeout(resolve, 100))
      
      setPdfProgress(20)

      // Wait for SVGs to be ready with timeout
      const svgs = contentDiv.querySelectorAll('svg')
      console.log(`PDF Export: Found ${svgs.length} SVG elements`)
      
      // Give SVGs a moment to render properly
      if (svgs.length > 0) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }

      setPdfProgress(30)

      // Wait for images to load with timeout protection
      const images = contentDiv.querySelectorAll('img')
      console.log(`PDF Export: Found ${images.length} images`)
      
      const imagePromises = Array.from(images).map(img => {
        if (img.complete) return Promise.resolve()
        return new Promise(resolve => {
          const timeout = setTimeout(() => resolve('timeout'), 5000) // 5 second timeout
          img.onload = () => {
            clearTimeout(timeout)
            resolve('loaded')
          }
          img.onerror = () => {
            clearTimeout(timeout)
            resolve('error')
          }
        })
      })
      
      await Promise.all(imagePromises)
      console.log('PDF Export: Images loaded')

      setPdfProgress(50)

      // Capture the content as canvas with better options
      console.log('PDF Export: Starting html2canvas...')
      const canvas = await html2canvas(contentDiv as HTMLElement, {
        scale: 1.5, // Reduced scale for better performance
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: true, // Enable logging for debugging
        height: Math.min(contentDiv.scrollHeight, 10000), // Limit height to prevent memory issues
        windowHeight: Math.min(contentDiv.scrollHeight, 10000),
        scrollX: 0,  // Ensure we start from the left
        scrollY: 0,  // Ensure we start from the top
        x: 0,        // Start capture from x=0
        y: 0,        // Start capture from y=0
        onclone: (clonedDoc) => {
          console.log('PDF Export: Cloning document...')
          // Reset any scroll positions in the clone
          const clonedScrollables = clonedDoc.querySelectorAll('[class*="overflow"], [style*="overflow"]')
          clonedScrollables.forEach(el => {
            if (el instanceof HTMLElement) {
              el.scrollTop = 0
              el.scrollLeft = 0
            }
          })
          
          // Ensure all SVGs are visible in the clone
          const clonedSvgs = clonedDoc.querySelectorAll('svg')
          clonedSvgs.forEach((svg, index) => {
            svg.style.display = 'block'
            svg.style.visibility = 'visible'
            svg.style.opacity = '1'
            console.log(`PDF Export: Processing SVG ${index}`, {
              width: svg.getAttribute('width'),
              height: svg.getAttribute('height'),
              viewBox: svg.getAttribute('viewBox')
            })
          })
        }
      })

      console.log('PDF Export: Canvas created', { 
        width: canvas.width, 
        height: canvas.height 
      })
      setPdfProgress(70)

      // Create PDF with proper sizing and positioning
      const imgData = canvas.toDataURL('image/png', 0.9) // Slightly reduced quality for smaller file
      const pdf = new jsPDF('p', 'mm', 'a4')
      
      const pageWidth = 210 // A4 width in mm
      const pageHeight = 297 // A4 height in mm
      const margin = 20 // Increased margin to prevent cutoff
      const imgWidth = pageWidth - (margin * 2)
      const imgHeight = (canvas.height * imgWidth) / canvas.width

      console.log('PDF Export: Adding image to PDF', {
        imgWidth,
        imgHeight,
        pageHeight: pageHeight - (margin * 2),
        margin
      })

      // If content is taller than one page, split it
      if (imgHeight > pageHeight - (margin * 2)) {
        console.log('PDF Export: Content spans multiple pages')
        const scaledHeight = pageHeight - (margin * 2)
        pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, scaledHeight)
        
        // Add additional pages if needed (simplified approach)
        let yPosition = scaledHeight
        const totalPages = Math.ceil(imgHeight / scaledHeight)
        
        for (let page = 1; page < totalPages; page++) {
          pdf.addPage()
          const remainingHeight = imgHeight - yPosition
          const pageContentHeight = Math.min(remainingHeight, scaledHeight)
          pdf.addImage(imgData, 'PNG', margin, margin - yPosition, imgWidth, imgHeight)
          yPosition += pageContentHeight
        }
      } else {
        // Single page - ensure proper positioning from top
        pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, imgHeight)
      }
      
      setPdfProgress(90)

      // Download
      console.log('PDF Export: Saving file...')
      pdf.save(`${baseName}.pdf`)
      setPdfProgress(100)
      toast.success(`PDF exported successfully: ${baseName}.pdf`)

      // Restore original styles
      contentDiv.style.overflow = originalOverflow
      contentDiv.style.maxHeight = originalMaxHeight  
      contentDiv.style.height = originalHeight

      setTimeout(() => {
        setPdfExporting(false)
        setPdfProgress(0)
      }, 1500)

    } catch (error) {
      console.error('PDF export error:', error)
      console.error('PDF error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        previewExists: !!previewRef.current,
        contentDivExists: !!(previewRef.current?.querySelector('[class*="overflow-auto"]')),
        svgCount: previewRef.current?.querySelectorAll('svg').length || 0,
      })
      
      // Restore styles even on error
      const contentDiv = previewRef.current?.querySelector('[class*="overflow-auto"]') || previewRef.current
      if (contentDiv) {
        contentDiv.style.overflow = ''
        contentDiv.style.maxHeight = ''
        contentDiv.style.height = ''
      }
      
      setExportError(`PDF Export Failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      setPdfExporting(false)
      setPdfProgress(0)
      toast.error('PDF export failed - check console for details')
    }
  }

  const exportToHTML = async () => {
    setHtmlExporting(true)
    setHtmlProgress(0)
    setExportError(null)

    try {
      setHtmlProgress(20)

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

      setHtmlProgress(40)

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

      setHtmlProgress(70)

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

      setHtmlProgress(85)

      // Convert markdown to HTML
      const htmlContent = marked(processedContent)

      setHtmlProgress(90)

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

      setHtmlProgress(95)

      // Download HTML file
      console.log('HTML Export: Creating download...')
      const blob = new Blob([completeHTML], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}.html`
      a.style.display = 'none'
      document.body.appendChild(a)
      
      // Force the download
      try {
        a.click()
        console.log('HTML Export: Download triggered')
      } catch (clickError) {
        console.error('Click failed, trying alternative method:', clickError)
        // Alternative method for some browsers
        const event = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window
        })
        a.dispatchEvent(event)
      }
      
      // Clean up after a short delay
      setTimeout(() => {
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }, 100)

      setHtmlProgress(100)
      toast.success(`HTML exported successfully: ${baseName}.html`)

      setTimeout(() => {
        setHtmlExporting(false)
        setHtmlProgress(0)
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
      setHtmlExporting(false)
      setHtmlProgress(0)
      toast.error('HTML export failed')
    }
  }

  const copyHTMLToClipboard = async () => {
    setCopyExporting(true)
    setCopyProgress(0)
    setExportError(null)

    try {
      setCopyProgress(20)

      // Process mermaid diagrams to base64 images (same logic as exportToHTML)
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

      setCopyProgress(40)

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

      setCopyProgress(70)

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

      setCopyProgress(85)

      // Convert markdown to HTML
      const htmlContent = marked(processedContent)

      setCopyProgress(90)

      // Create styled HTML content for clipboard (more compact than full document)
      const styledHTML = `<div style="font-family: 'Inter', system-ui, -apple-system, sans-serif; line-height: 1.6; color: #1a1a1a; background: #ffffff;">
        <style>
          h1, h2, h3, h4, h5, h6 { font-weight: 600; margin-top: 2rem; margin-bottom: 1rem; line-height: 1.2; }
          h1 { font-size: 2rem; border-bottom: 1px solid #e5e5e5; padding-bottom: 0.5rem; }
          h2 { font-size: 1.5rem; }
          h3 { font-size: 1.25rem; }
          p { margin-bottom: 1rem; }
          ul, ol { margin: 1rem 0; padding-left: 2rem; }
          li { margin: 0.25rem 0; }
          blockquote { border-left: 4px solid #3b82f6; padding-left: 1rem; margin: 1.5rem 0; font-style: italic; color: #6b7280; }
          code { background: #f3f4f6; padding: 0.125rem 0.25rem; border-radius: 0.25rem; font-size: 0.875rem; font-family: 'JetBrains Mono', monospace; }
          pre { background: #f3f4f6; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; margin: 1rem 0; }
          pre code { background: none; padding: 0; }
          table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
          th, td { border: 1px solid #e5e5e5; padding: 0.5rem; text-align: left; }
          th { background: #f3f4f6; font-weight: 600; }
          a { color: #3b82f6; text-decoration: underline; }
          a:hover { opacity: 0.8; }
          img { max-width: 100%; height: auto; display: block; margin: 1rem auto; }
        </style>
        ${htmlContent}
      </div>`

      setCopyProgress(95)

      // Copy to clipboard
      await navigator.clipboard.writeText(styledHTML)

      setCopyProgress(100)
      toast.success('HTML copied to clipboard!')

      setTimeout(() => {
        setCopyExporting(false)
        setCopyProgress(0)
      }, 1000)

    } catch (error) {
      console.error('Copy HTML error:', error)
      console.error('Copy HTML error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        previewExists: !!previewRef.current,
        contentLength: content.length,
      })
      setExportError(`Copy HTML Failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      setCopyExporting(false)
      setCopyProgress(0)
      toast.error('Failed to copy HTML to clipboard')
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

        {(pdfExporting || htmlExporting || copyExporting) && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>
                {pdfExporting && 'Exporting PDF...'}
                {htmlExporting && 'Exporting HTML...'}
                {copyExporting && 'Copying HTML...'}
              </span>
              <span>
                {pdfExporting && `${pdfProgress}%`}
                {htmlExporting && `${htmlProgress}%`}
                {copyExporting && `${copyProgress}%`}
              </span>
            </div>
            <Progress 
              value={
                pdfExporting ? pdfProgress :
                htmlExporting ? htmlProgress :
                copyExporting ? copyProgress : 0
              } 
              className="w-full" 
            />
          </div>
        )}

        <div className="space-y-4">
          <div>
            <Button
              onClick={exportToPDF}
              disabled={isAnyExporting}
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
              disabled={isAnyExporting}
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

          <div>
            <Button
              onClick={copyHTMLToClipboard}
              disabled={isAnyExporting}
              variant="outline"
              className="w-full justify-start gap-2"
              size="lg"
            >
              <Copy size={20} />
              Copy HTML to Clipboard
            </Button>
            <p className="text-xs text-muted-foreground mt-1 ml-7">
              Copy styled HTML with embedded images for pasting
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