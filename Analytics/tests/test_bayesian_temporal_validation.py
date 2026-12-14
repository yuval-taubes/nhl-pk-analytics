import unittest

import pandas as pd

from models_v2.moneypuck_pk_models import BayesianPkPlayerEvaluationModel


class BayesianTemporalValidationTests(unittest.TestCase):
    def test_temporal_backtest_compares_shrinkage_with_raw_baseline(self):
        rows = []
        for player_id in range(30):
            stable_value = float(player_id) / 10
            rows.extend(
                [
                    {
                        "player_id": player_id,
                        "season": 20222023,
                        "ice_time": 1200,
                        "raw_pk_impact_per60": stable_value + 1,
                        "true_talent_pk_impact_per60": stable_value,
                        "impact_lower_90": stable_value - 0.5,
                        "impact_upper_90": stable_value + 0.5,
                    },
                    {
                        "player_id": player_id,
                        "season": 20232024,
                        "ice_time": 1200,
                        "raw_pk_impact_per60": stable_value,
                        "true_talent_pk_impact_per60": stable_value,
                        "impact_lower_90": stable_value - 0.5,
                        "impact_upper_90": stable_value + 0.5,
                    },
                ]
            )

        validation = BayesianPkPlayerEvaluationModel.temporal_backtest(pd.DataFrame(rows))

        self.assertEqual("complete", validation["status"])
        self.assertEqual(30, validation["matched_player_seasons"])
        self.assertTrue(validation["passes_raw_baseline"])
        self.assertGreater(validation["mae_improvement"], 0)


if __name__ == "__main__":
    unittest.main()
