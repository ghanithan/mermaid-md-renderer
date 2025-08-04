# Notion Document Renderer with Mermaid Support

A comprehensive document renderer that transforms Notion-exported Markdown files containing Mermaid diagrams into beautifully formatted documents with embedded visual diagrams, exportable as PDF or HTML for seamless Google Docs integration.

**Experience Qualities**: 
1. **Professional** - Clean, document-ready output that maintains corporate presentation standards
2. **Efficient** - Fast processing with real-time preview and instant export capabilities  
3. **Reliable** - Robust handling of complex Mermaid syntax with clear error feedback

**Complexity Level**: Light Application (multiple features with basic state)
- Handles file upload, markdown parsing, diagram rendering, and export functionality while maintaining simplicity

## Essential Features

### Document Upload & Processing
- **Functionality**: Accept .md files via drag-drop or file picker
- **Purpose**: Primary entry point for user content
- **Trigger**: User drops file or clicks upload button
- **Progression**: File selection → validation → parsing → preview display
- **Success criteria**: Markdown content displays with rendered Mermaid diagrams

### Real-time Markdown Preview
- **Functionality**: Live preview of markdown with rendered Mermaid diagrams
- **Purpose**: Immediate visual feedback before export
- **Trigger**: File upload or text editing
- **Progression**: Content input → markdown parsing → Mermaid rendering → styled preview
- **Success criteria**: All content renders correctly including complex diagrams

### Mermaid Diagram Rendering
- **Functionality**: Convert Mermaid code blocks into SVG/PNG diagrams
- **Purpose**: Transform text-based diagrams into visual elements
- **Trigger**: Detection of ```mermaid code blocks
- **Progression**: Code block detection → Mermaid parsing → SVG generation → embedding
- **Success criteria**: All diagram types render without errors

### PDF Export with Embedded Images
- **Functionality**: Generate PDF with diagrams as embedded images
- **Purpose**: Create document ready for professional sharing
- **Trigger**: User clicks PDF export button
- **Progression**: Preview → image embedding → PDF generation → download
- **Success criteria**: PDF maintains formatting with high-quality diagrams

### HTML Export for Google Docs
- **Functionality**: Generate HTML with base64-encoded images
- **Purpose**: Enable direct import into Google Docs
- **Trigger**: User clicks HTML export button
- **Progression**: Preview → image encoding → HTML generation → download
- **Success criteria**: HTML imports cleanly into Google Docs with preserved formatting

## Edge Case Handling
- **Invalid Mermaid Syntax**: Display error message with syntax highlighting
- **Large File Handling**: Progress indicators for files over 1MB
- **Unsupported Diagram Types**: Graceful fallback with code block display
- **Export Failures**: Clear error messages with retry options
- **Browser Compatibility**: Feature detection with polyfills

## Design Direction
The design should feel professional and document-focused, emphasizing clarity and efficiency over decoration - a clean, editor-like interface that inspires confidence in enterprise document workflows.

## Color Selection
Complementary (opposite colors) - Using a professional blue-orange palette to create clear visual hierarchy between content areas and action elements while maintaining document authenticity.

- **Primary Color**: Deep Professional Blue (oklch(0.45 0.15 250)) - Communicates trust and document authority
- **Secondary Colors**: Soft Gray (oklch(0.95 0.02 250)) for backgrounds, Medium Gray (oklch(0.7 0.05 250)) for borders
- **Accent Color**: Warm Orange (oklch(0.65 0.18 50)) - Attention-grabbing highlight for export actions and success states
- **Foreground/Background Pairings**: 
  - Background (White #FFFFFF): Dark Gray text (oklch(0.2 0.02 250)) - Ratio 12.6:1 ✓
  - Card (Light Gray oklch(0.98 0.01 250)): Dark Gray text (oklch(0.2 0.02 250)) - Ratio 11.8:1 ✓
  - Primary (Deep Blue oklch(0.45 0.15 250)): White text (oklch(1 0 0)) - Ratio 7.2:1 ✓
  - Accent (Warm Orange oklch(0.65 0.18 50)): White text (oklch(1 0 0)) - Ratio 4.8:1 ✓

## Font Selection
Clean, readable typefaces that mirror professional document standards - Inter for UI elements and system fonts for document content to ensure consistency across platforms.

- **Typographic Hierarchy**:
  - H1 (App Title): Inter Bold/32px/tight letter spacing
  - H2 (Section Headers): Inter SemiBold/24px/normal spacing  
  - H3 (Subsections): Inter Medium/20px/normal spacing
  - Body Text: Inter Regular/16px/relaxed line height (1.6)
  - Code/Mermaid: JetBrains Mono/14px/monospace consistency
  - UI Labels: Inter Medium/14px/normal spacing

## Animations
Subtle functionality-focused animations that provide feedback without distraction - smooth transitions for state changes and gentle loading indicators that communicate progress without breaking concentration.

- **Purposeful Meaning**: Motion reinforces document workflow progression and provides reassuring feedback during processing
- **Hierarchy of Movement**: File upload gets prominent animation, export actions get confirmation feedback, preview updates are instant

## Component Selection
- **Components**: Card for document preview, Button for actions, Progress for exports, Alert for errors, Tabs for export options, Separator for content sections
- **Customizations**: Custom file drop zone, Mermaid renderer component, export progress overlay
- **States**: Upload (idle/hover/dragover), Preview (loading/ready/error), Export buttons (ready/processing/complete)
- **Icon Selection**: Upload, Download, FileText, Image, AlertCircle for clear action communication
- **Spacing**: Consistent 4-unit (16px) padding, 6-unit (24px) section gaps using Tailwind scale
- **Mobile**: Single column layout, collapsible preview, touch-friendly export buttons with progressive enhancement for desktop features