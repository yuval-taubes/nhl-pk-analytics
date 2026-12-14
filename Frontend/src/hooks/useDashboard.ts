import { useEffect, useState } from 'react'

import { API_BASE_URL, apiGet } from '../api/client'
import { fallbackDashboard, type AnalyticsDashboard } from '../data/dashboard'

export type ApiState = 'loading' | 'live' | 'snapshot' | 'fallback'

const SNAPSHOT_CACHE_KEY = 'moneypuck-v2-20260917-compact'
const embedded = document.getElementById('pk-dashboard')?.textContent
const portableDashboard: AnalyticsDashboard | null = embedded ? JSON.parse(embedded) : null

async function loadLiveDashboard(signal: AbortSignal) {
  try {
    return await apiGet<AnalyticsDashboard>('/analytics/v2/dashboard', { signal, timeoutMs: 1800 })
  } catch (error) {
    if (signal.aborted) throw error
    return apiGet<AnalyticsDashboard>('/analytics/dashboard', { signal, timeoutMs: 1200 })
  }
}

async function loadSnapshot(signal: AbortSignal) {
  const snapshotUrl = new URL(`${import.meta.env.BASE_URL}data/dashboard.json`, window.location.href)
  snapshotUrl.searchParams.set('v', SNAPSHOT_CACHE_KEY)
  const response = await fetch(snapshotUrl, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Snapshot request failed: ${response.status} ${response.statusText}`)
  }

  return response.json() as Promise<AnalyticsDashboard>
}

export function useDashboard() {
  const [dashboard, setDashboard] = useState<AnalyticsDashboard | null>(portableDashboard)
  const [apiState, setApiState] = useState<ApiState>(portableDashboard ? 'snapshot' : 'loading')
  const [apiError, setApiError] = useState<string | null>(null)

  useEffect(() => {
    if (portableDashboard) return
    const controller = new AbortController()
    let liveApplied = false
    let liveError: unknown
    let snapshotError: unknown

    const snapshotRequest = loadSnapshot(controller.signal)
      .then((data) => {
        if (!liveApplied) {
          setDashboard(data)
          setApiState('snapshot')
          setApiError(null)
        }
        return true
      })
      .catch((error: unknown) => {
        snapshotError = error
        return false
      })

    const liveRequest = !API_BASE_URL ? Promise.resolve(false) : loadLiveDashboard(controller.signal)
      .then((data) => {
        liveApplied = true
        setDashboard(data)
        setApiState('live')
        setApiError(null)
        return true
      })
      .catch((error: unknown) => {
        liveError = error
        return false
      })

    void Promise.all([snapshotRequest, liveRequest]).then(([snapshotLoaded, liveLoaded]) => {
      if (controller.signal.aborted || snapshotLoaded || liveLoaded) return

      setDashboard(fallbackDashboard)
      setApiState('fallback')
      const error = snapshotError instanceof Error ? snapshotError : liveError
      setApiError(error instanceof Error ? error.message : 'Unable to load analytics data')
    })

    return () => controller.abort()
  }, [])

  return { dashboard, apiState, apiError }
}
