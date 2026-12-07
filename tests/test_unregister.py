import pytest


def test_unregister_removes_all_registrations_for_student(client, activity_data):
    # Arrange
    participants = activity_data["Chess Club"]["participants"]
    participants.append("student@example.com")

    # Act
    response = client.delete(
        "/activities/Chess%20Club/signup", params={"email": "student@example.com"}
    )
    listing = client.get("/activities")

    # Assert
    assert response.status_code == 200
    assert listing.json()["Chess Club"]["participants"] == ["other@example.com"]
    assert activity_data["Art Club"]["participants"] == []


@pytest.mark.parametrize(
    ("activity", "email", "detail"),
    [
        ("Missing", "student@example.com", "Activity not found"),
        ("Chess%20Club", "missing@example.com", "Student not signed up for this activity"),
    ],
)
def test_unregister_unknown_activity_or_participant(client, activity_data, activity, email, detail):
    # Arrange
    original_participants = activity_data["Chess Club"]["participants"].copy()

    # Act
    response = client.delete(f"/activities/{activity}/signup", params={"email": email})

    # Assert
    assert response.status_code == 404
    assert response.json()["detail"] == detail
    assert activity_data["Chess Club"]["participants"] == original_participants
