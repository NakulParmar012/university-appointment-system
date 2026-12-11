
document.addEventListener("DOMContentLoaded", function () {

    const message = document.getElementById("appointmentsMessage");
    const list = document.getElementById("appointmentsList");

    let user;

    try {
        user = JSON.parse(sessionStorage.getItem("user"));
    } catch {
        user = null;
    }

    if (!user || user.role !== "student") {
        window.location.replace("login.html");
        return;
    }

    // Load student appointments
    async function loadAppointments() {

        message.textContent = "Loading appointments...";
        list.replaceChildren();

        try {
            const response = await fetch(
                `${API_BASE_URL}/appointments/student/${user.user_id}`
            );

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error(
                    result.message || "Failed to load appointments."
                );
            }

            if (result.data.length === 0) {
                message.textContent = "You have no appointments yet.";
                return;
            }

            message.textContent =
                `Total appointments: ${result.data.length}`;

            result.data.forEach(appointment => {

                const card = document.createElement("div");
                card.className = "appointment-card";

                const heading = document.createElement("h2");
                heading.textContent = appointment.appointment_reason;
                card.appendChild(heading);

                const status = document.createElement("span");
                status.className =
                    `appointment-status status-${appointment.status}`;
                status.textContent =
                    appointment.status.replaceAll("_", " ");
                card.appendChild(status);

                const details = [
                    ["Appointment ID", appointment.appointment_id],
                    ["Staff Member",
                        `${appointment.staff_first_name} ${appointment.staff_last_name}`],
                    ["Department", appointment.department_name],
                    ["Date", appointment.slot_date],
                    ["Time",
                        `${appointment.start_time.slice(0, 5)} - ${appointment.end_time.slice(0, 5)}`],
                    ["Location", appointment.office_location],
                    ["Additional Notes", appointment.additional_notes || "None"]
                ];

                details.forEach(([label, value]) => {
                    const paragraph = document.createElement("p");
                    const strong = document.createElement("strong");

                    strong.textContent = `${label}: `;
                    paragraph.appendChild(strong);
                    paragraph.append(document.createTextNode(value ?? "Not provided"));

                    card.appendChild(paragraph);
                });

                const start = new Date(
                    `${appointment.slot_date}T${appointment.start_time}`
                );

                if (
                    ["pending", "confirmed"].includes(appointment.status)
                    && start > new Date()
                ) {

                    const button = document.createElement("button");

                    button.className = "cancel-appointment-btn";
                    button.textContent = "Cancel Appointment";

                    button.addEventListener("click", function () {
                        cancelAppointment(
                            appointment.appointment_id,
                            button
                        );
                    });

                    card.appendChild(button);
                }

                list.appendChild(card);
            });

        } catch (error) {
            message.textContent = error.message;
        }
    }

    // Cancel appointment
    async function cancelAppointment(id, button) {

        const confirmed = window.confirm(
            "Are you sure you want to cancel this appointment?"
        );

        if (!confirmed) return;

        button.disabled = true;

        try {
            const response = await fetch(
                `${API_BASE_URL}/appointments/${id}/cancel`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        student_id: user.user_id
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error(
                    result.message || "Cancellation failed."
                );
            }

            await loadAppointments();
            alert("Appointment cancelled successfully!");

        } catch (error) {
            message.textContent = error.message;
            button.disabled = false;
        }
    }

    loadAppointments();

});
