import { Button } from "@/components/ui/button"
import { toast } from "sonner"

export function ExportTest() {
  const testHTMLDownload = () => {
    try {
      const htmlContent = `<!DOCTYPE html>
<html>
<head>
    <title>Test Export</title>
</head>
<body>
    <h1>Test HTML Export</h1>
    <p>This is a test of the HTML export functionality.</p>
</body>
</html>`
      
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'test-export.html'
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Test HTML export successful!')
    } catch (error) {
      console.error('Test export error:', error)
      toast.error('Test export failed')
    }
  }

  return (
    <div className="p-4">
      <Button onClick={testHTMLDownload}>
        Test HTML Download
      </Button>
    </div>
  )
}