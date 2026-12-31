'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/** 触摸长按触发（要和页面滚动区分）；鼠标按下后稍等即可，且移动不取消——
 *  真人用鼠标是按下就拖，400ms 内移动超阈值取消会让拖拽永远触发不了 */
const TOUCH_LONG_PRESS_MS = 400
const MOUSE_PRESS_MS = 180
const TOUCH_MOVE_CANCEL_PX = 10
const REORDER_COOLDOWN_MS = 90

interface DragState {
  id: string
  pointerId: number
  x: number
  y: number
  width: number
  height: number
  offsetX: number
  offsetY: number
  /** 拖拽浮层直接克隆卡片 DOM，避免为浮层再渲染一份卡片组件 */
  html: string
}

interface Options<T> {
  items: T[]
  visibleItems: T[]
  getId: (item: T) => string
  enabled: boolean
  /** 单张卡是否可拖（如内联编辑中的卡禁用，其余卡照常可拖） */
  isDraggable?: (item: T) => boolean
  onReorder?: (items: T[]) => void
}

/**
 * 隐藏式长按拖动排序（源自 2025-blog-public 同名 hook，重写触发与定位逻辑）：
 * - 卡片 DOM 不做 ref 登记：按下时用 currentTarget，换位判定时现查容器内
 *   [data-drag-id]。id 随顺序变化（索引型 id），登记表会在换位后串位，
 *   表现为拖过一次后其他卡拖不动——现查没有这个问题
 * - 鼠标：按下 180ms 后进入拖拽，期间移动不取消；触摸：长按 400ms，
 *   移动超 10px 视为滚动取消
 * - 拖动期间监听 window 的 pointermove/up/cancel，不依赖 pointer capture
 * - 非 passive touchmove preventDefault + body 锁定，防浏览器接管滚动
 * - 换位要求指针进入目标卡中心区且有冷却，避免边缘抖动反复换位
 */
