import React, { useState, useRef } from "react"
import { FileDropZone } from "@/components/FileDropZone"
import { DocumentPreview } from "@/components/DocumentPreview"
import { ExportControls } from "@/components/ExportControls"
import { MermaidTest } from "@/components/MermaidTest"
import { Button } from "@/components/ui/button"
import { X, FileText, Download } from "@phosphor-icons/react"
import { toast, Toaster } from "sonner"
import { useKV } from '@github/spark/hooks'

function App() {
  const [file, setFile] = useState<File | null>(null)
  const [content, setContent] = useState<string>("")
  const [isDragOver, setIsDragOver] = useState(false)
  const previewRef = useRef<HTMLDivElement>(null)
  const [sampleDocs, setSampleDocs] = useKV("sample-documents", [])

  // Initialize sample documents if none exist
  React.useEffect(() => {
    if (sampleDocs.length === 0) {
      const samples = [
        {
          id: "sample-1",
          title: "Flowchart Example",
          content: `# Flowchart Example

This document demonstrates a simple flowchart using Mermaid.

## Process Flow

\`\`\`mermaid
graph TD
    A[Start] --> B{Is it working?}
    B -->|Yes| C[Great!]
    B -->|No| D[Debug]
    D --> E[Fix Issue]
    E --> B
    C --> F[End]
\`\`\`

The diagram above shows a typical debugging process.

## Additional Notes

This is how you can include Mermaid diagrams in your Notion documents.`
        },
        {
          id: "sample-2", 
          title: "Sequence Diagram",
          content: `# Sequence Diagram Example

Here's an example of a sequence diagram:

\`\`\`mermaid
sequenceDiagram
    participant U as User
    participant A as Application
    participant D as Database
    
    U->>A: Login Request
    A->>D: Validate User
    D-->>A: User Valid
    A-->>U: Login Success
    
    U->>A: Get Data
    A->>D: Query Data
    D-->>A: Return Data
    A-->>U: Display Data
\`\`\`

This shows a typical login and data retrieval flow.`
        },
        {
          id: "sample-3",
          title: "Complex Example",
          content: `# Complex Document Example

This document shows multiple Mermaid diagrams and formatting.

## System Architecture

\`\`\`mermaid
graph TB
    subgraph "Frontend"
        A[React App]
        B[State Management]
    end
    
    subgraph "Backend"
        C[API Gateway]
        D[Microservices]
        E[Database]
    end
    
    A --> C
    B --> A
    C --> D
    D --> E
\`\`\`

## User Journey

\`\`\`mermaid
journey
    title User Experience Journey
    section Discovery
      Visit website: 5: User
      Browse features: 4: User
      Read documentation: 3: User
    section Trial
      Sign up: 4: User
      Complete onboarding: 3: User
      Use core features: 5: User
    section Adoption
      Integrate workflow: 5: User
      Share with team: 4: User
      Provide feedback: 3: User
\`\`\`

This demonstrates various diagram types working together.`
        }
      ]
      setSampleDocs(samples)
    }
  }, [sampleDocs, setSampleDocs])

  const handleFileSelect = async (selectedFile: File) => {
    try {
      const text = await selectedFile.text()
      setFile(selectedFile)
      setContent(text)
      toast.success(`Loaded ${selectedFile.name}`)
    } catch (error) {
      console.error('Error reading file:', error)
      toast.error('Failed to read file')
    }
  }

  const handleClearFile = () => {
    setFile(null)
    setContent("")
    toast.success("Document cleared")
  }

  const handleLoadSample = (sampleDoc: any) => {
    // Create a mock file object
    const mockFile = new File([sampleDoc.content], sampleDoc.title, { type: 'text/markdown' })
    setFile(mockFile)
    setContent(sampleDoc.content)
    toast.success(`Loaded sample: ${sampleDoc.title}`)
  }

  if (!file || !content) {
    return (
      <div className="min-h-screen bg-background">
        <Toaster />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center mb-12">
              <div className="flex items-center justify-center gap-3 mb-4">
                <FileText size={32} className="text-primary" />
                <h1 className="text-3xl font-bold text-foreground">
                  Notion Document Renderer
                </h1>
              </div>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Transform your Notion Markdown files with Mermaid diagrams into beautiful, 
                export-ready documents for PDF and Google Docs integration.
              </p>
            </div>

            {/* Upload Area */}
            <div className="max-w-2xl mx-auto">
              <FileDropZone
                onFileSelect={handleFileSelect}
                isDragOver={isDragOver}
                onDragOver={() => setIsDragOver(true)}
                onDragLeave={() => setIsDragOver(false)}
              />
            </div>

            {/* Sample Documents */}
            {sampleDocs && sampleDocs.length > 0 && (
              <div className="max-w-2xl mx-auto mt-8">
                <div className="text-center mb-4">
                  <p className="text-sm text-muted-foreground">
                    Or try a sample document
                  </p>
                </div>
                <div className="grid gap-3">
                  {sampleDocs.map((doc: any, index: number) => (
                    <Button
                      key={doc.id}
                      onClick={() => handleLoadSample(doc)}
                      variant="outline"
                      className="justify-start gap-2 h-auto p-4"
                    >
                      <Download size={16} />
                      <div className="text-left">
                        <div className="font-medium">{doc.title}</div>
                        <div className="text-xs text-muted-foreground">
                          Sample document with Mermaid diagrams
                        </div>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Features */}
            <div className="grid md:grid-cols-3 gap-6 mt-16 max-w-4xl mx-auto">
              <div className="text-center p-6">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <FileText size={24} className="text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Markdown Support</h3>
                <p className="text-sm text-muted-foreground">
                  Full Notion Markdown compatibility with headers, lists, tables, and formatting
                </p>
              </div>
              
              <div className="text-center p-6">
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <div className="w-6 h-6 border-2 border-accent rounded-sm flex items-center justify-center">
                    <div className="w-2 h-2 bg-accent rounded-full"></div>
                  </div>
                </div>
                <h3 className="font-semibold mb-2">Mermaid Diagrams</h3>
                <p className="text-sm text-muted-foreground">
                  Renders flowcharts, sequence diagrams, and more with embedded image export
                </p>
              </div>
              
              <div className="text-center p-6">
                <div className="w-12 h-12 bg-secondary/50 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <div className="grid grid-cols-2 gap-1">
                    <div className="w-2 h-2 bg-foreground/60 rounded-sm"></div>
                    <div className="w-2 h-2 bg-foreground/60 rounded-sm"></div>
                    <div className="w-2 h-2 bg-foreground/60 rounded-sm"></div>
                    <div className="w-2 h-2 bg-foreground/60 rounded-sm"></div>
                  </div>
                </div>
                <h3 className="font-semibold mb-2">Multi-format Export</h3>
                <p className="text-sm text-muted-foreground">
                  Export to PDF or HTML with embedded images for seamless Google Docs import
                </p>
              </div>
            </div>

            {/* Test Area - Temporary for debugging */}
            <div className="mt-16 max-w-4xl mx-auto">
              <MermaidTest />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster />
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <FileText size={24} className="text-primary" />
            <h1 className="text-xl font-semibold text-foreground">
              Notion Document Renderer
            </h1>
          </div>
          <Button
            onClick={handleClearFile}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <X size={16} />
            Clear
          </Button>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Preview */}
          <div className="lg:col-span-2">
            <div ref={previewRef}>
              <DocumentPreview content={content} fileName={file.name} />
            </div>
          </div>

          {/* Export Controls */}
          <div className="lg:col-span-1">
            <ExportControls
              content={content}
              fileName={file.name}
              previewRef={previewRef}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default App