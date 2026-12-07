document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  let latestActivitiesRequest = 0;
  let pendingFocusButton = null;

  // Function to fetch activities from API
  async function fetchActivities() {
    const requestId = ++latestActivitiesRequest;
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      if (requestId !== latestActivitiesRequest) {
        return;
      }

      const activeElement = document.activeElement;
      const focusedButton = activeElement.closest(".remove-participant")
        || (activeElement === document.body && pendingFocusButton?.disabled
          ? pendingFocusButton : null);
      let focusTarget = null;

      // Clear loading message
      activitiesList.innerHTML = "";
      const selectedActivity = activitySelect.value;
      activitySelect.querySelectorAll("option:not(:first-child)").forEach((option) => option.remove());

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;
        const activityHeading = activityCard.querySelector("h4");
        activityHeading.tabIndex = -1;

        const participants = document.createElement("div");
        participants.className = "participants";
        const heading = document.createElement("h5");
        heading.textContent = "Participants";
        participants.appendChild(heading);

        if (details.participants.length > 0) {
          const list = document.createElement("ul");
          details.participants.forEach((email, index) => {
            const item = document.createElement("li");
            const participantEmail = document.createElement("span");
            participantEmail.textContent = email;
            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "remove-participant";
            removeButton.dataset.activity = name;
            removeButton.dataset.email = email;
            removeButton.dataset.index = index;
            removeButton.setAttribute("aria-label", `Unregister ${email} from ${name}`);
            removeButton.innerHTML = `
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 10v6M14 10v6" />
              </svg>
            `;
            const errorMessage = document.createElement("span");
            errorMessage.className = "participant-error";
            errorMessage.setAttribute("role", "alert");
            removeButton.addEventListener("click", async () => {
              if (document.activeElement === removeButton) {
                pendingFocusButton = removeButton;
              }
              removeButton.disabled = true;
              errorMessage.textContent = "";
              try {
                const response = await fetch(
                  `/activities/${encodeURIComponent(name)}/signup?email=${encodeURIComponent(email)}`,
                  { method: "DELETE" }
                );
                if (!response.ok) {
                  const result = await response.json();
                  throw new Error(result.detail || "Failed to unregister participant.");
                }
                await fetchActivities();
              } catch (error) {
                errorMessage.textContent = error.message || "Failed to unregister participant.";
                removeButton.disabled = false;
                console.error("Error unregistering participant:", error);
              }
            });
            item.appendChild(participantEmail);
            item.appendChild(removeButton);
            item.appendChild(errorMessage);
            list.appendChild(item);
          });
          participants.appendChild(list);
        } else {
          const emptyMessage = document.createElement("p");
          emptyMessage.textContent = "No participants yet.";
          participants.appendChild(emptyMessage);
        }
        activityCard.appendChild(participants);

        activitiesList.appendChild(activityCard);
        if (focusedButton?.dataset.activity === name) {
          const buttons = [...activityCard.querySelectorAll(".remove-participant")];
          focusTarget = buttons.find((button) => button.dataset.email === focusedButton.dataset.email)
            || buttons[Math.min(Number(focusedButton.dataset.index), buttons.length - 1)]
            || activityHeading;
        }

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
      activitySelect.value = selectedActivity;
      pendingFocusButton = null;
      focusTarget?.focus();
    } catch (error) {
      if (requestId !== latestActivitiesRequest) {
        return;
      }
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