export function useLongPressDragSort<T>({ items, visibleItems, getId, enabled, isDraggable, onReorder }: Options<T>) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const [dragOrder, setDragOrder] = useState<string[] | null>(null)
  const containerRef = useRef<HTMLElement | null>(null)
  const pressCleanupRef = useRef<(() => void) | null>(null)
  const suppressClickRef = useRef(false)
  const dragRef = useRef<DragState | null>(null)
  const orderRef = useRef<string[] | null>(null)
  const lastReorderRef = useRef(0)
  const latestRef = useRef({ items, visibleItems, getId, onReorder })
  latestRef.current = { items, visibleItems, getId, onReorder }

  const orderedVisibleItems = dragOrder
    ? (dragOrder.map(id => visibleItems.find(item => getId(item) === id)).filter(Boolean) as T[])
    : visibleItems

  const cancelPress = () => {
    pressCleanupRef.current?.()
    pressCleanupRef.current = null
  }

  const endDrag = (commit: boolean) => {
    cancelPress()
    const d = dragRef.current
    const order = orderRef.current
    if (d && order && commit) {
      const { items: cur, getId: gid, onReorder: cb } = latestRef.current
      const visibleIds = new Set(order)
      const queue = [...order]
      const byId = new Map(cur.map(item => [gid(item), item]))
      const next = cur.map(item => (visibleIds.has(gid(item)) ? byId.get(queue.shift()!)! : item))
      if (next.some((item, i) => gid(item) !== gid(cur[i]))) cb?.(next)
    }
    dragRef.current = null
    orderRef.current = null
    setDrag(null)
    setDragOrder(null)
    window.setTimeout(() => (suppressClickRef.current = false), 80)
  }
  const endDragRef = useRef(endDrag)
  endDragRef.current = endDrag

  // 拖动期间全局监听 + 锁滚动
  useEffect(() => {
    if (!drag) return
    const prevTouchAction = document.body.style.touchAction
    const prevOverscroll = document.body.style.overscrollBehavior
    document.body.style.touchAction = 'none'
    document.body.style.overscrollBehavior = 'none'

    const onMove = (e: PointerEvent) => {
      const d = dragRef.current
      const order = orderRef.current
      if (!d || e.pointerId !== d.pointerId || !order) return
      e.preventDefault()
      const next = { ...d, x: e.clientX - d.offsetX, y: e.clientY - d.offsetY }
      dragRef.current = next
      setDrag(next)
      if (performance.now() - lastReorderRef.current < REORDER_COOLDOWN_MS) return
      const from = order.indexOf(d.id)
      const els = containerRef.current?.querySelectorAll<HTMLElement>('[data-drag-id]') ?? []
      for (const el of els) {
        const id = el.dataset.dragId!
        if (id === d.id) continue
        const r = el.getBoundingClientRect()
        // 中心区判定（内缩 25%），边缘不换位防抖
        const mx = r.width * 0.25
        const my = r.height * 0.25
        if (e.clientX >= r.left + mx && e.clientX <= r.right - mx && e.clientY >= r.top + my && e.clientY <= r.bottom - my) {
          const to = order.indexOf(id)
          if (to !== -1 && to !== from) {
            const nextOrder = [...order]
            nextOrder.splice(from, 1)
            nextOrder.splice(to, 0, d.id)
            orderRef.current = nextOrder
            setDragOrder(nextOrder)
            lastReorderRef.current = performance.now()
          }
          break
        }
      }
    }
    const onUp = (e: PointerEvent) => {
      if (dragRef.current && e.pointerId === dragRef.current.pointerId) endDragRef.current(true)
    }
    const onTouchMove = (e: TouchEvent) => e.preventDefault()
    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    // pointercancel 多为浏览器接管手势：已换位则提交当前顺序而非丢弃
    window.addEventListener('pointercancel', onUp)
    document.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      document.removeEventListener('touchmove', onTouchMove)
      document.body.style.touchAction = prevTouchAction
      document.body.style.overscrollBehavior = prevOverscroll
    }
  }, [!!drag])

  const onPointerDown = (e: React.PointerEvent<HTMLElement>, item: T) => {
    if (!enabled || e.button !== 0 || dragRef.current) return
    if (isDraggable && !isDraggable(item)) return
    if ((e.target as HTMLElement).closest('button, a, [contenteditable="true"], input, textarea')) return
    cancelPress()
    const id = getId(item)
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const pointerId = e.pointerId
    const isTouch = e.pointerType !== 'mouse'
    let curX = startX
    let curY = startY

    const cleanup = () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', onPressMove)
      window.removeEventListener('pointerup', onPressEnd)
      window.removeEventListener('pointercancel', onPressEnd)
      if (pressCleanupRef.current === cleanup) pressCleanupRef.current = null
    }
    const onPressMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      curX = ev.clientX
      curY = ev.clientY
      if (isTouch && Math.hypot(curX - startX, curY - startY) > TOUCH_MOVE_CANCEL_PX) cleanup()
    }
    const onPressEnd = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId) cleanup()
    }
    const timer = window.setTimeout(() => {
      cleanup()
      suppressClickRef.current = true
      const order = latestRef.current.visibleItems.map(latestRef.current.getId)
      const offsetX = startX - rect.left
      const offsetY = startY - rect.top
      const state: DragState = {
        id,
        pointerId,
        x: curX - offsetX,
        y: curY - offsetY,
        width: rect.width,
        height: rect.height,
        offsetX,
        offsetY,
        html: el.innerHTML,
      }
      dragRef.current = state
      orderRef.current = order
      lastReorderRef.current = 0
      setDragOrder(order)
      setDrag(state)
      navigator.vibrate?.(15)
    }, isTouch ? TOUCH_LONG_PRESS_MS : MOUSE_PRESS_MS)
    pressCleanupRef.current = cleanup
    window.addEventListener('pointermove', onPressMove)
    window.addEventListener('pointerup', onPressEnd)
    window.addEventListener('pointercancel', onPressEnd)
  }

  const containerProps = {
    ref: (el: HTMLElement | null) => {
      containerRef.current = el
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (suppressClickRef.current) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
    onContextMenu: (e: React.MouseEvent) => {
      if (enabled) e.preventDefault()
    },
    onDragStart: (e: React.DragEvent) => {
      if (enabled) e.preventDefault()
    },
  }

  const itemProps = (item: T) => {
    const id = getId(item)
    return {
      'data-drag-id': id,
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => onPointerDown(e, item),
      className: cn(
        'transition-opacity duration-150',
        enabled && 'select-none [-webkit-touch-callout:none] [&_img]:pointer-events-none cursor-grab active:cursor-grabbing',
        drag?.id === id && 'opacity-30'
      ),
      style: enabled ? { touchAction: 'pan-y' as const } : undefined,
    }
  }

  const draggedItem = drag ? items.find(item => getId(item) === drag.id) : undefined

  return { drag, orderedVisibleItems, draggedItem, containerProps, itemProps }
}
