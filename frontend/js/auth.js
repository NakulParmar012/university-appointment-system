
const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const firstName = document.getElementById("firstName").value.trim();
        const lastName = document.getElementById("lastName").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const message = document.getElementById("message");
        const submitButton = registerForm.querySelector("button");

        message.textContent = "";
        message.className = "";

        if (!firstName || !lastName || !email || !password) {
            message.textContent = "Please complete all fields.";
            message.className = "error-message";
            return;
        }

        if (password.length < 8) {
            message.textContent = "Password must contain at least 8 characters.";
            message.className = "error-message";
            return;
        }

        if (new TextEncoder().encode(password).length > 72) {
            message.textContent = "Password is too long.";
            message.className = "error-message";
            return;
        }

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            message.className = "error-message";
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Creating Account...";

        try {

            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    first_name: firstName,
                    last_name: lastName,
                    email: email,
                    password: password
                })
            });

            const data = await response.json();

            if (response.ok) {

                message.textContent = "Account created successfully!";
                message.className = "success-message";

                registerForm.reset();

            } else {

                message.textContent = data.message || "Registration failed.";
                message.className = "error-message";

            }

        } catch (error) {

            message.textContent = "Cannot connect to the server. Please try again.";
            message.className = "error-message";

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Create Account";

        }

    });

}
// Student and Staff Login
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("loginMessage");

        message.style.color = "red";
        message.textContent = "";

        try {
            const response = await fetch(
                "http://localhost:5002/api/auth/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ email, password })
                }
            );

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                message.textContent =
                    result.message || "Login failed.";
                return;
            }

            const user = result.user;

            if (user.role === "student") {
                sessionStorage.setItem("user", JSON.stringify(user));
                window.location.href = "student-dashboard.html";

            } else if (
                ["lecturer", "academic_advisor", "support_staff"]
                    .includes(user.role)
            ) {
                sessionStorage.setItem("user", JSON.stringify(user));
                window.location.href = "staff-dashboard.html";

            } else {
                message.textContent = "Unsupported account role.";
            }

        } catch (error) {
            message.textContent =
                "Cannot connect to the server. Please try again.";
        }
    });
}