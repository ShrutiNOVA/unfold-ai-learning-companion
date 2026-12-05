import { target } from './concept.ts'
import { solution } from './reference.ts'

type Fact =
  | { kind: 'low' | 'high'; value: number; update: boolean }
  | { kind: 'mid' | 'index' | 'count'; value: number }
  | { kind: 'range'; low: number; high: number }
  | { kind: 'probe'; index: number; value: number }
  | { kind: 'formula'; low: number; high: number; value: number }
  | { kind: 'element'; index?: number; value: number }
  | { kind: 'compare'; left: string; sign: string; right: string }
  | { kind: 'direction'; side: string }
  | { kind: 'stop' }

const words = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const tens = ['twenty', 'thirty', 'forty', 'fifty']
const connector = String.raw`(?:\s*(?:=|:|→)\s*|\s+(?:is|becomes|become|moves? to|shifts? to|goes to|to|at)\s+|\s+)`
const fillers = new Set(
  'a an the i we our my start starting begin beginning initially initial first last inclusive bounds bound range interval search sorted binary algorithm step iteration pass next then now subsequently finally at in and from to with of on as so thus therefore hence because since after before by set move update raise lower change becomes keep checking checked inspect inspected inspecting probe probes checks comparisons iterations middle elements element values value result output returns return find target this is it has was into for over its leaving leaves through each position slot array indices which giving get gives yields'.split(' '),
)

