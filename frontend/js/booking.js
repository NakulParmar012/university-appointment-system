document.addEventListener("DOMContentLoaded", function () {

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

    const staffSelect = document.getElementById("staff");
    const slotSelect = document.getElementById("slot");
    const bookingForm = document.getElementById("bookingForm");
    const message = document.getElementById("bookingMessage");

    function showMessage(text, success = false) {
        message.textContent = text;
        message.style.color = success ? "green" : "red";
    }

    // Load staff members from the backend
    async function loadStaff() {
        try {
            const response = await fetch(`${API_BASE_URL}/staff`);
            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error("Unable to load staff members.");
            }

            staffSelect.innerHTML =
                '<option value="">Choose a staff member</option>';

            result.data.forEach(staff => {
                const option = document.createElement("option");

                option.value = staff.staff_id;
                option.textContent =
                    `${staff.first_name} ${staff.last_name} - ${staff.job_title}`;

                staffSelect.appendChild(option);
            });

            if (result.data.length === 0) {
                showMessage("No staff members available.");
            }

        } catch (error) {
            showMessage(error.message);
        }
    }

    // Load available time slots
    staffSelect.addEventListener("change", async function () {

        const staffId = staffSelect.value;

        slotSelect.innerHTML =
            '<option value="">Select a time slot</option>';

        slotSelect.disabled = true;
        message.textContent = "";

        if (!staffId) return;

        try {
            const response = await fetch(
                `${API_BASE_URL}/availability?staff_id=${staffId}`
            );

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error("Unable to load available slots.");
            }

            if (staffSelect.value !== staffId) return;

            if (result.data.length === 0) {
                showMessage("No available time slots for this staff member.");
                return;
            }

            result.data.forEach(slot => {

                const option = document.createElement("option");

                option.value = slot.slot_id;

                option.textContent =
                    `${slot.slot_date} | ${slot.start_time.slice(0, 5)} - ${slot.end_time.slice(0, 5)}`;

                slotSelect.appendChild(option);
            });

            slotSelect.disabled = false;

        } catch (error) {
            showMessage(error.message);
        }
    });

    // Submit appointment booking
    bookingForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const reason = document.getElementById("reason").value.trim();
        const notes = document.getElementById("notes").value.trim();

        if (!staffSelect.value || !slotSelect.value || !reason) {
            showMessage("Please complete all required fields.");
            return;
        }

        if (reason.length > 255) {
            showMessage("Reason must not exceed 255 characters.");
            return;
        }

        const appointment = {
            student_id: Number(user.user_id),
            slot_id: Number(slotSelect.value),
            appointment_reason: reason,
            additional_notes: notes
        };

        const submitButton = bookingForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;

        try {

            const response = await fetch(
                `${API_BASE_URL}/appointments`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(appointment)
                }
            );

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                showMessage(result.message || "Booking failed.");
                return;
            }

            showMessage("Appointment booked successfully!", true);

            bookingForm.reset();

            slotSelect.innerHTML =
                '<option value="">Select a staff member first</option>';

            slotSelect.disabled = true;

        } catch (error) {
            showMessage("Cannot connect to the server.");
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });

    // Logout functionality
    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", function () {
            sessionStorage.removeItem("user");
            window.location.replace("login.html");
        });
    }

    loadStaff();

});