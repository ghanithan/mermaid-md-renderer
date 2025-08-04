import { useState } from "react"
import { Download, FilePdf, FileHtml, Image as ImageIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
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

      // Capture the preview as canvas
      const canvas = await html2canvas(previewRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        height: previewRef.current.scrollHeight,
        windowHeight: previewRef.current.scrollHeight
      })

      setExportProgress(60)

      // Create PDF
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF()
      
      const imgWidth = 210 // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight)
      
      setExportProgress(90)

      // Download
      pdf.save(`${baseName}.pdf`)
      setExportProgress(100)

      setTimeout(() => {
        setIsExporting(false)
        setExportProgress(0)
      }, 1000)

    } catch (error) {
      console.error('PDF export error:', error)
      setExportError(error instanceof Error ? error.message : 'Failed to export PDF')
      setIsExporting(false)
      setExportProgress(0)
    }
  }

  const exportToHTML = async () => {
    setIsExporting(true)
    setExportProgress(0)
    setExportError(null)

    try {
      setExportProgress(20)

      // Process mermaid diagrams to base64 images
      const mermaidBlocks: { placeholder: string; code: string }[] = []
      let processedContent = content

      const mermaidRegex = /```mermaid\n([\s\S]*?)\n```/g
      let match
      let index = 0

      while ((match = mermaidRegex.exec(content)) !== null) {
        const placeholder = `__MERMAID_${index++}__`
        mermaidBlocks.push({ placeholder, code: match[1].trim() })
        processedContent = processedContent.replace(match[0], placeholder)
      }

      setExportProgress(40)

      // Convert diagrams to images
      for (let i = 0; i < mermaidBlocks.length; i++) {
        const block = mermaidBlocks[i]
        try {
          // Find the rendered diagram in the DOM by looking for mermaid SVGs
          const diagramElements = document.querySelectorAll('[id*="mermaid-diagram-"]')
          const diagramElement = diagramElements[i]?.querySelector('svg')
          
          if (diagramElement) {
            const canvas = await html2canvas(diagramElement as HTMLElement, {
              backgroundColor: '#ffffff',
              scale: 2
            })
            const base64 = canvas.toDataURL('image/png')
            processedContent = processedContent.replace(
              block.placeholder,
              `<img src="${base64}" alt="Mermaid Diagram" style="max-width: 100%; height: auto; display: block; margin: 1rem auto;" />`
            )
          } else {
            // Fallback to code block if diagram not found
            processedContent = processedContent.replace(
              block.placeholder,
              `<pre><code class="language-mermaid">${block.code}</code></pre>`
            )
          }
        } catch (error) {
          console.warn('Failed to convert diagram to image:', error)
          processedContent = processedContent.replace(
            block.placeholder,
            `<pre><code class="language-mermaid">${block.code}</code></pre>`
          )
        }
      }

      setExportProgress(70)

      // Convert markdown to HTML
      const htmlContent = marked(processedContent)

      setExportProgress(85)

      // Create complete HTML document
      const completeHTML = `
<!DOCTYPE html>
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
    </style>
</head>
<body>
    ${htmlContent}
</body>
</html>`

      setExportProgress(95)

      // Download HTML file
      const blob = new Blob([completeHTML], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}.html`
      a.click()
      URL.revokeObjectURL(url)

      setExportProgress(100)

      setTimeout(() => {
        setIsExporting(false)
        setExportProgress(0)
      }, 1000)

    } catch (error) {
      console.error('HTML export error:', error)
      setExportError(error instanceof Error ? error.message : 'Failed to export HTML')
      setIsExporting(false)
      setExportProgress(0)
    }
  }

  const exportMarkdown = () => {
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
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
        </div>
      </div>
    </Card>
  )
}