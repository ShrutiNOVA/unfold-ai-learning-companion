export type Action = { kind: 'attempt'; answer: string } | { kind: 'solution' }
export type Label = 'Demonstrated Understanding' | 'Developing' | 'Getting Started'
export interface Summary { label: Label; evidence: string; next: string }
export interface Turn {
  turns: number
  hints: number
  clarified: boolean
  ended: boolean
  kind: 'redirect' | 'clarification' | 'hint' | 'summary'
  message: string
  fallback: boolean
  solution?: {
    rows: { low: number; high: number; mid: number; value: number; decision: string }[]
    index: number
    inspected: number
    explanation: string
  }
  summary?: Summary
}
