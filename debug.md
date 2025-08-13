# Debug Test Document

This document tests both Mermaid diagrams and image loading.

## Test Mermaid Diagram

```mermaid
graph TD
    A[Test Start] --> B{Is it working?}
    B -->|Yes| C[Success!]
    B -->|No| D[Check Console]
    D --> E[Debug More]
    E --> B
    C --> F[Complete]
```

## Test Image (should load)

![Test Image](https://via.placeholder.com/400x200/3b82f6/ffffff?text=Test+Image)

## Test Image (should fail)

![Broken Image](https://invalid-url-example.com/nonexistent.jpg)

## Another Mermaid Test

```mermaid
sequenceDiagram
    participant U as User
    participant A as App
    participant M as Mermaid
    
    U->>A: Load Document
    A->>M: Parse Diagrams
    M-->>A: Render SVG
    A-->>U: Display Result
```

End of test document.