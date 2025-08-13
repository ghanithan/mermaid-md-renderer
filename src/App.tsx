import React, { useState, useRef } from "react"
import { FileDropZone } from "@/components/FileDropZone"
import { DocumentPreview } from "@/components/DocumentPreview"
import { ExportControls } from "@/components/ExportControls"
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

  // Initialize sample documents if none exist or force refresh for new image sample
  React.useEffect(() => {
    const samples = [
      {
        id: "sample-1",
        title: "Flowchart Example",
        content: "# Flowchart Example\n\nThis document demonstrates a simple flowchart using Mermaid.\n\n## Process Flow\n\n```mermaid\ngraph TD\n    A[Start] --> B{Is it working?}\n    B -->|Yes| C[Great!]\n    B -->|No| D[Debug]\n    D --> E[Fix Issue]\n    E --> B\n    C --> F[End]\n```\n\nThe diagram above shows a typical debugging process.\n\n## Additional Notes\n\nThis is how you can include Mermaid diagrams in your Notion documents."
      },
      {
        id: "sample-2", 
        title: "Sequence Diagram",
        content: "# Sequence Diagram Example\n\nHere's an example of a sequence diagram:\n\n```mermaid\nsequenceDiagram\n    participant U as User\n    participant A as Application\n    participant D as Database\n    \n    U->>A: Login Request\n    A->>D: Validate User\n    D-->>A: User Valid\n    A-->>U: Login Success\n    \n    U->>A: Get Data\n    A->>D: Query Data\n    D-->>A: Return Data\n    A-->>U: Display Data\n```\n\nThis shows a typical login and data retrieval flow."
      },
      {
        id: "sample-3",
        title: "Complex Example",
        content: "# Complex Document Example\n\nThis document shows multiple Mermaid diagrams and formatting.\n\n## System Architecture\n\n```mermaid\ngraph TB\n    subgraph \"Frontend\"\n        A[React App]\n        B[State Management]\n    end\n    \n    subgraph \"Backend\"\n        C[API Gateway]\n        D[Microservices]\n        E[Database]\n    end\n    \n    A --> C\n    B --> A\n    C --> D\n    D --> E\n```\n\n## User Journey\n\n```mermaid\njourney\n    title User Experience Journey\n    section Discovery\n      Visit website: 5: User\n      Browse features: 4: User\n      Read documentation: 3: User\n    section Trial\n      Sign up: 4: User\n      Complete onboarding: 3: User\n      Use core features: 5: User\n    section Adoption\n      Integrate workflow: 5: User\n      Share with team: 4: User\n      Provide feedback: 3: User\n```\n\nThis demonstrates various diagram types working together."
      },
      {
        id: "sample-4",
        title: "Mixed Content Example",
        content: "# Mixed Content Document\n\nThis document demonstrates both images and Mermaid diagrams working together.\n\n## Sample Images\n\nHere's an example of an image that should load:\n\n![Sample Image](https://picsum.photos/400/200?random=1)\n\nAnd here's a flowchart below the image:\n\n```mermaid\ngraph LR\n    A[Image] --> B[Processing]\n    B --> C[Display]\n    C --> D[Success!]\n```\n\n## Multiple Images\n\n![Another Image](https://picsum.photos/300/150?random=2)\n\n![Third Image](https://picsum.photos/350/180?random=3)\n\n## Error Handling\n\nThis image should fail to load (demonstrating error state):\n\n![Broken Image](https://invalid-url-that-should-fail.com/image.jpg)\n\n## Final Diagram\n\n```mermaid\nsequenceDiagram\n    participant U as User\n    participant S as System\n    \n    U->>S: Upload Document\n    S->>S: Process Images\n    S->>S: Render Mermaid\n    S-->>U: Display Result\n```"
      }
    ]
    setSampleDocs(samples)
  }, [setSampleDocs])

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
    console.log('App: Loading sample document', { 
      title: sampleDoc.title, 
      contentLength: sampleDoc.content.length,
      contentSample: sampleDoc.content.substring(0, 200).replace(/\n/g, '\\n')
    })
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
                  Mermaid MD Renderer
                </h1>
              </div>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Transform your Markdown files with Mermaid diagrams into beautiful, 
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
                  Full Markdown compatibility with headers, lists, tables, and formatting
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
              Mermaid MD Renderer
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