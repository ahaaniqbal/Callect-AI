'use client'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  page: number
  total: number
  pageSize: number
  onPage: (p: number) => void
  onPageSize?: (n: number) => void
  pageSizeOptions?: number[]
}

export default function Pagination({ page, total, pageSize, onPage, onPageSize, pageSizeOptions = [25, 50, 100, 200] }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const start = total === 0 ? 0 : ((page - 1) * pageSize) + 1
  const end = Math.min(page * pageSize, total)

  return (
    <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-3">
      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span>{start}–{end} of <span className="font-semibold text-slate-700 dark:text-slate-300">{total}</span></span>
        {onPageSize && (
          <>
            <span className="text-slate-300">·</span>
            <label className="flex items-center gap-1.5">
              <span>Per page</span>
              <select
                value={pageSize}
                onChange={e => { onPageSize(Number(e.target.value)); onPage(1) }}
                className="text-xs px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                {pageSizeOptions.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </label>
          </>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button onClick={() => onPage(1)} disabled={page === 1} className={cn('p-1.5 rounded-lg', page === 1 ? 'text-slate-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500')}>
          <ChevronsLeft size={14} />
        </button>
        <button onClick={() => onPage(page - 1)} disabled={page === 1} className={cn('p-1.5 rounded-lg', page === 1 ? 'text-slate-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500')}>
          <ChevronLeft size={14} />
        </button>
        <span className="px-3 text-xs text-slate-500">Page {page} / {pages}</span>
        <button onClick={() => onPage(page + 1)} disabled={page === pages} className={cn('p-1.5 rounded-lg', page === pages ? 'text-slate-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500')}>
          <ChevronRight size={14} />
        </button>
        <button onClick={() => onPage(pages)} disabled={page === pages} className={cn('p-1.5 rounded-lg', page === pages ? 'text-slate-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500')}>
          <ChevronsRight size={14} />
        </button>
      </div>
    </div>
  )
}
