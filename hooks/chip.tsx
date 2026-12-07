import type { ClientModule } from 'claude-code'

type Props = { action: 'master' | 'undo'; label: string; isBusy: boolean }
type S = { isHover: boolean }

// One Client per pill: a click anywhere on it is that pill's action.
// The hover colour lives here: BesidePrompt itself allows no hover.
const Chip: ClientModule<Props, S> = (p, surface) => {
  const { Text } = surface.elements
  const isHover = surface.state?.isHover ?? false

  surface.onPointer(ev => {
    if (ev.type === 'enter' && !isHover) surface.setState({ isHover: true })
    if (ev.type === 'leave' && isHover) surface.setState({ isHover: false })
    if (ev.type === 'up' && ev.button === 'left' && !p.isBusy) surface.post({ action: p.action })
  })
  surface.onKey(ev => {
    if ((ev.key === 'return' || ev.key === ' ') && !p.isBusy) surface.post({ action: p.action })
  })

  // Label only: the fill is drawn outside, in register.tsx, so the anchor counts its size.
  // A leading ✦ is drawn in Claude's orange; the bold label turns orange on hover.
  const hasSpark = p.label.startsWith('✦ ')
  const rest = hasSpark ? p.label.slice(2) : p.label
  const color = p.isBusy ? 'subtle' : isHover ? 'claude' : 'text'
  return (
    <Text color={color} bold={!p.isBusy}>
      {hasSpark ? <Text color="claude">✦ </Text> : null}
      {rest}
    </Text>
  )
}

export default Chip
