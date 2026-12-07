import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { ModelCompleteResult, On } from 'claude-code'

const BESIDE = {
  plugin: 'master-prompt',
  component: 'BesidePrompt',
  requestId: 'beside',
  props: { maxColumns: 40, floatRows: 6, floatColumns: 60, isWorking: false, view: {} },
} as const

type Sent = { model?: string; prompt?: string; effort?: string }

const ANSWER: ModelCompleteResult = {
  isAnswered: true,
  text: 'BETTER PROMPT',
  usage: { input_tokens: 1, output_tokens: 1 } as ModelCompleteResult['usage'],
}

// Stands in for the engine: a draft in the box, a model that answers, a chat of two messages.
function engine(on: On, modelReply?: ModelCompleteResult) {
  const seen: { sent: Sent | null; filled: string | null; readArgs: unknown; toasts: string[] } = {
    sent: null,
    filled: null,
    readArgs: null,
    toasts: [],
  }
  on('ui.toast', (_, e) => {
    seen.toasts.push(String((e as { text?: unknown }).text ?? e))
    return { value: undefined }
  })
  on('prompt.read', () => ({ value: { text: 'fix the bug', cursor: 0 } }))
  on('prompt.fill', (_, e) => {
    seen.filled = e.text
    return { isFilled: true, text: e.text }
  })
  on('model.complete', (_, e) => {
    seen.sent = { model: e.model, prompt: e.prompt, effort: e.effort }
    return { value: modelReply ?? ANSWER }
  })
  on('session.messages', (_, e) => {
    seen.readArgs = e
    return {
      value: [
        { role: 'user', text: 'the login bug in auth.py', toolUses: [] },
        { role: 'assistant', text: 'Found it on line 42.', toolUses: [] },
      ],
    }
  })
  return seen
}

async function press($: Engine, surface: 'desktop' | 'terminal') {
  const ui = await $.ui.mount({ ...BESIDE, surface })
  await ui.post({ action: 'master' }, { in: 'master' })
  await ui.unmount()
}

for (const surface of ['desktop', 'terminal'] as const) {
  test(`defaults: sonnet, draft only, box rewritten (${surface})`, async ($, on) => {
    const seen = engine(on)
    await press($, surface)
    expect(seen.sent?.model).toBe('sonnet')
    expect(seen.sent?.prompt).not.toContain('<chat>')
    expect(seen.readArgs).toBe(null)
    expect(seen.sent?.effort).toBe(undefined)
    expect(seen.filled).toBe('BETTER PROMPT')
  })
}

test('model option is used', { options: { model: 'haiku' } }, async ($, on) => {
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.sent?.model).toBe('haiku')
})

test('invalid model name falls back to sonnet', { options: { model: 'not a model!' } }, async ($, on) => {
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.sent?.model).toBe('sonnet')
})

test('recent reads the last 10 messages', { options: { chatContext: 'recent' } }, async ($, on) => {
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.readArgs).toEqual({ last: 10 })
  expect(seen.sent?.prompt).toContain('<chat>')
  expect(seen.sent?.prompt).toContain('the login bug in auth.py')
})

test('whole reads the whole chat', { options: { chatContext: 'whole' } }, async ($, on) => {
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.readArgs).toEqual({})
  expect(seen.sent?.prompt).toContain('Found it on line 42.')
})

test('an unknown chatContext falls back to off', { options: { chatContext: 'everything' } }, async ($, on) => {
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.readArgs).toBe(null)
  expect(seen.sent?.prompt).not.toContain('<chat>')
})

test('a model the API rejects leaves the draft alone', async ($, on) => {
  const seen = engine(on, {
    isAnswered: false,
    reason: 'api-error',
    status: 404,
    error: 'invalid_request',
    usage: { input_tokens: 0, output_tokens: 0 },
  } as ModelCompleteResult)
  await press($, 'desktop')
  expect(seen.filled).toBe(null)
  expect(seen.toasts.join(' ')).toContain(`model "sonnet" didn't answer`)
})

test('effort option is sent', { options: { effort: 'high' } }, async ($, on) => {
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.sent?.effort).toBe('high')
})

test('effort default sends none', { options: { effort: 'default' } }, async ($, on) => {
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.sent?.effort).toBe(undefined)
})

test('the draft is wrapped as data, not sent bare', async ($, on) => {
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.sent?.prompt).toBe('<draft>\nfix the bug\n</draft>')
})

// Runs /master-prompt as typed in the box.
function slash($: Engine, args = '') {
  return $.command.run({ command: 'master-prompt', args } as never)
}

// /master-prompt: the settings rows as /config holds them, and a writer that records what it was asked.
function settingsRows(on: On, values: Record<string, string>) {
  const writes: { key: string; value: unknown }[] = []
  on('config.list', () => ({
    value: Object.entries(values).map(([field, value]) => ({
      key: `master-prompt.${field}`,
      value,
      provider: { plugin: 'master-prompt', tier: 'plugin' },
      isLocked: false,
    })) as never,
  }))
  on('config.set', (_, e) => {
    writes.push({ key: e.key, value: e.value })
    return { value: e.value }
  })
  return writes
}

test('/master-prompt shows the current settings', async ($, on) => {
  settingsRows(on, { model: 'opus', effort: 'low', chatContext: 'recent' })
  const r = await slash($)
  expect(r.text).toContain('model:  opus')
  expect(r.text).toContain('effort: low')
  expect(r.text).toContain('memory: recent')
})

test('/master-prompt model, effort and memory write the settings', async ($, on) => {
  const writes = settingsRows(on, {})
  await slash($, 'model haiku')
  await slash($, 'effort HIGH')
  await slash($, 'memory whole')
  expect(writes).toEqual([
    { key: 'master-prompt.model', value: 'haiku' },
    { key: 'master-prompt.effort', value: 'high' },
    { key: 'master-prompt.chatContext', value: 'whole' },
  ])
})

test('/master-prompt refuses bad values and writes nothing', async ($, on) => {
  const writes = settingsRows(on, {})
  const bad = await slash($, 'effort turbo')
  const unknown = await slash($, 'colour red')
  const empty = await slash($, 'model')
  expect(bad.text).toContain('Effort must be')
  expect(unknown.text).toContain('Unknown setting')
  expect(empty.text).toContain('Give a value')
  expect(writes).toEqual([])
})

test('a press uses the settings as they stand now', async ($, on) => {
  settingsRows(on, { model: 'opus', effort: 'max', chatContext: 'recent' })
  const seen = engine(on)
  await press($, 'desktop')
  expect(seen.sent?.model).toBe('opus')
  expect(seen.sent?.effort).toBe('max')
  expect(seen.readArgs).toEqual({ last: 10 })
})
