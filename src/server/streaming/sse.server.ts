type Subscribe = (listener: (json: string, index: number) => void) => (() => void) | undefined

export function streamPiEvents(subscribe: Subscribe, signal: AbortSignal) {
  const encoder = new TextEncoder()
  let cleanup = () => {}
  let found = false
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      if (signal.aborted) {
        controller.close()
        return
      }
      const send = (text: string) => controller.enqueue(encoder.encode(text))
      const disconnect = () => {
        cleanup()
        controller.close()
      }
      send(': connected\n\n')
      const unsubscribe = subscribe((json, index) => send(`id: ${index}\ndata: ${json}\n\n`))
      if (!unsubscribe) {
        controller.close()
        return
      }
      found = true
      const heartbeat = setInterval(() => send(': ping\n\n'), 15_000)
      cleanup = () => {
        clearInterval(heartbeat)
        unsubscribe()
        signal.removeEventListener('abort', disconnect)
      }
      signal.addEventListener('abort', disconnect, { once: true })
    },
    cancel() {
      cleanup()
    },
  })
  if (!found) return new Response('Run not found', { status: 404 })
  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no',
    },
  })
}
