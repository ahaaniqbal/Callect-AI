'use client'
import { ReactNode, useState } from 'react'
import { cn } from '@/lib/utils'

export default function Tooltip({ children, content, placement = 'top' }: {
  children: ReactNode
  content: ReactNode
  placement?: 'top' | 'bottom' | 'left' | 'right'
}) {
  const [show, setShow] = useState(false)
  return (
    <span
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
      className="relative inline-block"
    >
      {children}
      {show && (
        <span
          role="tooltip"
          className={cn(
            'absolute z-50 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] whitespace-nowrap shadow-lg pointer-events-none animate-fade-in',
            placement === 'top' && 'bottom-full left-1/2 -translate-x-1/2 mb-1.5',
            placement === 'bottom' && 'top-full left-1/2 -translate-x-1/2 mt-1.5',
            placement === 'left' && 'right-full top-1/2 -translate-y-1/2 mr-1.5',
            placement === 'right' && 'left-full top-1/2 -translate-y-1/2 ml-1.5',
          )}
        >
          {content}
        </span>
      )}
    </span>
  )
}
