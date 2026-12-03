// Only the explicitly built operator bundle may use loopback inference.
const localPreview = import.meta.env.MODE === 'livewire' && ['localhost','127.0.0.1','[::1]'].includes(window.location.hostname)
export const hosted = import.meta.env.PROD && !localPreview
let pass = ''

export function setJudgePass(value: string) {
  pass = value
}

export function judgeRequest(path: string): {url: string; headers: Record<string,string>} {
  if (!hosted) return {url:path, headers:{}}
  const [route, query] = path.slice('/api/'.length).split('?')
  const params = new URLSearchParams(query)
  params.set('route', route)
  return {url:'/api/relay?'+params, headers:{authorization:'Bearer '+pass}}
}
