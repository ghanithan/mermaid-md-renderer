import React, { useState, useEffect } from "react"
import { marked } from "marked"
import { MermaidDiagram } from "./MermaidDiagram"
import { Card } from "@/components/ui/card"

interface DocumentPreviewProps {
  content: string
  fileName: string
}

// Function to convert image URL to base64
async function urlToBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    
    const blob = await response.blob()
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch (error) {
    console.warn('Failed to convert image to base64:', url, error)
    return url // Fall back to original URL
  }
}

export function DocumentPreview({ content, fileName }: DocumentPreviewProps) {
  const [renderedContent, setRenderedContent] = useState<React.ReactNode[]>([])
  const [processedContent, setProcessedContent] = useState<string>("")
  const [isProcessing, setIsProcessing] = useState(false)
  
  // Process images and convert to base64
  useEffect(() => {
    const processImages = async () => {
      setIsProcessing(true)
      let processed = content
      
      try {
        const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g
        const imagePromises: Promise<{ original: string; replacement: string }>[] = []
        
        let match
        while ((match = imageRegex.exec(content)) !== null) {
          const [fullMatch, altText, imageUrl] = match
          
          // Skip if already base64
          if (imageUrl.startsWith('data:')) {
            continue
          }
          
          // Create promise to convert image
          const promise = urlToBase64(imageUrl).then(base64 => ({
            original: fullMatch,
            replacement: `![${altText}](${base64})`
          }))
          
          imagePromises.push(promise)
        }
        
        // Wait for all images to process
        const imageReplacements = await Promise.all(imagePromises)
        
        // Apply replacements
        for (const { original, replacement } of imageReplacements) {
          processed = processed.replace(original, replacement)
        }
        
        console.log('DocumentPreview: Processed images', {
          originalLength: content.length,
          processedLength: processed.length,
          imageCount: imageReplacements.length
        })
        
      } catch (error) {
        console.error('Error processing images:', error)
      }
      
      setProcessedContent(processed)
      setIsProcessing(false)
    }
    
    processImages()
  }, [content])
  
  useEffect(() => {
    if (!processedContent || isProcessing) return
    
    const processContent = () => {
      // Extract mermaid blocks and replace with placeholders
      const mermaidBlocks: { id: string; code: string }[] = []
      let workingContent = processedContent
      
      // Reset rendered content
      setRenderedContent([])

      // More flexible regex pattern - handles various cases
      const mermaidRegex = /```mermaid\s*\n([\s\S]*?)\n```/gi
      let match
      let index = 0
      
      console.log('DocumentPreview: Processing content', { 
        contentLength: processedContent.length, 
        contentSample: processedContent.substring(0, 300).replace(/\n/g, '\\n')
      })
      
      while ((match = mermaidRegex.exec(processedContent)) !== null) {
        const id = `diagram-${Date.now()}-${index++}`
        const code = match[1].trim()
        
        console.log('DocumentPreview: Found mermaid block', { 
          id, 
          codeLength: code.length, 
          codeSample: code.substring(0, 50).replace(/\n/g, '\\n'),
          fullMatch: match[0].substring(0, 100).replace(/\n/g, '\\n')
        })
        
        if (code) {
          mermaidBlocks.push({ id, code })
          // Replace with a placeholder that we'll process later
          workingContent = workingContent.replace(match[0], `MERMAID_PLACEHOLDER_${id}`)
        }
      }
      
      console.log('DocumentPreview: Found mermaid blocks', { 
        count: mermaidBlocks.length, 
        processedContentSample: workingContent.substring(0, 300).replace(/\n/g, '\\n')
      })

      // Configure marked for better rendering
      marked.setOptions({
        breaks: true,
        gfm: true,
        renderer: new marked.Renderer()
      })

      // Custom image renderer with proper error handling and styling
      const renderer = new marked.Renderer()
      renderer.image = function(href: string, title: string | null, text: string) {
        const titleAttr = title ? ` title="${title}"` : ''
        const altAttr = text ? ` alt="${text}"` : ''
        return `<img src="${href}"${altAttr}${titleAttr} class="rendered-image" loading="lazy" onerror="this.classList.add('image-error')" onload="this.classList.add('image-loaded')" />`
      }

      marked.setOptions({ renderer })

      // Convert markdown to HTML
      const htmlContent = marked(workingContent)

      // Split content by mermaid placeholders and render accordingly
      const parts = htmlContent.split(/(MERMAID_PLACEHOLDER_[^<>\s]+)/)
      const elements: React.ReactNode[] = []
      
      console.log('DocumentPreview: Rendering content', { 
        htmlContentLength: htmlContent.length,
        partsCount: parts.length,
        htmlSample: htmlContent.substring(0, 200).replace(/\n/g, '\\n')
      })

      for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 0) {
          // Regular HTML content
          if (parts[i].trim()) {
            console.log(`DocumentPreview: Adding HTML part ${i}, length: ${parts[i].length}`)
            elements.push(
              <div
                key={`html-${i}-${Date.now()}`}
                className="prose prose-slate max-w-none"
                dangerouslySetInnerHTML={{ __html: parts[i] }}
              />
            )
          }
        } else {
          // Mermaid diagram placeholder
          const placeholder = parts[i]
          const diagramId = placeholder.replace('MERMAID_PLACEHOLDER_', '')
          const diagram = mermaidBlocks.find(block => block.id === diagramId)
          console.log(`DocumentPreview: Processing placeholder ${i}`, { placeholder, diagramId, found: !!diagram })
          if (diagram) {
            console.log(`DocumentPreview: Adding Mermaid diagram ${diagramId}`)
            elements.push(
              <MermaidDiagram
                key={`mermaid-${diagram.id}`}
                code={diagram.code}
                id={diagram.id}
              />
            )
          }
        }
      }
      
      console.log('DocumentPreview: Final elements count', elements.length)
      setRenderedContent(elements)
    }
    
    processContent()
  }, [processedContent, fileName, isProcessing])

  return (
    <Card className="h-full">
      <div className="border-b bg-muted/30 px-6 py-4">
        <h2 className="text-lg font-semibold text-foreground">Document Preview</h2>
        <p className="text-sm text-muted-foreground">{fileName}</p>
      </div>
      
      <div className="p-6 overflow-auto max-h-[calc(100vh-200px)]">
        {isProcessing && (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-3 text-muted-foreground">
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              <span>Processing images...</span>
            </div>
          </div>
        )}
        
        <style jsx global>{`
          .prose {
            color: hsl(var(--foreground));
          }
          .prose h1, .prose h2, .prose h3, .prose h4, .prose h5, .prose h6 {
            color: hsl(var(--foreground));
            font-weight: 600;
            margin-top: 2rem;
            margin-bottom: 1rem;
            line-height: 1.2;
          }
          .prose h1 {
            font-size: 2rem;
            border-bottom: 1px solid hsl(var(--border));
            padding-bottom: 0.5rem;
          }
          .prose h2 {
            font-size: 1.5rem;
          }
          .prose h3 {
            font-size: 1.25rem;
          }
          .prose p {
            margin-bottom: 1rem;
            line-height: 1.6;
          }
          .prose ul, .prose ol {
            margin: 1rem 0;
            padding-left: 2rem;
          }
          .prose li {
            margin: 0.25rem 0;
          }
          .prose blockquote {
            border-left: 4px solid hsl(var(--primary));
            padding-left: 1rem;
            margin: 1.5rem 0;
            font-style: italic;
            color: hsl(var(--muted-foreground));
          }
          .prose code {
            background: hsl(var(--muted));
            padding: 0.125rem 0.25rem;
            border-radius: 0.25rem;
            font-size: 0.875rem;
          }
          .prose pre {
            background: hsl(var(--muted));
            padding: 1rem;
            border-radius: 0.5rem;
            overflow-x: auto;
            margin: 1rem 0;
          }
          .prose pre code {
            background: none;
            padding: 0;
          }
          .prose table {
            width: 100%;
            border-collapse: collapse;
            margin: 1rem 0;
          }
          .prose th, .prose td {
            border: 1px solid hsl(var(--border));
            padding: 0.5rem;
            text-align: left;
          }
          .prose th {
            background: hsl(var(--muted));
            font-weight: 600;
          }
          .prose a {
            color: hsl(var(--primary));
            text-decoration: underline;
          }
          .prose a:hover {
            color: hsl(var(--primary));
            opacity: 0.8;
          }
          
          /* Image styling and loading states */
          .prose .rendered-image {
            max-width: 100%;
            height: auto;
            border-radius: 0.5rem;
            box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
            margin: 1rem 0;
            display: block;
            transition: opacity 0.3s ease;
          }
          
          .prose .rendered-image:not(.image-loaded):not(.image-error) {
            opacity: 0.7;
            background: linear-gradient(90deg, hsl(var(--muted)) 25%, transparent 50%, hsl(var(--muted)) 75%);
            background-size: 200% 100%;
            animation: loading 1.5s infinite;
          }
          
          .prose .rendered-image.image-loaded {
            opacity: 1;
          }
          
          .prose .rendered-image.image-error {
            opacity: 0.5;
            border: 2px dashed hsl(var(--border));
            background: hsl(var(--muted));
            padding: 2rem;
            text-align: center;
            position: relative;
          }
          
          .prose .rendered-image.image-error::before {
            content: "🖼️ Image failed to load";
            color: hsl(var(--muted-foreground));
            font-size: 0.875rem;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            white-space: nowrap;
          }
          
          @keyframes loading {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
          
          /* High-quality diagram rendering styles */
          .diagram-container svg {
            image-rendering: -webkit-optimize-contrast;
            image-rendering: crisp-edges;
            image-rendering: pixelated;
            shape-rendering: geometricPrecision;
            text-rendering: optimizeLegibility;
          }
          
          .diagram-container svg text {
            font-family: 'Inter', system-ui, sans-serif !important;
            font-weight: 500;
            text-rendering: optimizeLegibility;
          }
          
          .diagram-container svg path,
          .diagram-container svg line,
          .diagram-container svg polyline,
          .diagram-container svg polygon {
            shape-rendering: geometricPrecision;
            vector-effect: non-scaling-stroke;
          }
        `}</style>
        
        {!isProcessing && renderedContent}
      </div>
    </Card>
  )
}