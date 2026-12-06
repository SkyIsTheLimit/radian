import { useEffect, useRef, type RefObject } from "react"

export function useStickToBottom(nodeRef: RefObject<HTMLDivElement | null>, pinKey: string) {
  const stick = useRef(true)

  useEffect(() => {
    const node = nodeRef.current
    if (!node) return
    const onScroll = () => {
      stick.current = node.scrollHeight - node.scrollTop - node.clientHeight < 160
    }
    node.addEventListener("scroll", onScroll)
    return () => node.removeEventListener("scroll", onScroll)
  }, [nodeRef])

  useEffect(() => {
    const node = nodeRef.current
    if (!node || !stick.current) return
    node.scrollTop = node.scrollHeight
  }, [nodeRef, pinKey])
}
