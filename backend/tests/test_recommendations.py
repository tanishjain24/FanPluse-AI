import unittest
from unittest.mock import patch

from app import app


class RecommendationTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    @patch('app.ask_gemini')
    def test_combines_reasons_from_gemini_recommendation_list(self, ask_gemini):
        ask_gemini.return_value = [
            {'reason': 'Watch India now.'},
            {'reason': 'Watch Sydney later.'},
        ]

        response = self.client.post('/recommend', json={'stage': 0})

        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data['reason'], 'Watch India now. Watch Sydney later.')
        self.assertEqual(set(data['recommendations']), {'watch_right_now', 'keep_an_eye_on'})
        self.assertEqual(data['recommendations']['watch_right_now']['reasons'], [data['reason']])
        self.assertEqual(data['recommendations']['keep_an_eye_on']['reasons'], [data['reason']])

    @patch('app.ask_gemini')
    def test_keeps_gemini_recommendation_object(self, ask_gemini):
        ask_gemini.return_value = {'reason': 'Watch India now.'}

        response = self.client.post('/recommend', json={'stage': 0})

        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data['reason'], 'Watch India now.')
        self.assertEqual(data['recommendations']['watch_right_now']['reasons'], ['Watch India now.'])
        self.assertEqual(data['recommendations']['keep_an_eye_on']['reasons'], ['Watch India now.'])

    @patch('app.ask_gemini')
    def test_returns_structured_recommendations_with_snapshot_scores(self, ask_gemini):
        ask_gemini.return_value = {
            'watch_right_now': {'match_id': 1, 'reasons': ['A close chase is developing.']},
            'keep_an_eye_on': {'match_id': 2, 'reasons': ['The target could make this one tight.']},
        }

        response = self.client.post('/recommend', json={'stage': 0})
        recommendations = response.get_json()['recommendations']
        matches = {match['id']: match for match in self.client.get('/matches?stage=0').get_json()}

        self.assertEqual(response.status_code, 200)
        self.assertEqual(recommendations['watch_right_now']['match_id'], 1)
        self.assertEqual(recommendations['keep_an_eye_on']['match_id'], 2)
        self.assertEqual(
            recommendations['watch_right_now']['excitement'],
            matches[1]['excitement'],
        )
        self.assertEqual(
            recommendations['keep_an_eye_on']['excitement'],
            matches[2]['excitement'],
        )
        self.assertEqual(
            recommendations['watch_right_now']['reasons'],
            ['A close chase is developing.'],
        )

    @patch('app.ask_gemini')
    def test_summary_accepts_structured_match_intelligence(self, ask_gemini):
        intelligence = {
            'situation': 'India needs a steady finish.',
            'key_performers': [{'player_id': 1100, 'reason': 'Leading the scoring.'}],
            'tactical_battles': ['The next over may test the middle order.'],
            'what_to_watch_next': ['Watch the required rate after the next over.'],
        }
        ask_gemini.return_value = intelligence

        response = self.client.post('/summary', json={'match_id': 1, 'stage': 0})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), intelligence)
        prompt = ask_gemini.call_args.args[0]
        self.assertIn('key_performers', prompt)
        self.assertIn('tactical_battles', prompt)
        self.assertIn('what_to_watch_next', prompt)


if __name__ == '__main__':
    unittest.main()
