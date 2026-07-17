import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { players } from './data/squad'
import { setPrefersReducedMotion } from './test/setup'

describe('App without WebGL', () => {
  it('keeps the complete experience discoverable through the fallback', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: '这台设备没有启用 WebGL' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /26 段出发/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '浏览完整名单' }),
    ).toBeInTheDocument()
  })

  it('kicks off with the Messi route and exposes a keyboard slider', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '开球' }))

    const slider = screen.getByRole('slider', { name: '长传回放进度' })
    expect(slider).toHaveValue('0')
    expect(slider).toHaveAttribute(
      'aria-valuetext',
      '0%，从 Rosario 前往 Miami',
    )
    expect(
      screen.getByRole('navigation', { name: '阿根廷 26 人名单' }),
    ).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '63' } })
    expect(slider).toHaveValue('63')
    expect(screen.getByText('63%')).toBeInTheDocument()
  })

  it('opens all 26 roster entries and selects a route from the dialog', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '26 人名单' }))

    const dialog = screen.getByRole('dialog', {
      name: '完整球员地点名单',
    })
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(26)

    fireEvent.click(within(dialog).getByText('Marcos Senesi'))

    expect(dialog).not.toBeInTheDocument()
    expect(screen.getByRole('slider', { name: '长传回放进度' })).toHaveAttribute(
      'aria-valuetext',
      '0%，从 Concordia 前往 London',
    )
  })

  it('filters the bench by position and switches the selected player', () => {
    const { container } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '开球' }))

    const bench = screen.getByRole('navigation', {
      name: '阿根廷 26 人名单',
    })
    fireEvent.click(within(bench).getByRole('button', { name: '门将' }))

    const goalkeeperCount = players.filter(
      (player) => player.position === 'goalkeeper',
    ).length
    expect(container.querySelectorAll('.bench-player')).toHaveLength(
      goalkeeperCount,
    )
    expect(within(bench).queryByText('Lionel Messi')).not.toBeInTheDocument()

    fireEvent.click(within(bench).getByText('Juan Musso'))
    expect(screen.getByRole('slider', { name: '长传回放进度' })).toHaveAttribute(
      'aria-valuetext',
      '0%，从 San Nicolás de los Arroyos 前往 Madrid',
    )
  })

  it('jumps to the route end when reduced motion is preferred', () => {
    setPrefersReducedMotion(true)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '开球' }))
    fireEvent.click(screen.getByRole('button', { name: '播放长传' }))

    expect(screen.getByRole('slider', { name: '长传回放进度' })).toHaveValue(
      '100',
    )
    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('stages a replay reset instead of hard-jumping to the origin', () => {
    vi.useFakeTimers()
    const { container, unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '开球' }))

    const slider = screen.getByRole('slider', { name: '长传回放进度' })
    fireEvent.change(slider, { target: { value: '100' } })
    fireEvent.click(screen.getByRole('button', { name: '重新播放长传' }))

    expect(slider).toHaveValue('100')
    expect(slider).toBeDisabled()
    expect(container.querySelector('.pass-slider')).toHaveClass('is-resetting')

    act(() => vi.advanceTimersByTime(180))
    expect(slider).toHaveValue('0')

    act(() => vi.advanceTimersByTime(680))
    expect(slider).not.toBeDisabled()
    expect(container.querySelector('.pass-slider')).not.toHaveClass('is-resetting')

    unmount()
    vi.useRealTimers()
  })
})
