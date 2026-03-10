import clsx from 'clsx'

interface StatusBadgeProps {
  status: 'OCCUPIED' | 'VACANT'
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 font-medium rounded-full',
        size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-xs px-2.5 py-1',
        status === 'OCCUPIED'
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
          : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
      )}
    >
      <span
        className={clsx(
          'w-1.5 h-1.5 rounded-full',
          status === 'OCCUPIED' ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-amber-500 dark:bg-amber-400'
        )}
      />
      {status === 'OCCUPIED' ? 'Ocupado' : 'Vago'}
    </span>
  )
}
