const STORAGE_KEY = "fittrack_activities_v1";

const $ = (id) => document.getElementById(id);

const today = new Date();

function localDate(date) {
    const d = new Date(date);

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function prettyDate(value) {
    return new Date(value + "T00:00:00").toLocaleDateString(
        undefined,
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}

// Load saved activities
let activities = [];

try {
    activities = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (!Array.isArray(activities)) {
        activities = [];
    }
} catch {
    activities = [];
}

// Display date
$("todayLabel").textContent =
    today.toLocaleDateString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short"
    });

$("dateText").textContent =
    today.toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long"
    });

$("activityDate").value = localDate(today);

// Save data
function save() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(activities)
    );
}

// Calculate totals for a particular date
function totalsFor(date) {

    return activities
        .filter(a => a.date === date)
        .reduce((total, a) => {

            return {
                steps: total.steps + a.steps,
                calories: total.calories + a.calories,
                minutes: total.minutes + a.minutes
            };

        }, {
            steps: 0,
            calories: 0,
            minutes: 0
        });
}

// Update dashboard
function renderStats() {

    const t = totalsFor(localDate(today));

    $("stepsTotal").textContent =
        t.steps.toLocaleString();

    $("caloriesTotal").textContent =
        t.calories.toLocaleString();

    $("minutesTotal").textContent =
        t.minutes.toLocaleString();

    $("stepsRemaining").textContent =
        Math.max(0, 10000 - t.steps).toLocaleString();

    $("stepsProgress").style.width =
        Math.min(100, t.steps / 10000 * 100) + "%";

    $("caloriesProgress").style.width =
        Math.min(100, t.calories / 500 * 100) + "%";

    $("minutesProgress").style.width =
        Math.min(100, t.minutes / 60 * 100) + "%";
}

// Display activity history
function renderHistory() {

    const body = $("historyBody");

    body.innerHTML = "";

    const sorted = [...activities].sort(
        (a, b) =>
            b.date.localeCompare(a.date) ||
            b.createdAt - a.createdAt
    );

    $("emptyState").style.display =
        sorted.length ? "none" : "block";

    sorted.forEach(a => {

        const tr = document.createElement("tr");

        const values = [
            a.type,
            prettyDate(a.date),
            `${a.minutes} min`,
            `${a.calories} kcal`,
            a.steps.toLocaleString()
        ];

        values.forEach((value, index) => {

            const td = document.createElement("td");

            td.textContent = value;

            if (index === 0) {
                td.className = "activity-name";
            }

            tr.appendChild(td);

        });

        // Delete button
        const action = document.createElement("td");

        const btn = document.createElement("button");

        btn.className = "delete-btn";
        btn.textContent = "Delete";
        btn.type = "button";

        btn.addEventListener("click", () => {

            activities = activities.filter(
                x => x.id !== a.id
            );

            save();
            render();

        });

        action.appendChild(btn);

        tr.appendChild(action);

        body.appendChild(tr);

    });
}

// Weekly progress chart
function renderChart() {

    const chart = $("weeklyChart");

    chart.innerHTML = "";

    const days = [];

    for (let i = 6; i >= 0; i--) {

        const d = new Date(today);

        d.setDate(today.getDate() - i);

        const key = localDate(d);

        days.push({
            key: key,

            label: d.toLocaleDateString(
                undefined,
                { weekday: "short" }
            ),

            minutes: totalsFor(key).minutes
        });

    }

    const max = Math.max(
        60,
        ...days.map(d => d.minutes)
    );

    days.forEach(d => {

        const col = document.createElement("div");

        col.className = "bar-column";

        const val = document.createElement("span");

        val.className = "bar-value";
        val.textContent = d.minutes;

        const bar = document.createElement("div");

        bar.className = "bar";

        bar.style.height =
            (d.minutes / max * 145) + "px";

        bar.title =
            `${d.label}: ${d.minutes} minutes`;

        const label = document.createElement("span");

        label.className = "bar-day";
        label.textContent = d.label;

        col.appendChild(val);
        col.appendChild(bar);
        col.appendChild(label);

        chart.appendChild(col);

    });
}

// Refresh all sections
function render() {

    renderStats();

    renderHistory();

    renderChart();

}

// Add new activity
$("activityForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const minutes = Number($("duration").value);

    const calories = Number($("calories").value);

    const steps = Number($("steps").value || 0);

    const date = $("activityDate").value;

    if (
        !date ||
        !Number.isFinite(minutes) ||
        minutes < 1 ||
        minutes > 1440 ||
        !Number.isFinite(calories) ||
        calories < 0 ||
        calories > 10000 ||
        !Number.isFinite(steps) ||
        steps < 0 ||
        steps > 100000
    ) {

        $("formMessage").textContent =
            "Please enter valid activity details.";

        return;
    }

    const activity = {

        id: Date.now().toString(36) +
            Math.random().toString(36).slice(2, 7),

        type: $("activityType").value,

        minutes: minutes,

        calories: calories,

        steps: steps,

        date: date,

        createdAt: Date.now()

    };

    activities.push(activity);

    save();

    render();

    this.reset();

    $("activityDate").value = localDate(today);

    $("formMessage").textContent =
        "Activity saved successfully!";

});

// Clear all activity history
$("clearAllBtn").addEventListener("click", function() {

    if (!activities.length) {

        $("formMessage").textContent =
            "There is no history to clear.";

        return;
    }

    const confirmDelete = confirm(
        "Are you sure you want to delete all activities?"
    );

    if (confirmDelete) {

        activities = [];

        save();

        render();

    }

});

// Initial dashboard display
render();