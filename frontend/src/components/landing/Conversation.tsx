import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Phone } from './kit/phone'
import { Thread, Bubble, Stamp, Receipt } from './kit/messages'
import './messages.css'

// A conversation at true iOS size: your reply is typed into the composer and
// sent, the bubble forming out of the field's words; the receipt turns to
// Read, they start typing, and the dots grow into their reply. The new
// conversation holds once complete; the host can explicitly replay it.

type S = { draft: string; sent: boolean; delivered: boolean; read: boolean; typing: boolean; reply: boolean }
const initial: S = { draft: '', sent: false, delivered: false, read: false, typing: false, reply: false }
// Reduced motion shows the whole exchange
const poster: S = { ...initial, sent: true, delivered: true, read: true, reply: true }
const MINE = 'I’ll bring the camera!'

async function script(a: Act<S>) {
  await a.wait(700)
  await a.click('compose')
  await a.type('draft', MINE, { interval: 60 })
  await a.wait(450)
  await a.click('send')
  // Clear the field in the same update that adds the bubble: the words lift out of it
  await a.set({ sent: true, draft: '' })
  await a.wait(600)
  await a.set({ delivered: true })
  await a.wait(900)
  await a.set({ read: true })
  await a.wait(700)
  await a.set({ typing: true })
  await a.wait(1600)
  await a.set({ typing: false, reply: true })
  await a.wait(2600)
}

function ArrowUp() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <path d="M8 13V3.5M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Conversation() {
  return (
    <Stage width={420} height={416} compact={{ below: 420, width: 358, height: 385 }} initial={initial} poster={poster} script={script} play="once" cursor={{ at: 'compose', style: 'touch' }} className="ms">
      {(s) => (
        <Phone width={326} className="ms-phone">
          <Thread className="ms-thread">
            <img className="ms-shared" src="/landing/phewa.jpg" alt="" />
            <Stamp>Today 9:38</Stamp>
            <Bubble from="them">Back to the lake tomorrow?</Bubble>
            <Bubble from="them">Sunrise this time!</Bubble>
            {s.sent && (
              <Bubble from="me" source="draft">
                {MINE}
              </Bubble>
            )}
            {s.sent && <Receipt>{s.read ? 'Read 9:41' : s.delivered ? 'Delivered' : 'Sent'}</Receipt>}
            {(s.typing || s.reply) && (
              <Bubble from="them" typing={s.typing}>
                I’ll bring the coffee!
              </Bubble>
            )}
          </Thread>
          <div className="ms-compose">
            <span className="ms-plus" aria-hidden>
              <svg width="16" height="16" viewBox="0 0 16 16">
                <path d="M8 2.5v11M2.5 8h11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <span className="ms-field" data-target="compose">
              <span className="ms-field__text" data-target="draft">
                {s.draft}
                {s.draft && <i className="ms-caret" data-snap />}
              </span>
              <span className="ms-field__ph" data-hide={s.draft ? '' : undefined}>
                Message
              </span>
              <span className="ms-send" data-target="send" data-show={s.draft ? '' : undefined}>
                <ArrowUp />
              </span>
            </span>
          </div>
        </Phone>
      )}
    </Stage>
  )
}
