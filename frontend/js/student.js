// Student Dashboard

document.addEventListener("DOMContentLoaded", function () {

    let user;

    try {
        user = JSON.parse(sessionStorage.getItem("user"));
    } catch {
        user = null;
    }

    // Check student login
    if (!user || user.role !== "student") {
        window.location.replace("login.html");
        return;
    }

    // Display student information
    document.getElementById("studentName").textContent =
        user.first_name;

    document.getElementById("profileName").textContent =
        user.first_name + " " + user.last_name;

    document.getElementById("profileEmail").textContent =
        user.email;

    // Logout functionality
    document.getElementById("logoutBtn")
        .addEventListener("click", function () {

            sessionStorage.removeItem("user");

            window.location.replace("login.html");

        });

});