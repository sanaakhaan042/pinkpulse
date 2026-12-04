
// =====================================
// PINKPULSE - WEBSITE FUNCTIONALITY
// =====================================

// Safe browser storage helpers
function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        return fallback;
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        showToast("Browser storage is unavailable.");
    }
}

let appointments = readStorage("pinkpulse_appointments", []);
let reviews = readStorage("pinkpulse_reviews", []);
let profile = readStorage("pinkpulse_profile", null);

let authMode = "login";
let toastTimer;


// Notification message
function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function() {
        toast.classList.remove("show");
    }, 3000);
}


// =====================================
// MOBILE NAVIGATION
// =====================================

const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

menuToggle.addEventListener("click", function() {
    navigation.classList.toggle("open");
});

navigation.querySelectorAll("a").forEach(function(link) {
    link.addEventListener("click", function() {
        navigation.classList.remove("open");
    });
});


// =====================================
// DARK MODE
// =====================================

const themeToggle = document.getElementById("themeToggle");

const savedTheme = localStorage.getItem("pinkpulse_theme");

if (savedTheme === "dark") {
    document.body.classList.add("dark-mode");
    themeToggle.textContent = "☀️";
}

themeToggle.addEventListener("click", function() {
    document.body.classList.toggle("dark-mode");

    const isDark = document.body.classList.contains("dark-mode");

    themeToggle.textContent = isDark ? "☀️" : "🌙";

    localStorage.setItem("pinkpulse_theme", isDark ? "dark" : "light");
});


// =====================================
// DOCTOR SEARCH AND FILTER
// =====================================

const doctorSearch = document.getElementById("doctorSearch");
const specialtyFilter = document.getElementById("specialtyFilter");
const doctorCards = document.querySelectorAll(".doctor-card");

function filterDoctors() {
    const searchText = doctorSearch.value.toLowerCase().trim();
    const selectedSpecialty = specialtyFilter.value;

    let visibleCount = 0;

    doctorCards.forEach(function(card) {
        const doctorName = card.dataset.name;
        const specialty = card.dataset.specialty;

        const matchesSearch =
            doctorName.includes(searchText) ||
            specialty.toLowerCase().includes(searchText);

        const matchesSpecialty =
            selectedSpecialty === "all" ||
            specialty === selectedSpecialty;

        const visible = matchesSearch && matchesSpecialty;

        card.style.display = visible ? "" : "none";

        if (visible) visibleCount++;
    });

    let noResults = document.getElementById("noDoctorResults");

    if (!noResults) {
        noResults = document.createElement("p");
        noResults.id = "noDoctorResults";
        noResults.className = "demo-warning";
        noResults.textContent = "No doctors found. Try another search.";
        document.getElementById("doctorGrid").after(noResults);
    }

    noResults.style.display = visibleCount === 0 ? "block" : "none";
}

doctorSearch.addEventListener("input", filterDoctors);
specialtyFilter.addEventListener("change", filterDoctors);


// =====================================
// APPOINTMENT DATE
// =====================================

const bookingDate = document.getElementById("bookingDate");

function getTodayString() {
    const now = new Date();
    const localDate = new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().split("T")[0];
}

bookingDate.min = getTodayString();


// =====================================
// BOOK DOCTOR BUTTONS
// =====================================

document.querySelectorAll(".book-doctor").forEach(function(button) {
    button.addEventListener("click", function() {
        const selectedDoctor = button.dataset.doctor;

        document.getElementById("bookingDoctor").value = selectedDoctor;

        document.getElementById("appointment").scrollIntoView({
            behavior: "smooth"
        });

        showToast(selectedDoctor + " selected.");
    });
});


// =====================================
// APPOINTMENT BOOKING
// =====================================

const appointmentForm = document.getElementById("appointmentForm");

appointmentForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("patientName").value.trim();
    const email = document.getElementById("patientEmail").value.trim();
    const phone = document.getElementById("patientPhone").value.trim();
    const doctor = document.getElementById("bookingDoctor").value;
    const date = bookingDate.value;
    const time = document.getElementById("bookingTime").value;
    const type = document.getElementById("consultationType").value;
    const reason = document.getElementById("bookingReason").value.trim();

    if (!/^[0-9]{10}$/.test(phone)) {
        showToast("Please enter a valid 10-digit phone number.");
        return;
    }

    if (date < getTodayString()) {
        showToast("Please select today or a future date.");
        return;
    }

    const newAppointment = {
        id: Date.now().toString(),
        name: name,
        email: email,
        phone: phone,
        doctor: doctor,
        date: date,
        time: time,
        type: type,
        reason: reason,
        status: "Demo booking saved"
    };

    appointments.push(newAppointment);
    saveStorage("pinkpulse_appointments", appointments);

    if (!profile) {
        profile = {
            name: name,
            email: email
        };

        saveStorage("pinkpulse_profile", profile);
    }

    appointmentForm.reset();
    bookingDate.min = getTodayString();

    updateDashboard();

    showToast("Your demo appointment has been saved!");

    document.getElementById("dashboard").scrollIntoView({
        behavior: "smooth"
    });
});


// =====================================
// PATIENT DASHBOARD
// =====================================

function updateDashboard() {
    const today = getTodayString();

    const upcoming = appointments.filter(function(item) {
        return item.date >= today;
    });

    const past = appointments.filter(function(item) {
        return item.date < today;
    });

    document.getElementById("totalAppointments").textContent =
        appointments.length;

    document.getElementById("upcomingAppointments").textContent =
        upcoming.length;

    document.getElementById("completedAppointments").textContent =
        past.length;

    const greeting = document.getElementById("dashboardGreeting");

    greeting.textContent = profile
        ? "Hello, " + profile.name + "! 👋"
        : "Hello, Guest! 👋";

    renderAppointments();
}

function renderAppointments() {
    const appointmentList = document.getElementById("appointmentList");

    if (appointments.length === 0) {
        appointmentList.innerHTML = `
            <div class="empty-state">
                <span>📅</span>
                <h3>No appointments yet</h3>
                <p>Your demo bookings will appear here.</p>
                <a href="#appointment" class="text-button">
                    Book an appointment →
                </a>
            </div>
        `;
        return;
    }

    appointmentList.innerHTML = "";

    const sortedAppointments = [...appointments].sort(function(a, b) {
        return (a.date + a.time).localeCompare(b.date + b.time);
    });

    sortedAppointments.forEach(function(item) {
        const card = document.createElement("article");
        card.className = "appointment-item";

        const details = document.createElement("div");

        const title = document.createElement("h4");
        title.textContent = item.doctor;

        const date = document.createElement("p");
        date.textContent = "Date: " + item.date + " | Time: " + item.time;

        const type = document.createElement("p");
        type.textContent = item.type;

        const status = document.createElement("span");
        status.className = "status-label";
        status.textContent = item.status;

        details.append(title, date, type, status);

        const cancelButton = document.createElement("button");
        cancelButton.className = "cancel-button";
        cancelButton.textContent = "Remove booking";

        cancelButton.addEventListener("click", function() {
            const confirmed = confirm(
                "Remove this demo booking from your browser?"
            );

            if (!confirmed) return;

            appointments = appointments.filter(function(appointment) {
                return appointment.id !== item.id;
            });

            saveStorage("pinkpulse_appointments", appointments);
            updateDashboard();
            showToast("Demo booking removed.");
        });

        card.append(details, cancelButton);
        appointmentList.appendChild(card);
    });
}


// Clear all bookings
document.getElementById("clearBookings").addEventListener("click", function() {
    if (appointments.length === 0) {
        showToast("There are no bookings to clear.");
        return;
    }

    const confirmed = confirm("Are you sure you want to clear all demo bookings?");

    if (!confirmed) return;

    appointments = [];
    saveStorage("pinkpulse_appointments", appointments);
    updateDashboard();
    showToast("All demo bookings cleared.");
});


// =====================================
// LOGIN AND REGISTRATION DEMO
// =====================================

const authModal = document.getElementById("authModal");
const authForm = document.getElementById("authForm");

function openAuth(mode) {
    authMode = mode;

    const isRegister = mode === "register";

    document.getElementById("authTitle").textContent =
        isRegister ? "Create Your Profile" : "Welcome Back!";

    document.getElementById("authDescription").textContent =
        isRegister ? "Create a demo patient profile." : "Sign in to your demo profile.";

    document.getElementById("authSubmit").textContent =
        isRegister ? "Create Profile" : "Login";

    document.getElementById("authNameGroup").hidden = !isRegister;
    document.getElementById("authName").required = isRegister;

    document.getElementById("authSwitch").innerHTML = isRegister
        ? 'Already have a profile? <button class="text-button" id="switchAuth">Login</button>'
        : 'New here? <button class="text-button" id="switchAuth">Create an account</button>';

    authModal.classList.add("show");

    document.getElementById("switchAuth").addEventListener("click", function() {
        openAuth(isRegister ? "login" : "register");
    });
}

