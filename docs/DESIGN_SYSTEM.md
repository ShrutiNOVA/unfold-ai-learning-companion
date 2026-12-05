# Unfold 2.0 design system

## Workspace

The main view pairs a fixed exercise rail with a tutor timeline. The rail contains the exercise prompt, a neutral array with zero-based indices, and a collapsible report checklist. All array cells share the same treatment before reveal authorization. Desktop uses a bounded conversation with the composer below it. At narrow widths the layout becomes a naturally scrolling page and only the array and target pin to the top.

The first message frames the task without showing an algorithm step. Its hint shortcut drafts a question and keeps it editable until submission. The composer groups drafting, solution request and send, and displays the platform's keyboard shortcut. The drawer keeps the supplied Concept Card in a predictable location and restores the trigger focus on close. Replay controls and a collapsible complete trace appear after the server authorizes a solution. The assessment groups the label, observed evidence and next action above reset.

## Visual language

Graphite canvas (#101211), panel (#161917), raised surfaces (#1c201d), and soft sage (#b9d9bf) establish a dark, readable hierarchy. Amber identifies fallback, and warm red identifies recoverable errors. System sans-serif is used for the interface, while monospaced numerals keep slots and indices aligned. A subtle grid distinguishes the practice array as a data surface. Default composer boundary contrast is 3.52:1 against the field. Representative foreground ratios exceed 4.5:1.

## Motion and accessibility

CSS moves the workspace and new messages a few pixels on entry. Hint accents, turn segments, thinking dots, drawer and replay cells animate state changes. Buttons give restrained press feedback. A reduced-motion query removes these effects across the interface. Focus remains visible on keyboard movement. Terminal responses focus the corresponding result heading. Closing the Concept Card returns focus to its trigger. Replay controls indicate their bounds without losing keyboard focus.
