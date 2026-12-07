import pytest


def test_root_redirects_to_activity_page(client):
    # Act
    response = client.get("/", follow_redirects=False)

    # Assert
    assert response.status_code == 307
    assert response.headers["location"] == "/static/index.html"


def test_list_activities(client, activity_data):
    # Act
    response = client.get("/activities")

    # Assert
    assert response.status_code == 200
    assert response.json() == activity_data


def test_signup_adds_participant_to_activity(client, activity_data):
    # Arrange
    email = "new+student@example.com"

    # Act
    response = client.post("/activities/Chess%20Club/signup", params={"email": email})
    listing = client.get("/activities")

    # Assert
    assert response.status_code == 200
    assert listing.json()["Chess Club"]["participants"] == [
        "student@example.com",
        "other@example.com",
        email,
    ]
    assert activity_data["Art Club"]["participants"] == []


@pytest.mark.parametrize(
    ("activity", "email", "status", "detail"),
    [
        ("Chess%20Club", "student@example.com", 400, "Student already signed up for this activity"),
        ("Missing", "new@example.com", 404, "Activity not found"),
    ],
)
def test_signup_rejects_duplicate_or_unknown_activity(
    client, activity_data, activity, email, status, detail
):
    # Arrange
    original_participants = activity_data["Chess Club"]["participants"].copy()

    # Act
    response = client.post(f"/activities/{activity}/signup", params={"email": email})

    # Assert
    assert response.status_code == status
    assert response.json()["detail"] == detail
    assert activity_data["Chess Club"]["participants"] == original_participants


@pytest.mark.parametrize("method", ["post", "delete"])
def test_signup_routes_require_email(client, activity_data, method):
    # Arrange
    original_participants = activity_data["Chess Club"]["participants"].copy()

    # Act
    response = client.request(method, "/activities/Chess%20Club/signup")

    # Assert
    assert response.status_code == 422
    assert activity_data["Chess Club"]["participants"] == original_participants