document.getElementById("loginButton").addEventListener("click", function() {
    openAuth("login");
});

document.getElementById("registerButton").addEventListener("click", function() {
    openAuth("register");
});

authForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;

    if (password.length < 6) {
        showToast("Password must contain at least 6 characters.");
        return;
    }

    if (authMode === "register") {
        const name = document.getElementById("authName").value.trim();

        if (!name) {
            showToast("Please enter your name.");
            return;
        }

        profile = {
            name: name,
            email: email
        };

        saveStorage("pinkpulse_profile", profile);

        showToast("Demo profile created!");
    } else {
        if (!profile || profile.email.toLowerCase() !== email.toLowerCase()) {
            showToast("No matching demo profile. Please register first.");
            return;
        }

        showToast("Welcome back, " + profile.name + "!");
    }

    authForm.reset();
    authModal.classList.remove("show");
    updateDashboard();
    updateAccountButtons();
});


// =====================================
// PATIENT PROFILE
// =====================================

function updateAccountButtons() {
    const loginButton = document.getElementById("loginButton");
    const registerButton = document.getElementById("registerButton");

    if (profile) {
        loginButton.textContent = "Profile";
        registerButton.textContent = "Logout";

        loginButton.onclick = openProfile;
        registerButton.onclick = logout;
    } else {
        loginButton.textContent = "Login";
        registerButton.textContent = "Sign Up";

        loginButton.onclick = function() {
            openAuth("login");
        };

        registerButton.onclick = function() {
            openAuth("register");
        };
    }
}

function openProfile() {
    if (!profile) {
        openAuth("login");
        return;
    }

    document.getElementById("profileDetails").textContent =
        "Name: " + profile.name + " | Email: " + profile.email;

    document.getElementById("profileModal").classList.add("show");
}

document.getElementById("profileButton").addEventListener("click", openProfile);

function logout() {
    profile = null;
    localStorage.removeItem("pinkpulse_profile");

    document.getElementById("profileModal").classList.remove("show");

    updateDashboard();
    updateAccountButtons();

    showToast("You have logged out of the demo profile.");
}

document.getElementById("logoutButton").addEventListener("click", logout);


// =====================================
// MODAL CLOSE BUTTONS
// =====================================

document.querySelectorAll("[data-close]").forEach(function(button) {
    button.addEventListener("click", function() {
        document.getElementById(button.dataset.close).classList.remove("show");
    });
});

document.querySelectorAll(".modal").forEach(function(modal) {
    modal.addEventListener("click", function(event) {
        if (event.target === modal) {
            modal.classList.remove("show");
        }
    });
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        document.querySelectorAll(".modal").forEach(function(modal) {
            modal.classList.remove("show");
        });
    }
});


// =====================================
// PATIENT REVIEWS
// =====================================

const reviewForm = document.getElementById("reviewForm");

function renderReviews() {
    const reviewGrid = document.getElementById("reviewGrid");

    reviews.forEach(function(review) {
        const card = document.createElement("article");
        card.className = "review-card";

        const stars = document.createElement("div");
        stars.className = "stars";
        stars.textContent = "★".repeat(review.rating);

        const comment = document.createElement("p");
        comment.textContent = '"' + review.text + '"';

        const name = document.createElement("strong");
        name.textContent = review.name;

        const label = document.createElement("small");
        label.textContent = "User-submitted demo review";

        card.append(stars, comment, name, label);
        reviewGrid.appendChild(card);
    });
}

reviewForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("reviewName").value.trim();
    const rating = Number(document.getElementById("reviewRating").value);
    const text = document.getElementById("reviewText").value.trim();

    if (!name || !text) {
        showToast("Please complete the review form.");
        return;
    }

    reviews.push({
        name: name,
        rating: rating,
        text: text
    });

    saveStorage("pinkpulse_reviews", reviews);

    const reviewGrid = document.getElementById("reviewGrid");
    reviewGrid.innerHTML = "";
    renderReviews();

    reviewForm.reset();

    showToast("Your demo review has been added!");
});


// =====================================
// INITIAL WEBSITE SETUP
// =====================================

renderReviews();
updateDashboard();
updateAccountButtons();
