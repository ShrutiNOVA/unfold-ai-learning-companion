export const solution = {
  rows: [
    { low: 0, high: 8, mid: 4, value: 23, decision: '31 is greater. Set low = 5.' },
    { low: 5, high: 8, mid: 6, value: 38, decision: '31 is smaller. Set high = 5.' },
    { low: 5, high: 5, mid: 5, value: 31, decision: 'Target found.' },
  ],
  index: 5,
  inspected: 3,
  explanation: 'The ascending order lets each comparison discard the side that cannot contain 31. The search stops when the middle element equals the target.',
}
