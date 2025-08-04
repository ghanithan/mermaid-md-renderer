import { Upload, FileText } from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/ui/card"

interface FileDropZoneProps {
  onFileSelect: (file: File) => void
  isDragOver: boolean
  onDragOver: () => void
  onDragLeave: () => void
}

export function FileDropZone({ onFileSelect, isDragOver, onDragOver, onDragLeave }: FileDropZoneProps) {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    onDragLeave()
    
    const files = Array.from(e.dataTransfer.files)
    const mdFile = files.find(file => file.name.endsWith('.md'))
    
    if (mdFile) {
      onFileSelect(mdFile)
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.name.endsWith('.md')) {
      onFileSelect(file)
    }
  }

  return (
    <Card 
      className={cn(
        "border-2 border-dashed transition-all duration-200 cursor-pointer group",
        isDragOver 
          ? "border-primary bg-primary/5 scale-[1.02]" 
          : "border-border hover:border-primary/50 hover:bg-primary/5"
      )}
      onDrop={handleDrop}
      onDragOver={(e) => {
        e.preventDefault()
        onDragOver()
      }}
      onDragLeave={onDragLeave}
      onClick={() => document.getElementById('file-input')?.click()}
    >
      <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
        <div className="relative">
          <Upload 
            size={48} 
            className={cn(
              "transition-all duration-200",
              isDragOver ? "text-primary scale-110" : "text-muted-foreground group-hover:text-primary"
            )} 
          />
          <FileText 
            size={24} 
            className={cn(
              "absolute -bottom-1 -right-1 transition-all duration-200",
              isDragOver ? "text-primary" : "text-muted-foreground group-hover:text-primary"
            )} 
          />
        </div>
        
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-foreground">
            Drop your Notion .md file here
          </h3>
          <p className="text-muted-foreground max-w-sm">
            Or click to browse and select a Markdown file with Mermaid diagrams
          </p>
        </div>
        
        <div className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-md">
          Supports .md files with ```mermaid code blocks
        </div>
      </div>
      
      <input
        id="file-input"
        type="file"
        accept=".md"
        onChange={handleFileInput}
        className="hidden"
      />
    </Card>
  )
}