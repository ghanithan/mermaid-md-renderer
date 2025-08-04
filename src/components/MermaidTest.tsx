import { MermaidDiagram } from "./MermaidDiagram"

export function MermaidTest() {
  const testCode = `graph TD
    A[Start] --> B{Is it working?}
    B -->|Yes| C[Great!]
    B -->|No| D[Debug]
    D --> E[Fix Issue]
    E --> B
    C --> F[End]`

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Mermaid Test</h2>
      <MermaidDiagram code={testCode} id="test-diagram" />
    </div>
  )
}