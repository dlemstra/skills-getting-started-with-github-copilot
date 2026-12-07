import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from src.app import activities, app


class UnregisterTests(unittest.TestCase):
    def setUp(self):
        self.activities = patch.dict(
            activities,
            {
                "Chess Club": {
                    "participants": ["student@example.com", "other@example.com", "student@example.com"]
                }
            },
            clear=True,
        )
        self.activities.start()
        self.addCleanup(self.activities.stop)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def test_unregister_removes_all_registrations_for_student(self):
        response = self.client.delete(
            "/activities/Chess%20Club/signup", params={"email": "student@example.com"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(activities["Chess Club"]["participants"], ["other@example.com"])
        self.assertEqual(self.client.get("/activities").json()["Chess Club"]["participants"], ["other@example.com"])

    def test_unknown_activity_or_participant_returns_not_found(self):
        for activity, email in [
            ("Missing", "student@example.com"),
            ("Chess%20Club", "missing@example.com"),
        ]:
            with self.subTest(activity=activity):
                response = self.client.delete(
                    f"/activities/{activity}/signup", params={"email": email}
                )
                self.assertEqual(response.status_code, 404)
        self.assertEqual(len(activities["Chess Club"]["participants"]), 3)
