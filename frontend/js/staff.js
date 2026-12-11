
const staffUser = JSON.parse(sessionStorage.getItem("user") || "null");

const allowedRoles = [
    "lecturer",
    "academic_advisor",
    "support_staff"
];

let appointments = [];

if (
    !staffUser ||
    !allowedRoles.includes(staffUser.role) ||
    !Number.isInteger(staffUser.staff_id) ||
    staffUser.staff_id <= 0
) {
    window.location.replace("login.html");
} else {
    initialiseDashboard();
}

function initialiseDashboard() {
    document.getElementById("staffName").textContent =
        staffUser.first_name + " " + staffUser.last_name;

    document.getElementById("logoutBtn")
        .addEventListener("click", function () {
            sessionStorage.removeItem("user");
            window.location.replace("login.html");
        });

    document.getElementById("statusFilter")
        .addEventListener("change", renderAppointments);

    loadAppointments();
}

async function loadAppointments() {
    const list = document.getElementById("appointmentList");

    try {
        const response = await fetch(
            `${API_BASE_URL}/staff-appointments/${staffUser.staff_id}`
        );

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(result.message || "Failed to load appointments");
        }

        appointments = result.data;

        updateStatistics();
        renderAppointments();

    } catch (error) {
        list.textContent = "Unable to load appointments.";
        showMessage(error.message, false);
    }
}

function updateStatistics() {
    document.getElementById("totalCount").textContent =
        appointments.length;

    document.getElementById("pendingCount").textContent =
        appointments.filter(a => a.status === "pending").length;

    document.getElementById("confirmedCount").textContent =
        appointments.filter(a => a.status === "confirmed").length;

    document.getElementById("completedCount").textContent =
        appointments.filter(a => a.status === "completed").length;
}

function renderAppointments() {
    const list = document.getElementById("appointmentList");
    const filter = document.getElementById("statusFilter").value;

    list.replaceChildren();

    const filtered = filter === "all"
        ? appointments
        : appointments.filter(a => a.status === filter);

    if (filtered.length === 0) {
        list.textContent = "No appointments found.";
        return;
    }

    filtered.forEach(appointment => {
        const card = document.createElement("article");
        card.className = "staff-appointment-card";

        const name = document.createElement("h3");
        name.textContent =
            appointment.student_first_name + " " +
            appointment.student_last_name;

        const status = document.createElement("span");
        status.className = "staff-status " + appointment.status;
        status.textContent = appointment.status.replace("_", " ");

        card.append(name, status);

        addDetail(card, "Date", appointment.slot_date);
        addDetail(
            card,
            "Time",
            `${appointment.start_time} - ${appointment.end_time}`
        );
        addDetail(card, "Reason", appointment.appointment_reason);
        addDetail(card, "Notes", appointment.additional_notes || "None");

        const actions = document.createElement("div");
        actions.className = "staff-actions";

        if (appointment.status === "pending") {
            addAction(actions, appointment, "Confirm", "confirmed");
            addAction(actions, appointment, "Cancel", "cancelled");
        }

        if (appointment.status === "confirmed") {
            addAction(actions, appointment, "Complete", "completed");
            addAction(actions, appointment, "Cancel", "cancelled");
            addAction(actions, appointment, "No Show", "no_show");
        }

        card.appendChild(actions);
        list.appendChild(card);
    });
}

function addDetail(card, label, value) {
    const paragraph = document.createElement("p");
    const heading = document.createElement("strong");

    heading.textContent = label + ": ";

    paragraph.append(
        heading,
        document.createTextNode(value ?? "Not available")
    );

    card.appendChild(paragraph);
}

function addAction(container, appointment, label, status) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "staff-action-btn " + status;
    button.textContent = label;

    button.addEventListener("click", async function () {
        if (!window.confirm(`Change appointment status to ${label}?`)) {
            return;
        }

        const buttons = document.querySelectorAll(".staff-action-btn");

        buttons.forEach(btn => btn.disabled = true);

        try {
            await updateAppointmentStatus(
                appointment.appointment_id,
                status
            );
        } finally {
            buttons.forEach(btn => btn.disabled = false);
        }
    });

    container.appendChild(button);
}

async function updateAppointmentStatus(appointmentId, status) {
    try {
        const response = await fetch(
            `${API_BASE_URL}/staff-appointments/${appointmentId}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    staff_id: staffUser.staff_id,
                    status: status
                })
            }
        );

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(result.message || "Status update failed");
        }

        showMessage("Appointment updated successfully.", true);

        await loadAppointments();

    } catch (error) {
        showMessage(error.message, false);
    }
}

function showMessage(message, success) {
    const element = document.getElementById("staffMessage");

    element.textContent = message;
    element.style.color = success ? "#15803d" : "#dc2626";
}
