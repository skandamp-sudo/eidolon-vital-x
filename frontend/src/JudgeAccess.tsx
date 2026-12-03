import {useState, type FormEvent, type ReactNode} from 'react'
import {api} from './api/client'
import {setJudgePass} from './api/judgeAccess'
import recording from '../../docs/design/synapse/investigation.webm?url'

export function JudgeAccess({children}:{children:ReactNode}) {
  const [ready,setReady] = useState(false)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  async function enter(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    const form = event.currentTarget
    setJudgePass(String(new FormData(form).get('pass') ?? ''))
    form.reset()
    try {
      const result = await api.health()
      if (result.status !== 'ok') throw Error()
      setReady(true)
    } catch {
      setJudgePass('')
      setMessage('Could not open the live demo. Check the judge pass and try again, or play the recording below.')
    } finally {setBusy(false)}
  }
  if (ready) return children
  return <main className="mx-auto max-w-2xl space-y-5 px-5 py-12">
    <p className="instrument-label">EIDOLON VITAL-X</p><h1 className="t-heading">Synthetic research demonstration</h1>
    <p>Replay two generated ICU cases and test how sensor errors affect a frozen model. For research demonstration only. Clinical diagnosis is outside its scope.</p>
    <form onSubmit={enter} className="surface space-y-3 p-5"><label>Judge pass
      <input type="password" name="pass" required minLength={43} maxLength={128} autoComplete="off" className="block w-full rounded border p-2"/></label>
      <button type="submit" disabled={busy} className="syn-button">{busy?'Checking access…':'Open live console'}</button>
      <p role="status">{message}</p></form>
    <section><h2 className="font-semibold">Prerecorded synthetic investigation</h2>
    <p className="t-small">Eight seconds captured from SYNAPSE. Playback runs without inference.</p>
    <video className="mt-2 w-full" controls preload="none" aria-label="Recorded synthetic investigation" src={recording}/></section>
    <p className="t-small">Study data: Reyna et al., PhysioNet/CinC Challenge 2019. <a href="https://doi.org/10.13026/v64v-d857">Dataset and attribution</a>.</p>
  </main>
}