function normalize(answer: string) {
  return answer.toLowerCase()
    .replace(/[−–]/g, '-').replace(/\*\*|`/g, '')
    .replace(/\b(twenty|thirty|forty|fifty)(?:[- ](one|two|three|four|five|six|seven|eight|nine))?\b/g, (_, ten: string, unit?: string) =>
      String(10 * (tens.indexOf(ten) + 2) + (unit ? words.indexOf(unit) : 0)))
    .replace(new RegExp(`\\b(${words.join('|')})\\b`, 'g'), matching => String(words.indexOf(matching)))
}

function expandTable(text: string) {
  const header = /^\s*\|\s*(?:iteration\s*\|\s*)?low\s*\|\s*high\s*\|\s*mid\s*\|\s*(?:array\s*\[mid\]|value)\s*\|\s*(?:decision\s*\|\s*)?$/i
  if (!text.includes('|')) return text
  const lines = text.split('\n')
  const start = lines.findIndex(line => header.test(line))
  if (start < 0 || !/^\s*\|[\s|:-]+\|\s*$/.test(lines[start + 1] ?? '')) return text
  const hasDecision = /decision/.test(lines[start])
  const hasIteration = /iteration/.test(lines[start])
  const hasColumns = 4 + Number(hasDecision) + Number(hasIteration)
  const rows: string[] = []
  for (let index = 0; index < solution.rows.length; index++) {
    const cells = lines[start + 2 + index]?.trim().split('|').slice(1, -1).map(cell => cell.trim())
    if (cells?.length !== hasColumns) return text
    if (hasIteration && cells.shift() !== String(index + 1)) return text
    const [low, high, mid, value, decision] = cells
    rows.push(`low ${low} high ${high} mid ${mid} array[${mid}] = ${value}. ${decision ?? ''}`)
  }
  return [...lines.slice(0, start), ...rows, ...lines.slice(start + 2 + rows.length)].join('\n')
}

function readFacts(answer: string): Fact[] | undefined {
  let remaining = expandTable(normalize(answer))
  const facts: { at: number; fact: Fact }[] = []
  const take = (pattern: RegExp, convert: (match: RegExpExecArray) => Fact | undefined) => {
    for (const match of remaining.matchAll(pattern)) {
      const fact = convert(match)
      if (fact) facts.push({ at: match.index, fact })
      remaining = remaining.slice(0, match.index) + ' '.repeat(match[0].length) + remaining.slice(match.index + match[0].length)
    }
  }

  take(/\bmid(?:point)?\s*(?:=|:)\s*(?:floor\(\s*\(\s*(\d+)\s*\+\s*(\d+)\s*\)\s*\/\s*2\s*\)|⌊\s*\(\s*(\d+)\s*\+\s*(\d+)\s*\)\s*\/\s*2\s*⌋)\s*=\s*(\d+)\b/g,
    ([, a, b, c, d, value]) => ({ kind: 'formula', low: Number(a ?? c), high: Number(b ?? d), value: Number(value) }))
  take(/\b(?:array|arr|a)\s*\[\s*(\d+)\s*\]\s*(?:=|:|is|holds|contains)\s*(\d+)\b/g,
    ([, index, value]) => ({ kind: 'element', index: Number(index), value: Number(value) }))
  take(new RegExp(String.raw`\b(?:final (?:index|position)|(?:found|match|target|answer|result)\s*(?:is\s+|at\s+|=\s*|:\s*)*(?:index|position)|(?:at|return) (?:index|position))${connector}(\d+)\b`, 'g'),
    ([, value]) => ({ kind: 'index', value: Number(value) }))
  take(/(?:\b(?:interval|range|bounds)\s*[:=]?\s*\[\s*(\d+)\s*,\s*(\d+)\s*\]|\b(?:slots|indices|positions)\s+(\d+)\s+(?:through|to|-)\s+(\d+)\b)/g,
    ([, a, b, c, d]) => ({ kind: 'range', low: Number(a ?? c), high: Number(b ?? d) }))
  take(/\b(?:slot|position|index)\s+(\d+)\s+(?:holds|contains|has|with|gives)\s+(\d+)\b/g,
    ([, index, value]) => ({ kind: 'probe', index: Number(index), value: Number(value) }))
  take(/\b(?:leaves|leaving)\s+only\s+(?:slot|index|position)\s+(\d+)\b/g,
    ([, value]) => ({ kind: 'range', low: Number(value), high: Number(value) }))
  take(/\bwhich is too (low|high)\b/g,
    ([, size]) => ({ kind: 'compare', left: 'middle value', sign: size === 'low' ? '<' : '>', right: 'target' }))
  take(/\btarget is (greater|larger|smaller)(?!\s+than)\b/g,
    ([, size]) => ({ kind: 'compare', left: 'target', sign: size === 'smaller' ? '<' : '>', right: 'middle value' }))
  take(/\b(\d+)\s+(?:(?:middle|midpoint|mid)[ -])?(?:element(?:s)?(?:\s+(?:checked|inspected))?|inspection(?:s)?|probe(?:s)?|comparison(?:s)?|check(?:s)?|iteration(?:s)?)\b/g,
    ([, value]) => ({ kind: 'count', value: Number(value) }))
  take(/\b(\d+|target|midpoint value|middle value)\s*(?:is\s+)?(>|<|=|greater than|larger than|bigger than|less than|smaller than|equal to|equals|matches)\s*(?:the\s+)?(\d+|target|midpoint value|middle value)\b/g,
    ([, left, sign, right]) => ({ kind: 'compare', left, sign, right }))
  take(/\b(?:go|went|search|keep|choose|discard|drop)\s+(?:to\s+)?(?:the\s+)?(left|right)(?:\s+half)?\b/g,
    ([full, side]) => ({ kind: 'direction', side: /^(?:discard|drop)/.test(full) ? (side === 'left' ? 'right' : 'left') : side }))
  take(new RegExp(String.raw`\b(?:(set|move|update|raise|lower|change)\s+)?(low|high|mid(?:point)?)(${connector})(\d+)\b`, 'g'),
    ([, verb, kind, join, value]) => kind === 'low' || kind === 'high'
      ? { kind, value: Number(value), update: Boolean(verb) || /becomes?|moves?|shifts?|goes|→/.test(join) }
      : { kind: 'mid', value: Number(value) })
  take(new RegExp(String.raw`\b(?:holds|holding|contains|containing|value|reads?|read)${connector}?(\d+)\b`, 'g'),
    ([, value]) => ({ kind: 'element', value: Number(value) }))
  take(/\b(?:found|match(?:es)?|equals|hit|stop(?:s|ped)?)\b/g, () => ({ kind: 'stop' }))
  take(/\b(?:iteration|step|pass)\s+([1-3])\s*:/g, () => undefined)

  // Unsupported prose is deliberately left unverified, including negations,
  // extra numbers, and mathematical claims the parser has not checked.
  const wordsLeft = remaining.replace(/^\s*[-•]\s+/gm, '').replace(/[\s.,;:()!\[\]]+/g, ' ').trim()
  if (wordsLeft && !wordsLeft.split(' ').every(word => fillers.has(word))) return
  return facts.sort((a, b) => a.at - b.at).map(({ fact }) => fact)
}

export function verifiesCompleteTrace(answer: string): boolean {
  const facts = readFacts(answer)
  if (!facts) return false
  let low: number | undefined
  let high: number | undefined
  let step = -1
  let inspected = false
  let found = false
  let count = false

  for (const fact of facts) {
    const current = solution.rows[step]
    const upcoming = solution.rows[step + 1]
    switch (fact.kind) {
      case 'low':
      case 'high': {
        if (found) return false
        const previous = fact.kind === 'low' ? low : high
        if ((fact.value !== previous || fact.update) && (!upcoming || (step >= 0 && !inspected) || fact.value !== upcoming[fact.kind] ||
          (fact.update && current?.[fact.kind] === fact.value))) return false
        if (fact.kind === 'low') low = fact.value
        else high = fact.value
        break
      }
      case 'range':
        if (found || !upcoming || (step >= 0 && !inspected) || fact.low !== upcoming.low || fact.high !== upcoming.high) return false
        low = fact.low
        high = fact.high
        break
      case 'mid':
      case 'formula':
      case 'probe':
        if (!upcoming || (step >= 0 && !inspected) || low !== upcoming.low || high !== upcoming.high ||
          (fact.kind === 'probe' ? fact.index : fact.value) !== upcoming.mid) return false
        if (fact.kind === 'formula' && (fact.low !== low || fact.high !== high || Math.floor((fact.low + fact.high) / 2) !== fact.value)) return false
        step++
        if (fact.kind === 'probe' && fact.value !== upcoming.value) return false
        inspected = fact.kind === 'probe'
        break
      case 'element':
        if (!current || fact.value !== current.value || (fact.index !== undefined && fact.index !== current.mid) || found) return false
        inspected = true
        break
      case 'compare': {
        if (!current || !inspected) return false
        const operand = (text: string) => text === 'target' ? target : text.endsWith(' value') ? current.value : Number(text)
        const left = operand(fact.left)
        const right = operand(fact.right)
        if (!((left === target && right === current.value) || (right === target && left === current.value))) return false
        const relation = left === right ? '=' : left > right ? '>' : '<'
        const expected = /^(?:>|greater|larger|bigger)/.test(fact.sign) ? '>' : /^(?:<|less|smaller)/.test(fact.sign) ? '<' : '='
        if (relation !== expected) return false
        break
      }
      case 'direction':
        if (!current || !inspected || target === current.value || fact.side !== (target > current.value ? 'right' : 'left')) return false
        break
      case 'stop':
        if (step !== solution.rows.length - 1 || !inspected) return false
        break
      case 'index':
        if (step !== solution.rows.length - 1 || !inspected || fact.value !== solution.index) return false
        found = true
        break
      case 'count':
        if (step !== solution.rows.length - 1 || !inspected || fact.value !== solution.inspected) return false
        count = true
        break
    }
  }
  return found && count
}
