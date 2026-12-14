import { createContext } from 'react'

export type Pair = { pp: string; pk: string }
// Only the team identities are shared. The two datasets use different zone definitions.
export const MatchupContext = createContext<{ pair?: Pair; change: (pair: Pair) => void }>({
  change: () => {},
})
